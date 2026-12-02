// The wave director: decides what each wave throws at the player, spawns it
// on a timer, and calls the wave clear when the field is empty. Later waves
// are bigger, faster, and mix in darters and splitters.

import { VIEW_W, WAVES } from './config.js';
import { range } from './random.js';
import { makeEnemy } from './entities.js';

export function createWaveDirector() {
  return {
    wave: 0,
    toSpawn: 0,
    spawnTimer: 0,
    spawnInterval: WAVES.spawnInterval,
    betweenWaves: 0,
    banner: '',
    bannerTimer: 0,
  };
}

export function waveSize(wave) {
  return WAVES.baseCount + (wave - 1) * WAVES.perWave;
}

export function startWave(director, wave, rng) {
  director.wave = wave;
  director.toSpawn = waveSize(wave);
  director.spawnInterval = Math.max(
    WAVES.intervalFloor,
    WAVES.spawnInterval - (wave - 1) * 0.07,
  );
  director.spawnTimer = 0.4;
  director.banner = `WAVE ${wave}`;
  director.bannerTimer = 1.6;
}

function pickKind(wave, rng) {
  const roll = rng();
  if (wave >= 4 && roll < 0.18) return 'splitter';
  if (wave >= 2 && roll < 0.45) return 'darter';
  return 'mite';
}

export function updateWaves(director, state, dt) {
  if (director.bannerTimer > 0) director.bannerTimer -= dt;
  if (state.mode !== 'playing') return;

  if (director.toSpawn > 0) {
    director.spawnTimer -= dt;
    if (director.spawnTimer <= 0) {
      director.spawnTimer = director.spawnInterval * range(state.rng, 0.7, 1.3);
      director.toSpawn -= 1;
      const kind = pickKind(director.wave, state.rng);
      const x = range(state.rng, 40, VIEW_W - 40);
      state.enemies.push(makeEnemy(kind, x, -30, state.rng, director.wave));
    }
    return;
  }

  // Wave clear: everything spawned and everything gone.
  if (state.enemies.length === 0 && state.bullets.length === 0) {
    const bonus = WAVES.clearBonus * director.wave;
    state.score += bonus;
    state.lastBonus = bonus;
    state.mode = 'waveclear';
    state.modeTimer = 2.4;
    director.banner = `WAVE ${director.wave} CLEAR!  +${bonus}`;
    director.bannerTimer = 2.4;
    state.audio.waveClear();
    if (director.wave % WAVES.bombEveryWave === 0 && state.player.bombs < 3) {
      state.player.bombs += 1;
    }
  }
}

export function beginNextWave(director, state) {
  startWave(director, director.wave + 1, state.rng);
  state.mode = 'playing';
}
