import { sound } from "./audio";
import type { Building } from "./model";
import {
  controls,
  player,
  world,
  combatState,
  motion,
  timers,
  ease,
  mix,
  flames,
  bonus,
} from "./state";
import { GROUND, clamp, CITY_WIDTH } from "./geometry";
import { ctx, glow, rect } from "./canvas";
import { make } from "./city";
import { scatter, pop, explode } from "./effects";
import { grab } from "./combat";
import { activeBoss, hitBoss } from "./bosses";
import { destroy, damage } from "./destruction";
// Measure from the monster's chest to the nearest reachable part of each facade.
export function targetBuilding() {
  let dx = Number(!!controls.keys.d) - Number(!!controls.keys.a),
    dy = Number(!!controls.keys.s) - Number(!!controls.keys.w);
  let cx = player.x,
    cy = player.y - 100,
    best = null;
  for (let b of world.buildings) {
    if (b.dead || b.fall) continue;
    let left = b.x + 14,
      right = b.x + b.w - 14,
      top = GROUND - b.n * 58 + 18,
      bottom = GROUND - 15;
    let x = clamp(cx, left, right),
      y = clamp(cy, top, bottom);
    if (Math.hypot(x - cx, y - cy) > 440) continue;
    if (dy) {
      if ((dy < 0 ? top > cy - 30 : bottom < cy + 30) || Math.abs(x - cx) > 170)
        continue;
      y = clamp(cy + dy * 190, top, bottom);
    } else if (dx) {
      if ((dx < 0 ? left > cx - 38 : right < cx + 38) || Math.abs(y - cy) > 190)
        continue;
      x = clamp(cx + dx * 175, left, right);
    } else if (x === cx && y === cy) {
      x = clamp(cx + player.dir * 150, left, right);
    }
    let distance = Math.hypot(
      clamp(cx, left, right) - cx,
      clamp(cy, top, bottom) - cy,
    );
    let rank = distance + (dx || dy ? 0 : (x - cx) * player.dir < 0 ? 0.01 : 0);
    if (!dy && !dx && Math.abs(y - cy) < 55)
      x = clamp(cx + Math.sign(x - cx || player.dir) * 210, left, right);
    if (!best || rank < best.rank) best = { b, x, y, rank };
  }
  return best;
}
export function heavyLift(b: Building) {
  let x = clamp(player.x + player.dir * 100, b.x + 75, b.x + b.w - 75),
    y = clamp(player.y - 35, GROUND - b.n * 58 + 115, GROUND);
  let o = make(x, y, "heavy");
  o.skin = b.skin;
  o.style = b.style;
  o.w = 146;
  o.h = 101;
  player.carry = o;
  combatState.grabAge = 0;
  combatState.origin = { x, y };
  detonate(b, x, y - 45);
  scatter(x, y - 40, 24, ["#81515c", "#d68048", "#ffce8b"]);
  sound("rip");
  pop(x, y - 145, "Q / K  THROW");
}
export function spell(k: string) {
  if (k !== "q") return;
  if (motion.hero === 0 && player.carry?.type === "heavy") {
    grab();
    return;
  }
  if (motion.hero === 0 && player.carry) {
    pop(player.x, player.y - 230, "K  THROW FIRST");
    return;
  }
  if (motion.cooldowns.q > 0) return;
  motion.aim = targetBuilding();
  if (!motion.aim) {
    if (motion.hero === 0) {
      pop(player.x, player.y - 205, "NO BUILDING IN REACH");
      return;
    }
    let dy = Number(!!controls.keys.s) - Number(!!controls.keys.w);
    let dx = dy
      ? 0
      : Number(!!controls.keys.d) - Number(!!controls.keys.a) || player.dir;
    motion.aim = {
      x: clamp(player.x + dx * 416, 0, CITY_WIDTH),
      y: clamp(player.y - 100 + (dy ? dy * 410 : 60), -515, GROUND - 15),
    };
  }
  if (Math.abs(motion.aim.x - player.x) > 8)
    player.dir = Math.sign(motion.aim.x - player.x);
  motion.cooldowns.q = motion.moves.q[1];
  combatState.airStrike = combatState.strike = combatState.queued = false;
  player.hit = 0;
  if (motion.hero === 0) {
    if (motion.aim.b) heavyLift(motion.aim.b);
    return;
  }
  if (motion.hero === 2) {
    motion.rushTime = 1.45;
    motion.dashDir = player.dir;
    player.mantle = player.wall = player.roof = null;
    player.vy = 0;
    motion.aim.startX = player.x;
    motion.aim.startY = player.y;
    let vertical =
      Math.abs(motion.aim.y - player.y + 100) >
      Math.abs(motion.aim.x - player.x);
    motion.aim.endX = clamp(
      motion.aim.x + (vertical ? 0 : motion.dashDir * 160),
      80,
      CITY_WIDTH - 80,
    );
    motion.aim.endY = clamp(motion.aim.y + 100, -415, GROUND);
  } else {
    motion.fire = 0.38;
    motion.aim.dir = player.dir;
    if (motion.aim.b) detonate(motion.aim.b, motion.aim.x, motion.aim.y);
    let vx = motion.aim.x - player.x,
      vy = motion.aim.y - player.y + 110;
    let foe = activeBoss();
    if (foe) {
      let ox = foe.x - player.x,
        oy = foe.y - foe.h * 0.5 - player.y + 110;
      let f = clamp((ox * vx + oy * vy) / Math.max(1, vx * vx + vy * vy), 0, 1);
      if (Math.hypot(ox - f * vx, oy - f * vy) < 145) hitBoss(foe, 3);
    }
    for (let o of world.things) {
      if (o === player.carry || o.dead) continue;
      let ox = o.x - player.x,
        oy = o.y - 40 - player.y + 110;
      let u = clamp((ox * vx + oy * vy) / Math.max(1, vx * vx + vy * vy), 0, 1);
      if (Math.hypot(ox - vx * u, oy - vy * u) < 35 + u * 65) destroy(o);
    }
  }
  sound(motion.hero === 2 ? "charge" : "fire");
}
export function detonate(b: Building, x: number, y: number) {
  b.damage = b.limit - 1;
  damage(b, clamp(x, b.x + 8, b.x + b.w - 8), y, 3);
  explode(b.x + b.w / 2, GROUND - Math.min(145, b.n * 26), 1.35);
}
export function specialStep(dt: number) {
  for (let row of timers) row.q = row.q <= dt + 1e-8 ? 0 : row.q - dt;
  if (motion.rushTime > 0 && motion.aim) {
    player.hurt = Math.max(player.hurt, 0.04);
    motion.rushTime = Math.max(0, motion.rushTime - dt);
    let u = ease(1 - motion.rushTime / 1.45);
    player.x = mix(motion.aim.startX!, motion.aim.endX!, u);
    player.y = mix(motion.aim.startY!, motion.aim.endY!, u);
    if (
      !motion.aim.hit &&
      (Math.hypot(player.x - motion.aim.x, player.y - 100 - motion.aim.y) <
        112 ||
        u >= 0.95)
    ) {
      motion.aim.hit = true;
      if (motion.aim.b && !motion.aim.b.dead && !motion.aim.b.fall)
        detonate(motion.aim.b, motion.aim.x, motion.aim.y);
    }
    let foe = activeBoss();
    if (
      foe &&
      !motion.aim.bossHit &&
      Math.abs(player.x - foe.x) < 162 &&
      Math.abs(player.y - foe.y) < 175
    ) {
      motion.aim.bossHit = true;
      hitBoss(foe, 3);
    }
    for (let o of world.things)
      if (
        o !== player.carry &&
        !o.dead &&
        Math.abs(o.x - player.x) < 115 &&
        Math.abs(o.y - player.y) < 213
      )
        destroy(o);
  }
  motion.fire = Math.max(0, motion.fire - dt);
}
export function customDraw() {
  if (motion.fire > 0 && motion.aim) {
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.scale(player.dir, 1);
    let start = motion.fly ? 118 : 88,
      y = motion.fly ? -110 : -145;
    let vx = (motion.aim.x - player.x) * player.dir - start,
      vy = motion.aim.y - player.y - y;
    let u = clamp(1 - motion.fire / 0.38, 0, 1),
      length =
        Math.max(120, Math.hypot(vx, vy) + 76) * (0.38 + 0.62 * ease(u * 5)),
      h = 155 * Math.sin(0.28 + u * 2.78);
    ctx.translate(start, y);
    ctx.rotate(Math.atan2(vy, vx));
    ctx.globalAlpha = clamp((1 - u) * 5, 0, 1);
    for (let j = 0; j < 6; j++)
      glow((length * j) / 6, 0, 36 + j * 14, "#ff58127f");
    ctx.drawImage(
      flames[u < 0.18 ? 0 : u < 0.34 || u > 0.8 ? 1 : 2],
      0,
      -h * 0.44,
      length,
      h,
    );
    for (let j = 0; j < 27; j++) {
      let f = (j * 0.37 + u * 2) % 1;
      glow(f * length, Math.sin(j * 73) * h * f * 0.69, 4 + f * 6, "#ffbe43");
    }
    ctx.restore();
  }
  if (motion.rushTime > 0)
    for (let i = 0; i < 20; i++) {
      let x =
        player.x - motion.dashDir * (85 + ((world.time * 1250 + i * 47) % 220));
      rect(
        x,
        player.y - 10 - i * 8,
        58 * motion.dashDir,
        3,
        i % 2 ? "#ff6a12" : "#ffdd6a",
      );
    }
  if (bonus[2]) {
    ctx.save();
    ctx.strokeStyle = "#ffdc68";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y - 110, 136, 142, 0, 0, 7);
    ctx.stroke();
    ctx.restore();
  }
}
