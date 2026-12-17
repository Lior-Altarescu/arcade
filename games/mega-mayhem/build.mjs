import { build } from "esbuild";
import fs from "node:fs/promises";
import sharp from "sharp";
const manifest = JSON.parse(await fs.readFile("assets.json", "utf8"));
const files = Object.values(manifest).flat();
const template = await fs.readFile("index.html", "utf8");
const styles = await fs.readFile("src/game.css", "utf8");
const web = process.argv.includes("--web");
const folder = web ? "web" : "dist";
await fs.mkdir(folder, { recursive: true });
if (web) {
  for (const file of files) {
    const dest = "web/" + file.replace(".png", ".webp");
    await sharp("assets/" + file)
      .webp({
        quality: file.startsWith("place") ? 89 : 94,
        smartSubsample: true,
      })
      .toFile(dest);
  }
}
const result = await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  format: "iife",
  target: "es2022",
  write: false,
  define: { __STATIC_BUILD__: JSON.stringify(web) },
});
let code = result.outputFiles[0].text;
for (const file of files) {
  const src = web
    ? file.replace(".png", ".webp")
    : "data:image/png;base64," +
      (await fs.readFile("assets/" + file)).toString("base64");
  code = code.replace(JSON.stringify(file), () => JSON.stringify(src));
}
const html = template
  .replace(/<link\s+[^>]*game.css[^>]*>/, () => "<style>" + styles + "</style>")
  .replace(/<script\s+[^>]+><\/script>/, () => "<script>" + code + "</script>");
await fs.writeFile(web ? "web/index.html" : "dist/Mayhem-City.html", html);
if (!web) {
  await build({
    entryPoints: ["src/server.cts"],
    bundle: true,
    platform: "node",
    target: "node24",
    outfile: "dist/server.cjs",
  });
  await fs.copyFile("Play-Mayhem.cmd", "dist/Play-Mayhem.cmd");
}
