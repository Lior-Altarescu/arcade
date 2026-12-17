import {
  world,
  game,
  controls,
  combatState,
  player,
  zoneAt,
  motion,
  mix,
} from "./state";
import { pickupStep } from "./pickups";
import { updateDestruction, updateParticles } from "./effects";
import { movePlayer } from "./physics";
import { tickRig } from "./monster";
import { actions } from "./combat";
import { bossStep } from "./bosses";
import { coolOff } from "./enemies";
import { clamp, GROUND, VIEW_WIDTH, CITY_WIDTH } from "./geometry";

import { updateCollapses } from "./destruction";
import { updateActors } from "./actors";
export function update(dt: number) {
  world.time += dt;
  pickupStep(dt);
  updateDestruction(dt);
  game.bannerT -= dt;
  const { dx, dy } = movePlayer(dt);
  tickRig(dt, dx, dy);
  if (
    controls.keys.j &&
    !combatState.strike &&
    player.hit <= 0 &&
    !combatState.queued
  ) {
    combatState.queued = true;
    combatState.queuedDirection = null;
  }
  actions(dt);
  bossStep(dt);
  coolOff(dt);
  world.district = zoneAt(player.x);
  world.seen |= 1 << world.district; // Let Cinder rise through the last stretch of sky while keeping fast falls visible.
  let targetLift = clamp(294 - player.y, 0, motion.fly ? 586 : 730);
  world.lift = clamp(
    mix(world.lift, targetLift, 1 - Math.exp(-dt * 9)),
    Math.max(0, (motion.fly ? 171 : 205) - player.y),
    GROUND - player.y,
  );
  world.cam = clamp(
    clamp(
      mix(world.cam, player.x - 620, 1 - Math.exp(-dt * 6)),
      player.x - VIEW_WIDTH + 195,
      player.x - 195,
    ),
    0,
    CITY_WIDTH - VIEW_WIDTH,
  );
  updateCollapses(dt);
  updateActors(dt);
  updateParticles(dt);
}
