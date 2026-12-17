import { sound } from "./audio";
import {
  world,
  tokens,
  bonus,
  player,
  perkNames,
  tints,
  flames,
  game,
} from "./state";
import { rand, pick, clamp, CITY_WIDTH, GROUND } from "./geometry";
import { glow, ctx, rect, label } from "./canvas";
import { pop, scatter } from "./effects";
export let nextDrop = 0;
export function tryDrop(x: number, y: number, chance: number) {
  if (world.time < nextDrop || rand() >= chance) return;
  nextDrop = world.time + 18;
  let id = pick([0, 1, 2]);
  tokens.push({
    x: clamp(x, 50, CITY_WIDTH - 50),
    y: clamp(y - 85, -520, GROUND - 85),
    id,
    born: world.time,
  });
}
export function pickupStep(dt: number) {
  while (
    tokens.length &&
    (tokens[0].spent || world.time - tokens[0].born >= 14)
  )
    tokens.shift();
  for (let i = 0; i < 3; i++) bonus[i] = Math.max(0, bonus[i] - dt);
  for (let t of tokens)
    if (
      !t.spent &&
      world.time - t.born >= 0.45 &&
      Math.abs(t.x - player.x) < 86 &&
      Math.abs(t.y - player.y + 106) < 122
    ) {
      t.spent = true;
      bonus[t.id] = [9, 10, 8][t.id];
      pop(player.x, player.y - 220, perkNames[t.id]);
      sound("pickup");
      scatter(t.x, t.y, 12, [tints[t.id], "#ffffdf"]);
    }
  if (bonus[2]) player.hurt = Math.max(0.04, player.hurt);
}
export function drawTokens() {
  for (let t of tokens)
    if (!t.spent && t.x > world.cam - 60 && t.x < world.cam + 1500) {
      let age = world.time - t.born;
      if (age > 12 && Math.floor(age * 8) % 2) continue;
      let y =
        t.y +
        Math.sin(world.time * 4 + t.x) * 9 -
        63 * Math.sin(Math.PI * Math.min(1, age / 0.55));
      glow(t.x, y, 58, tints[t.id]);
      ctx.drawImage(flames[6 + t.id], t.x - 31, y - 31, 62, 62);
    }
}
export function perkHud() {
  if (!game.finished) {
    let y = game.rush ? 215 : 146;
    for (let i = 0; i < 3; i++)
      if (bonus[i]) {
        rect(14, y, 245, 36, "#09142de6");
        ctx.drawImage(flames[6 + i], 18, y + 2, 32, 32);
        label(
          perkNames[i] + " " + Math.ceil(bonus[i]) + "s",
          56,
          y + 24,
          17,
          tints[i],
          "left",
        );
        y += 40;
      }
  }
}
