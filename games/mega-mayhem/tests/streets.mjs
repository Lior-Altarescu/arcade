import { build } from "esbuild";
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import assert from "node:assert/strict";

const { outputFiles } = await build({
  stdin: {
    contents: `
    export { backdrop } from "./src/scenery";
    export { images, world, span } from "./src/state";
    export { ctx } from "./src/canvas";
  `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  globalName: "scene",
  define: { __STATIC_BUILD__: "true" },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 810 },
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const html = (await readFile("index.html", "utf8"))
    .replace(/<script.*<\/script>/, "")
    .replace(/<link.*\/>/, "");
  await page.route("http://localhost/**", (route) => {
    const file = new URL(route.request().url()).pathname.slice(1);
    return file
      ? route.fulfill({ path: resolve("assets", file) })
      : route.fulfill({ contentType: "text/html", body: html });
  });
  await page.goto("http://localhost/");
  await page.addScriptTag({ content: outputFiles[0].text });
  const { districts } = JSON.parse(await readFile("assets.json", "utf8"));
  await page.evaluate(async (files) => {
    scene.ctx.imageSmoothingEnabled = false;
    scene.images.plates = await Promise.all(
      files.map(async (f) => {
        const img = new Image();
        img.src = f;
        await img.decode();
        return img;
      }),
    );
  }, districts);
  // Compare the same world-space pavement pixels before and after scrolling.
  // Cover mirrored tile joins, district fades and vertical rooftop movement.
  for (let i = 0; i < districts.length; i++) {
    const result = await page.evaluate((index) => {
      const { world, ctx, span, backdrop } = scene;
      function capture(cam, lift, x, y) {
        world.cam = cam;
        world.lift = lift;
        ctx.clearRect(0, 0, 1440, 810);
        backdrop();
        return new Uint32Array(ctx.getImageData(x, y, 1240, 55).data.buffer);
      }
      const errors = [];
      for (const offset of index ? [-790, 1024] : [0, 1024]) {
        const cam = index * span + offset;
        const before = capture(cam + 0.25, 0, 132, 724);
        const after = capture(cam + 99.75, 21.8, 32, 746);
        const mismatch = before.reduce(
          (count, pixel, j) =>
            count + Number(pixel !== after[j] || pixel >>> 24 !== 255),
          0,
        );
        if (mismatch) errors.push({ offset, mismatch });
      }
      const background = capture(index * span + 1024, 0, 132, 420);
      const moved = capture(index * span + 1124, 0, 32, 420);
      if (background.every((p, j) => p === moved[j]))
        errors.push("skyline locked to street");
      const high = capture(index * span + 1024, 300, 32, 724);
      const low = capture(index * span + 1024, 0, 32, 724);
      if (high.every((p, j) => p === low[j]))
        errors.push("road stayed in the sky");
      return errors;
    }, i);
    assert.deepEqual(result, [], districts[i] + JSON.stringify(result));
  }
  assert.deepEqual(errors, []);
  console.log("Street motion passed in all districts and transitions");
} finally {
  await browser.close();
}
