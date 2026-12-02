// Starlight Harvest — the game loop and state machine. Modes: title, playing,
// waveclear, gameover. The loop updates, resolves collisions, scores, and
// draws; a `?shot=` query stages one fixed scene for a screenshot instead of
// playing, and `window.__game` exposes the live state for play-testing.

import { PLAYER, SPORE, COMBO } from './config.js';
import { makeRng } from './random.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import {
  makePlayer, makeBullet, makeSpore, makeEnemy,
  updatePlayer, updateBullets, updateEnemies, updateSpores,
  updatePowerups, updateParticles, touching, burst, maybeDropPowerup,
} from './entities.js';
import { createWaveDirector, startWave, updateWaves, beginNextWave } from './waves.js';
import { stageTitle, stagePlay, stageGameOver } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const audio = createAudio();
const input = createInput(canvas);
const renderer = createRenderer(canvas);

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7') || 7;

const state = {
  mode: 'title',
  modeTimer: 0,
  paused: false,
  score: 0,
  combo: 1,
  comboTimer: 0,
  bestCombo: 1,
  kills: 0,
  wave: 1,
  lastBonus: 0,
  rng: makeRng(seed),
  player: makePlayer(),
  bullets: [],
  enemies: [],
  spores: [],
  powerups: [],
  particles: [],
  director: createWaveDirector(),
  audio,
};

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function resetGame() {
  state.score = 0;
  state.combo = 1;
  state.comboTimer = 0;
  state.bestCombo = 1;
  state.kills = 0;
  state.wave = 1;
  state.bullets = [];
  state.enemies = [];
  state.spores = [];
  state.powerups = [];
  state.particles = [];
  state.player = makePlayer();
  state.director = createWaveDirector();
  startWave(state.director, 1, state.rng);
  state.mode = 'playing';
  setStatus('Wave 1. Score 0.');
}

function fireBullet() {
  const p = state.player;
  if (p.fireTimer > 0) return;
  p.fireTimer = p.rapid > 0 ? PLAYER.rapidFireInterval : PLAYER.fireInterval;
  state.bullets.push(makeBullet(p.x, p.y - 18));
  audio.shoot();
}

function detonateBomb() {
  const p = state.player;
  if (p.bombs <= 0 || state.enemies.length === 0) return;
  p.bombs -= 1;
  audio.bomb();
  renderer.addShake(16);
  for (const e of state.enemies) {
    burst(state, e.x, e.y, e.glow, 10, 200, 0.7);
    state.score += e.score;
    state.kills += 1;
    if (e.kind === 'splitter') spawnMites(e);
    dropSpores(e, 2);
    maybeDropPowerup(state, e, state.rng);
    e.dead = true;
  }
  state.enemies = state.enemies.filter((e) => !e.dead);
}

function spawnMites(parent) {
  for (const dx of [-16, 16]) {
    const child = makeEnemy('mite', parent.x + dx, parent.y, state.rng, state.wave);
    child.vy = 90;
    state.enemies.push(child);
  }
}

function dropSpores(enemy, count) {
  for (let i = 0; i < count; i++) {
    state.spores.push(makeSpore(enemy.x, enemy.y, state.rng));
  }
}

function awardSpore(spore) {
  // The combo was already stepped up by the caller; here it pays out.
  state.comboTimer = COMBO.window;
  const gained = SPORE.baseScore * state.combo;
  state.score += gained;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  audio.spore(state.combo);
  burst(state, spore.x, spore.y, '#b8ffe9', 6, 120, 0.5);
}

function killEnemy(e) {
  e.dead = true;
  state.score += e.score;
  state.kills += 1;
  audio.enemyDown();
  burst(state, e.x, e.y, e.glow, e.kind === 'splitter' ? 22 : 14, 220, 0.8);
  dropSpores(e, e.kind === 'splitter' ? 3 : 2);
  maybeDropPowerup(state, e, state.rng);
  if (e.kind === 'splitter') spawnMites(e);
}

function hurtPlayer() {
  const p = state.player;
  if (p.invuln > 0 || !p.alive) return;
  if (p.shield) {
    p.shield = false;
    p.invuln = 1.2;
    audio.playerHit();
    renderer.addShake(8);
    burst(state, p.x, p.y, '#7ef0d4', 16, 200, 0.7);
    setStatus('Shield absorbed the hit.');
    return;
  }
  p.lives -= 1;
  p.invuln = PLAYER.invulnTime;
  audio.playerHit();
  renderer.addShake(12);
  burst(state, p.x, p.y, '#ff5d7a', 22, 260, 0.9);
  if (p.lives <= 0) {
    p.alive = false;
    state.mode = 'gameover';
    state.modeTimer = 0;
    audio.gameOver();
    burst(state, p.x, p.y, '#7ef0d4', 40, 320, 1.4);
    setStatus(`Game over. Final score ${state.score}. Wave ${state.wave}.`);
  } else {
    setStatus(`Hull hit. ${p.lives} ${p.lives === 1 ? 'life' : 'lives'} left.`);
  }
}

function applyPowerup(p) {
  const player = state.player;
  if (p.kind === 'shield') player.shield = true;
  else if (p.kind === 'rapid') player.rapid = 8;
  else if (p.kind === 'bomb') player.bombs = Math.min(3, player.bombs + 1);
  else if (p.kind === 'life') player.lives = Math.min(3, player.lives + 1);
  audio.powerup();
  burst(state, p.x, p.y, '#ffd166', 10, 160, 0.6);
}

function resolveCollisions() {
  const p = state.player;
  // Bullets vs enemies.
  for (const b of state.bullets) {
    for (const e of state.enemies) {
      if (e.dead || b.dead) continue;
      if (touching(b, e)) {
        b.dead = true;
        e.hp -= 1;
        e.flash = 0.12;
        burst(state, b.x, b.y, e.glow, 4, 120, 0.35);
        if (e.hp <= 0) killEnemy(e);
      }
    }
  }
  state.bullets = state.bullets.filter((b) => !b.dead);
  state.enemies = state.enemies.filter((e) => !e.dead);

  if (!p.alive) return;
  // Enemies vs player.
  for (const e of state.enemies) {
    if (!e.dead && touching(p, e)) {
      killEnemy(e);
      hurtPlayer();
      break;
    }
  }
  state.enemies = state.enemies.filter((e) => !e.dead);
  // Spores vs player: collecting raises the combo while the window holds.
  for (const s of state.spores) {
    if (!s.dead && touching(p, s)) {
      s.dead = true;
      state.combo = state.comboTimer > 0 ? Math.min(COMBO.max, state.combo + 1) : 1;
      awardSpore(s);
    }
  }
  state.spores = state.spores.filter((s) => !s.dead);
  // Power-ups vs player.
  for (const pw of state.powerups) {
    if (!pw.dead && touching(p, pw)) {
      pw.dead = true;
      applyPowerup(pw);
    }
  }
  state.powerups = state.powerups.filter((pw) => !pw.dead);
}

function update(dt) {
  if (state.mode === 'title') {
    if (input.startPressed) {
      audio.unlock();
      audio.click();
      resetGame();
    }
    // The title backdrop drifts on its own.
    updateEnemies(state, dt);
    updateSpores(state, dt);
    updateParticles(state, dt);
    return;
  }

  if (state.mode === 'gameover') {
    updateParticles(state, dt);
    updateEnemies(state, dt);
    if (input.restartPressed || input.startPressed) {
      audio.unlock();
      audio.click();
      resetGame();
    }
    return;
  }

  if (input.pausePressed) state.paused = !state.paused;
  if (state.paused) return;
  if (input.mutePressed) {
    const muted = audio.toggleMute();
    setStatus(muted ? 'Muted.' : 'Sound on.');
  }

  if (state.mode === 'waveclear') {
    state.modeTimer -= dt;
    updateParticles(state, dt);
    updateSpores(state, dt);
    updatePlayer(state.player, input, dt);
    if (state.modeTimer <= 0) beginNextWave(state.director, state);
    return;
  }

  // playing
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }
  updatePlayer(state.player, input, dt);
  if (input.firing) fireBullet();
  if (input.bombPressed) detonateBomb();
  updateBullets(state, dt);
  updateEnemies(state, dt);
  updateSpores(state, dt);
  updatePowerups(state, dt);
  updateParticles(state, dt);
  updateWaves(state.director, state, dt);
  resolveCollisions();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  renderer.draw(state, dt);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Staged screenshot scenes: a fixed moment, rendered once, no loop.
const shot = params.get('shot');
if (shot === 'title' || shot === 'play' || shot === 'gameover') {
  if (shot === 'title') stageTitle(state);
  if (shot === 'play') stagePlay(state, seed);
  if (shot === 'gameover') stageGameOver(state);
  renderer.draw(state, 0);
  setStatus(`Screenshot scene: ${shot}.`);
} else {
  requestAnimationFrame(frame);
}

// A handle for play-testing: the live state, a reset, and the wave director.
window.__game = {
  state,
  reset: resetGame,
  start: resetGame,
};
