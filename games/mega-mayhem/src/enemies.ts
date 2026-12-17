import { sound } from "./audio";
import type { Actor } from "./model";
import {
  wanted,
  alertThreshold,
  quietDelay,
  world,
  player,
  names,
  game,
  totals,
  motion,
} from "./state";
import { say } from "./hud";
import { breakSprite, pop } from "./effects";

export function mayhem(points: number) {
  wanted.quiet = 0;
  if (wanted.level) return;
  wanted.heat = Math.min(alertThreshold, wanted.heat + points);
  if (wanted.heat >= alertThreshold) {
    wanted.heat = 0;
    advance();
  }
}
export function coolOff(dt: number) {
  wanted.quiet += dt;
  if (!wanted.level) {
    if (wanted.quiet > 3) wanted.heat = Math.max(0, wanted.heat - dt * 1.5);
    return;
  }
  if (wanted.quiet < quietDelay) return;
  wanted.level--;
  wanted.kills = 0;
  wanted.quiet = 0;
  wanted.spawn = 3;
  wanted.heat = 0;
  for (let o of world.things)
    if (!o.local && o.tier > wanted.level && !o.retreat) {
      o.retreat = o.x >= player.x ? 1 : -1;
    }
  say(wanted.level ? "WANTED  -1" : "ALL CLEAR");
}
export function advance() {
  wanted.level++;
  wanted.kills = 0;
  wanted.spawn = 0;
  say(names[wanted.level] + (wanted.level < 5 ? "  INCOMING!" : "  +5000"));
  if (wanted.level === 5) {
    game.score += 5000;
    totals.waves++;
    for (let o of world.things)
      if (o.tier && !o.dead) {
        o.dead = true;
        breakSprite(o);
        if (player.carry === o) player.carry = null;
      }
  }
  sound("alert");
}
export const hitPower: Record<string, number> = {
  police: 3,
  drone: 5,
  army: 7,
  heli: 10,
  mine: 12,
  ufo: 15,
  mech: 24,
};
export function enemyHit(o: Actor) {
  let amount = hitPower[o.type];
  motion.flinch = 0.22;
  player.hp = Math.max(0, player.hp - amount);
  player.hurt = o.home !== undefined ? 1.25 : amount >= 15 ? 1 : 0.65;
  o.cool = amount >= 15 ? 2.6 : 2;
  pop(player.x, player.y - 184, "-" + amount + " HP", "#ff6363");
  sound(amount >= 15 ? "heavyHurt" : "hurt");
}
