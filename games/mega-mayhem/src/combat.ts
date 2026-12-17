import { sound } from "./audio";
import type { Smash } from "./model";
import {
  player,
  controls,
  combatState,
  bonus,
  world,
  motion,
  ease,
  bursts,
} from "./state";
import { GROUND, clamp } from "./geometry";
import { rect, ctx } from "./canvas";
import { destroy, damage } from "./destruction";
import { mayhem } from "./enemies";
import { explode, scatter, pop } from "./effects";
import { activeBoss, hitBoss } from "./bosses";
import { specialStep } from "./powers";
export function smashDirection() {
  if (airborne()) return player.vy < 0 ? "up" : "down";
  return !player.wall &&
    (!!controls.keys.a !== !!controls.keys.d || Math.abs(player.speed) > 65)
    ? "run"
    : "side";
}
export function airborne() {
  return player.y < GROUND && !player.wall && !player.roof && !player.mantle;
}
export function punch(mode: Smash) {
  const slam = mode === "down",
    up = mode === "up",
    run = mode === "run";
  let x = player.x + (slam ? 0 : up ? 47 : run ? 152 : 100) * player.dir,
    y = player.y - (slam ? 12 : up ? 222 : 119);
  let hits = (combatState.airStrike ? 2 : 1) * (bonus[1] ? 2 : 1);
  sound(slam ? "slam" : up ? "uppercut" : run ? "dashHit" : "punch");
  combatState.impact = {
    x,
    y,
    t: world.time,
    slam,
    up,
    dir: player.dir,
    base: player.y,
  };
  for (let o of world.things) {
    if (o.dead || o === player.carry || o.thrown) continue;
    let reach = slam
      ? 161
      : up
        ? 108
        : (o.tier ? 125 : o.streetWidth ? o.streetWidth / 2 + 40 : 74) +
          (run ? 44 : 0);
    let inHeight = up
      ? Math.abs(o.y - 39 - y) < 108
      : o.y >= player.y - (slam ? 134 : 245) &&
        o.y <= player.y + (slam ? 86 : 38);
    if (Math.abs(o.x - x) > reach || !inHeight) continue;
    if ((o.hp -= hits) <= 0) destroy(o);
    else {
      mayhem(0.5);
      explode(o.x, o.y - 26, 0.5);
    }
  }
  let reach = slam ? 137 : run ? 78 : up ? 80 : 45;
  let b =
    player.wall ||
    player.roof ||
    world.buildings
      .filter(
        (b) =>
          !b.dead &&
          !b.fall &&
          x > b.x - reach &&
          x < b.x + b.w + reach &&
          y > GROUND - b.n * 58 - 72,
      )
      .sort(
        (a, b) => Math.abs(x - a.x - a.w / 2) - Math.abs(x - b.x - b.w / 2),
      )[0];
  if (b)
    for (let n = 0; n < hits && !b.fall; n++)
      damage(b, clamp(x, b.x + 10, b.x + b.w - 10), y, slam ? 2 : 1);
  let boss = activeBoss();
  if (
    boss &&
    Math.abs(boss.x - x) < (slam ? 204 : up ? 147 : 151) &&
    y > boss.y - boss.h - 60 &&
    y < boss.y + 53
  )
    hitBoss(boss, hits);
  if (slam) scatter(x, y, 18, ["#ffc56c", "#c38356", "#f7efca"]);
}
export function smashStep() {
  // Only ground contact completes a downward attack. Attacks never set vertical speed.
  if (combatState.airStrike && !airborne()) {
    if (combatState.strike)
      punch(combatState.smash === "down" ? "down" : combatState.smash);
    combatState.strike = combatState.airStrike = false;
    player.hit = 0;
    motion.land = 0.16;
  }
  if (
    combatState.queued &&
    player.hit <= 0 &&
    motion.land <= 0.09 &&
    !motion.rushTime &&
    !motion.fire &&
    !combatState.release &&
    !combatState.strike
  ) {
    combatState.queued = false;
    combatState.airStrike = airborne();
    combatState.smash =
      combatState.airStrike &&
      (combatState.queuedDirection === "up" ||
        combatState.queuedDirection === "down")
        ? combatState.queuedDirection
        : smashDirection();
    combatState.queuedDirection = null;
    player.hit = 0.45;
    combatState.strike = true;
  }
  if (
    combatState.strike &&
    player.hit <= 0.31 &&
    !(combatState.airStrike && combatState.smash === "down")
  ) {
    combatState.strike = false;
    punch(combatState.smash);
  }
}
export function strikePose() {
  if (
    combatState.airStrike &&
    combatState.smash === "down" &&
    combatState.strike
  )
    return player.hit > 0.36 ? 8 : player.vy < 0 ? 10 : 12;
  let phase = clamp(Math.floor((0.45 - player.hit) * 12), 0, 4);
  return {
    up: [8, 5, 13, 13, 6],
    down: [13, 10, 12, 7, 7],
    run: [8, 9, 9, 10, 3],
    side: [8, 9, 9, 10, 10],
  }[combatState.smash][phase];
}
export function drawSmash() {
  if (player.hit <= 0 && !combatState.strike) return;
  if (
    (combatState.smash === "down" && combatState.airStrike) ||
    combatState.smash === "up"
  ) {
    let up = combatState.smash === "up";
    for (let i = 0; i < 6; i++) {
      let y =
        (up ? -115 : -202) + (up ? -1 : 1) * ((world.time * 690 + i * 59) % 88);
      rect(
        (i % 2 ? 1 : -1) * (47 + i * 6),
        y,
        3,
        26 + i * 3,
        i % 2 ? "#ffbf39" : "#fff2ae",
      );
    }
  } else if (combatState.smash === "run" || combatState.smash === "side") {
    for (let i = 0; i < 6; i++)
      rect(
        -126 + i * 12,
        -139 + i * 13,
        50 + i * 6,
        3,
        i % 2 ? "#ffbb46" : "#fff4ca",
      );
  }
}
export function drawImpact() {
  if (!combatState.impact) return;
  let { x, y, t, slam, up, dir } = combatState.impact,
    u = (world.time - t) / 0.31;
  if (u >= 1) {
    combatState.impact = null;
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (up) {
    ctx.translate(-28, Math.min(0, player.y - combatState.impact.base) - 26);
    ctx.rotate(-Math.PI / 2);
  }
  ctx.globalAlpha = 1 - u;
  for (let i = 0; i < 2; i++) {
    ctx.strokeStyle = i ? "#fff8c5" : "#ff902e";
    ctx.lineWidth = i ? 4 : 9;
    ctx.beginPath();
    if (slam)
      ctx.ellipse(0, 0, 50 + 145 * ease(u), 12 + 21 * u, 0, 0, Math.PI * 2);
    else ctx.arc(-64, 0, 72 + u * 75, -1.1, 1.1);
    ctx.stroke();
  }
  ctx.restore();
}
export function grab() {
  if (combatState.release) return;
  if (player.carry) {
    combatState.release = 0.55;
    return;
  }
  let o = world.things
    .filter(
      (o) =>
        !o.dead &&
        !o.thrown &&
        Math.abs(o.x - player.x) < 165 &&
        Math.abs(o.y - player.y) < 245,
    )
    .sort(
      (a, b) =>
        Math.abs(a.x - player.x) -
        Math.abs(b.x - player.x) +
        (a.type === "person" ? 20 : 0) -
        (b.type === "person" ? 20 : 0),
    )[0];
  if (o) {
    if (!player.wall && Math.abs(o.x - player.x) > 12)
      player.dir = Math.sign(o.x - player.x);
    player.carry = o;
    combatState.grabAge = 0;
    combatState.origin = { x: o.x, y: o.y };
    sound("grab");
  } else if (airborne()) {
    combatState.queued = true;
    combatState.queuedDirection = smashDirection();
  } else pop(player.x, player.y - 200, "GET CLOSER");
}
export function blast(x: number, y: number, r: number, col: string) {
  bursts.push({ x, y, t: 0, color: col, radius: r, kind: "mech" });
  for (let o of world.things)
    if (o !== player.carry && !o.dead && Math.hypot(o.x - x, o.y - y) < r)
      destroy(o);
  for (let b of world.buildings)
    if (
      !b.dead &&
      !b.fall &&
      b.x < x + r &&
      b.x + b.w > x - r &&
      y > GROUND - b.n * 58 - r
    )
      damage(b, clamp(x, b.x, b.x + b.w), y, 2);
}
export function actions(dt: number) {
  specialStep(dt);
  smashStep();
  if (combatState.release > 0) {
    let old = combatState.release;
    combatState.release = Math.max(0, combatState.release - dt);
    if (old > 0.25 && combatState.release <= 0.25 && player.carry) {
      let o = player.carry;
      player.carry = null;
      o.x = player.x + 100 * player.dir;
      o.y = player.y - 169;
      o.thrown = true;
      o.v = (motion.hero === 0 ? 925 : 690) * player.dir;
      o.vy = controls.keys.w ? -530 : controls.keys.s ? 220 : -130;
      o.age = 0;
      sound("throw");
    }
  }
  if (player.carry) combatState.grabAge += dt;
}
