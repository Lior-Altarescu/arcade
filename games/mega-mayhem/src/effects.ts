import type { Actor } from "./model";
import {
  world,
  flames,
  particles,
  debris,
  bursts,
  mix,
  ease,
  motion,
  player,
} from "./state";
import { rand, pick, GROUND } from "./geometry";
import { glow, ctx, sound, rect } from "./canvas";
import { frameFor, sizeOf } from "./sprites";
export function fireSprite(x: number, y: number, size: number, offset: number) {
  let phase = world.time * 10 + offset,
    frame = [3, 4, 5, 4][Math.floor(phase) % 4],
    h = size * (1 + 0.11 * Math.sin(phase));
  glow(x, y - h * 0.4, h, "#ff53009f");
  ctx.drawImage(flames[frame], x - h * 0.38, y - h, h * 0.76, h);
}
export function pop(x: number, y: number, t: string, color = "#ffe065") {
  particles.words.push({ x, y, t, color, life: 1 });
}
export function explode(x: number, y: number, r = 1) {
  sound(100, 0.38, "sawtooth", 0.09);
  for (let i = 0; i < 95 * r; i++) {
    let a = rand() * 6.28,
      v = rand() * 385 * r;
    particles.fx.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 80,
      s: 3 + rand() * 10,
      life: 0.35 + rand() * 0.6,
      k: i % 4,
    });
  }
  particles.fx.push({ x, y, vx: 0, vy: 0, s: 115 * r, life: 0.38, k: 5 });
}

export function scatter(x: number, y: number, n: number, colors: string[]) {
  for (let i = 0; i < n; i++)
    particles.bits.push({
      x,
      y,
      vx: rand() * 500 - 250,
      vy: -rand() * 390 - 80,
      w: 4 + rand() * 16,
      h: 4 + rand() * 12,
      angle: rand() * 6,
      color: pick(colors),
      life: 4,
    });
}
export function breakSprite(o: Actor) {
  const t = o.type,
    a = frameFor(o),
    [w, h] = sizeOf(t, a),
    x = o.x,
    y = o.y - h * 0.5;
  if (t === "person") {
    debris.push({
      a,
      x,
      y,
      w,
      h,
      vx: pick([-1, 1]) * 124,
      vy: -410,
      r: 0,
      spin: 0,
      life: 25,
      parachute: true,
      open: 0,
      sway: rand() * 6,
      cloth: pick(["#f44650", "#239cef", "#ff9929"]),
    });
    sound(890, 0.35, "triangle");
    return;
  }
  const color =
    {
      taxi: "#ffc21a",
      bus: "#ff534a",
      police: "#497fff",
      army: "#ff8135",
      heli: "#a8ccee",
      ufo: "#54fdff",
      mech: "#ff255f",
    }[t] ?? "#ff8135";
  const cols = t === "bus" ? 5 : t === "mech" ? 3 : 4,
    rows = t === "mech" ? 4 : 2;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      let u = (i + 0.5) / cols - 0.5,
        v = (j + 0.5) / rows - 0.5;
      debris.push({
        a,
        x: x + w * u,
        y: y + h * v,
        w: w / cols,
        h: h / rows,
        sx: i / cols,
        sy: j / rows,
        sw: 1 / cols,
        sh: 1 / rows,
        vx: u * 520 + rand() * 70 - 35,
        vy: -150 - rand() * 230 + v * 180,
        r: 0,
        spin: rand() * 14 - 7,
        life: t === "ufo" ? 1.1 : 3.6,
      });
    }
  function burst(
    offset: number,
    height: number,
    delay: number,
    radius: number,
    kind = t,
  ) {
    bursts.push({
      x: x + offset,
      y: y + height,
      t: -delay,
      color,
      radius,
      kind,
    });
  }
  burst(0, 0, 0, t === "mech" ? 126 : t === "army" ? 110 : 76);
  if (t === "ufo") {
    sound(1580, 0.7, "sine");
    scatter(x, y, 36, ["#43ebff", "#c558ff", "#f6faff"]);
    return;
  }
  explode(x, y, t === "army" ? 1.1 : 0.56);
  if (t === "taxi" || t === "police") {
    for (let k of [-1, 1])
      debris.push({
        wheel: true,
        x: x + k * w * 0.3,
        y,
        w: 21,
        h: 21,
        vx: k * 250,
        vy: -320,
        r: 0,
        spin: 15,
        life: 3,
      });
    if (t === "taxi") sound(340, 0.48, "square");
    else sound(930, 0.66, "triangle");
  }
  if (t === "bus") {
    burst(-54, 0, 0.13, 65);
    burst(54, 0, 0.29, 80);
    scatter(x, y, 25, ["#affbff", "#498edc"]);
  }
  if (t === "army") {
    burst(0, -44, 0.26, 113);
    scatter(x, y, 22, ["#9a9e8d", "#454231", "#ff9914"]);
  }
  if (t === "heli") {
    debris.push({
      rotor: true,
      x,
      y: y - h * 0.45,
      w: 138,
      h: 6,
      vx: 177,
      vy: -150,
      r: 0,
      spin: 9,
      life: 3,
    });
    burst(-10, 25, 0.23, 57);
  }
  if (t === "mech") {
    burst(-39, 23, 0.18, 75);
    burst(36, -38, 0.34, 85);
    burst(0, 51, 0.5, 110);
    sound(70, 0.9, "sawtooth");
  }
}
export function updateDestruction(dt: number) {
  for (let i = debris.length - 1; i >= 0; i--) {
    let a = debris[i];
    a.life -= dt;
    a.vy += dt * 850;
    if (a.parachute && a.vy > 0) {
      a.open = Math.min(1, a.open + dt * 4);
      let drift = Math.sin(world.time * 2.8 + a.sway);
      a.vy = Math.min(a.vy, 78 + drift * 10);
      a.r = mix(a.r, drift * 0.13, 1 - Math.exp(-dt * 14));
      a.vx = mix(a.vx, drift * 46, 1 - Math.exp(-dt * 3));
    } else a.r += a.spin * dt;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    if (a.y >= GROUND - a.h * 0.42) {
      a.y = GROUND - a.h * 0.42;
      if (a.parachute) {
        a.life = 0;
        scatter(a.x, GROUND - 5, 4, ["#e3bca0", "#8d7791"]);
      }
      a.vy *= a.wheel ? -0.66 : -0.29;
      a.vx *= 0.78;
      a.spin *= 0.73;
    }
    if (a.life <= 0) debris.splice(i, 1);
  }
  for (let i = bursts.length - 1; i >= 0; i--) {
    let b = bursts[i],
      prev = b.t;
    b.t += dt;
    if (prev < 0 && b.t >= 0) explode(b.x, b.y, 0.48);
    if (b.t > 1) bursts.splice(i, 1);
  }
}
export function drawDestruction() {
  for (let a of debris) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, a.life * 2);
    ctx.translate(a.x, a.y);
    ctx.rotate(a.r);
    if (a.parachute) {
      if (a.open) {
        ctx.save();
        let u = ease(a.open);
        ctx.translate(0, -11);
        ctx.scale(0.18 + 0.82 * u, u);
        for (let k of [-1, -0.55, 0, 0.55, 1]) {
          ctx.beginPath();
          ctx.moveTo(k * 8, 0);
          ctx.lineTo(k * 49, -48 + Math.abs(k) * 6);
          ctx.strokeStyle = "#241939";
          ctx.lineWidth = 2.6;
          ctx.stroke();
          ctx.strokeStyle = "#fff6d2";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        for (let x = -50; x < 50; x += 2) {
          let angle = Math.asin((x + 1) / 51),
            y = -43 - Math.round(39 * Math.cos(angle)),
            f = ((angle + 1.57) * 7) / 3.14,
            i = Math.floor(f);
          let hem =
            -43 +
            Math.round(5 * Math.sin(Math.PI * (f - i)) - 6 * Math.cos(angle));
          rect(x, y - 2, 2, hem - y + 5, "#261735");
          rect(x, y, 2, hem - y, i % 2 ? "#fff1bf" : a.cloth);
          rect(x, y, 2, 3, i % 2 ? "#ffffff" : "#ffcc92");
          rect(x, hem - 7, 2, 7, "#63184e78");
          if (f - i < 0.1) rect(x, y, 2, hem - y, "#37134270");
        }
        ctx.restore();
      }
      ctx.drawImage(a.a, -a.w / 2, -a.h / 2, a.w, a.h);
    } else if (a.wheel) {
      ctx.fillStyle = "#110d21";
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, 7);
      ctx.fill();
      rect(-6, -5, 12, 10, "#8394a9");
      rect(-5, -2, 10, 4, "#212339");
    } else if (a.rotor) {
      rect(-69, -3, 138, 6, "#37445d");
      rect(-63, -2, 126, 2, "#a5caff");
    } else
      ctx.drawImage(
        a.a,
        a.sx * a.a.width,
        a.sy * a.a.height,
        a.sw * a.a.width,
        a.sh * a.a.height,
        -a.w / 2,
        -a.h / 2,
        a.w,
        a.h,
      );
    ctx.restore();
  }
  for (let b of bursts) {
    if (b.t < 0) continue;
    let { x, y, kind: k, radius: r, t } = b;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    if (k === "ufo" || k === "army" || k === "mech") {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 6 * (1 - t);
      ctx.beginPath();
      ctx.ellipse(
        x,
        y,
        r * t * 1.8,
        r * t * (k === "army" ? 0.3 : 1.1),
        0,
        0,
        7,
      );
      ctx.stroke();
      if (k === "ufo") {
        glow(x, y, r * (1 - t), "#c34aff");
        rect(x - 5 * (1 - t), y - 200 * t, 10 * (1 - t), 400 * t, "#aeffff");
      }
    } else if (k === "police") {
      glow(x - 35, y, 88, "#ff104e");
      glow(x + 35, y, 88, "#248aff");
    } else
      for (let j = 0; j < 6; j++)
        glow(
          x + Math.sin(j * 7) * 24,
          y - t * (44 + j * 11),
          14 + t * 30,
          "#484468",
        );
    ctx.restore();
  }
}
export function updateParticles(dt: number) {
  for (let a of particles.bits) {
    a.life -= dt;
    a.vy = a.leaf ? Math.min(95, a.vy + 225 * dt) : a.vy + 860 * dt;
    a.x += (a.vx + (a.leaf ? 45 * Math.sin(a.life * 8 + a.angle) : 0)) * dt;
    a.y += a.vy * dt;
    a.angle += a.vx * dt * 0.025;
    if (a.y > GROUND - 6) {
      a.y = GROUND - 6;
      a.vy *= -0.36;
      a.vx *= 0.59;
    }
  }
  particles.bits = particles.bits.filter((a) => a.life > 0).slice(-500);
  for (let a of particles.jets) {
    a.life -= dt;
    if (
      !motion.rushTime &&
      !motion.fly &&
      Math.abs(player.x - a.x) < 60 &&
      player.y >= GROUND - 65 &&
      player.vy >= 0
    ) {
      player.wall = null;
      player.vy = -960;
      player.y -= 8;
      pop(player.x, player.y - 215, "WATER BOOST!");
    }
  }
  particles.jets = particles.jets.filter((a) => a.life > 0);
  for (let f of particles.fx) {
    f.life -= dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.k < 4) f.vy += dt * 630;
  }
  particles.fx = particles.fx.filter((f) => f.life > 0);
  for (let w of particles.words) {
    w.life -= dt;
    w.y -= dt * 70;
  }
  particles.words = particles.words.filter((w) => w.life > 0);
}
