import { game } from "./state";

// A short pitch sweep or filtered noise burst. All timings are in seconds.
type Layer = [
  wave: OscillatorType | "noise",
  startHz: number,
  endHz: number,
  duration: number,
  gain: number,
  delay?: number,
  attack?: number,
];
function chime(notes: number[], step = 0.085): Layer[] {
  return notes.map((hz, i) => ["triangle", hz, hz, step * 2.6, 0.18, i * step]);
}
function debris(count: number, base: number): Layer[] {
  return Array.from({ length: count }, (_, i) => [
    "noise",
    base * (1 + ((i * 7) % 11) / 8),
    base * 0.45,
    0.11,
    0.18 / (1 + i * 0.14),
    0.035 + i * i * 0.009,
  ]);
}
const cues = {
  punch: [
    ["noise", 480, 2300, 0.085, 0.31],
    ["triangle", 225, 68, 0.16, 0.29, 0.035],
  ],
  uppercut: [
    ["noise", 410, 3400, 0.15, 0.37, 0, 0.04],
    ["triangle", 140, 420, 0.14, 0.17],
  ],
  dashHit: [
    ["noise", 1800, 380, 0.16, 0.36],
    ["triangle", 186, 48, 0.21, 0.35, 0.025],
  ],
  slam: [
    ["noise", 2300, 130, 0.35, 0.55],
    ["sine", 150, 41, 0.43, 0.49],
    ...debris(4, 650),
  ],
  land: [
    ["triangle", 105, 43, 0.19, 0.19],
    ["noise", 600, 180, 0.12, 0.24],
  ],
  jump: [
    ["triangle", 104, 316, 0.15, 0.16],
    ["noise", 320, 1300, 0.11, 0.13],
  ],
  flap: [
    ["noise", 290, 1700, 0.14, 0.32, 0, 0.04],
    ["noise", 1200, 180, 0.2, 0.29, 0.07],
  ],
  bounce: [
    ["triangle", 135, 800, 0.27, 0.21],
    ["sine", 270, 1600, 0.23, 0.06],
  ],
  grab: [
    ["triangle", 175, 310, 0.095, 0.2],
    ["noise", 1600, 320, 0.085, 0.28],
  ],
  throw: [
    ["noise", 280, 2800, 0.22, 0.48, 0, 0.05],
    ["triangle", 300, 80, 0.27, 0.13],
  ],
  // Brutus tears masonry loose, Cinder exhales, Havoc accelerates.
  rip: [
    ["sawtooth", 72, 143, 0.36, 0.105, 0, 0.055],
    ["noise", 360, 1600, 0.47, 0.55],
    ...debris(7, 980),
    ["triangle", 167, 39, 0.34, 0.32, 0.27],
  ],
  fire: [
    ["noise", 310, 2300, 0.49, 0.72, 0, 0.075],
    ["noise", 1700, 230, 0.57, 0.64, 0.08, 0.08],
    ["triangle", 135, 65, 0.48, 0.23],
    ...debris(6, 3200),
  ],
  charge: [
    ["sawtooth", 56, 235, 1.21, 0.11, 0, 0.28],
    ["triangle", 71, 280, 1.35, 0.21, 0, 0.55],
    ["noise", 250, 2600, 1.25, 0.41, 0, 0.6],
    ["sine", 145, 42, 0.32, 0.35, 1.18],
  ],
  blast: [
    ["sine", 168, 44, 0.42, 0.37],
    ["noise", 3200, 180, 0.29, 0.49],
    ["noise", 580, 110, 0.55, 0.55, 0.015],
  ],
  brick: [["triangle", 175, 70, 0.16, 0.27], ...debris(4, 1220)],
  collapse: [
    ["noise", 530, 90, 1.32, 0.73, 0, 0.1],
    ["triangle", 111, 32, 1.2, 0.32, 0.06],
    ...debris(10, 1380),
    ["noise", 750, 130, 0.6, 0.54, 0.52],
    ["sine", 98, 36, 0.55, 0.26, 0.55],
  ],
  glass: [
    ["noise", 5200, 1900, 0.23, 0.32],
    ...chime([2460, 3910, 2950, 1700, 3350], 0.039),
  ],
  metal: [
    ["noise", 3100, 420, 0.19, 0.38],
    ["sine", 590, 510, 0.33, 0.14],
    ["sine", 932, 850, 0.25, 0.09, 0.013],
  ],
  wood: [
    ["noise", 2450, 570, 0.11, 0.4],
    ["triangle", 280, 94, 0.14, 0.2],
    ...debris(3, 770),
  ],
  water: [
    ["noise", 600, 3900, 0.55, 0.34, 0, 0.045],
    ["noise", 4200, 990, 0.65, 0.36, 0.12],
    ["sine", 410, 1000, 0.09, 0.06, 0.18],
  ],
  taxi: [
    ["square", 382, 286, 0.29, 0.066],
    ["triangle", 480, 360, 0.31, 0.13],
  ],
  siren: [
    ["triangle", 610, 990, 0.28, 0.16],
    ["triangle", 990, 400, 0.43, 0.16, 0.21],
  ],
  ufo: [
    ["sine", 1470, 90, 0.51, 0.15],
    ["triangle", 1520, 135, 0.46, 0.08, 0.04],
  ],
  mech: [
    ["sawtooth", 173, 47, 0.76, 0.09],
    ["noise", 4000, 340, 0.47, 0.42],
    ...debris(6, 510),
  ],
  yell: [
    ["triangle", 650, 1170, 0.12, 0.1],
    ["triangle", 1120, 480, 0.16, 0.09, 0.09],
  ],
  hurt: [
    ["square", 168, 77, 0.14, 0.09],
    ["noise", 560, 200, 0.17, 0.18],
  ],
  heavyHurt: [
    ["sawtooth", 186, 44, 0.29, 0.17],
    ["sine", 101, 38, 0.37, 0.35],
  ],
  warning: [
    ["square", 392, 392, 0.1, 0.072],
    ["square", 523, 523, 0.13, 0.072, 0.125],
  ],
  alert: [...chime([330, 440, 330, 440], 0.13)],
  victory: [
    ...chime([262, 392, 523, 659, 784]),
    ["noise", 950, 240, 0.66, 0.33],
  ],
  heal: chime([523, 784]),
  pickup: chime([659, 988, 1319]),
  finish: [
    ...chime([392, 494, 587, 784, 988, 1175], 0.12),
    ["triangle", 196, 196, 0.9, 0.19, 0.35],
  ],
} satisfies Record<string, Layer[]>;

type Cue = keyof typeof cues;
const intervals: Partial<Record<Cue, number>> = {
  blast: 0.11,
  collapse: 0.34,
  wood: 0.1,
  glass: 0.14,
  metal: 0.1,
  brick: 0.1,
  yell: 0.18,
};
const last = new Map<Cue, number>();
let context: AudioContext | undefined;
let master: GainNode;
let noise: AudioBuffer;
let serial = 0;

// Build the mixer only inside a user gesture. Keep sound independent of the
// game's random sequence so effects cannot alter spawns, damage or physics.
export function unlockSound() {
  if (game.muted || typeof AudioContext === "undefined") return;
  try {
    if (!context) {
      const ac = new AudioContext();
      const limiter = ac.createDynamicsCompressor();
      limiter.threshold.value = -14;
      limiter.knee.value = 8;
      limiter.ratio.value = 10;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.15;
      master = ac.createGain();
      master.gain.value = 0.72;
      limiter.connect(master).connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const data = noise.getChannelData(0);
      let seed = 723;
      for (let i = 0; i < data.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        data[i] = seed / 2147483648 - 1;
      }
      context = ac;
      bus = limiter;
    }
    if (context.state !== "running") void context.resume().catch(() => {});
  } catch {
    // Audio may be unavailable in embedded browsers. Keep gameplay usable.
  }
}
let bus: DynamicsCompressorNode;
export function toggleMute() {
  game.muted = !game.muted;
  if (!game.muted) unlockSound();
  if (context)
    master.gain.setTargetAtTime(
      game.muted ? 0 : 0.72,
      context.currentTime,
      0.006,
    );
}

export function sound(name: Cue) {
  const ac = context;
  if (!ac || game.muted) return;
  const now = ac.currentTime;
  if (now - (last.get(name) ?? -1) < (intervals[name] ?? 0.055)) return;
  last.set(name, now);
  const pitch = intervals[name] ? 1 + ((serial++ % 5) - 2) * 0.028 : 1;
  for (const [
    wave,
    from,
    to,
    duration,
    volume,
    delay = 0,
    attack = 0.004,
  ] of cues[name]) {
    const start = now + delay,
      end = start + duration;
    const amp = ac.createGain();
    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(volume, start + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, end);
    amp.connect(bus);
    if (wave === "noise") {
      const src = ac.createBufferSource(),
        filter = ac.createBiquadFilter();
      src.buffer = noise;
      filter.type = "bandpass";
      filter.Q.value = 0.75;
      filter.frequency.setValueAtTime(from * pitch, start);
      filter.frequency.exponentialRampToValueAtTime(to * pitch, end);
      src.connect(filter).connect(amp);
      src.start(start, (serial++ % 19) * 0.031, duration);
    } else {
      const osc = ac.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(from * pitch, start);
      osc.frequency.exponentialRampToValueAtTime(to * pitch, end);
      osc.connect(amp);
      osc.start(start);
      osc.stop(end);
    }
  }
}
