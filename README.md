# Starlight Harvest — an arcade game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/choirunconslet-boop/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/choirunconslet-boop/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Pilot the little firefly ship through a neon void, blast the void mites,
and gather the falling spores before they fade. Every spore you catch
inside the combo window raises your multiplier up to x8 — but the spores
fall where the mites are, so the points live next to the danger. Waves
get bigger and faster, darters start diving at you from wave 2, and the
big splitter crystals break into two mites when they pop.

An entry for the make.fun bounty [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000).
A complete, original arcade game that runs offline in a desktop browser
from static files — no network requests, no libraries, no build step.

## How to play

Open `game/index.html` in desktop Chrome, or serve `game/` with any
static server and open it there.

- **Move:** WASD / arrow keys, or steer with the mouse — the ship eases
  toward your cursor.
- **Fire:** hold SPACE or hold the mouse button.
- **Bomb:** press B to clear the screen (you carry up to 3).
- **Pause:** P. **Mute:** M. **Restart after game over:** R.
- **Score:** mites 100, darters 150, splitters 200; spores pay 25 × your
  combo. Clearing a wave pays 100 × the wave number, and every third
  wave cleared earns a bomb.
- **Power-ups:** S shield (blocks one hit), R rapid fire, B +1 bomb,
  \+ an extra hull (rare).
- **Lives:** 3 hulls. A hit costs one hull and a brief shield blink —
  the reason for every death is on screen: you flew into a mite.

## Layout

- `game/index.html` — the page; `game/src/` holds the game, one job
  per file: `config.js` (tuning), `random.js` (seeded RNG), `audio.js`
  (synthesized WebAudio effects), `input.js` (keyboard + mouse),
  `entities.js` (ship, bullets, enemies, spores, particles),
  `waves.js` (the wave director), `render.js` (all drawing + HUD),
  `shots.js` (staged screenshot scenes), `main.js` (loop + rules).
- `screenshots/` — 4 real renders of the game's own code: title,
  mid-wave fight, a second wave moment, and game over with the final
  score. `shots.json` lists the `?shot=` URL for each one.
- `main.ts` — the hand-in program (Node 22, standard library only):
  copies `game/` and `screenshots/` to `/output` and writes
  `/output/dossier.json` with the kit's `vendor/makefun-game.ts`.
  Verify it locally with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
