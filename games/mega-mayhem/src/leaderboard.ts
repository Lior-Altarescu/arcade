import type { Score } from "./model";
import { game, fmt, roster, motion } from "./state";
export const byId = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
export const panel = byId<HTMLDialogElement>("board"),
  nickname = byId<HTMLInputElement>("nickname"),
  form = byId<HTMLFormElement>("savePlayer");
declare const __STATIC_BUILD__: boolean;
export const sqlite =
  !__STATIC_BUILD__ &&
  location.hostname === "127.0.0.1" &&
  location.protocol === "http:";
export const runId = crypto.randomUUID(),
  boardKey = "mayhem.local.v1";
export let ranks: Score[] = [],
  savedRun = false,
  saving = false;
export function showScores(data: Score[]) {
  ranks = data;
  game.best = ranks[0]?.points || 0;
  let rows = byId("entries");
  rows.replaceChildren();
  byId("empty").hidden = !!ranks.length;
  ranks.forEach((r, i) => {
    let row = document.createElement("div");
    row.className = "line";
    for (let v of [i + 1, r.name, r.monster, fmt(r.points)]) {
      let span = document.createElement("span");
      span.textContent = String(v);
      row.append(span);
    }
    rows.append(row);
  });
}
export async function scores(entry?: Score): Promise<Score[]> {
  if (sqlite) {
    let response = await fetch(
      "/scores",
      entry
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(entry),
            signal: AbortSignal.timeout(5000),
          }
        : { signal: AbortSignal.timeout(5000) },
    );
    if (!response.ok) throw Error("Score storage unavailable");
    return response.json();
  }
  let data: Score[] = JSON.parse(localStorage.getItem(boardKey) || "[]");
  if (entry) {
    data = [...data.filter((r) => r.id !== entry.id), entry]
      .sort((a, b) => b.points - a.points)
      .slice(0, 10);
    localStorage.setItem(boardKey, JSON.stringify(data));
  }
  return data;
}
export async function refreshScores() {
  try {
    showScores(await scores());
    byId("source").textContent = sqlite
      ? "TOP 10  /  THIS COMPUTER"
      : "TOP 10  /  THIS BROWSER";
  } catch {
    byId("source").textContent = "SCORES UNAVAILABLE • REOPEN PLAY-MAYHEM.CMD";
  }
}
refreshScores();
window.addEventListener("focus", () => {
  if (game.home) refreshScores();
});
export function leaderboard() {
  if (panel.open || !game.finished) return;
  byId("finalPoints").textContent =
    fmt(game.score) + " PTS  /  " + roster[motion.hero].toUpperCase();
  byId("scope").textContent = sqlite
    ? "Save this run to the local leaderboard?"
    : "Save this run in this browser?";
  try {
    nickname.value = localStorage.mayhemName || "PLAYER";
  } catch {
    nickname.value = "PLAYER";
  }
  panel.showModal();
  nickname.select();
}
byId("skip").onclick = () => panel.close();
panel.oncancel = (e) => {
  if (saving) e.preventDefault();
};
form.onsubmit = async (e) => {
  e.preventDefault();
  if (saving || savedRun || !game.finished || !game.rush) return;
  let name = nickname.value.trim();
  if (!name) {
    nickname.focus();
    byId("scope").textContent = "Enter a name or choose Skip.";
    return;
  }
  saving = true;
  for (let el of form.querySelectorAll<HTMLInputElement | HTMLButtonElement>(
    "input,button",
  ))
    el.disabled = true;
  try {
    let data = await scores({
      id: runId,
      name,
      points: game.score,
      monster: roster[motion.hero],
    });
    savedRun = true;
    showScores(data);
    try {
      localStorage.mayhemName = name;
    } catch {}
    panel.close();
  } catch {
    byId("scope").textContent =
      "Score not saved. Check the game server and try again.";
  } finally {
    saving = false;
    for (let el of form.querySelectorAll<HTMLInputElement | HTMLButtonElement>(
      "input,button",
    ))
      el.disabled = false;
  }
};
