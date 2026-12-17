import type { Actor, Building } from "./model";
import { rand, GROUND } from "./geometry";

import { world, span, player, widths, items, zoneAt } from "./state";
export function make(x: number, y: number, type: string, v = 0, tier = 0) {
  let o: Actor = {
    age: 0,
    base: y,
    phase: rand() * 4,
    variant: v < 0,
    x,
    y,
    type,
    v,
    tier,
    vy: 0,
    hp: tier > 2 ? 2 : 1,
    cool: 1.5,
    fly: type === "ufo" || type === "heli",
  };
  world.things.push(o);
  return o;
}
export const layouts = [
  [0, 1, 2, null, 0, 2, 1, 0, null, 1, 0, 2],
  [5, 3, 4, -3, 5, -1, 4, 3, -4, 5, -2, 3],
  Array(10).fill(null),
  [-1, 9, -2, -4, 9, -1, -4, -2, 9, -1, 3, -3],
  [-3, -3, -3, null, -3, -3, -3, -3, null, -3, -3, -3],
  [10, 6, 7, null, 6, 10, 7, 6, 10, null, 6, 7],
  [7, 10, null, 7, 10, 7, null, 10, 7, 10, null, 7],
  [8, 11, null, 8, 11, 8, 11, null, 8, 11, 8, 11],
];
// Each pair marks a free stretch of sidewalk and its prop, in district coordinates.
export const streets = [
  [
    [787, 0],
    [1575, 1],
    [2365, 0],
    [3180, 1],
  ],
  [
    [388, 1],
    [1190, 5],
    [1590, 2],
    [2390, 1],
    [3190, 2],
    [3590, 5],
  ],
  [
    [230, 3],
    [1030, 4],
    [1420, 4],
    [1830, 0],
    [2630, 3],
    [3430, 4],
  ],
  [
    [390, 5],
    [790, 2],
    [1590, 1],
    [2390, 5],
    [2790, 2],
    [3590, 1],
  ],
  [
    [400, 1],
    [950, 4],
    [1600, 5],
    [2000, 2],
    [2550, 4],
    [3200, 1],
  ],
  [
    [380, 6],
    [1030, 7],
    [1570, 6],
    [2380, 7],
    [3020, 6],
  ],
  [
    [380, 7],
    [620, 6],
    [1410, 7],
    [2180, 6],
    [3010, 7],
    [3780, 6],
  ],
  [
    [380, 8],
    [1020, 7],
    [1410, 8],
    [2200, 8],
    [3000, 7],
    [3770, 8],
  ],
];
export function createCity() {
  for (let z = 0; z < 8; z++)
    for (let j = 0; j < layouts[z].length; j++) {
      let skin = layouts[z][j],
        x =
          z * span +
          (z === 2
            ? 400 * j + 55
            : Math.round((span * j) / 12) +
              [34, 8, 13, 6, 37, 9, 12, 32, 8, 10, 39, 10][j]);
      let h = [4, 4, 4, 4, 5, 4, 5, 3, 5, 5, 4, 5];
      let n =
        z === 4
          ? [10, 15, 9, 0, 12, 17, 9, 14, 0, 11, 16, 12][j]
          : skin === null
            ? 0
            : skin >= 0
              ? h[skin]
              : z === 3
                ? 6 + (j % 4)
                : 5;
      let w =
        z === 4 ? 302 : skin === 8 ? 265 : skin === 7 ? 263 : 282 + (j % 3) * 8;
      if (n) {
        let b: Building = {
          last: 0,
          broken: 0,
          lean: 0,
          x,
          w,
          n,
          z,
          j,
          skin,
          style: -skin - 1,
          limit: n,
          tiles: Array(n * 4).fill(2),
          damage: 0,
          fall: 0,
          dead: false,
        };
        world.buildings.push(b);
        if ((z === 3 || z === 4) && j % 3 === 0)
          make(x + w * 0.57, GROUND - n * 58, "tank").roof = b;
      }
      if (z === 2) {
        make(x, GROUND, "tree").seed = j % 6;
        make(x + 124, GROUND, "bench").seed = j % 3;
        if (j % 4 === 3) make(x + 270, GROUND, "tree").seed = 2;
        if (j % 3 === 1) make(x + 215, GROUND, "hydrant");
      } else if (z === 0 && skin === null) {
        make(x + 68, GROUND, "tree").seed = j === 3 ? 3 : 2;
        make(x + 223, GROUND, "spring");
      } else if (z === 5 || z === 6) {
        make(x + 268, GROUND, "fuel");
        make(x + 307, GROUND, "fuel");
        if (!n) make(x + 100, GROUND, "crate");
      } else if (z === 7) {
        make(x + 288, GROUND, "cell");
        if (!n && j !== 9) make(x + 100, GROUND, "cell");
      } else if (z === 4 && !n) make(x + 126, GROUND, "spring");
      else if (j % 2 === 0) make(x + 285, GROUND, "hydrant");
      if ([0, 1, 3, 5].includes(z) && j % 6 !== 5) {
        let car = make(
          x + 75,
          GROUND,
          j % 4 === 0 && z !== 3 ? "bus" : "taxi",
          j % 2 === 0 ? 43 : -56,
        );
        car.bounds = [z * span + 70, (z + 1) * span - 70];
      }
      for (let k = 0; k < (z === 3 ? 3 : 2); k++) {
        let npc = make(x + 146 * k + 108, GROUND, "person", k % 2 ? -34 : 46);
        npc.bounds = [z * span + 12, (z + 1) * span - 12];
      }
    }
  player.x = 391;
  player.y = GROUND;
  player.wall = null;
  make(407, GROUND, "taxi");
  for (let z = 0; z < 8; z++) {
    for (let i = 0; i < 8; i++)
      if (z < 4 || z === 6) make(z * span + 35 + i * 500, GROUND, "lamp");
    for (let [kind, x, y] of [
      ["mine", 1150, 421],
      ["drone", 2600, 344],
    ] as const) {
      let a = make(z * span + x, y, kind);
      a.home = a.x;
      a.base = y;
    }
  }

  streets.forEach((row, z) => {
    for (let [offset, id] of row) {
      let x = z * span + offset,
        w = id === 4 && z === 2 ? 202 : widths[id];
      let left = world.buildings
          .filter((b) => b.z === z && b.x + b.w / 2 < x)
          .at(-1),
        right = world.buildings.find((b) => b.z === z && b.x + b.w / 2 > x);
      if (left && right && right.x - left.x - left.w < 300)
        x = (left.x + left.w + right.x) / 2;
      world.things = world.things.filter(
        (o) =>
          o.y !== GROUND ||
          ![
            "bench",
            "lamp",
            "hydrant",
            "fuel",
            "crate",
            "cell",
            "spring",
          ].includes(o.type) ||
          Math.abs(o.x - x) > w / 2 + 20,
      );
      let o = make(x, GROUND, items[id]);
      o.streetWidth = w;
    }
  });
  // Place park furniture on the sidewalk, leaving room for the paths and fountain basins.
  let occupied = world.things.filter(
    (o) =>
      o.streetWidth ||
      o.type === "lamp" ||
      o.type === "hydrant" ||
      o.type === "spring",
  );
  for (let o of world.things.filter(
    (o) => o.type === "tree" || o.type === "bench",
  )) {
    let tree = o.type === "tree",
      radius = tree ? 46 : 51;
    let dx = [
      0, 30, -30, 60, -60, 90, -90, 120, -120, 155, -155, 190, -190, 225, -225,
    ].find(
      (d) =>
        zoneAt(o.x + d) === zoneAt(o.x) &&
        occupied.every(
          (a) =>
            Math.abs(a.x - o.x - d) >
            radius + (a.radius || (a.streetWidth ?? 0) / 2 || 18),
        ),
    );
    if (dx === undefined) {
      o.hidden = true;
      continue;
    }
    o.x += dx;
    o.radius = radius;
    occupied.push(o);
  }
  world.things = world.things.filter((o) => !o.hidden);
}
