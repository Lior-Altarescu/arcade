import { panel } from "./leaderboard";
import { game, controls, player, combatState } from "./state";
import { startGame, choose } from "./title";
import { changeMode } from "./round";
import { grab, smashDirection } from "./combat";
import { spell } from "./powers";
import { jumpOrFlap } from "./physics";
import { canvas } from "./canvas";
export function press(k: string) {
  if (panel.open) return;
  if (game.home) {
    if (k === "enter" && document.activeElement?.tagName !== "BUTTON")
      startGame(true);
    return;
  }
  if (controls.keys[k]) return;
  controls.keys[k] = true;
  if (k === "t") {
    changeMode();
    return;
  }
  if (game.finished && k !== "r") return;
  if (k === "c") {
    releaseKey(" ");
    game.menu = !game.menu;
    controls.keys = {};
    return;
  }
  if (game.menu) {
    if (k === "enter") choose(game.cursor);
    else if (/^[123]$/.test(k)) choose(Number(k) - 1);
    else
      game.cursor =
        (game.cursor + ({ a: -1, d: 1, w: -1, s: 1 }[k] || 0) + 3) % 3;
    return;
  }
  if (k === "r") location.reload();
  if (k === "m") game.muted = !game.muted;
  if (k === "p" || k === "escape") game.paused = !game.paused;
  if (game.paused || player.hp <= 0) return;
  if (!"wasdjkq ".includes(k)) return;
  controls.audio ??= new AudioContext();
  game.started = true;
  if (k === "k") grab();
  if (k === "j") {
    combatState.queued = true;
    combatState.queuedDirection = smashDirection();
  }
  if (k === "q") spell(k);
  if (k === " ") jumpOrFlap();
}
export function releaseKey(k: string) {
  controls.keys[k] = false;
}
export const key = (e: KeyboardEvent) =>
  ({ ArrowLeft: "a", ArrowRight: "d", ArrowUp: "w", ArrowDown: "s" })[e.key] ||
  e.key.toLowerCase();
canvas.onpointerdown = (e) => {
  if (game.home) return;
  let box = canvas.getBoundingClientRect(),
    x = ((e.clientX - box.left) * 1440) / box.width,
    y = ((e.clientY - box.top) * 810) / box.height;
  if (game.finished) {
    location.reload();
    return;
  }
  if (game.menu) {
    let i = Math.floor((x - 84) / 430);
    if (i >= 0 && i < 3 && y >= 174 && y <= 652) choose(i);
    return;
  }
  if (y >= 103 && y < 140 && x < 306) {
    changeMode();
    return;
  }
  if (y < 95 && x < 300) {
    releaseKey(" ");
    controls.keys = {};
    game.menu = true;
    return;
  }
  if (
    Math.abs(y - (matchMedia("(pointer:coarse)").matches ? 675 : 764)) < 35 &&
    x > 405 &&
    x < 1035
  ) {
    press("q");
    controls.keys.q = false;
    return;
  }
  if (player.hp <= 0) location.reload();
};
window.onkeydown = (e) => {
  if (!e.repeat) press(key(e));
};
window.onkeyup = (e) => releaseKey(key(e));
window.onblur = () => {
  releaseKey(" ");
  controls.keys = {};
};
for (let b of document.querySelectorAll<HTMLButtonElement>("nav button")) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    press(b.id);
  };
  b.onpointerup =
    b.onpointercancel =
    b.onlostpointercapture =
      () => releaseKey(b.id);
}
