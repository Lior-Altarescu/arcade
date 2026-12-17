import { sound } from "./audio";
import type { Building } from "./model";
import {
  motion,
  combatState,
  player,
  world,
  ease,
  controls,
  mix,
  bonus,
} from "./state";
import { GROUND, clamp, CITY_WIDTH } from "./geometry";

import { scatter } from "./effects";
export function jumpOrFlap() {
  if (
    motion.hero === 1 &&
    combatState.airStrike &&
    combatState.smash === "down"
  ) {
    combatState.airStrike = combatState.strike = false;
    player.hit = 0;
  }
  if (motion.hero === 1) {
    motion.fly = true;
    player.wall = player.roof = player.mantle = null;
    player.vy = -805;
    player.flapAt = world.time;
    player.jump = 0.25;
    sound("flap");
  } else if (
    !motion.rushTime &&
    (player.wall || player.y >= GROUND || player.roof)
  ) {
    player.vy = motion.hero === 0 ? -1070 : -975;
    player.wall = null;
    player.roof = null;
    player.jump = 0.25;
    sound("jump");
  }
}
export function edge(b: Building, dir: number) {
  let margin = b.z === 0 ? b.w * 0.08 : 4;
  return dir > 0 ? b.x + margin : b.x + b.w - margin;
}
export function lip(b: Building) {
  return (
    GROUND -
    b.n * 58 +
    ([91, 91, 64, 37, 98, 54, 58, 45, 49, 54, 59, 27][b.skin] || 0)
  );
}
export function roofY(b: Building, x: number) {
  const t = clamp(Math.abs((x - b.x) / b.w - 0.5) * 2.35, 0, 1);
  let top = GROUND - b.n * 58;
  if (b.skin === 0 || b.skin === 1) return top + 9 + 85 * t;
  if (b.skin === 2) return top + 7 + 48 * t;
  return (
    top +
    (lip(b) - top) *
      (b.skin === 3 || b.skin === 11 ? 1 : ease((t - 0.24) / 0.72))
  );
}
export function movePlayer(dt: number) {
  let dx = Number(!!controls.keys.d) - Number(!!controls.keys.a),
    dy = Number(!!controls.keys.s) - Number(!!controls.keys.w);
  motion.land -= dt;
  motion.flinch -= dt;
  player.hit -= dt;
  player.hurt -= dt;
  player.jump = (player.jump || 0) - dt;
  if (motion.rushTime > 0) {
    dx = motion.dashDir;
    dy = 0;
  }
  if (motion.hero !== 1 && controls.keys[" "] && motion.land <= 0.09)
    jumpOrFlap();
  if (dx && !player.mantle && !(player.wall && dy && player.dir === dx)) {
    if (!motion.fire) player.dir = dx;
    player.wall = null;
  }
  player.speed = mix(
    player.speed || 0,
    dx *
      (bonus[0] ? 1.5 : 1) *
      (motion.fly ? 450 : [320, 283, 268][motion.hero]),
    1 - Math.exp(-dt * 19),
  );
  if (player.wall) player.speed = 0;
  if (motion.rushTime > 0) player.speed = 0;
  player.x = clamp(player.x + player.speed * dt, 80, CITY_WIDTH - 80);

  if (motion.rushTime > 0) {
    player.vy = 0;
  } else {
    if (player.wall && (player.wall.dead || player.wall.fall))
      player.wall = null;
    if (
      !combatState.strike &&
      !combatState.queued &&
      !motion.fly &&
      !player.wall &&
      !player.roof &&
      dy < 0 &&
      player.jump <= 0 &&
      !player.mantle &&
      player.vy >= 0
    ) {
      let closest = 77;
      for (let b of world.buildings) {
        if (b.dead || b.fall || player.y < lip(b) + 80) continue;
        for (let dir of [1, -1]) {
          if (dx && dx !== dir) continue;
          let target = edge(b, dir) - dir * 61,
            dist = Math.abs(target - player.x);
          if ((edge(b, dir) - player.x) * dir < 0) continue;
          if (dist < closest) {
            closest = dist;
            player.wall = b;
            player.dir = dir;
          }
        }
      }
    }
    if (player.mantle) {
      let m = player.mantle,
        b = m.b;
      if (b.dead || b.fall || dy > 0 || dx === -m.dir) {
        player.mantle = null;
        player.jump = 0.3;
      } else {
        m.u = Math.min(1, m.u + dt * 2.65);
        player.dir = m.dir;
        player.speed = 0;
        player.vy = 0;
        player.x = mix(m.x, m.end, ease((m.u - 0.16) / 0.84));
        player.y =
          mix(m.y, roofY(b, m.end), ease(m.u)) - Math.sin(Math.PI * m.u) * 20;
        if (m.u === 1) {
          player.roof = b;
          player.mantle = null;
        }
      }
    } else if (player.wall) {
      let b = player.wall,
        tx = edge(b, player.dir) - 61 * player.dir;
      player.x = mix(player.x, tx, 1 - Math.exp(-dt * 22));
      player.vy = 0;
      player.speed = 0;
      if (Math.abs(tx - player.x) < 13) {
        let grip = Math.floor(player.y / 46);
        player.y = Math.min(
          GROUND,
          player.y + dy * (motion.hero === 0 ? 335 : 250) * dt,
        );
        if (grip !== Math.floor(player.y / 46))
          scatter(edge(b, player.dir), player.y - 73, 3, [
            "#c89a72",
            "#706375",
          ]);
        if (dy < 0 && player.y <= lip(b) + 146) {
          player.mantle = {
            b,
            x: player.x,
            y: player.y,
            u: 0,
            dir: player.dir,
            end: edge(b, player.dir) + player.dir * 38,
          };
          player.wall = null;
        }
        if (player.y === GROUND && dy > 0) player.wall = null;
      }
    } else {
      let prev = player.y,
        standing = player.roof;
      player.vy += 1560 * dt;
      player.y += player.vy * dt;
      player.roof = null;
      for (let b of world.buildings) {
        if (b.dead || b.fall || player.x < edge(b, 1) || player.x > edge(b, -1))
          continue;
        let top = roofY(b, player.x);
        if (
          (standing === b && player.vy >= 0) ||
          (prev <= top && player.y >= top)
        ) {
          if (player.vy > 310) {
            motion.land = 0.16;
            sound("land");
          }
          player.y = top;
          player.vy = 0;
          player.roof = b;
          break;
        }
      }
      let ceiling = motion.fly ? -415 : -455;
      if (player.y < ceiling) {
        player.y = ceiling;
        player.vy = Math.max(player.vy, 0);
      }
      if (player.y >= GROUND) {
        if (player.vy > 310) {
          motion.land = 0.16;
          sound("land");
        }
        player.y = GROUND;
        player.vy = 0;
      }
    }
  }
  if (motion.fly && (player.roof || player.y >= GROUND)) motion.fly = false;
  return { dx, dy };
}
