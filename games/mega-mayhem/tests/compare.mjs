import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { resolve } from "node:path";
export async function open(browser, filename) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(e.message.slice(0, 140)));
  await page.addInitScript(() => {
    let seed = 217;
    Math.random = () =>
      ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    window.requestAnimationFrame = (cb) => {
      window.nextFrame = cb;
      return 1;
    };
    performance.now = () => 1000;
  });
  await page.goto(pathToFileURL(resolve(filename)).href);
  await page.waitForFunction(
    "!!window.nextFrame",
    {},
    { polling: 100, timeout: 15000 },
  );
  return page;
}
export async function sample(page) {
  return await page.evaluate(() => {
    let t = 1000;
    let key = (k, down = true) =>
      window.dispatchEvent(
        new KeyboardEvent(down ? "keydown" : "keyup", { key: k }),
      );
    let tick = (n) => {
      for (let i = 0; i < n; i++) nextFrame((t += 1000 / 30));
    };
    let hashes = [];
    function sample() {
      tick(1);
      let c = document.querySelector("canvas").getContext("2d");
      let data = new Uint32Array(c.getImageData(0, 0, 1440, 810).data.buffer);
      let hash = 2166136261;
      for (let v of data) hash = Math.imul(hash ^ v, 16777619);
      hashes.push(hash);
    }
    sample();
    key("Enter");
    key("Enter", false);
    sample();
    key("1");
    key("1", false);
    key("m");
    sample();
    key("d");
    tick(9);
    key("j");
    tick(7);
    sample();
    key("j", false);
    key(" ");
    tick(11);
    sample();
    key(" ", false);
    key("j");
    tick(18);
    sample();
    key("j", false);
    tick(15);
    sample();
    key("q");
    tick(10);
    sample();
    key("q", false);
    key("k");
    tick(24);
    sample();
    key("k", false);
    for (let i of ["2", "3"]) {
      key("c");
      key("c", false);
      key(i);
      key(i, false);
      key("d");
      key(" ");
      tick(9);
      sample();
      key(" ", false);
      key("q");
      tick(20);
      sample();
      key("q", false);
      tick(38);
      sample();
    }
    key("d", false);
    key("p");
    sample();
    key("p", false);
    key("p");
    tick(10);
    sample();
    nextFrame((t += 301000));
    return {
      hashes,
      points: document.getElementById("finalPoints").textContent,
      open: document.querySelector("dialog").open,
    };
  });
}
if (process.argv[1] === resolve("tests/compare.mjs")) {
  let browser = await chromium.launch({ channel: "chrome" });
  try {
    let old = await open(browser, process.argv[2]),
      ref = await sample(old);
    await old.close();
    let page = await open(browser, "dist/Mayhem-City.html"),
      actual = await sample(page);
    console.log(ref, actual);
    assert.deepEqual(actual, ref);
  } finally {
    await browser.close();
  }
}
