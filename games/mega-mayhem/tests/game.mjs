import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { open, sample } from "./compare.mjs";
import { build } from "esbuild";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, copyFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import { randomUUID } from "node:crypto";

async function testDistricts(page) {
  const script = await build({
    stdin: {
      contents: `
 import {createCity} from './src/city'
 import {createRepopulation} from './src/repopulation'
 import {world,player,game,totals} from './src/state'
 createCity()
 const refresh=createRepopulation()
 function check(ok,what){if(!ok)throw Error(what)}
 const buildings=world.buildings.filter(b=>b.z===0)
 check(world.buildings.length===73,'layout')
 for(let b of buildings.slice(0,6)){
  b.fall=2;b.dead=true;b.damage=b.limit;b.tiles.fill(0)
 }
 buildings[6].damage=2
 const car=world.things.find(o=>o.type==='bus')
 car.dead=true
 world.things=world.things.filter(o=>!o.dead)
 let count=world.things.length
 player.carry=world.things.find(o=>o.type==='tree')
 const leave=()=>{player.x=5400;world.cam=4600;refresh()}
 const back=()=>{player.x=2400;world.cam=1800;refresh()}
 player.x=4020;world.cam=3400;refresh()
 check(buildings.filter(b=>b.dead).length===6,'visible ruins')
 leave()
 check(buildings.filter(b=>b.dead).length===3,'partial rebuilding')
 check(buildings[0].damage===0&&buildings[0].tiles.every(t=>t===2)&&!buildings[0].fall,'restored health')
 check(buildings[6].damage===2,'preserve damage')
 check(world.things.length===count+3,'replace bus and add targets')
 check(world.things.filter(o=>o.type==='tree'&&o.x===player.carry.x).length===1,'no cloned cargo')
 back();leave()
 check(buildings.filter(b=>b.dead).length===3,'cooldown')
 world.time=26;refresh()
 check(buildings.filter(b=>b.dead).length===1,'next refresh')
 for(let i=0;i<25;i++){world.time+=30;back();leave()}
 check(world.things.length===count+5,'bounded respawns in two districts')
 check(game.score===0&&totals.buildings===0,'no free points')
 `,
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    platform: "browser",
  });
  await page.addScriptTag({ content: script.outputFiles[0].text });
}
async function testSQLite() {
  const dir = await mkdtemp(join(tmpdir(), "mega-mayhem-"));
  const portFinder = createServer();
  portFinder.listen(0, "127.0.0.1");
  await once(portFinder, "listening");
  const port = portFinder.address().port;
  portFinder.close();
  await once(portFinder, "close");
  const origin = "http://127.0.0.1:" + port;
  try {
    for (let f of ["Mayhem-City.html", "server.cjs"])
      await copyFile("dist/" + f, join(dir, f));
    for (let n = 0; n < 2; n++) {
      const child = spawn(process.execPath, ["server.cjs"], {
        cwd: dir,
        env: { ...process.env, MAYHEM_PORT: port },
        windowsHide: true,
      });
      try {
        await once(child.stdout, "data", { signal: AbortSignal.timeout(6000) });
        const row = {
          id: randomUUID(),
          points: 4200,
          name: "Tester",
          monster: "Havoc",
        };
        const request = {
          method: "POST",
          headers: { Origin: origin, "Content-Type": "application/json" },
          body: JSON.stringify(row),
        };
        if (n === 0) {
          for (let i = 0; i < 2; i++)
            assert.equal(
              (await fetch(origin + "/scores", request)).status,
              200,
            );
          assert.equal(
            (await fetch(origin + "/scores", { ...request, body: "{}" }))
              .status,
            400,
          );
        }
        const data = await (await fetch(origin + "/scores")).json();
        assert.equal(data.length, 1);
        assert.equal(data[0].points, 4200);
      } finally {
        if (child.exitCode === null) {
          const done = once(child, "exit");
          child.kill();
          await done;
        }
      }
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await open(browser, "dist/Mayhem-City.html");
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const run = await sample(page);
  assert.equal(run.open, true);
  assert.equal(run.points, "6,950 PTS  /  HAVOC");
  await page.evaluate(() => document.querySelector("#skip").click());
  assert.equal(
    await page.evaluate(() => localStorage.getItem("mayhem.local.v1")),
    null,
  );
  await testDistricts(page);
  assert.deepEqual(errors, []);
  console.log(
    "Passed timed run, all monsters, score skip and district returns",
  );
} finally {
  await browser.close();
}
await testSQLite();
console.log("Passed SQLite persistence, validation and duplicate checks");
