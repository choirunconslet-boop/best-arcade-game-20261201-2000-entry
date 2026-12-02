// Starlight Harvest — tuning, palette and sizes. One place for every number
// a designer would want to tweak, so the rest of the game reads as rules.

export const VIEW_W = 960;
export const VIEW_H = 600;

export const PLAYER = {
  radius: 14,
  accel: 2600,
  maxSpeed: 420,
  drag: 6.5,
  fireInterval: 0.16,
  rapidFireInterval: 0.085,
  bulletSpeed: 640,
  invulnTime: 2.0,
  startLives: 3,
};

export const ENEMY = {
  mite:    { radius: 15, hp: 1, speed: 55,  score: 100, color: '#ff5d7a', glow: '#ff8fa3' },
  darter:  { radius: 12, hp: 1, speed: 150, score: 150, color: '#ffb02e', glow: '#ffd166' },
  splitter:{ radius: 24, hp: 3, speed: 34,  score: 200, color: '#b06bff', glow: '#d0a2ff' },
};

export const SPORE = { radius: 7, baseScore: 25, fallSpeed: 46, life: 9 };
export const BULLET = { radius: 4 };
export const POWERUP = { radius: 13, fallSpeed: 55, dropChance: 0.09 };

export const WAVES = {
  baseCount: 7,        // enemies in wave 1
  perWave: 3,          // extra enemies per wave
  spawnInterval: 0.9,  // seconds between spawns at wave 1
  intervalFloor: 0.32, // fastest spawn interval
  clearBonus: 100,     // points per wave number on clear
  bombEveryWave: 3,    // earn a bomb every 3rd wave cleared
};

export const COMBO = { window: 3.0, max: 8, step: 1 };

export const PALETTE = {
  bgTop: '#070a1e',
  bgBottom: '#0d1030',
  nebulaA: 'rgba(88, 60, 220, 0.20)',
  nebulaB: 'rgba(20, 160, 190, 0.16)',
  nebulaC: 'rgba(255, 90, 140, 0.10)',
  hud: '#eaf2ff',
  hudDim: '#8fa3c8',
  accent: '#ffd166',
  ship: '#7ef0d4',
  shipGlow: '#2affc4',
  bullet: '#fff3b0',
  danger: '#ff5d7a',
  panel: 'rgba(6, 10, 26, 0.72)',
  panelEdge: 'rgba(140, 170, 255, 0.35)',
};

export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  fire: ['Space'],
  bomb: ['KeyB'],
  pause: ['KeyP'],
  mute: ['KeyM'],
  restart: ['KeyR'],
  start: ['Enter', 'Space'],
};
