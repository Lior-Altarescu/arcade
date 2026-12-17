import { touch } from "./touch";
import { ctx, glow, rect, label } from "./canvas";
import {
  game,
  world,
  player,
  particles,
  beasts,
  motion,
  wanted,
  alertThreshold,
  quietDelay,
  names,
  roster,
} from "./state";
import { drawTitle, showRoster } from "./title";
import { backdrop, ambience, building } from "./scenery";
import { thing } from "./sprites";
import { drawTokens, perkHud } from "./pickups";
import { drawBoss, bossWarning, bossBar } from "./bosses";
import { drawWater } from "./props";
import { monster } from "./monster";
import { drawDestruction } from "./effects";
import { districtHud, modeHud } from "./hud";
export function render() {
  ctx.imageSmoothingEnabled = false;
  if (game.home) {
    drawTitle();
    return;
  }
  backdrop();
  ambience();
  ctx.save();
  ctx.translate(-Math.round(world.cam), Math.round(world.lift));
  for (let b of world.buildings) building(b);

  for (let o of world.things)
    if ((o.streetWidth || o.radius) && o !== player.carry && !o.thrown)
      thing(o);
  for (let o of world.things)
    if (((!o.streetWidth && !o.radius) || o.thrown) && o !== player.carry)
      thing(o);
  drawTokens();
  drawBoss();
  for (let a of particles.jets) drawWater(a);
  monster();

  drawDestruction();
  for (let a of particles.bits) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.angle);
    ctx.globalAlpha = Math.min(1, a.life * 0.48);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(a.w, -2);
    ctx.lineTo(a.w * 0.64, a.h * 0.38);
    ctx.lineTo(1, a.h * 0.55);
    ctx.fillStyle = a.color;
    ctx.fill();
    ctx.strokeStyle = "#261731";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  for (let f of particles.fx) {
    ctx.globalAlpha = Math.min(1, f.life * 3);
    if (f.k === 5) {
      ctx.globalCompositeOperation = "lighter";
      glow(f.x, f.y, f.s * 1.55, "#ff6000");
      glow(f.x, f.y, f.s * f.life * 2.6, "#ffffd7");
      ctx.globalCompositeOperation = "source-over";
    } else if (f.k === 0) {
      ctx.globalCompositeOperation = "lighter";
      glow(f.x, f.y, 30, "#ff4a00");
      rect(f.x, f.y, f.s, f.s, "#fffba1");
      ctx.globalCompositeOperation = "source-over";
    } else rect(f.x, f.y, f.s, f.s, ["", "#ff8112", "#493345", "#bc7654"][f.k]);
  }
  ctx.globalAlpha = 1;
  bossWarning();
  for (let w of particles.words) label(w.t, w.x, w.y, 27, w.color);
  ctx.restore();
  if (touch.matches && !game.finished) {
    if (game.menu) return showRoster();

    if (game.paused || player.hp <= 0) {
      rect(0, 0, 1440, 810, "#080526bb");
      label(
        player.hp <= 0 ? "TAP TO RESTART" : "PAUSED",
        720,
        405,
        64,
        "#ffd240",
      );
    }
    return;
  }
  rect(70, 26, 267, 32, "white");
  rect(72, 28, 263, 28, "#151028");
  for (let i = 0; i < 10; i++) {
    rect(76 + i * 25.6, 32, 24, 20, i * 10 < player.hp ? "#ef123a" : "#3e2340");
    rect(76 + i * 25.6, 32, 24, 5, i * 10 < player.hp ? "#ff7584" : "#503846");
  }
  ctx.drawImage(beasts[motion.hero][0], 5, 3, 77, 79);
  const highFlight = motion.fly && player.y + world.lift < 325;
  ctx.save();
  if (highFlight) ctx.translate(0, 598);
  label(String(game.score).padStart(6, "0"), 720, 56, 48);
  districtHud();
  ctx.restore();
  for (let i = 0; i < 5; i++)
    label("★", 1190 + i * 52, 58, 47, i < wanted.level ? "#ffca15" : "#596386");
  if (!wanted.level && wanted.heat > 0) {
    label("MAYHEM", 1193, 86, 16, "#ffd366", "left");
    rect(1270, 74, 149, 12, "#101631");
    rect(1272, 76, (145 * wanted.heat) / alertThreshold, 8, "#ff993d");
  }
  if (wanted.level && wanted.quiet >= 2)
    label(
      "−1 ★ IN " + Math.ceil(quietDelay - wanted.quiet) + "s",
      1417,
      111,
      16,
      "#76ffdf",
      "right",
    );
  if (wanted.level)
    label(
      names[wanted.level] +
        (wanted.level < 5 ? "  " + wanted.kills + "/3" : ""),
      1417,
      87,
      19,
      "#ffcc43",
      "right",
    );
  if (game.bannerT > 0)
    label(game.banner, 720, highFlight ? 400 : 157, 38, "#fff169");

  label(
    roster[motion.hero].toUpperCase() + "  [C]",
    103,
    86,
    19,
    "#ffe491",
    "left",
  );
  if (!touch.matches)
    label(
      (motion.hero === 1
        ? "A D MOVE   TAP SPACE TO FLAP"
        : "A D MOVE   W S CLIMB   HOLD SPACE JUMP") +
        "   J AUTO SMASH   K GRAB / THROW   C ROSTER   P PAUSE",
      720,
      792,
      17,
    );
  let throwing = motion.hero === 0 && player.carry?.type === "heavy",
    ready = throwing || !motion.cooldowns.q;
  const sy = 764;
  rect(405, sy - 23, 630, 30, "#080f24cc");
  label(
    "Q  " +
      (throwing ? "THROW" : motion.moves.q[0]) +
      (ready ? "" : "  " + motion.cooldowns.q.toFixed(1) + "s") +
      (throwing ? "" : "     WASD AIM  /  TAP FOR NEAREST"),
    720,
    sy,
    18,
    ready ? "#6cfff9" : "#b6bdd3",
  );
  bossBar();
  modeHud();
  perkHud();
  if (game.finished) return;
  if (game.menu) {
    showRoster();
    return;
  }
  if (game.paused || player.hp <= 0) {
    rect(0, 0, 1440, 810, "#080526bb");
    label(player.hp <= 0 ? "KNOCKED OUT" : "PAUSED", 720, 375, 66, "#ffd240");
    label(player.hp <= 0 ? "R  •  PLAY AGAIN" : "P  •  RESUME", 720, 445, 28);
  }
}
