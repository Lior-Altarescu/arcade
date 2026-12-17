import { wanted, world, player, motion } from "./state";
import { rand, clamp, pick, CITY_WIDTH, GROUND } from "./geometry";
import { sound } from "./canvas";
import { make } from "./city";
import { carryPosition } from "./monster";
import { activeBoss, hitBoss } from "./bosses";
import { explode, scatter, pop } from "./effects";
import { destroy, damage } from "./destruction";
import { blast } from "./combat";
import { enemyHit } from "./enemies";
export function updateActors(dt: number) {
  if (
    wanted.level > 0 &&
    wanted.level < 5 &&
    (wanted.spawn -= dt) <= 0 &&
    world.things.filter((o) => o.tier && !o.local && !o.retreat && !o.dead)
      .length < 5
  ) {
    let t = ["", "police", rand() < 0.5 ? "heli" : "army", "ufo", "mech"][
      wanted.level
    ];
    make(
      clamp(player.x + pick([-650, 700]), 30, CITY_WIDTH - 30),
      t === "ufo" || t === "heli" ? 180 : GROUND,
      t,
      0,
      wanted.level,
    );
    wanted.spawn = 2.6;
  }
  for (let o of world.things) {
    if (o.dead) continue;
    if (o === player.carry) {
      Object.assign(o, carryPosition());
      continue;
    }
    if (o.thrown) {
      o.age += dt;
      o.x += o.v * dt;
      o.vy += 680 * dt;
      o.y += o.vy * dt;
      let b = world.buildings.find(
        (b) =>
          !b.dead &&
          !b.fall &&
          o.x > b.x &&
          o.x < b.x + b.w &&
          o.y > GROUND - b.n * 58,
      );
      let foe = activeBoss();
      if (
        foe &&
        o.age > 0.045 &&
        Math.abs(foe.x - o.x) < 90 &&
        o.y >= foe.y - foe.h - 14 &&
        o.y <= foe.y + 32
      ) {
        hitBoss(foe, o.type === "heavy" ? 4 : 2);
        if (o.type === "heavy") {
          o.dead = true;
          explode(o.x, o.y, 1.2);
        } else destroy(o);
        continue;
      }
      let target = world.things.find(
        (q) =>
          q !== o &&
          q !== player.carry &&
          (q.tier || q.type === "fuel") &&
          !q.dead &&
          Math.abs(q.x - o.x) < 50 &&
          Math.abs(q.y - o.y) < 80,
      );
      if (o.type === "heavy") {
        if (
          o.age > 0.17 &&
          (b || target || o.y >= GROUND || o.x <= 0 || o.x >= CITY_WIDTH)
        ) {
          o.dead = true;
          scatter(o.x, o.y - 45, 34, ["#633343", "#b67c64", "#d7b188"]);
          explode(o.x, o.y - 65, 1.4);
          blast(o.x, o.y - 65, 225, "#ffce4a");
        }
        continue;
      }
      if (
        o.age > 0.12 &&
        (target || b || o.y >= GROUND || o.x < 0 || o.x > CITY_WIDTH)
      ) {
        if (target) destroy(target);
        if (b) damage(b, o.x, o.y, 2);
        destroy(o);
      }
      continue;
    }
    if (o.home !== undefined) {
      let mine = o.type === "mine";
      o.x = o.home + (mine ? 0 : Math.sin(world.time * 1.35) * 207);
      o.y =
        o.base +
        Math.sin(world.time * (mine ? 2.4 : 1.7) + o.home) * (mine ? 24 : 116);
      if (
        Math.abs(o.x - player.x) < 89 &&
        Math.abs(o.y - 40 - (player.y - 109)) < 115 &&
        player.hurt <= 0
      ) {
        enemyHit(o);
        if (mine) {
          o.dead = true;
          explode(o.x, o.y, 0.8);
        } else pop(o.x, o.y - 88, "ZAP!");
      }
      continue;
    }
    if (
      !motion.rushTime &&
      !motion.fly &&
      o.type === "spring" &&
      Math.abs(o.x - player.x) < 68 &&
      player.y >= GROUND - 48 &&
      player.vy >= 0 &&
      !player.wall
    ) {
      o.bounce = world.time;
      player.y = GROUND - 50;
      player.vy = -1130;
      sound(540, 0.4, "triangle");
    }
    if (o.tier) {
      if (o.retreat) {
        o.x += o.retreat * 360 * dt;
        if (o.fly) o.y -= 180 * dt;
        if (
          o.x < 0 ||
          o.x > CITY_WIDTH ||
          Math.abs(o.x - player.x) > 1100 ||
          o.y < -200
        )
          o.dead = true;
        continue;
      }
      let dx = player.x - o.x;
      if (o.local && Math.abs(dx) > 1450) continue;
      if (Math.abs(dx) > 1450) o.x = player.x - Math.sign(dx) * 700;
      if (Math.abs(dx) > 65) o.x += Math.sign(dx) * (95 + o.tier * 16) * dt;
      if (o.fly) o.y += (player.y - 100 - o.y) * dt * 2;
      o.cool -= dt;
      if (
        Math.abs(dx) < 112 &&
        Math.abs(o.y - player.y) < 250 &&
        o.cool < 0 &&
        player.hurt < 0
      ) {
        enemyHit(o);
      }
    } else {
      if (
        o.type === "person" &&
        Math.abs(o.x - player.x) < 185 &&
        player.y > GROUND - 205
      )
        o.v = o.x < player.x ? -89 : 89;
      o.x += o.v * dt;
      if (o.bounds) {
        if (o.x < o.bounds[0]) o.v = Math.abs(o.v);
        if (o.x > o.bounds[1]) o.v = -Math.abs(o.v);
      } else if (o.x < 0 || o.x > CITY_WIDTH) o.v *= -1;
    }
  }
  world.things = world.things.filter((o) => !o.dead);
}
