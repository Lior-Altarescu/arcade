"use strict";
import * as http from "node:http";
import * as fs from "node:fs";
import * as path from "node:path";
import { DatabaseSync } from "node:sqlite";
const port = Number(process.env.MAYHEM_PORT || 4177);
const host = "127.0.0.1";
const origin = "http://" + host + ":" + port;
const game = ["Mayhem-City.html", "Mayhem.html"]
  .map((f) => path.join(__dirname, f))
  .find((f) => fs.existsSync(f));
if (!game) throw Error("Run npm run build first.");
const db = new DatabaseSync(path.join(__dirname, "Mayhem-scores.sqlite"));
db.exec(`CREATE TABLE IF NOT EXISTS scores (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, monster TEXT NOT NULL,
 points INTEGER NOT NULL CHECK(points>=0), created INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS scores_order ON scores(points DESC,created ASC);`);
const top = db.prepare(
  "SELECT id,name,monster,points FROM scores ORDER BY points DESC,created ASC,rowid ASC LIMIT 10",
);
const save = db.prepare(
  "INSERT INTO scores (id,name,monster,points,created) VALUES (?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
);
const server = http.createServer(async (req, res) => {
  const json = (status: number, data: unknown) => {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(data));
  };
  try {
    if (req.headers.host !== host + ":" + port)
      return json(403, { error: "Local game only" });
    if (req.url === "/health" && req.method === "GET") {
      if (req.headers.origin === "null")
        res.setHeader("Access-Control-Allow-Origin", "null");
      return json(200, { game: "Mega Mayhem" });
    }
    if (req.method === "GET" && req.url === "/") {
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-cache",
        "X-Frame-Options": "DENY",
      });
      fs.createReadStream(game)
        .on("error", () => res.destroy())
        .pipe(res);
      return;
    }
    if (req.url !== "/scores") return json(404, { error: "Not found" });
    if (req.method === "GET") return json(200, top.all());
    if (
      req.method !== "POST" ||
      req.headers.origin !== origin ||
      req.headers["content-type"] !== "application/json"
    )
      return json(403, { error: "Open the local game to save." });
    let raw = "";
    req.setEncoding("utf8");
    for await (const data of req) {
      raw += data;
      if (raw.length > 1024) return json(413, { error: "Too large" });
    }
    let r;
    try {
      r = JSON.parse(raw);
    } catch {
      return json(400, { error: "Invalid score" });
    }
    if (
      !r ||
      typeof r.id !== "string" ||
      !/^[-a-f0-9]{36}$/.test(r.id) ||
      typeof r.name !== "string" ||
      !r.name.trim() ||
      r.name.length > 14 ||
      !Number.isSafeInteger(r.points) ||
      r.points < 0 ||
      !["Brutus", "Cinder", "Havoc"].includes(r.monster)
    )
      return json(400, { error: "Invalid entry" });
    save.run(r.id, r.name.trim(), r.monster, r.points, Date.now());
    return json(200, top.all());
  } catch (err) {
    console.error(String(err));
    if (!res.headersSent) json(500, { error: "Could not access scores" });
  }
});
function ready() {
  console.log("Mega Mayhem running at " + origin);
  if (process.argv.includes("--open") && process.platform === "win32")
    require("node:child_process").execFile("explorer.exe", [origin + "/"]);
}
server.on("error", async (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    try {
      if (
        (await (await fetch(origin + "/health")).json()).game === "Mega Mayhem"
      ) {
        db.close();
        ready();
        return;
      }
    } catch {}
  }
  console.error(err.message);
  process.exitCode = 1;
});
server.listen(port, host, ready);
