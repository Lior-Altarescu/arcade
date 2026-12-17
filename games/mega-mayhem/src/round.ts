import { sound } from "./audio";
import { duration, game, controls } from "./state";

import { leaderboard } from "./leaderboard";
export function clockText() {
  let n = Math.ceil(duration - game.elapsed);
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
}
export function changeMode() {
  location.hash = game.rush ? "play-free" : "play-timed";
  location.reload();
}
export function endRound() {
  if (game.finished || !game.rush || game.home) return;
  game.finished = true;
  game.elapsed = duration;
  controls.keys = {};
  game.record = game.score > game.best;
  sound("finish");
  leaderboard();
}
