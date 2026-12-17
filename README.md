[![Arcade — Browser games](games/mega-mayhem/docs/arcade.svg)](https://mega-mayhem.vercel.app/)

# Mega Mayhem

**[▶ Play live on Vercel](https://mega-mayhem.vercel.app/)** · [Controls](games/mega-mayhem/#how-to-play) · [Source](games/mega-mayhem/src/) · [Deployment](#deployment)

[![Secret scan](https://github.com/Lior-Altarescu/arcade/actions/workflows/security.yml/badge.svg?branch=main)](https://github.com/Lior-Altarescu/arcade/actions/workflows/security.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Node.js](https://img.shields.io/badge/Node.js-24%2B-36854b)
![SQLite](https://img.shields.io/badge/SQLite-local_scores-185988)

Five minutes. Three monsters. Eight districts. Rip a wall out of a skyscraper as Brutus, breathe fire over the suburbs as Cinder, or charge through downtown as Havoc. Keep going until the city sends in the aliens.

<p align="center">
  <a href="https://mega-mayhem.vercel.app/"><img src="games/mega-mayhem/docs/gameplay.jpg" width="78%" alt="Desktop gameplay with Brutus smashing a suburban block at sunset"></a>
  <a href="https://mega-mayhem.vercel.app/"><img src="games/mega-mayhem/docs/mobile.jpg" width="20.2%" alt="Cinder above the rooftops with touch controls in portrait mode"></a>
</p>

I built Mega Mayhem as the first game in Arcade, a TypeScript monorepo. The same simulation runs on desktop and mobile, in a standalone HTML file, and on a local Node.js server with a SQLite leaderboard.

## Engineering decisions

| Problem | Implementation | How I checked it |
| --- | --- | --- |
| The five-minute timer needs to stay accurate when frames slow down. | The [game loop](games/mega-mayhem/src/main.ts) counts elapsed time for scoring but caps physics catch-up at 50 ms and divides it into steps of at most 1/90 second. | A [scripted run](games/mega-mayhem/tests/compare.mjs) advances the clock by 301 seconds in one frame and checks that the score dialog opens. |
| Returning to a ruined district should feel different without duplicating objects. | [Repopulation](games/mega-mayhem/src/repopulation.ts) tracks each original object by identity, waits until the district is offscreen and caps replacements. | [25 repeat visits](games/mega-mayhem/tests/game.mjs) check the object count, carried items and score. |
| A retried score submission could create duplicate entries. | The [Node.js API](games/mega-mayhem/src/server.cts) validates the request, binds SQL parameters and uses the run ID as a primary key with `ON CONFLICT DO NOTHING`. | [Integration tests](games/mega-mayhem/tests/game.mjs) run the server against a temporary SQLite database, retry submissions and restart the process. |
| Simultaneous explosions could drown out individual hits. | The [Web Audio mixer](games/mega-mayhem/src/audio.ts) rate-limits repeated effects and compresses the combined signal. | [Offline audio tests](games/mega-mayhem/tests/audio.mjs) measure overlapping effects and verify that mute produces silence. |

### A rendering bug you can test pixel by pixel

The sidewalk was painted into the skyline. When the camera moved 100 pixels, the houses moved 100 pixels but the pavement moved only about 6. The buildings appeared to slide.

I split each district’s artwork at the back of the sidewalk during rendering. The [renderer](games/mega-mayhem/src/scenery.ts) now moves the street and buildings with the same rounded camera coordinates, while the skyline scrolls more slowly.

The [regression test](games/mega-mayhem/tests/streets.mjs) pans 100 pixels and climbs 22 pixels. It compares the same **68,200 pavement pixels** before and after each move, including across district boundaries. It also checks that the skyline still moves independently.

## Deployment

**[mega-mayhem.vercel.app](https://mega-mayhem.vercel.app/)** runs the static build. Vercel watches `main` and builds affected changes from the [game workspace](games/mega-mayhem/vercel.json).

```mermaid
flowchart TD
  A[Push to main] --> B{Affects Mega Mayhem?}
  B -->|Yes| C[Strict TypeScript check]
  C --> D[Convert PNGs with Sharp and bundle with esbuild]
  D --> E[Publish static site on Vercel]
  B -->|No| F[Skip game build]
  A --> G[GitHub Actions secret scan]
```

The [build script](games/mega-mayhem/build.mjs) converts the 28 source PNGs to WebP with Sharp. The artwork drops from **65.4 MB to 12.6 MB**, an **81% reduction** in file size. Those numbers cover the images alone, before HTTP compression.

For the [street fix](https://github.com/Lior-Altarescu/arcade/commit/d33a0dc5ebd1d5b2517172fc83bec4432b18c21a), I verified the production deployment against the Git commit ID, compared the live HTML byte for byte with the tested build and ran the mobile tests against the production URL.

## Run and verify

Install Node.js 24 or newer. The browser tests also require Google Chrome.

```sh
npm ci
npm run build -w mega-mayhem
npm start -w mega-mayhem
```

Open [the local game](http://127.0.0.1:4177/). Scores stay in SQLite on the local server and in browser storage on Vercel. There is no shared online leaderboard.

| From the repository root | Purpose |
| --- | --- |
| `npm test` | Build and run gameplay, SQLite, touch, audio and street-rendering tests |
| `npm run check` | Type-check every workspace |
| `npm run build:web -w mega-mayhem` | Reproduce the static site in `games/mega-mayhem/web/` |

The full suite runs locally. [GitHub Actions](.github/workflows/security.yml) scans pushes and pull requests for secrets. To scan locally before commits and pushes, install [Gitleaks](https://github.com/gitleaks/gitleaks) v8.30.1 and run `git config --local core.hooksPath .githooks` once per clone.

To add another game, create a private npm package with a unique name under `games/`. Define its build, start and test scripts, then run `npm install` from the root and commit the updated lockfile.
