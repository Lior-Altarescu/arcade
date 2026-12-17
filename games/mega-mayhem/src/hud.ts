import { VIEW_WIDTH, CITY_WIDTH } from "./geometry";
import { rect, label } from "./canvas";
import {
  game,
  fmt,
  duration,
  totals,
  zoneAt,
  player,
  world,
  zones,
} from "./state";
import { clockText } from "./round";
export function modeHud() {
  rect(14, 103, 310, game.rush ? 99 : 35, "#080c26eb");
  label(
    game.rush ? "5 MIN MAYHEM   T · FREE PLAY" : "FREE PLAY   T · 5 MIN MAYHEM",
    27,
    126,
    17,
    "#67ffed",
    "left",
  );
  if (!game.rush) return;
  label(
    clockText(),
    26,
    166,
    36,
    game.elapsed >= 270 ? "#ff565c" : "#ffdf51",
    "left",
  );
  label("BEST " + fmt(game.best), 307, 161, 18, "white", "right");
  label(
    game.started ? "Score as much as you can!" : "Move or attack to start",
    27,
    190,
    16,
    "white",
    "left",
  );
  rect(14, 201, 310 * (1 - game.elapsed / duration), 4, "#ffcc38");
  if (!game.finished) return;
  rect(0, 0, VIEW_WIDTH, 810, "#050923e8");
  label(game.record ? "NEW HIGH SCORE!" : "TIME’S UP", 720, 174, 46, "#ffde51");
  label(fmt(game.score) + " PTS", 720, 259, 70);
  label("SAVED BEST  " + fmt(game.best), 720, 301, 22, "#68ffea");
  let y = 345;
  for (let [name, count, value] of [
    ["Building hits", totals.hits, 250],
    ["Collapses", totals.buildings, 1500],
    ["Street objects", totals.objects, 100],
    ["Enemies", totals.enemies, 500],
    ["Mini-bosses", totals.bosses, 3000],
    ["City cleared", totals.waves, 5000],
  ] as const) {
    label(name + "  × " + count, 474, y, 21, "white", "left");
    label("+" + fmt(count * value), 966, y, 22, "#ffdc61", "right");
    y += 44;
  }
  label("R  RETURN TO TITLE", 720, 643, 26, "#66fff3");
  label("Tap to continue", 720, 688, 19, "#ffda51");
}

export function districtHud() {
  let d = zoneAt(player.x);
  if (!game.rush && world.seen === 255 && player.x > CITY_WIDTH - 165)
    label("ALL 8 DISTRICTS EXPLORED", 720, 182, 28, "#ffcf41");
  let name = zones[d],
    width = Math.max(242, name.length * 13 + 90);
  rect(720 - width / 2, 69, width, 43, "#080d24ce");
  label("0" + (d + 1) + "  /  " + name, 720, 93, 19, "#ffffff");
  for (let k = 0; k < 8; k++)
    rect(
      616 + k * 26,
      101,
      23,
      4,
      k === d ? "#ffce39" : world.seen & (1 << k) ? "#42e9ec" : "#525478",
    );
  rect(616 + (player.x / CITY_WIDTH) * 205, 99, 4, 8, "#ffffff");
}
export function say(t: string) {
  game.banner = t;
  game.bannerT = 2;
}
