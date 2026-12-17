import { sound } from "./audio";
import { widths } from "./state";
import type { Actor, Jet } from "./model";
import {
  items,
  props,
  player,
  world,
  water,
  ease,
  bursts,
  particles,
  extras,
} from "./state";
import { ctx, rect, glow, label } from "./canvas";
import { pop, explode, scatter } from "./effects";
import { destroy } from "./destruction";
export function prop(o: Actor) {
  let id = items.indexOf(o.type);
  if (id < 0) return false;
  let a = props[id],
    w = o.streetWidth ?? widths[id],
    h = Math.round((w * a.height) / a.width);
  if (o !== player.carry && !o.thrown) {
    ctx.translate(0, -10);
    rect(-w * 0.49, -3, w * 0.98, 6, "#10091da6");
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(a, -w / 2, -h, w, h);
  if (id === 4 && o !== player.carry && !o.thrown) {
    // Follow the rim of each bowl, with narrow reflective cascades.
    ctx.save();
    ctx.scale(w / 202, h / 180);
    for (let side of [-1, 1]) {
      for (let [x, y, end, drop] of [
        [17, -135, 36, 42],
        [48, -89, 77, 53],
      ]) {
        ctx.beginPath();
        ctx.moveTo(side * x, y);
        ctx.quadraticCurveTo(side * end, y - 6, side * end, y + drop);
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#2e99ef85";
        ctx.stroke();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = "#d4fbffdb";
        ctx.stroke();
        for (let i = 0; i < 13; i++) {
          let u = (world.time * 1.65 + i * 0.077 + x) % 1;
          let px = side * (x + (end - x) * (2 * u - u * u)),
            py = y + drop * u * u - 12 * u * (1 - u);
          rect(px + Math.sin(i * 21) * 2, py, 2, 2 + u * 3, "#e9ffff");
          let a = (u * 2) % 1;
          rect(
            side * end + Math.sin(i * 75) * 12 * a,
            y + drop - 37 * a * (1 - a),
            2,
            2,
            "#bcf4ff",
          );
        }
      }
    }
    ctx.drawImage(water[Math.floor(world.time * 9) % 4], -19, -196, 38, 51);
    ctx.restore();
  }
  return true;
}
export function drawWater(a: Jet) {
  if (a.x < world.cam - 150 || a.x > world.cam + 1590) return;
  let age = world.time - a.born,
    u = Math.min(ease(age / 0.16), ease(a.life / 0.48)),
    h = (214 + 9 * Math.sin(age * 12)) * u;
  if (h < 1) return;
  ctx.save();
  ctx.translate(a.x, a.y - 3);
  ctx.scale(u, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = "#125caf88";
  ctx.beginPath();
  ctx.ellipse(0, 0, 95, 10, 0, 0, 7);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    let v = (age * 1.3 + i * 0.25) % 1;
    ctx.strokeStyle = "rgba(165,244,255," + (1 - v) + ")";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12 + v * 87, 2 + v * 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  glow(0, -h * 0.64, 106, "#44dfff47");
  ctx.drawImage(water[Math.floor(age * 11) % 4], -89, -h, 178, h);
  for (let i = 0; i < 46; i++) {
    let v = (age * 1.32 + i * 0.618) % 1,
      side = i % 2 ? 1 : -1;
    let x = side * (30 + v * (43 + Math.sin(i * 47) * 33)),
      y = h * (-0.72 - 0.52 * v + 1.24 * v * v);
    ctx.fillStyle = i % 3 ? "#93eaff" : "#ffffff";
    ctx.beginPath();
    ctx.ellipse(x, y, 1.5, 1.6 + v * 2, -side * 0.35, 0, 7);
    ctx.fill();
    let f = (age * 2.8 + i * 0.17) % 1;
    rect(
      side * (5 + f * (42 + 19 * Math.sin(i))),
      -f * (1 - f) * (72 + 32 * Math.cos(i)),
      3,
      2,
      "#c3faff",
    );
  }
  ctx.restore();
}
export function breakProp(o: Actor) {
  let id = items.indexOf(o.type),
    x = o.x,
    y = o.y - 44;
  if (id === 0) {
    player.hp = Math.min(100, player.hp + 15);
    pop(x, y - 70, "+15 HP");
  }
  if (id === 8) {
    bursts.push({ x, y, t: 0, color: "#5adfff", radius: 170, kind: "ufo" });
    for (let q of world.things)
      if (
        q.tier &&
        !q.dead &&
        q !== player.carry &&
        Math.hypot(q.x - x, q.y - y) < 225
      )
        destroy(q);
  }
  if (id === 6) explode(x, y, 0.84);
  if (id === 4) particles.jets.push({ born: world.time, x, y: o.y, life: 3 });
  if (id === 7) explode(x, y, 1.1);
  let wood = id === 2 || id === 3;
  scatter(
    x,
    y,
    22,
    wood
      ? ["#8d4622", "#ffd894", "#ffaf55"]
      : ["#586f96", "#ffc349", "#9adfff", "#dc3365"],
  );
  sound(wood ? "wood" : "metal");
}
export function detail(o: Actor) {
  let t = o.type;
  if (t === "lamp") {
    ctx.drawImage(extras[1], -20, -158, 40, 158);
    glow(0, -126, 62, "#ffb4569a");
  } else if (t === "hydrant") ctx.drawImage(extras[0], -20, -61, 40, 61);
  else if (t === "spring") {
    let h = 53 - 18 * Math.max(0, 1 - (world.time - (o.bounce ?? -1)) * 5);
    ctx.drawImage(extras[2], -73, -h, 146, h);
  } else if (t === "mine") {
    glow(0, -38, 55, "#ff152f99");
    ctx.drawImage(extras[3], -39, -76, 78, 76);
    glow(0, -67, 12 + Math.sin(world.time * 10) * 7, "#ff2537");
  } else if (t === "drone") {
    ctx.drawImage(extras[4], -65, -84, 130, 90);
    glow(0, -35, 30, "#51eaffad");
  } else return false;
  return true;
}

export function streetProps(t: string) {
  if (t === "crate") {
    rect(-47, -65, 94, 65, "#7b2c24");
    for (let j = -43; j < 46; j += 9) rect(j, -60, 5, 55, "#cf4835");
    for (let j of [-63, -7]) rect(-48, j, 96, 5, "#f8a744");
  } else if (t === "cell") {
    rect(-25, -74, 50, 74, "#232740");
    rect(-20, -67, 40, 58, "#286079");
    glow(0, -41, 35, "#22ffd4");
    label("+", 0, -29, 32, "#fff");
  } else return false;
  return true;
}
