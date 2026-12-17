import {
  beasts,
  bonus,
  perkNames,
  controls,
  game,
  motion,
  player,
  roster,
  wanted,
  world,
  zones,
  zoneAt,
  fmt,
} from "./state";
import { canvas } from "./canvas";
import { activeBoss } from "./bosses";
import { clockText } from "./round";

export const touch = matchMedia("(any-pointer: coarse), (max-width: 600px)");
const portrait = matchMedia("(orientation: portrait)");
const nav = document.querySelector("nav")!;
const pad = document.getElementById("pad")!;
const buttons = Array.from(nav.querySelectorAll("button"));
const held = new Map<number, string>();

// Track fingers independently so a moving thumb can slide between directions
// while another finger holds jump or starts a smash.
export function bindTouch(
  press: (key: string) => void,
  release: (key: string) => void,
) {
  function move(id: number, key?: string) {
    const before = held.get(id);
    if (before === key) return;
    held.delete(id);
    const other = new Set(held.values());
    if (before && !other.has(before)) release(before);
    if (key) {
      held.set(id, key);
      if (!other.has(key)) press(key);
    }
    for (const b of buttons)
      b.classList.toggle("held", !!controls.keys[b.dataset.key!]);
  }
  function reset() {
    held.clear();
    controls.keys = {};
    for (const b of buttons) b.classList.remove("held");
  }
  nav.onpointerdown = (e) => {
    if (!(e.target instanceof HTMLButtonElement)) return;
    e.preventDefault();
    const b = e.target;
    (pad.contains(b) ? pad : b).setPointerCapture(e.pointerId);
    if (b.dataset.key === "p" || b.dataset.key === "c") reset();
    move(e.pointerId, b.dataset.key);
    if (controls.audio?.state === "suspended") void controls.audio.resume();
  };
  pad.onpointermove = (e) => {
    if (!pad.hasPointerCapture(e.pointerId)) return;
    const b = document.elementFromPoint(e.clientX, e.clientY);
    move(
      e.pointerId,
      b instanceof HTMLButtonElement && pad.contains(b)
        ? b.dataset.key
        : undefined,
    );
  };
  nav.onpointercancel =
    nav.onpointerup =
    nav.onlostpointercapture =
      (e) => move(e.pointerId);
  nav.oncontextmenu = (e) => e.preventDefault();
  window.addEventListener("blur", reset);
  portrait.addEventListener("change", reset);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return;
    reset();
    if (touch.matches && game.started && !game.finished && !game.home)
      game.paused = true;
  });
}

function text(id: string, value: string) {
  const el = document.getElementById(id)!;
  if (el.textContent !== value) el.textContent = value;
}

function buildPicker(selectHero: (index: number) => void) {
  const picker = document.createElement("section");
  picker.id = "picker";
  const heading = document.createElement("h2");
  heading.textContent = "Choose your monster";
  picker.append(heading);
  roster.forEach((name, index) => {
    const button = document.createElement("button");
    const sprite = beasts[index][0];
    const art = document.createElement("canvas");
    art.width = sprite.width;
    art.height = sprite.height;
    art.getContext("2d")!.drawImage(sprite, 0, 0);
    const description = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = name;
    description.append(
      title,
      [
        "Rip out a wall and throw it",
        "Tap to flap and breathe fire",
        "Charge through buildings",
      ][index],
    );
    button.append(art, description);
    button.onclick = () => selectHero(index);
    picker.append(button);
  });
  document.body.append(picker);
}
let previous = "";
export function updateTouch(selectHero: (index: number) => void) {
  const state = !touch.matches
    ? "desktop"
    : game.home
      ? "home"
      : game.menu
        ? "roster"
        : game.finished
          ? "result"
          : "playing";
  if (previous !== state) {
    previous = state;
    if (state === "roster" && !document.getElementById("picker"))
      buildPicker(selectHero);
    document.body.dataset.screen = state;
    nav.hidden = state !== "playing";
  }
  if (nav.hidden) return;
  if (portrait.matches) {
    // Keep the monster in view at either end of the street when zoomed in.
    const offset =
      game.paused || player.hp <= 0
        ? 0
        : Math.min(0.5, Math.max(-0.5, 0.5 - (player.x - world.cam) / 1440));
    canvas.style.setProperty("--follow", (offset * 100).toFixed(1) + "%");
  }
  const throwing = motion.hero === 0 && player.carry?.type === "heavy";
  const delay = motion.cooldowns.q;
  text(
    "health",
    "♥ " + Math.ceil(Math.max(0, player.hp)) + "  ★ " + wanted.level,
  );
  text("points", fmt(game.score) + " PTS");
  text("remaining", game.rush ? clockText() : "FREE");
  text("rosterButton", roster[motion.hero]);
  text("pauseButton", game.paused ? "Resume" : "Pause");
  text("soundButton", game.muted ? "Sound" : "Mute");
  text("grab", player.carry ? "Throw" : "Grab");
  text(
    "special",
    throwing ? "Throw" : delay > 0 ? delay.toFixed(1) + "s" : motion.moves.q[0],
  );
  const boss = activeBoss();
  text(
    "district",
    boss
      ? boss.name + "  " + boss.hp + "/" + boss.max
      : zones[zoneAt(player.x)],
  );
  const perks = bonus
    .map((n, i) => (n > 0 ? perkNames[i] + " " + Math.ceil(n) + "s" : ""))
    .filter(Boolean);
  text("notice", game.bannerT > 0 ? game.banner : perks.join("  "));
  text(
    "hint",
    game.paused
      ? "Tap Resume to play"
      : player.carry
        ? "Tap Throw to launch what you’re holding"
        : motion.hero === 1
          ? "Tap Flap repeatedly to stay airborne"
          : "Hold ▲ near a wall to climb",
  );
  document
    .getElementById("special")!
    .classList.toggle("cooling", !throwing && delay > 0);
  nav.classList.toggle("paused", game.paused);
}
