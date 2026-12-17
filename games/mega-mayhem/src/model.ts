export interface Point {
  x: number;
  y: number;
}
export interface Building {
  x: number;
  w: number;
  n: number;
  z: number;
  j: number;
  skin: number;
  style: number;
  limit: number;
  tiles: number[];
  damage: number;
  fall: number;
  dead: boolean;
  lean: number;
  last: number;
  broken: number;
}
export interface Actor extends Point {
  type: string;
  phase: number;
  variant: boolean;
  v: number;
  tier: number;
  vy: number;
  hp: number;
  cool: number;
  fly: boolean;
  dead?: boolean;
  thrown?: boolean;
  age: number;
  roof?: Building;
  seed?: number;
  bounds?: [number, number];
  home?: number;
  base: number;
  local?: boolean;
  retreat?: number;
  streetWidth?: number;
  radius?: number;
  hidden?: boolean;
  bounce?: number;
  skin?: number;
  style?: number;
  w?: number;
  h?: number;
}
export interface Player extends Point {
  vy: number;
  dir: number;
  hp: number;
  hit: number;
  hurt: number;
  walk: number;
  jump?: number;
  speed: number;
  flapAt: number;
  wall: Building | null;
  roof?: Building | null;
  carry: Actor | null;
  mantle?:
    (Point & { b: Building; dir: number; end: number; u: number }) | null;
}
export interface Boss extends Point {
  name: string;
  z: number;
  hp: number;
  max: number;
  dir: number;
  cool: number;
  wind: number;
  hit: number;
  flash: number;
  h: number;
  power: number;
  range: number;
  pace: number;
  beat?: number;
  vy?: number;
}
export interface Aim extends Point {
  b?: Building;
  rank?: number;
  dir?: number;
  startX?: number;
  startY?: number;
  endX?: number;
  endY?: number;
  hit?: boolean;
  bossHit?: boolean;
}
export type Smash = "up" | "down" | "side" | "run";
export interface Impact extends Point {
  t: number;
  slam: boolean;
  up: boolean;
  dir: number;
  base: number;
}
export interface Jet extends Point {
  born: number;
  life: number;
}
export interface Particle extends Point {
  vx: number;
  vy: number;
  life: number;
}
export interface Fragment extends Particle {
  w: number;
  h: number;
  angle: number;
  color: string;
  leaf?: boolean;
}
export interface Spark extends Particle {
  k: number;
  s: number;
}
export interface Popup extends Point {
  t: string;
  color: string;
  life: number;
}
export interface Token extends Point {
  id: number;
  born: number;
  spent?: boolean;
}
export interface Burst extends Point {
  t: number;
  color: string;
  radius: number;
  kind: string;
}
export type Sprite = HTMLCanvasElement;
export type Debris = Particle & {
  w: number;
  h: number;
  r: number;
  spin: number;
} & (
    | {
        parachute: true;
        wheel?: false;
        a: Sprite;
        open: number;
        sway: number;
        cloth: string;
      }
    | { parachute?: false; wheel: true }
    | { parachute?: false; wheel?: false; rotor: true }
    | {
        parachute?: false;
        wheel?: false;
        rotor?: false;
        a: Sprite;
        sx: number;
        sy: number;
        sw: number;
        sh: number;
      }
  );
export interface Score {
  id: string;
  points: number;
  name: string;
  monster: string;
}
