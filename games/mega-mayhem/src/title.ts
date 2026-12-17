import { touch } from "./touch";
import {
  game,
  controls,
  images,
  beasts,
  motion,
  player,
  combatState,
  kits,
  timers,
  roster,
  palette,
} from "./state";
import { byId } from "./leaderboard";
import { VIEW_WIDTH } from "./geometry";
import { ctx, rect, glow, label } from "./canvas";
import { say } from "./hud";
export function startGame(timed: boolean) {
  if (!game.loaded || !game.home) return;
  game.rush = timed;
  game.home = false;
  byId("home").hidden = true;
  controls.keys = {};
  game.menu = true;
  game.cursor = 0;
}
byId("play").onclick = () => startGame(true);
byId("free").onclick = () => startGame(false);
export function drawTitle() {
  let t = performance.now() / 1000;
  ctx.drawImage(images.plates[3], -154, 0, 1808, 810);
  let sky = ctx.createLinearGradient(0, 0, 0, 810);
  sky.addColorStop(0, "#08022b96");
  sky.addColorStop(0.53, "#1e13552b");
  sky.addColorStop(1, "#030520ed");
  rect(0, 0, 1440, 810, sky);
  ctx.save();
  ctx.translate(415, 180);
  ctx.rotate(-0.055);
  ctx.transform(1, 0, -0.12, 1, 0, 0);
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  for (let [word, y, size] of [
    ["MEGA", -28, 118],
    ["MAYHEM", 94, 148],
  ] as const) {
    ctx.font = "1000 " + size + "px Impact, Arial Black, sans-serif";
    ctx.strokeStyle = "#10082b";
    ctx.lineWidth = 25;
    ctx.strokeText(word, 0, y + 11);
    ctx.strokeStyle = "#a12145";
    ctx.lineWidth = 11;
    ctx.strokeText(word, 0, y + 8);
    ctx.strokeStyle = "#140821";
    ctx.lineWidth = 11;
    ctx.strokeText(word, 0, y);
    let g = ctx.createLinearGradient(0, y - size * 0.78, 0, y);
    g.addColorStop(0, "#fffbd4");
    g.addColorStop(0.46, "#ffdf53");
    g.addColorStop(0.51, "#ffae23");
    g.addColorStop(1, "#ff5428");
    ctx.fillStyle = g;
    ctx.fillText(word, 0, y);
  }
  ctx.restore();
  glow(401, 535 + 6 * Math.sin(t * 2), 344, "#ff5528ba");
  for (let [i, pose, x, h, dir] of [
    [2, 8, 604, 246, 1],
    [1, 11, 211, 276, -1],
    [0, 11, 409, 312, 1],
  ]) {
    let a = beasts[i][pose],
      w = (h * a.width) / a.height;
    ctx.save();
    ctx.translate(x, 606);
    ctx.scale(dir, 1);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(a, -w / 2, -h, w, h + 3 * Math.sin(t * 2 + i));
    ctx.restore();
  }
  label(
    touch.matches
      ? "8 DISTRICTS     /     8 BOSSES"
      : "ENTER  START     /     8 DISTRICTS     /     8 BOSSES",
    415,
    759,
    20,
    "#b4efff",
  );
}

export function choose(i: number) {
  if (motion.hero !== i) {
    if (player.carry?.type === "heavy") {
      player.carry.thrown = true;
      player.carry.v = 0;
      player.carry.age = 0;
      player.carry = null;
    }
    motion.fly =
      combatState.airStrike =
      combatState.strike =
      combatState.queued =
        false;
    motion.fire = motion.rushTime = combatState.release = player.hit = 0;
    motion.moves = kits[i];
    motion.cooldowns = timers[i];
    player.speed = 0;
  }
  document.getElementById("jump")!.textContent = i === 1 ? "FLAP" : "JUMP";
  motion.hero = game.cursor = i;
  game.menu = false;
  controls.keys = {};
  say(roster[i].toUpperCase());
}
export function showRoster() {
  rect(0, 0, VIEW_WIDTH, 810, "#07091bf5");
  label("CHOOSE YOUR MONSTER", 720, 119, 52);
  roster.forEach((name, i) => {
    let x = 84 + i * 430,
      col = palette[i],
      active = i === game.cursor;
    rect(x, 174, 412, 478, active ? col : "#394064");
    rect(x + 4, 178, 404, 470, "#101631");
    glow(x + 206, 384, 201, col + (active ? "55" : "22"));
    let sp = beasts[i][0],
      scale = Math.min(374 / sp.width, 309 / sp.height);
    let w = scale * sp.width,
      h = scale * sp.height;
    ctx.drawImage(sp, x + 206 - w / 2, 512 - h, w, h);
    label(name.toUpperCase(), x + 206, 577, 43, col);
    label(
      touch.matches
        ? ["RIP WALL", "FLAP + FIRE", "CHARGE"][i]
        : ["Q  RIP WALL SECTION", "TAP SPACE  FLAP   Q  FIRE", "Q  CHARGE"][i],
      x + 206,
      614,
      18,
      "#cbd7ff",
    );
    if (active) label("▼", x + 206, 222, 29, col);
  });
  label(
    touch.matches
      ? "TAP A MONSTER TO PLAY"
      : "1   2   3     •     CLICK TO SELECT     •     C TO CLOSE",
    720,
    727,
    21,
  );
}
