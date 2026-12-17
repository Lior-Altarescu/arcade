import {
  motion,
  player,
  combatState,
  beasts,
  world,
  palette,
  wings,
  mix,
  ease,
} from "./state";
import { GROUND } from "./geometry";
import { ctx, glow } from "./canvas";
import { strikePose, drawSmash, drawImpact } from "./combat";
import { thing } from "./sprites";
import { customDraw } from "./powers";
export function monster() {
  let move = motion.stride > 0.25,
    step = Math.floor(Math.abs(motion.phase) * 0.76) % 4;
  let air = !player.wall && !player.roof && player.y < GROUND;
  let idle = 0;
  if (player.wall) idle = move ? [5, 6, 6, 5][step] : 5;
  else if (player.mantle) idle = player.mantle.u < 0.55 ? 6 : 7;
  else if (air) idle = 4;
  else if (motion.land > 0) idle = 7;
  else if (move) idle = [1, 2, 3, 2][step];
  let attacking = player.hit > 0 || combatState.strike;
  let pose =
    motion.rushTime > 0
      ? [2, 3, 7, 1][step]
      : motion.fire > 0
        ? 9
        : motion.flinch > 0
          ? 15
          : combatState.release > 0
            ? combatState.release > 0.34
              ? 13
              : 14
            : attacking
              ? strikePose()
              : motion.land > 0 && !air
                ? 7
                : player.carry
                  ? combatState.grabAge < 0.23
                    ? 12
                    : 13
                  : idle;
  let sp = beasts[motion.hero][pose];
  let ht =
    [213, 196, 215][motion.hero] *
    [
      1, 0.94, 0.93, 0.92, 0.94, 1.1, 1.03, 0.76, 0.94, 0.96, 0.95, 1.07, 0.79,
      1.16, 1, 1,
    ][pose];
  let scale = Math.min(
    ht / sp.height,
    (motion.hero === 1 ? 333 : 296) / sp.width,
  );
  let w = sp.width * scale,
    h = sp.height * scale;
  let foot = [0.48, 0.58, 0.49][motion.hero];
  let left = -w * foot,
    base = 0;
  if (pose === 0) h += Math.sin(world.time * 3) * 2.4;
  if (move && pose !== 4 && !attacking)
    base -= Math.abs(Math.sin(motion.phase * 1.2)) * [5, 8, 4][motion.hero];
  if ((pose === 5 || pose === 6) && !attacking) left = 71 - w;
  if (pose === 8) left -= 13;
  if (pose === 9 || pose === 14) left = 162 - w;
  if (pose === 10) left += 14;
  if (
    attacking &&
    combatState.airStrike &&
    combatState.smash === "down" &&
    pose === 10
  )
    base = 7;
  if (pose === 15) left -= 15;
  ctx.save();
  ctx.translate(Math.round(player.x), Math.round(player.y));
  ctx.scale(player.dir, 1);
  if (player.hurt > 0.05 && Math.floor(world.time * 12) % 2)
    ctx.globalAlpha = 0.65;
  drawSmash();
  if (player.hit > 0 && combatState.smash === "run")
    ctx.transform(1, 0, -0.15, 1, 0, 0);
  if (pose === 11) glow(0, -100, 165, palette[motion.hero] + "99");
  if (motion.fly && !attacking && !combatState.release) {
    let beat = [0, 1, 2, 3, 3, 2, 1][
      Math.min(6, Math.floor((world.time - player.flapAt) * 12))
    ];
    let idx = Math.max(
        beat,
        player.y + world.lift < 225 ? 2 : player.y + world.lift < 275 ? 1 : 0,
      ),
      wing = wings[idx],
      size = 302 / wing.width;
    ctx.drawImage(
      wing,
      -162,
      -111 - [286, 196, 116, 62][idx] * 0.54,
      302,
      size * wing.height,
    );
  } else
    ctx.drawImage(
      sp,
      Math.round(left),
      Math.round(base - h),
      Math.round(w),
      Math.round(h),
    );
  ctx.restore();
  if (player.carry) thing(player.carry);
  customDraw();
  drawImpact();
}
export function tickRig(dt: number, dx: number, dy: number) {
  let active = player.wall ? dy : dx;
  motion.stride = mix(motion.stride, active ? 1 : 0, 1 - Math.exp(-dt * 16));
  motion.wallMix = mix(
    motion.wallMix,
    player.wall ? 1 : player.mantle ? 1 - ease(player.mantle.u) : 0,
    1 - Math.exp(-dt * 16),
  );
  motion.phase +=
    motion.stride * dt * (player.wall ? 8.5 * Math.sign(-dy || 1) : 11);
}
export function carryPosition() {
  let lift = ease((combatState.grabAge - 0.1) / 0.41),
    u = combatState.release ? (0.55 - combatState.release) / 0.3 : 0;
  let x =
      [-4, 18, 12][motion.hero] -
      28 * ease(u * 2) +
      190 * ease((u - 0.45) / 0.55),
    y = [-237, -205, -237][motion.hero] - 16 * Math.sin(u * 3.14) + 57 * u;
  let tx = player.x + player.dir * x,
    ty = player.y + y;
  if (combatState.origin && lift < 1) {
    tx = mix(combatState.origin.x, tx, lift);
    ty = mix(combatState.origin.y, ty, lift) - 42 * Math.sin(lift * Math.PI);
  }
  return { x: tx, y: ty };
}
