import type {
  Player,
  Actor,
  Building,
  Point,
  Aim,
  Smash,
  Impact,
  Jet,
  Fragment,
  Spark,
  Popup,
  Token,
  Burst,
  Sprite,
  Debris,
} from "./model";
import { clamp } from "./geometry";

export const names = [
    "MANHATTAN",
    "POLICE",
    "ARMY",
    "ALIENS",
    "TITAN MECHS",
    "CITY CLEARED",
  ],
  player: Player = {
    flapAt: 0,
    speed: 0,
    x: 585,
    y: 500,
    vy: 0,
    dir: 1,
    wall: null,
    hp: 100,
    hit: 0,
    hurt: 0,
    carry: null,
    walk: 0,
  };
export const span = 4000,
  zones = [
    "SUBURBS",
    "MIDTOWN",
    "CENTRAL PARK",
    "DOWNTOWN",
    "SKYSCRAPERS",
    "INDUSTRIAL ZONE",
    "HARBOR",
    "SECRET RESEARCH FACILITY",
  ];

export const zoneAt = (x: number) => clamp(Math.floor(x / span), 0, 7);
export const extras: Sprite[] = [],
  ruins: Sprite[] = [];

export const duration = 300;
export const totals = {
  bosses: 0,
  hits: 0,
  buildings: 0,
  objects: 0,
  enemies: 0,
  waves: 0,
};
export const fmt = (n: number) => n.toLocaleString("en-US");
export const props: Sprite[] = [],
  flames: Sprite[] = [],
  tokens: Token[] = [],
  bonus = [0, 0, 0],
  perkNames = ["SPEED", "DOUBLE PUNCH", "SHIELD"],
  tints = ["#48eaff", "#ff7046", "#dc91ff"];
export const items = [
  "iceTruck",
  "shelter",
  "newsstand",
  "gazebo",
  "fountain",
  "subway",
  "excavator",
  "containers",
  "rover",
];
export const widths = [149, 144, 135, 168, 148, 123, 188, 190, 175];
export const foliage: Sprite[] = [];

export const water: Sprite[] = [];
export const alertThreshold = 12,
  quietDelay = 8;

export const bossFrames: Sprite[][] = [];
export const locomotion: Record<number, Sprite[]> = {};
export const debris: Debris[] = [],
  bursts: Burst[] = [],
  art: Record<string, Sprite[]> = {};
export const roster = ["Brutus", "Cinder", "Havoc"],
  beasts: Sprite[][] = [],
  palette = ["#42efdf", "#ff793f", "#ffc541"];

export const mix = (a: number, b: number, f: number) => a + (b - a) * f,
  ease = (t: number) => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
export const kits: { q: [string, number] }[] = [
  { q: ["RIP WALL", 5] },
  { q: ["FIRE", 5] },
  { q: ["CHARGE", 5] },
];
export const timers = kits.map(() => ({ q: 0 })),
  wings: Sprite[] = [];

export const images = {
  atlas: new Image(),
  plates: [] as HTMLImageElement[],
  blocks: [] as Sprite[],
};

export const controls = {
  keys: {} as Record<string, boolean>,
  audio: undefined as AudioContext | undefined,
};

export const game = {
  muted: false,
  score: 0,
  paused: false,
  started: false,
  banner: "",
  bannerT: 0,
  rush: true,
  home: true,
  loaded: false,
  elapsed: 0,
  finished: false,
  best: 0,
  record: false,
  menu: false,
  cursor: 0,
};

export const particles = {
  bits: [] as Fragment[],
  jets: [] as Jet[],
  fx: [] as Spark[],
  words: [] as Popup[],
};

export const world = {
  buildings: [] as Building[],
  things: [] as Actor[],
  time: 0,
  cam: 0,
  lift: 0,
  district: 0,
  seen: 1,
};

export const wanted = { level: 0, kills: 0, spawn: 0, heat: 0, quiet: 0 };

export const combatState = {
  smash: "side" as Smash,
  airStrike: false,
  impact: null as Impact | null,
  queuedDirection: null as Smash | null,
  grabAge: 0,
  release: 0,
  queued: false,
  origin: undefined as Point | undefined,
  strike: false,
};

export const motion = {
  flinch: 0,
  land: 0,
  hero: 0,
  phase: 0,
  stride: 0,
  wallMix: 0,
  cooldowns: timers[0],
  moves: kits[0],
  fly: false,
  rushTime: 0,
  dashDir: 1,
  fire: 0,
  aim: null as Aim | null,
};
