import { sound } from "./audio";
import type { Actor, Building } from "./model";
import { GROUND, rand, pick, clamp } from "./geometry";

import { lip } from "./physics";
import { scatter, explode, pop, breakSprite } from "./effects";
import {
  world,
  totals,
  game,
  player,
  items,
  art,
  particles,
  wanted,
} from "./state";
import { mayhem, advance } from "./enemies";
import { make } from "./city";
import { tryDrop } from "./pickups";
import { breakProp } from "./props";
export function damage(b: Building, x: number, y: number, power: number) {
  if (b.dead || b.fall) return;

  const metal = b.z >= 5,
    glass = b.z === 4,
    wood = b.z === 0;
  const colors = wood
    ? ["#f6c07c", "#9f4935", "#ece6d2"]
    : glass
      ? ["#b6faff", "#72caff", "#3189e8"]
      : metal
        ? ["#71849e", "#b3b6ae", "#ffb454"]
        : ["#925275", "#ffac65", "#586492"];
  let choices = [];
  for (let row = 0; row < b.n; row++)
    for (let col = 0; col < 4; col++) {
      let id = row * 4 + col;
      if (!b.tiles[id]) continue;
      let cx = b.x + ((col + 0.5) * b.w) / 4,
        cy = GROUND - row * 58 - 29;
      if (row === b.n - 1 && (col === 0 || col === 3) && lip(b) > cy) continue;
      choices.push({
        id,
        row,
        col,
        cx,
        cy,
        d: Math.hypot(x - cx, y - cy) + Math.random() * 15,
      });
    }
  choices.sort((a, b) => a.d - b.d);
  let first = choices[0];
  if (!first) return;
  let batch = choices
    .sort(
      (a, q) =>
        Math.hypot(a.cx - first.cx, a.cy - first.cy) -
        Math.hypot(q.cx - first.cx, q.cy - first.cy),
    )
    .slice(0, 2 + ((b.damage + b.j) % 2));
  for (let part of batch) {
    b.tiles[part.id] = 0;
    scatter(part.cx, part.cy, 13, colors);
  }
  sound(wood ? "wood" : glass ? "glass" : metal ? "metal" : "brick");
  b.damage++;
  b.last = world.time;
  totals.hits++;
  game.score += 250;
  explode(first.cx, first.cy, power > 1 ? 1.05 : 0.64);
  pop(first.cx, first.cy - 38, "+" + 250);
  mayhem(b.damage === b.limit ? 3 : 1);
  if (b.damage >= b.limit) {
    sound("collapse");
    b.fall = 0.01;
    b.lean = x < b.x + b.w / 2 ? -1 : 1;
    for (let o of world.things)
      if (o.roof === b && o !== player.carry && !o.thrown) {
        o.thrown = true;
        o.age = 0;
        o.v = b.lean * 245;
        o.vy = -145;
      }
    if (b.skin === 8)
      make(b.x + b.w / 2, GROUND - 190, "ufo", 0, 3).local = true;
    if (b.skin === 11) make(b.x + b.w / 2, GROUND, "mech", 0, 4).local = true;
    if (b.skin === 7)
      scatter(b.x + b.w / 2, GROUND - 55, 40, [
        "#ad241c",
        "#ffd94d",
        "#198db3",
      ]);
    game.score += 1500;
    totals.buildings++;
    tryDrop(b.x + b.w / 2, GROUND, 0.15);
    pop(x, y - 100, "COLLAPSE!");
    if (player.wall === b) player.wall = null;
    if (player.roof === b) player.roof = null;
  }
}
export function destroy(o: Actor) {
  if (o.dead) return;
  o.dead = true;
  game.score += o.tier ? 500 : 100;
  totals[o.tier ? "enemies" : "objects"]++;
  mayhem(
    o.type === "person"
      ? 0.25
      : o.type === "bus" || o.type === "taxi"
        ? 1.5
        : 0.5,
  );

  if (o.type !== "person") tryDrop(o.x, o.y, o.tier ? 0.1 : 0.03);
  if (items.includes(o.type)) breakProp(o);
  else if (o.type === "cell") {
    player.hp = Math.min(100, player.hp + 30);
    scatter(o.x, o.y, 40, ["#55fffb", "#ededff"]);
    pop(o.x, o.y - 100, "+30 HP");
    sound("heal");
  } else if (art[o.type]) breakSprite(o);
  else if (o.type === "hydrant" || o.type === "tank") {
    particles.jets.push({ born: world.time, x: o.x, y: o.y, life: 4 });
    sound("water");
    pop(o.x, o.y - 55, "SPLASH!");
  } else if (o.type === "tree") {
    let leaves = [
      ["#8bac33", "#f9dc66"],
      ["#ffd147", "#f25618"],
      ["#729936", "#cddf46"],
      ["#ffcace", "#fff6e2"],
      ["#508f38", "#dae467"],
      ["#427693", "#a5dbbb"],
    ][o.seed ?? 0];
    scatter(o.x, o.y - 38, 12, ["#77422d", "#f7ad68"]);
    for (let i = 0; i < 32; i++)
      particles.bits.push({
        leaf: true,
        x: o.x + rand() * 130 - 65,
        y: o.y - 80 - rand() * 90,
        vx: rand() * 210 - 105,
        vy: -rand() * 140,
        w: 6 + rand() * 6,
        h: 5,
        angle: rand() * 6,
        color: pick(leaves),
        life: 3.6,
      });
    sound("wood");
  } else if (o.type === "bench") {
    scatter(
      o.x,
      o.y - 28,
      17,
      o.seed === 1 ? ["#183341", "#7fd5c7"] : ["#994729", "#ed9b42", "#303042"],
    );
    sound("wood");
  } else if (o.type !== "person") {
    explode(o.x, o.y - 20, o.type === "fuel" ? 1.6 : 0.68);
    scatter(o.x, o.y - 30, 14, ["#fa6b24", "#30304e", "#f7c451"]);
    if (o.type === "fuel") {
      pop(o.x, o.y - 120, "CHAIN BLAST!");
      for (let b of world.buildings)
        if (o.x > b.x - 175 && o.x < b.x + b.w + 175)
          damage(b, clamp(o.x, b.x, b.x + b.w), GROUND - 35, 2);
      for (let a of world.things)
        if (
          !a.dead &&
          a !== player.carry &&
          Math.hypot(a.x - o.x, a.y - o.y) < 178
        )
          destroy(a);
    }
  }

  if (
    !o.local &&
    !o.retreat &&
    o.tier === wanted.level &&
    wanted.level &&
    wanted.level < 5 &&
    ++wanted.kills >= 3
  ) {
    player.hp = Math.min(100, player.hp + 30);
    advance();
  }
}
export function updateCollapses(dt: number) {
  for (let b of world.buildings)
    if (b.fall && !b.dead) {
      b.fall += dt;
      if (rand() < dt * 6)
        explode(
          b.x + rand() * b.w,
          GROUND - b.n * 58 * (1 - b.fall / 1.45),
          0.8,
        );
      if (b.fall >= 1.45) {
        b.dead = true;
        b.broken = world.time;
        for (let o of world.things)
          if (
            !o.dead &&
            o !== player.carry &&
            o.x > b.x - 25 &&
            o.x < b.x + b.w + 25 &&
            o.y > GROUND - 110
          )
            destroy(o);
        scatter(b.x + b.w / 2, GROUND - 50, 46, [
          "#764e62",
          "#c28568",
          "#636d91",
        ]);
        explode(b.x + b.w / 2, GROUND - 45, 1.6);
        player.hp = Math.min(100, player.hp + 12);
      }
    }
}
