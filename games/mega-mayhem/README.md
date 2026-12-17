# Mega Mayhem

A side-scrolling pixel-art destruction game built with TypeScript and Canvas 2D. Pick Brutus, Cinder or Havoc and chase a high score across eight districts in five minutes.

[**Play Mega Mayhem**](https://mega-mayhem.vercel.app/) · [Back to Arcade](../../)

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

## Verify and publish

Run these commands inside games/mega-mayhem.

- `npm run check` runs strict TypeScript checks.
- `npm test` builds the game and exercises gameplay, district returns and a temporary SQLite database. Install Google Chrome first.
- `npm run compare -- path/to/previous.html` compares a seeded browser run with an earlier standalone build.
- `npm run build:web` makes a static site in web/ with WebP assets. Publish that folder for browser-local scores. No shared database is included in this build.
