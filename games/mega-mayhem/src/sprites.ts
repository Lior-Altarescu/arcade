import type { Actor, Sprite } from "./model";
import { art, world, player, images, foliage } from "./state";
import { ctx, rect, glow } from "./canvas";
import { prop, detail, streetProps } from "./props";
export function slice(im: HTMLImageElement | HTMLCanvasElement, index: number) {
  let a = document.createElement("canvas");
  a.width = a.height = 512;
  let g = a.getContext("2d")!;
  g.drawImage(
    im,
    (index % 3) * 512,
    index < 3 ? 0 : 512,
    512,
    512,
    0,
    0,
    512,
    512,
  );
  let data = g.getImageData(0, 0, 512, 512),
    d = data.data,
    l = 512,
    r = 0,
    u = 512,
    b = 0;
  for (let i = 0; i < d.length; i += 4) {
    let diff = d[i + 1] - Math.max(d[i], d[i + 2]);
    if (diff > 48) {
      d[i + 3] = 0;
      continue;
    }
    if (diff > 0) d[i + 1] -= diff;
    let x = (i / 4) % 512,
      y = Math.floor(i / 2048);
    l = Math.min(l, x);
    r = Math.max(r, x);
    u = Math.min(u, y);
    b = Math.max(b, y);
  }
  g.putImageData(data, 0, 0);
  let out = document.createElement("canvas");
  out.width = r - l + 1;
  out.height = b - u + 1;
  out.getContext("2d")!.drawImage(a, -l, -u);
  return out;
}
export function prepare(
  fleet: HTMLImageElement,
  runners: HTMLImageElement,
  foes: HTMLImageElement,
) {
  for (let [i, t] of ["taxi", "bus", "police", "army", "heli"].entries())
    art[t] = [slice(fleet, i)];
  art.person = Array.from({ length: 6 }, (_, i) => slice(runners, i));
  art.mech = [0, 1, 2].map((i) => slice(foes, i));
  art.ufo = [3, 4, 5].map((i) => slice(foes, i));
}
export function frameFor(o: Actor) {
  let t = o.type,
    frames = art[t],
    i = [0, 1, 2, 1][
      Math.floor(world.time * (t === "person" ? 10 : 6) + (o.phase || 0)) % 4
    ];
  return frames.length === 1
    ? frames[0]
    : frames[(o.type === "person" && o.variant ? 3 : 0) + i];
}
export function sizeOf(t: string, a: Sprite) {
  let h = { person: 53, mech: 186, ufo: 120 }[t] ?? 53,
    w = { bus: 161, taxi: 108, police: 122, army: 154, heli: 181 }[t];
  return w ? [w, (w * a.height) / a.width] : [(h * a.width) / a.height, h];
}
export function actor(o: Actor) {
  let t = o.type,
    a = frameFor(o),
    [w, h] = sizeOf(t, a),
    s = world.time + (o.phase || 0),
    moving = o !== player.carry && !o.thrown;
  ctx.scale((o.retreat || (o.tier ? player.x - o.x : o.v)) < 0 ? -1 : 1, 1);
  if (moving) {
    if (t === "ufo" || t === "heli") {
      ctx.translate(0, Math.sin(s * 4) * 7);
      ctx.rotate(Math.sin(s * 3) * 0.052);
    } else {
      rect(-w * 0.44, -4, w * 0.88, 6, "#05042099");
      ctx.translate(
        0,
        -Math.abs(Math.sin(s * (t === "person" ? 15 : 8))) *
          (t === "mech" ? 4 : t === "person" ? 3 : 1),
      );
    }
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "medium";
  ctx.drawImage(a, -w / 2, -h, w, h);
  ctx.imageSmoothingEnabled = false;
  if (t === "police") {
    let f = Math.sin(s * 24) > 0;
    glow(f ? -9 : 2, -h + 4, 36, f ? "#175eff" : "#ff174e");
    glow(0, -h + 4, 10, "#fffaff");
  } else if (t === "heli") {
    let length = 72 * Math.abs(Math.sin(s * 35));
    rect(17 - length, -h + 5, length * 2, 3, "#e6dff8");
    glow(64, -17, 18, "#f7feff");
  } else if (t === "ufo") {
    glow(w * 0.2, -h * 0.55, 30 + 16 * Math.sin(s * 7), "#00eaff");
  } else if (t === "mech") {
    glow(27, -h * 0.79, 19, "#ff003b");
  } else if (t === "army") {
    for (let k = -3; k <= 3; k++)
      rect(k * 15 + Math.sin(s * 21) * 3 - 12, -9, 3, 3, "#efbd75");
  } else if (t !== "person") {
    glow(w * 0.435, -h * 0.36, 16, "#fff1a5");
    if (moving && o.v)
      for (let k of [-1, 1]) {
        ctx.save();
        ctx.translate((k * 0.265 - 0.005) * w, -w * 0.078);
        ctx.rotate(s * 11);
        rect(-w * 0.042, -1, w * 0.084, 2, "#e7eeff99");
        ctx.restore();
      }
  }
}
export function thing(o: Actor) {
  if (o.x < world.cam - 130 || o.x > world.cam + 1570) return;
  ctx.save();
  ctx.translate(o.x, o.y);
  if (o.thrown) ctx.rotate(o.age * 9);
  let t = o.type,
    d = "#110e28";
  if (
    t === "heavy" &&
    o.skin !== undefined &&
    o.style !== undefined &&
    o.w &&
    o.h
  ) {
    let img = o.skin >= 0 ? images.blocks[o.skin] : images.atlas;
    let w = o.w,
      h = o.h,
      l = -w / 2;
    ctx.beginPath();
    ctx.moveTo(l + 8, -h);
    ctx.lineTo(l + 67, -h + 6);
    ctx.lineTo(l + 78, -h + 1);
    ctx.lineTo(l + w - 6, -h + 8);
    ctx.lineTo(l + w, -20);
    ctx.lineTo(l + w - 18, -20);
    ctx.lineTo(l + w - 21, 0);
    ctx.lineTo(l + 36, -7);
    ctx.lineTo(l + 7, -2);
    ctx.lineTo(l, -45);
    ctx.lineTo(l + 12, -55);
    ctx.closePath();
    for (let j = 0; j < 4; j++) {
      let x = l + 16 + j * 32;
      rect(x, -h - 7 - (j % 2) * 7, 5, 30, "#282035");
      rect(x + 1, -h - 7 - (j % 2) * 7, 2, 27, "#db996a");
      rect(x + 7, -12, 5, 22 + (j % 2) * 6, "#372335");
      rect(x + 8, -12, 2, 21 + (j % 2) * 6, "#b67b56");
    }
    ctx.strokeStyle = "#321d33";
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = "#bd916d";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.clip();
    let sx = o.skin >= 0 ? 0.23 : (o.style % 2) * 0.5 + 0.09,
      sy = o.skin >= 0 ? 0.36 : Math.floor(o.style / 2) * 0.5 + 0.067;
    ctx.drawImage(
      img,
      img.width * sx,
      img.height * sy,
      img.width * (o.skin >= 0 ? 0.54 : 0.27),
      img.height * (o.skin >= 0 ? 0.4 : 0.139),
      l,
      -h,
      w,
      h,
    );
    for (let j = 0; j < 3; j++) {
      ctx.beginPath();
      ctx.moveTo(l + 23 + j * 52, -h);
      ctx.lineTo(l + 15 + j * 52, -h + 22);
      ctx.lineTo(l + 25 + j * 52, -h + 31);
      ctx.lineTo(l + 10 + j * 52, -h + 52);
      ctx.strokeStyle = "#150f25";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  } else if (prop(o) || detail(o) || streetProps(t)) {
  } else if (art[t]) {
    actor(o);
  } else if (t === "tree" || t === "bench") {
    let tree = t === "tree",
      i = o.seed ?? 0,
      a = foliage[tree ? i : 6 + i];
    let w = tree ? [193, 159, 177, 173, 190, 136][i] : [86, 83, 94][i],
      h = (w * a.height) / a.width;
    if (o !== player.carry && !o.thrown) {
      ctx.translate(0, -9);
      ctx.fillStyle = "#10082585";
      ctx.beginPath();
      ctx.ellipse(0, -2, w * 0.48, 6, 0, 0, 7);
      ctx.fill();
      if (tree)
        ctx.transform(
          1,
          0,
          0.012 * Math.sin(world.time * 1.7 + o.phase),
          1,
          0,
          0,
        );
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(a, -w / 2, -h, w, h);
  } else if (t === "fuel") {
    rect(-17, -45, 34, 45, d);
    for (let [x, w, col] of [
      [-15, 30, "#651831"],
      [-14, 24, "#b52636"],
      [-12, 18, "#e44229"],
      [-10, 3, "#ff9350"],
      [11, 2, "#9b2840"],
    ] as const)
      rect(x, -44, w, 42, col);
    for (let y of [-46, -34, -15, -5]) {
      rect(-18, y, 36, 5, d);
      rect(-16, y + 1, 32, 2, "#915269");
      rect(-14, y + 1, 22, 1, "#ffc392");
      rect(-11, y + 1, 6, 2, "#fff1b8");
    }
    rect(5, -48, 7, 2, "#3b2942");
    ctx.save();
    ctx.translate(0, -22);
    ctx.rotate(0.785);
    rect(-6, -6, 12, 12, d);
    rect(-5, -5, 10, 10, "#ffdc65");
    ctx.restore();
    rect(-1, -26, 2, 5, d);
    rect(-1, -20, 2, 2, d);
  } else if (t === "tank") {
    for (let x of [-21, 17]) rect(x, -30, 5, 30, d);
    rect(-28, -73, 56, 54, d);
    for (let i = 0; i < 8; i++)
      rect(-26 + i * 7, -71, 5, 50, i < 5 ? "#94485d" : "#502e52");
    for (let i = 0; i < 3; i++) rect(-30, -68 + 20 * i, 60, 4, d);
    for (let i = 0; i < 15; i++) rect(-i * 2, -86 + i, 4 * i + 1, 2, "#322948");
  }
  ctx.restore();
}
export function cutBeast(
  im: HTMLImageElement | HTMLCanvasElement,
  i: number,
  cols = 4,
  magenta = false,
) {
  let a = document.createElement("canvas"),
    n = 320;
  a.width = a.height = n;
  let g = a.getContext("2d")!;
  g.drawImage(
    im,
    ((i % cols) * im.width) / cols,
    (Math.floor(i / cols) * im.height) / cols,
    im.width / cols,
    im.height / cols,
    0,
    0,
    n,
    n,
  );
  let pix = g.getImageData(0, 0, n, n),
    d = pix.data,
    l = n,
    r = 0,
    t = n,
    b = 0;
  for (let j = 0; j < d.length; j += 4) {
    let diff = d[j + 1] - Math.max(d[j], d[j + 2]);
    if (magenta) {
      let key = Math.min(d[j], d[j + 2]) - d[j + 1];
      if (key > 88) {
        d[j + 3] = 0;
        continue;
      }
      if (key > 26) {
        d[j] -= key * 0.52;
        d[j + 2] -= key * 0.52;
      }
    } else if (diff > 47) {
      d[j + 3] = 0;
      continue;
    }
    if (!magenta && diff > 0) d[j + 1] -= diff;
    let x = (j / 4) % n,
      y = Math.floor(j / 4 / n);
    l = Math.min(l, x);
    r = Math.max(r, x);
    t = Math.min(t, y);
    b = Math.max(b, y);
  }
  g.putImageData(pix, 0, 0);
  let sp = document.createElement("canvas");
  sp.width = r - l + 1;
  sp.height = b - t + 1;
  sp.getContext("2d")!.drawImage(a, -l, -t);
  return sp;
}
