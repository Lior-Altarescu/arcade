import { sound } from "./audio";
import type { Boss } from "./model";
import { cutBeast } from "./sprites";
import {
  bossFrames,
  locomotion,
  span,
  zoneAt,
  player,
  totals,
  game,
  bursts,
  motion,
} from "./state";
import { GROUND, clamp } from "./geometry";
import { ctx, glow, rect, label } from "./canvas";
import { scatter, pop, explode } from "./effects";
import { mayhem } from "./enemies";
import { tryDrop } from "./pickups";
import { say } from "./hud";
export function loadBosses(sheets: HTMLImageElement[]) {
  const bounds = [
    [
      [0, 340, 701, 1086],
      [0, 346, 679, 1086],
      [0, 332, 675, 1086],
      [0, 322, 660, 1086],
    ],
    [
      [0, 319, 692, 1086],
      [0, 336, 681, 1086],
      [0, 307, 650, 1086],
      [0, 305, 640, 1086],
    ],
  ];
  const rows = [
    [0, 340, 684, 1046, 1448],
    [0, 357, 705, 1038, 1448],
  ];
  sheets.forEach((im, i) => {
    for (let j = 0; j < 4; j++) {
      let row = [],
        xs = bounds[i][j],
        ys = rows[i];
      for (let k = 0; k < 3; k++) {
        let frame = document.createElement("canvas");
        frame.width = xs[k + 1] - xs[k];
        frame.height = ys[j + 1] - ys[j];
        frame.getContext("2d")!.drawImage(im, -xs[k], -ys[j], 1086, 1448);
        let a = cutBeast(frame, 0, 1, true),
          out = document.createElement("canvas");
        out.width = a.width;
        out.height = Math.round((a.height * frame.height) / frame.width);
        out.getContext("2d")!.drawImage(a, 0, 0, out.width, out.height);
        row.push(out);
      }
      bossFrames.push(row);
    }
  });
}
// Lock each drawing to its chest (gargoyle) or contact line (crawler).
export function loadMovement(bat: HTMLImageElement, alien: HTMLImageElement) {
  for (let [id, sheet] of [
    [3, bat],
    [7, alien],
  ] as const) {
    let frames = (locomotion[id] = new Array<HTMLCanvasElement>());
    for (let i = 0; i < 9; i++) {
      let col = i % 3,
        row = Math.floor(i / 3),
        a = document.createElement("canvas");
      a.width = a.height = 418;
      let g = a.getContext("2d")!;
      g.drawImage(sheet, -col * 418, -row * 418, 1254, 1254);
      let image = g.getImageData(0, 0, 418, 418),
        data = image.data;
      for (let n = 0; n < data.length; n += 4) {
        let x = (n / 4) % 418;
        let spill = Math.min(data[n], data[n + 2]) - data[n + 1];
        if (spill > 157 || (id === 3 && i === 1 && x > 390)) {
          data[n + 3] = 0;
          continue;
        }
        if (spill > 82 && data[n] > data[n + 2] * 0.82) {
          data[n + 3] = Math.round((255 * (157 - spill)) / 75);
          data[n] -= 55;
        }
      }
      g.putImageData(image, 0, 0);
      frames.push(a);
    }
  }
}
export function movingBoss(b: Boss) {
  let bat = b.z === 3,
    cycle = b.beat || 0;
  let idx = bat
    ? [0, 1, 2, 3, 4, 5, 3, 2, 1][Math.floor(cycle * 9) % 9]
    : Math.floor(b.pace * 1.12) % 6;
  if (b.wind) idx = b.wind < 0.38 ? 6 : idx;
  else if (b.hit) idx = b.hit > 0.15 ? 7 : 8;
  let a = locomotion[b.z][idx],
    k = bat ? 0.69 : 0.71;
  let x = bat
    ? [223, 223, 228, 210, 211, 207, 211, 182, 178][idx]
    : [186, 184, 182, 186, 186, 185, 193, 156, 190][idx];
  let y = bat
    ? [247, 247, 247, 188, 188, 188, 210, 200, 200][idx]
    : [316, 316, 316, 307, 307, 307, 320, 320, 320][idx];
  let surge = b.hit ? Math.sin((Math.PI * b.hit) / 0.31) : 0;
  let offset = bat ? -87 : 0;
  ctx.translate(48 * surge - 10 * Number(b.wind > 0), offset);
  ctx.drawImage(a, -x * k, -y * k, 418 * k, 418 * k);
}
export const bosses: Boss[] = [
  "JUNKYARD DUKE",
  "GRIDLOCK",
  "OLD IRONWOOD",
  "NIGHT SPIRE",
  "ATLAS PRIME",
  "WRECKING CREW",
  "RED TIDE",
  "VOID EYE",
].map((name, z) => {
  let hp = 6 + z;
  return {
    name,
    z,
    x: z * span + 2150,
    y: GROUND,
    hp,
    max: hp,
    dir: -1,
    cool: 0.8,
    wind: 0,
    hit: 0,
    flash: 0,
    h: [190, 218, 234, 203, 258, 226, 184, 170][z],
    power: 9 + z * 2,
    range: [228, 270, 295, 246, 278, 288, 260, 305][z],
    pace: 0,
  };
});
export function activeBoss() {
  let b = bosses[zoneAt(player.x)];
  return b.hp > 0 && Math.abs(b.x - player.x) < 850 ? b : null;
}
export function hitBoss(b: Boss, n: number) {
  if (!b || b.hp <= 0) return;
  b.hp = Math.max(0, b.hp - n);
  b.flash = 0.14;
  scatter(b.x, b.y - b.h * 0.52, 8, ["#ffe472", "#ff814d", "#fff5ce"]);
  pop(b.x, b.y - b.h - 20, "-" + n, "#ffc769");
  if (b.hp) return;
  totals.bosses++;
  game.score += 3000;
  mayhem(4);
  for (let i = -1; i <= 1; i++) explode(b.x + i * 73, b.y - 102 + i * 35, 1.15);
  bursts.push({
    x: b.x,
    y: b.y - 92,
    t: 0,
    color: "#ff9138",
    radius: 190,
    kind: "mech",
  });
  tryDrop(b.x, b.y, 0.5);
  sound("victory");
  say(b.name + " DOWN  +3,000");
}
export function bossStep(dt: number) {
  let b = activeBoss();
  if (!b) return;
  let dx = player.x - b.x,
    d = Math.abs(dx);
  if (b.z === 3) {
    b.beat = ((b.beat || 0) + dt * (b.wind ? 1.86 : 1.45)) % 1;
    let target =
      Math.min(GROUND - 63, player.y - 52) +
      Math.sin(b.beat * 2 * Math.PI + 1.1) * 13;
    b.vy =
      (b.vy || 0) +
      clamp(95 * (target - b.y) - 12 * (b.vy || 0), -2800, 2800) * dt;
    b.y = clamp(b.y + clamp(b.vy, -325, 325) * dt, -420, GROUND - 38);
  } else if (b.z === 7) b.y = GROUND;
  b.flash = Math.max(0, b.flash - dt);
  b.hit = Math.max(0, b.hit - dt);
  b.cool -= dt;
  if (b.wind > 0) {
    b.wind = Math.max(0, b.wind - dt);
    if (b.wind === 0) {
      b.hit = 0.31;
      b.cool = 1.32;
      let x = b.x + b.dir * b.range * 0.62;
      explode(x, b.y - b.h * 0.47, 0.53);
      if (
        dx * b.dir >= -36 &&
        d < b.range &&
        Math.abs(player.y - b.y) < 180 &&
        player.hurt <= 0
      ) {
        player.hp = Math.max(0, player.hp - b.power);
        player.hurt = 1;
        motion.flinch = 0.24;
        sound("heavyHurt");
        pop(player.x, player.y - 205, "-" + b.power + " HP", "#ff6766");
      }
    }
    return;
  }
  if (b.hit) return;
  b.dir = dx >= 0 ? 1 : -1;

  if (d > b.range * 0.62) {
    b.x = clamp(
      b.x + b.dir * dt * [122, 163, 86, 142, 108, 102, 151, 183][b.z],
      b.z * span + 120,
      (b.z + 1) * span - 120,
    );
    b.pace += dt * 9;
  }
  if (d < b.range - 12 && Math.abs(player.y - b.y) < 178 && b.cool <= 0) {
    b.wind = 0.82 - b.z * 0.035;
    sound("warning");
  }
}
export function drawBoss() {
  let b = activeBoss();
  if (!b) return;
  let pose = b.wind ? 1 : b.hit ? 2 : 0,
    a = bossFrames[b.z][pose],
    h = b.h * (pose === 2 ? 0.88 : pose === 1 ? 0.94 : 1);
  let w = (h * a.width) / a.height;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(b.dir, 1);
  let altitude = GROUND - b.y;
  ctx.save();
  ctx.globalAlpha = clamp(1 - altitude / 600, 0, 1);
  ctx.fillStyle = "#1109219a";
  ctx.beginPath();
  ctx.ellipse(0, altitude - 2, 95, 10, 0, 0, 7);
  ctx.fill();
  ctx.restore();
  if (b.wind) {
    glow(64, -h * 0.57, 120, "#ff462588");
  }
  if (!locomotion[b.z])
    ctx.translate(pose === 2 ? 49 : 0, -Math.abs(Math.sin(b.pace)) * 6);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (b.flash > 0) ctx.filter = "brightness(1.75)";
  if (locomotion[b.z]) movingBoss(b);
  else ctx.drawImage(a, -w / 2, -h, w, h);
  ctx.restore();
}
export function bossWarning() {
  let b = activeBoss();
  if (!b || !b.wind) return;
  let u = 1 - b.wind / (0.82 - b.z * 0.035);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(b.dir, 1);
  rect(-36, -5, b.range + 36, 10, "#300b26");
  rect(-34, -3, b.range + 32, 6, "#dc293e");
  rect(-34, -3, (b.range + 32) * u, 6, "#ffdf67");
  for (let x = 14; x < b.range - 8; x += 24) {
    ctx.fillStyle = "#ff473e";
    ctx.beginPath();
    ctx.moveTo(x, -10);
    ctx.lineTo(x + 7, -19);
    ctx.lineTo(x + 14, -10);
    ctx.fill();
  }
  ctx.translate(0, -b.h - (b.z === 3 ? 85 : b.z === 7 ? 66 : 24));
  ctx.rotate(Math.PI / 4);
  rect(-19, -19, 38, 38, "#1b102a");
  rect(-16, -16, 32, 32, "#ffcf47");
  rect(-13, -13, 26, 26, "#d92937");
  ctx.rotate(-Math.PI / 4);
  label("!", 0, 10, 29, "white", "center", 2);
  ctx.restore();
}
export function bossBar() {
  let b = activeBoss();
  if (!b) return;
  let y = 176;
  rect(530, y, 380, 54, "#0b0c22e8");
  label("BOSS   " + b.name, 720, y + 23, 19, "#ffdb83");
  for (let i = 0; i < b.max; i++)
    rect(
      541 + (i * 358) / b.max,
      y + 32,
      358 / b.max - 3,
      12,
      i < b.hp ? "#ff4959" : "#50293e",
    );
}
