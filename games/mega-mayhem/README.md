# Mega Mayhem

A side-scrolling pixel-art destruction game built with TypeScript and Canvas 2D. Pick Brutus, Cinder or Havoc and chase a high score across eight districts in five minutes.

**[▶ Play live on Vercel](https://mega-mayhem.vercel.app/)** · [Production build](#production-build) · [Engineering notes](../../README.md#engineering-decisions)

[![Brutus in the suburbs at sunset](docs/gameplay.jpg)](https://mega-mayhem.vercel.app/)

## How to play

Choose a five-minute run to compete for a high score, or Free Play to explore. Follow the streets from the suburbs through Central Park and downtown to the harbor and the secret research facility.

| Keys | Action |
| --- | --- |
| A / D | Move left or right |
| W / S | Climb up or down a building |
| Space | Jump |
| J | Smash up while rising, down while falling or sideways on the ground |
| K | Grab or throw |
| Q | Use your monster's special attack |
| C then 1 / 2 / 3 | Switch monsters |
| P / M | Pause or toggle sound |

### Phone and tablet controls

Play in portrait or landscape. Slide your left thumb between arrows to move or climb. Use your other thumb to jump, smash, grab or activate your special. Tap Flap repeatedly to keep Cinder in the air. Tap your monster’s name to switch characters. Pause before returning to the home screen.

## Run locally

Install Node.js 24 or newer and run these commands from the repo root.

```sh
npm ci
npm run build -w mega-mayhem
npm start -w mega-mayhem
```

Open http://127.0.0.1:4177/ or set MAYHEM_PORT before starting. On Windows, double-click games/mega-mayhem/Play-Mayhem.cmd after building to launch the server and browser together. Rebuild after changing the source.

The local server stores scores in dist/Mayhem-scores.sqlite. Back it up before deleting dist. Opening dist/Mayhem-City.html directly or using the static build keeps scores in the browser.

## Work on the game

- Start with [main.ts](src/main.ts) for asset loading and the frame loop. [model.ts](src/model.ts) defines types and [state.ts](src/state.ts) holds the live world.
- [simulation.ts](src/simulation.ts), [physics.ts](src/physics.ts), [combat.ts](src/combat.ts) and [powers.ts](src/powers.ts) handle movement and attacks.
- [city.ts](src/city.ts) lays out districts. [destruction.ts](src/destruction.ts) handles damage and [repopulation.ts](src/repopulation.ts) refreshes places you leave.
- [render.ts](src/render.ts) draws the scene. The PNGs in assets are listed in [assets.json](assets.json).
- [round.ts](src/round.ts), [leaderboard.ts](src/leaderboard.ts) and [server.cts](src/server.cts) handle runs and scores.

After a district moves fully offscreen with a 200-pixel margin, it can rebuild half its ruins rounded up, oldest first, up to three. Partial damage and defeated bosses stay as they were. Up to ten missing targets return and up to two additional vehicles or park pedestrians can be active. Each district has a 25-second cooldown between refreshes.

## Verification

From this game directory, run `npm test` with Chrome installed. The suite builds the game and exercises five areas.

| Test | What a failure catches |
| --- | --- |
| [Gameplay](tests/game.mjs) | A changed score in the seeded run, a duplicated carried object or uncontrolled respawns |
| [SQLite integration](tests/game.mjs) | A duplicate row after a retry, acceptance of an invalid score or data lost on restart |
| [Mobile](tests/mobile.mjs) | Stuck inputs after a cancelled touch, broken two-finger controls or inaccessible buttons after rotation |
| [Audio](tests/audio.mjs) | Silent effects, clipping in a crowded scene or audible output while muted |
| [Street rendering](tests/streets.mjs) | Pavement sliding past buildings, a fixed skyline or a street that stays on screen during a climb |

For a visual comparison with an earlier standalone build, run `npm run compare -- path/to/previous.html`. The [comparison script](tests/compare.mjs) replays the same inputs and compares frame hashes, final score and dialog state. Intentional artwork or camera changes can change those hashes.

## Production build

[**mega-mayhem.vercel.app**](https://mega-mayhem.vercel.app/) serves a static site. Pushes affecting this workspace on `main` trigger a Vercel production build. The [project configuration](vercel.json) is relative to the game directory.

| Setting | Value |
| --- | --- |
| Project root | `games/mega-mayhem` |
| Build command | `npm run build:web` |
| Output directory | `web/` |
| Score storage | Browser-local on each device |

Run `npm run build:web` here to reproduce the deployment. The [npm script](package.json) checks types first. The [build script](build.mjs) then converts PNGs to WebP with Sharp and bundles TypeScript with esbuild. The SQLite server only ships in the local build.

### Verify a release

1. Match the production deployment’s Git commit ID to `git rev-parse HEAD` on the revision you want to verify.
2. Check that Vercel has assigned the production domain to that deployment.
3. Run the [touch tests](tests/mobile.mjs) against the live URL in a fresh Chrome session.

From this directory in PowerShell, run

```powershell
$env:LIVE = "https://mega-mayhem.vercel.app/"
try { node tests/mobile.mjs }
finally { Remove-Item Env:LIVE }
```

In Bash or Zsh, run

```sh
LIVE=https://mega-mayhem.vercel.app/ node tests/mobile.mjs
```
