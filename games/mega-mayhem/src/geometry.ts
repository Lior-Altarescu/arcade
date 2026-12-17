export const GROUND = 742,
  VIEW_WIDTH = 1440,
  CITY_WIDTH = 32000,
  rand = Math.random,
  clamp = (v: number, l: number, h: number) => Math.min(h, Math.max(l, v)),
  pick = <T>(a: T[]) => a[Math.floor(rand() * a.length)];
