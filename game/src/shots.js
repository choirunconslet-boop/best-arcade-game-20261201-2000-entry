// Staged scenes for the entry's screenshots: each one builds a fixed, seeded
// moment of the real game — title, a busy mid-wave fight, and game over — and
// the game renders that moment instead of playing. Nothing here is a picture:
// every pixel comes from the game's own render code.

import { VIEW_W, VIEW_H } from './config.js';
import { makeRng, range } from './random.js';
import { makeEnemy, makeSpore, makePowerup, makeBullet, burst } from './entities.js';

function seedField(state, seed, enemyKinds, sporeCount) {
  const rng = makeRng(seed);
  state.enemies = [];
  state.spores = [];
  state.powerups = [];
  state.bullets = [];
  state.particles = [];
  for (const [kind, x, y] of enemyKinds) {
    const e = makeEnemy(kind, x, y, rng, state.wave);
    e.vy = 0;
    e.t = range(rng, 0, 6);
    state.enemies.push(e);
  }
  for (let i = 0; i < sporeCount; i++) {
    const s = makeSpore(range(rng, 90, VIEW_W - 90), range(rng, 130, 420), rng);
    s.vy = 0;
    state.spores.push(s);
  }
  return rng;
}

export function stageTitle(state) {
  state.mode = 'title';
  state.score = 0;
  state.combo = 1;
  state.wave = 1;
  state.player.lives = 3;
  state.player.bombs = 1;
  const rng = seedField(state, 5, [], 14);
  // A few mites drift across the title backdrop.
  for (let i = 0; i < 4; i++) {
    const e = makeEnemy('mite', range(rng, 80, VIEW_W - 80), range(rng, 420, 520), rng, 1);
    e.vy = 0;
    state.enemies.push(e);
  }
}

export function stagePlay(state, seed = 7) {
  state.mode = 'playing';
  state.score = 12450;
  state.combo = 4;
  state.comboTimer = 2.2;
  state.bestCombo = 4;
  state.wave = 4;
  state.kills = 37;
  state.player.lives = 2;
  state.player.bombs = 2;
  state.player.shield = true;
  state.player.rapid = 6;
  state.player.x = VIEW_W / 2 - 40;
  state.player.y = VIEW_H - 110;
  state.director.wave = 4;
  state.director.toSpawn = 5;
  // A different seed shifts the whole field, so two play shots never match.
  const shift = ((seed * 53) % 120) - 60;
  const spots = [
    ['mite', 150, 150], ['mite', 300, 110], ['mite', 470, 190], ['mite', 620, 120],
    ['darter', 240, 230], ['darter', 700, 200], ['darter', 820, 160],
    ['splitter', 540, 90], ['splitter', 120, 260], ['mite', 780, 300], ['mite', 400, 280],
  ].map(([kind, x, y]) => [kind, Math.max(50, Math.min(VIEW_W - 50, x + shift)), y]);
  const rng = seedField(state, seed, spots, 10);
  state.powerups.push(makePowerup(680, 330, rng));
  for (let i = 0; i < 3; i++) {
    state.bullets.push(makeBullet(state.player.x - 20 + i * 20, state.player.y - 40 - i * 34));
  }
  burst(state, 300, 150, '#ff5d7a', 14, 190, 0.8);
  burst(state, 540, 90, '#b06bff', 12, 150, 0.9);
  burst(state, 700, 200, '#ffb02e', 10, 170, 0.7);
}

export function stageGameOver(state) {
  state.mode = 'gameover';
  state.score = 18720;
  state.combo = 1;
  state.bestCombo = 6;
  state.wave = 6;
  state.kills = 58;
  state.player.lives = 0;
  state.player.alive = false;
  state.player.bombs = 0;
  state.director.toSpawn = 0;
  seedField(state, 33, [
    ['mite', 200, 140], ['mite', 480, 110], ['darter', 700, 180], ['splitter', 330, 90],
  ], 6);
  burst(state, VIEW_W / 2, VIEW_H - 110, '#7ef0d4', 26, 260, 1.2);
  burst(state, VIEW_W / 2, VIEW_H - 110, '#ffb02e', 18, 200, 1.0);
}
