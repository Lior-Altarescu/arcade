[![Arcade — Browser games](games/mega-mayhem/docs/arcade.svg)](https://mega-mayhem.vercel.app/)

[![Play Mega Mayhem](https://img.shields.io/badge/Play-Mega%20Mayhem-e33976)](https://mega-mayhem.vercel.app/)
[![Secret scan](https://github.com/Lior-Altarescu/arcade/actions/workflows/security.yml/badge.svg?branch=main)](https://github.com/Lior-Altarescu/arcade/actions/workflows/security.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6)
![Node.js](https://img.shields.io/badge/Node.js-24%2B-36854b)

Arcade is a collection of browser games built with TypeScript. Each game lives in its own npm workspace with its own artwork, tests and deployment.

## Mega Mayhem

Pick Brutus, Cinder or Havoc. You have five minutes to cause as much damage as possible across eight districts of Manhattan. Climb a tower, throw a taxi and see how long it takes the city to send in the aliens.

[**Play in your browser**](https://mega-mayhem.vercel.app/) · [Controls and game mechanics](games/mega-mayhem/) · [Source code](games/mega-mayhem/src/)

[![Brutus smashing through the suburbs at sunset in Mega Mayhem](games/mega-mayhem/docs/gameplay.jpg)](https://mega-mayhem.vercel.app/)

## Quick start

Install Node.js 24 or newer. From the repository root, run

```sh
npm ci
npm run build -w mega-mayhem
npm start -w mega-mayhem
```

Open [localhost on port 4177](http://127.0.0.1:4177/). The local Node server saves scores in SQLite. The hosted game keeps scores in your browser.

## Architecture

| Area | Implementation |
| --- | --- |
| Game loop | [Canvas 2D rendering](games/mega-mayhem/src/render.ts) and [simulation](games/mega-mayhem/src/simulation.ts) |
| World | [District layout](games/mega-mayhem/src/city.ts), [destruction](games/mega-mayhem/src/destruction.ts) and [rebuilding](games/mega-mayhem/src/repopulation.ts) |
| Scores | [Local SQLite server](games/mega-mayhem/src/server.cts) and [browser leaderboard](games/mega-mayhem/src/leaderboard.ts) |
| Builds | [esbuild and Sharp](games/mega-mayhem/build.mjs) bundle a standalone HTML game or a static site with WebP artwork |

## Verification

Run `npm run check` for strict TypeScript checks and `npm test` for the full suite. The game tests use Google Chrome to play a seeded run, switch monsters and revisit districts. The leaderboard tests use a temporary database.

For local secret checks, install [Gitleaks](https://github.com/gitleaks/gitleaks) v8.30.1 and run `git config --local core.hooksPath .githooks` once per clone. The hooks scan staged changes and outgoing commits. GitHub Actions scans pushes and pull requests.

## Deployment

Vercel builds Mega Mayhem from `games/mega-mayhem` on changes to `main`. Run `npm run build:web -w mega-mayhem` to reproduce the static build in `games/mega-mayhem/web/`. Keep credentials out of browser code and assets.

To add another game, create `games/<name>/package.json` with a unique package name, set `private` to true and define its build, start and test scripts. Run `npm install` from the repository root and commit the updated lockfile.
