import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const page = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(15000);
  let errors = [];
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e);
  });
  await page.goto(
    process.env.LIVE || pathToFileURL("dist/Mayhem-City.html").href,
  );
  const take = async (name) => {
    await page.waitForTimeout(250);
    if (process.env.SHOTS)
      await page.screenshot({
        path: process.env.SHOTS + "/" + name + ".jpg",
        quality: 86,
      });
  };
  await page.waitForSelector("#play:enabled");
  await take("home");
  await page.tap("#play");
  await take("roster");
  const choose = async (i) => {
    await page.waitForSelector("body[data-screen=roster]");
    if (await page.isVisible("#picker"))
      await page.locator("#picker button").nth(i).tap();
    else {
      const box = await page.locator("body > canvas").boundingBox();
      await page.touchscreen.tap(
        box.x + (box.width * (290 + i * 430)) / 1440,
        box.y + box.height / 2,
      );
    }
    await page.waitForSelector("#actions button:visible");
  };
  await choose(0);
  await take("up");
  const client = await page.context().newCDPSession(page);
  const send = async (type, keys) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: await Promise.all(
        keys.map(async (key, id) => {
          const box = await page
            .locator('[data-key="' + key + '"]')
            .boundingBox();
          return { x: box.x + box.width / 2, y: box.y + box.height / 2, id };
        }),
      ),
    });
  await send("touchStart", ["d"]);
  await send("touchStart", ["d", " "]);
  await page.waitForTimeout(220);
  assert.equal(await page.locator("button.held").count(), 2);
  await send("touchEnd", []);
  await page.waitForTimeout(120);
  assert.equal(await page.locator("button.held").count(), 0);
  await send("touchStart", ["a"]);
  await send("touchMove", ["w"]);
  assert.equal(await page.locator("#pad .held").getAttribute("data-key"), "w");
  await send("touchCancel", []);
  assert.equal(await page.locator("button.held").count(), 0);
  await page.tap("#smash");
  await page.tap("#special");
  await take("power");
  await page.tap("#pauseButton");
  await page.waitForSelector(".paused");
  await take("paused");
  await page.tap("#pauseButton");
  await page.setViewportSize({ width: 844, height: 390 });
  await take("wide");
  await page.tap("#rosterButton");
  await take("rosterwide");
  await choose(1);
  await page.waitForSelector('#jump:text("FLAP")');
  await page.tap("#jump");
  await take("dragon");
  await page.tap("#grab");
  await page.tap("#rosterButton");
  await choose(2);
  await page.tap("#special");
  await take("havoc");
  await page.setViewportSize({ width: 320, height: 568 });
  await take("small");
  await page.reload();
  await page.waitForSelector("#free:enabled");
  await take("smallhome");
  await page.setViewportSize({ width: 667, height: 320 });
  await take("widehome");
  await page.tap("#free");
  await choose(0);
  await take("smallwide");
  assert.equal(errors.length, 0);
  console.log("Mobile checks passed");
} finally {
  await b.close();
}
