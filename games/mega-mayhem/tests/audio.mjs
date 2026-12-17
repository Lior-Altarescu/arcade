import { build } from "esbuild";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const { outputFiles } = await build({
  entryPoints: ["src/audio.ts"],
  format: "iife",
  globalName: "sfx",
  bundle: true,
  write: false,
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: outputFiles[0].text });
  const levels = await page.evaluate(async () => {
    // Render through the real Web Audio graph without using the speakers.
    const rate = 44100;
    const scenes = [
      ["punch", "wood"],
      ["uppercut", "glass"],
      ["slam", "brick", "blast"],
      ["rip", "collapse"],
      ["fire", "blast"],
      ["charge"],
      ["pickup"],
      [
        "blast",
        "blast",
        "blast",
        "glass",
        "metal",
        "brick",
        "collapse",
        "slam",
        "taxi",
        "mech",
        "fire",
      ],
      ["finish"],
      ["blast"],
    ];
    const ac = new OfflineAudioContext(1, rate * scenes.length * 2, rate);
    window.AudioContext = class {
      constructor() {
        return ac;
      }
    };
    sfx.unlockSound();
    function play(i) {
      if (i === scenes.length - 1) sfx.toggleMute();
      for (const cue of scenes[i]) sfx.sound(cue);
    }
    play(0);
    const pauses = scenes.slice(1).map((_, i) =>
      ac.suspend((i + 1) * 2).then(() => {
        play(i + 1);
        return ac.resume();
      }),
    );
    const rendered = await ac.startRendering();
    await Promise.all(pauses);
    const data = rendered.getChannelData(0);
    return scenes.map((scene, i) => {
      const part = data.subarray(i * 2 * rate, (i + 1) * 2 * rate);
      return {
        scene: scene[0],
        peak: part.reduce((v, n) => Math.max(v, Math.abs(n)), 0),
      };
    });
  });
  assert.equal(levels.pop().peak, 0, "muted blast must be silent");
  for (const { scene, peak } of levels)
    assert(peak > 0.01 && peak < 1, scene + " peak " + peak);
  console.log(
    "Audio checks passed",
    levels.map((x) => x.peak.toFixed(3)),
  );
} finally {
  await browser.close();
}
