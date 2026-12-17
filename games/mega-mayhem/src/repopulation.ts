import { GROUND, VIEW_WIDTH } from "./geometry";
import { make } from "./city";
import { player, span, world, zoneAt, zones } from "./state";
import type { Actor } from "./model";

// Use the starting placement as a bounded supply of replacement actors. Track the
// live object by identity so a car in motion or an item in hand is never cloned.
interface Slot {
  template: Actor;
  live: Actor;
}
interface District {
  slots: Slot[];
  visits: number;
  pending: boolean;
  readyAt: number;
  deliveries: Actor[];
}
const cooldown = 25;
const safetyMargin = 200;

export function createRepopulation() {
  const districts: District[] = zones.map(() => ({
    slots: [],
    visits: 0,
    pending: false,
    readyAt: 0,
    deliveries: [],
  }));
  for (const live of world.things) {
    if (
      live.tier ||
      live.home !== undefined ||
      live.thrown ||
      live.type === "heavy"
    )
      continue;
    districts[zoneAt(live.x)].slots.push({ live, template: { ...live } });
  }
  let current = zoneAt(player.x);
  return function refreshCity() {
    const next = zoneAt(player.x);
    if (next !== current) {
      districts[current].pending = true;
      districts[next].pending = false;
      current = next;
    }
    for (const [index, d] of districts.entries()) {
      if (!d.pending || world.time < d.readyAt) continue;
      const left = index * span,
        right = left + span;
      if (
        right >= world.cam - safetyMargin &&
        left <= world.cam + VIEW_WIDTH + safetyMargin
      )
        continue;
      if (world.things.some((o) => o.thrown && o.x >= left && o.x < right))
        continue;
      if (world.buildings.some((b) => b.z === index && b.fall && !b.dead))
        continue;
      rebuild(index, d);
      d.pending = false;
      d.readyAt = world.time + cooldown;
      d.visits++;
    }
  };
}

function rebuild(index: number, d: District) {
  const ruins = world.buildings
    .filter((b) => b.z === index && b.dead)
    .sort((a, b) => a.broken - b.broken);
  // Keep some ruins visible and leave all partially damaged buildings alone.
  for (const b of ruins.slice(0, Math.min(3, Math.ceil(ruins.length / 2)))) {
    b.damage = b.fall = b.lean = b.last = b.broken = 0;
    b.tiles.fill(2);
    b.dead = false;
  }
  const missing = d.slots.filter(
    ({ live, template }) =>
      live.dead && live !== player.carry && !template.roof?.dead,
  );
  // Bring back props before pedestrians. Use a rotating local order so revisits
  // don't consume random numbers used by combat or particle animations.
  const priority = (slot: Slot) =>
    Number(slot.template.type === "person") * span +
    ((slot.template.x + 701 * d.visits) % span);
  missing.sort((a, b) => priority(a) - priority(b));
  for (const slot of missing.slice(0, 10)) {
    const obj = { ...slot.template };
    if (obj.type === "tree") obj.seed = ((obj.seed ?? 0) + 1 + d.visits) % 6;
    if (obj.type === "bench") obj.seed = ((obj.seed ?? 0) + 1 + d.visits) % 3;
    if (obj.type === "taxi" || obj.type === "bus") obj.v = -obj.v;
    world.things.push(obj);
    slot.live = obj;
  }
  // Even an untouched district gets a couple of fresh targets. They stay in
  // their own district, and only destroyed deliveries can be replaced.
  d.deliveries = d.deliveries.filter((o) => !o.dead);
  const start = index * span;
  for (let i = d.deliveries.length; i < 2; i++) {
    const direction = i === 0 ? 1 : -1;
    const x = start + (i === 0 ? 360 : span - 360);
    const type = index === 2 ? "person" : (i + d.visits) % 2 ? "bus" : "taxi";
    const actor = make(
      x,
      GROUND,
      type,
      direction * (type === "person" ? 42 : 68),
    );
    actor.bounds = [start + 85, start + span - 85];
    d.deliveries.push(actor);
  }
}
