import { updateTouch } from "./touch";
import { createRepopulation } from "./repopulation";
import manifest from "../assets.json";
import "./input";
import { createCity } from "./city";
import {
  images as textures,
  foliage,
  props,
  flames,
  beasts,
  wings,
  water,
  extras,
  ruins,
  game,
  player,
  duration,
} from "./state";
import { cutBeast, prepare, slice } from "./sprites";
import { loadBosses, loadMovement } from "./bosses";
import { panel, byId } from "./leaderboard";
import { endRound } from "./round";
import { update } from "./simulation";
import { say } from "./hud";
import { render } from "./render";
import { startGame, choose } from "./title";
createCity();
const refreshCity = createRepopulation();
const files = Object.values(manifest).flat();
let loadedCount = 0;
function load(src: string) {
  let im = new Image();
  im.src = src;
  return im.decode().then(() => {
    byId("play").textContent =
      "LOADING " + Math.round((++loadedCount * 100) / files.length) + "%";
    return im;
  });
}
Promise.all(files.map(load)).then((images) => {
  const cache = new Map(files.map((key, i) => [key, images[i]] as const));
  const image = (key: string) => cache.get(key)!;
  for (let i = 0; i < 9; i++) {
    foliage.push(cutBeast(image(manifest.park), i, 3, true));
    props.push(cutBeast(image(manifest.street), i, 3));
    flames.push(cutBeast(image(manifest.fire), i, 3));
  }
  loadBosses(manifest.bosses.map(image));
  loadMovement(image(manifest.spire), image(manifest.voidEye));
  textures.atlas = image(manifest.city);
  prepare(
    image(manifest.fleet),
    image(manifest.people),
    image(manifest.enemies),
  );
  for (let sheet of manifest.monsters.map(image))
    beasts.push(Array.from({ length: 16 }, (_, i) => cutBeast(sheet, i)));
  for (let i = 0; i < 4; i++) {
    wings.push(cutBeast(image(manifest.flight), i, 2));
    water.push(cutBeast(image(manifest.water), i, 2, true));
  }
  textures.plates = manifest.districts.map(image);
  for (let i = 0; i < 6; i++) {
    extras.push(slice(image(manifest.props), i));
    ruins.push(slice(image(manifest.ruins), i));
  }
  for (let sheet of manifest.buildings.map(image))
    for (let i = 0; i < 6; i++) textures.blocks.push(slice(sheet, i));
  let prev = performance.now();

  function frame(actual: number) {
    if (
      game.home ||
      panel.open ||
      game.finished ||
      game.menu ||
      game.paused ||
      (!game.rush && player.hp <= 0) ||
      (game.rush && !game.started)
    )
      return;
    if (game.rush) {
      game.elapsed += actual;
      if (game.elapsed >= duration - 1e-8) {
        endRound();
        return;
      }
    }
    let dt = Math.min(0.05, actual);
    while (dt > 0) {
      let step = Math.min(dt, 1 / 90);
      update(step);
      refreshCity();
      dt -= step;
      if (game.rush && player.hp <= 0) {
        player.hp = 100;
        player.hurt = 3;
        say("SECOND WIND!");
      }
    }
  }
  function loop(now: number) {
    let delta = Math.max(0, (now - prev) / 1000);
    prev = now;
    frame(delta);
    updateTouch(choose);
    render();
    requestAnimationFrame(loop);
  }

  game.loaded = true;
  byId("play").textContent = "▶  5 MIN MAYHEM";
  byId<HTMLButtonElement>("play").disabled = byId<HTMLButtonElement>(
    "free",
  ).disabled = false;
  if (["#play-free", "#play-timed"].includes(location.hash)) {
    let timed = location.hash === "#play-timed";
    history.replaceState(null, "", location.pathname);
    startGame(timed);
  }
  requestAnimationFrame(loop);
});
