import type { Building } from "./model";
import { zoneAt, world, span, images, ruins } from "./state";
import { clamp, GROUND, VIEW_WIDTH } from "./geometry";
import { ctx, rect, glow, label } from "./canvas";
import { fireSprite } from "./effects";
export const wipe = document.createElement("canvas");
wipe.width = 1440;
wipe.height = 810;
export const wc = wipe.getContext("2d")!;
// The district art includes a street. Cut at the back of each sidewalk
// (above the fence in the suburbs and above the railing in the sky district).
// These positions use the game's 810px viewport, including the harbor crop.
const streetTop = [622, 685, 690, 695, 685, 716, 686, 709];
const plateWidth = 1808;
wc.imageSmoothingEnabled = false;

function paintDistrict(
  g: CanvasRenderingContext2D,
  district: number,
  camera: number,
  lift: number,
) {
  const plate = images.plates[district];
  const height = district === 6 ? 943 : 810;
  const top = streetTop[district];
  const sourceY = (plate.height * top) / height;
  const localX = camera - district * span;
  const parallax = clamp((localX + VIEW_WIDTH / 2 + 830) / 5660, 0, 1);
  // Fill the space exposed during a climb with the upper artwork only.
  const horizon = Math.min(top + lift, wipe.height);
  g.drawImage(
    plate,
    0,
    0,
    plate.width,
    sourceY,
    -Math.round(parallax * (plateWidth - VIEW_WIDTH)),
    0,
    plateWidth,
    horizon,
  );
  if (horizon >= wipe.height) return;

  // Mirror alternate strips so every tile meets an identical edge. Use the
  // same rounded camera as the buildings, even while entering from the left.
  for (
    let tile = Math.floor(localX / plateWidth);
    tile * plateWidth - localX < VIEW_WIDTH;
    tile++
  ) {
    const x = tile * plateWidth - localX;
    const flipped = tile % 2 !== 0;
    g.save();
    g.translate(x + (flipped ? plateWidth : 0), horizon);
    if (flipped) g.scale(-1, 1);
    g.drawImage(
      plate,
      0,
      sourceY,
      plate.width,
      plate.height - sourceY,
      0,
      0,
      plateWidth,
      height - top,
    );
    g.restore();
  }
}

export function backdrop() {
  const camera = Math.round(world.cam);
  const lift = Math.round(world.lift);
  const center = camera + VIEW_WIDTH / 2;
  const edge = Math.round(center / span);
  const split = edge * span - camera;
  const fade = 245;
  if (
    edge <= 0 ||
    edge >= streetTop.length ||
    split < -fade ||
    split > VIEW_WIDTH + fade
  ) {
    paintDistrict(ctx, zoneAt(center), camera, lift);
    return;
  }
  paintDistrict(ctx, edge - 1, camera, lift);
  wc.globalCompositeOperation = "source-over";
  paintDistrict(wc, edge, camera, lift);
  wc.globalCompositeOperation = "destination-in";
  const g = wc.createLinearGradient(split - fade, 0, split + fade, 0);
  g.addColorStop(0, "transparent");
  g.addColorStop(1, "#fff");
  wc.fillStyle = g;
  wc.fillRect(0, 0, wipe.width, wipe.height);
  ctx.drawImage(wipe, 0, 0);
}
export function ambience() {
  let d = zoneAt(world.cam + 720);
  let strength = clamp(
    Math.min(world.cam + 720 - d * span, (d + 1) * span - world.cam - 720) /
      650,
    0,
    1,
  );
  ctx.save();
  ctx.globalAlpha = strength;
  if (d === 3) {
    for (let j = 0; j < 135; j++)
      rect(
        (j * 137 + world.time * 60) % 1440,
        (j * 79 + world.time * 646) % 810,
        1,
        14,
        "#bdcfff66",
      );
  }
  if ([2, 5, 7].includes(d))
    for (let j = 0; j < 44; j++) {
      let x = (j * 187 + world.time * 17) % 1440,
        y = 718 - ((world.time * (d === 5 ? 87 : 26) + j * 47) % 500);
      glow(
        x,
        y,
        6 + Math.sin(world.time * 4 + j) * 4,
        d === 2 ? "#eaff60" : d === 5 ? "#ff802b" : "#32fff2",
      );
    }
  ctx.restore();
}
export function wreck(b: Building) {
  let id = [0, 1, 0, 1, 2, 3, 4, 5][b.z],
    img = ruins[id],
    w = b.w + 16,
    h = (w * img.height) / img.width;
  ctx.save();
  ctx.translate(b.x + b.w / 2, GROUND);
  if (b.j % 2) ctx.scale(-1, 1);
  ctx.drawImage(img, -w / 2, -h, w, h);
  let age = world.time - b.broken;
  for (let i = 0; i < 3; i++) {
    let x = w * (i - 1) * 0.285,
      y = -h * (0.2 + 0.08 * Math.cos(b.x + i)),
      v = (age * 0.46 + i * 0.33) % 1;
    glow(
      x,
      y,
      22 + 6 * Math.sin(world.time * 7 + i),
      id === 5 ? "#bf48ff" : "#ff5b00",
    );
    if (age < 9) fireSprite(x, y, 36 + i * 7, i);
    if (age < 20) {
      glow(x + v * 24, y - v * 120, 14 + v * 36, "#49405e8c");
      rect(x + Math.sin(world.time * 3 + i) * 6, y - 62 * v, 3, 4, "#ffb344");
    }
  }
  ctx.restore();
}
export function building(b: Building) {
  let { x, w, n, style: t } = b;
  if (x > world.cam + 1460 || x + w < world.cam - 30) return;
  if (b.dead) {
    wreck(b);
    return;
  }
  ctx.save();
  ctx.translate(x, GROUND);
  if (b.fall) ctx.transform(1, 0, -b.lean * b.fall * 0.14, 1, 0, 0);
  let a = images.atlas.width / 2,
    h = images.atlas.height / 2;
  for (let i = 0; i < n; i++) {
    let drop = Math.max(0, b.fall - i * 0.019);
    let y = -(i + 1) * 58 + Math.floor(drop * drop * 510);
    if (y >= 0) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-10, -1200, w + 20, 1200);
    ctx.clip();

    let sy = i === 0 ? 0.72 : i === n - 1 ? 0 : 0.09 + ((i - 1) % 3) * 0.158;
    // Expose shadowed interiors and bent steel behind holes in the wall.
    for (let j = 0; j < 4; j++)
      if (!b.tiles[i * 4 + j]) {
        let u = (j * w) / 4,
          sw = w / 4;
        rect(u, y, sw, 58, "#171021");
        rect(u + 3, y + 6, sw - 6, 44, b.z === 4 ? "#1c2947" : "#422238");
        rect(u + 9, y + 12, sw * 0.33, 35, "#140f21");
        for (let k = 0; k < 4; k++)
          rect(
            u + sw * 0.58,
            y + 15 + k * 8,
            sw * 0.28,
            4,
            k % 2 ? "#915044" : "#cf7143",
          );
        rect(u, y + 48, sw, 4, "#854638");
      }
    for (let j = 0; j < 4; j++)
      if (!b.tiles[i * 4 + j]) {
        let u = (j * w) / 4,
          sw = w / 4,
          v = (i * 5 + j * 3 + b.j) % 7;
        ctx.beginPath();
        ctx.rect(-5, y - 1, w + 10, 60);
        ctx.moveTo(u, y + 10);
        ctx.lineTo(u + sw * 0.25, y + v);
        ctx.lineTo(u + sw * 0.46, y + 8);
        ctx.lineTo(u + sw * 0.65, y);
        ctx.lineTo(u + sw - 2, y + 5);
        ctx.lineTo(u + sw - 8, y + 18);
        ctx.lineTo(u + sw, y + 30);
        ctx.lineTo(u + sw - 4, y + 56);
        ctx.lineTo(u + sw * 0.7, y + 49 - v);
        ctx.lineTo(u + sw * 0.4, y + 58);
        ctx.lineTo(u + 6, y + 48);
        ctx.lineTo(u, y + 19);
        ctx.lineTo(u + 9, y + 15);
        ctx.closePath();
        ctx.clip("evenodd");
      }

    if (b.skin >= 0) {
      let img = images.blocks[b.skin];
      ctx.drawImage(
        img,
        0,
        ((n - i - 1) * img.height) / n,
        img.width,
        img.height / n,
        0,
        y,
        w,
        58,
      );
    } else
      ctx.drawImage(
        images.atlas,
        (t % 2) * a + (t === 2 ? 3 : 0),
        Math.floor(t / 2) * h + h * sy,
        a - 5,
        h * (i === 0 ? 0.279 : i === n - 1 ? 0.24 : 0.158),
        0,
        y,
        w,
        58,
      );
    if (b.z === 4) {
      let light = ["#39d9ff", "#ffc44b", "#ff66a8"][b.j % 3];
      rect(0, y, w, 58, ["#197ee338", "#813bab26", "#108fb435"][b.j % 3]);
      for (let k = 0; k <= 4; k++) {
        rect((k * (w - 4)) / 4, y, 5, 58, "#112145");
        rect((k * (w - 4)) / 4, y, 2, 58, light);
      }
    }
    ctx.restore();
    for (let j = 0; j < 4; j++)
      if (!b.tiles[i * 4 + j]) {
        let u = (j * w) / 4,
          sw = w / 4,
          v = (i * 5 + j * 3 + b.j) % 7;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, -1200, w, 1200);
        ctx.clip();
        ctx.strokeStyle = "#1d1329";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(u + sw - 4, y + 17);
        ctx.lineTo(u + sw + 11, y + 9);
        ctx.lineTo(u + sw + 8, y + 2);
        ctx.lineTo(u + sw + 22, y - 7);
        ctx.stroke();
        rect(u, y + 52, sw, 6, "#221629");
        for (let l = 0; l < 11; l++)
          rect(
            u + (l * sw) / 11,
            y + 48 - ((l * 7 + v) % 10),
            7,
            6 + ((l + v) % 6),
            pickColor(l),
          );
        for (let k = 0; k < 3; k++) {
          let q = u + 11 + k * 17;
          rect(q, y + 4, 2, 7 + ((k * 7 + v) % 16), "#181224");
          rect(q + 2, y + 4, 1, 7 + ((k * 7 + v) % 16), "#bd806b");
        }
        ctx.translate(u + sw * 0.45, y + 30);
        ctx.rotate(v % 2 ? 0.48 : -0.55);
        rect(-sw * 0.5, -4, sw, 7, b.z === 0 ? "#ae7044" : "#342842");
        rect(-sw * 0.5, -4, sw, 2, b.z === 0 ? "#ffbe83" : "#999abe");
        ctx.restore();
        if (v % 3 === 0 && y < -45) fireSprite(u + 27, y + 49, 54, v);
      }
  }
  ctx.restore();
  if (b.damage && !b.fall && world.time - b.last < 3) {
    let top = Math.max(GROUND - n * 58 - 30, 105 - world.lift);
    rect(x + w / 2 - 62, top - 8, 124, 13, "#0a0e26");
    for (let k = 0; k < b.limit; k++)
      rect(
        x + w / 2 - 60 + (k * 120) / b.limit,
        top - 6,
        120 / b.limit - 1,
        9,
        k < b.limit - b.damage ? "#ffb234" : "#473744",
      );
  }
  if (b.z === 4 && !b.fall) {
    let roof = GROUND - n * 58,
      lit = ["#39d9ff", "#ffc44b", "#ff66a8"][b.j % 3];
    rect(x - 3, roof - 9, w + 6, 10, "#162745");
    rect(x - 3, roof - 9, w + 6, 3, lit);
    for (let j = 0; j < 4; j++) {
      let u = x + 25 + j * 79;
      rect(u, roof - 24, 4, 15, "#182f59");
      glow(u, roof - 24, 10, "#ff2055");
    }
    if (b.j % 2) {
      for (let j = 0; j < 4; j++) {
        let u = x + 45 + j * 22;
        rect(u, roof - 27 - j * 19, w - 90 - j * 44, 19, "#133059");
        rect(u, roof - 27 - j * 19, w - 90 - j * 44, 3, lit);
      }
      rect(x + w / 2, roof - 144, 4, 61, lit);
      glow(x + w / 2, roof - 144, 14, "#ff1745");
    } else {
      rect(x + 78, roof - 41, 150, 32, "#193063");
      rect(x + 84, roof - 37, 138, 24, "#24d7e8");
      label("H", x + 153, roof - 17, 22, "#ffffff");
    }
  }

  if (n === 1 && !b.fall) {
    let sign = ["PIZZA", "ARCADE", "BOWL", "DINER"][t],
      col = ["#ff275a", "#ffc843", "#ff318b", "#17eaff"][t];
    rect(x + 32, GROUND - n * 58 - 34, w - 64, 36, "#160e2d");
    rect(x + 32, GROUND - n * 58 - 34, w - 64, 3, col);
    ctx.shadowColor = col;
    ctx.shadowBlur = 12;
    label(sign, x + w / 2, GROUND - n * 58 - 5, 29, "#fff5da", "center", 0);
    ctx.shadowBlur = 0;
  }
}
export function pickColor(i: number) {
  return ["#564259", "#211e34", "#967078", "#3b344c"][i % 4];
}
