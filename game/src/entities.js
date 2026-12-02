// Every moving thing in Starlight Harvest: the player ship, bullets, the three
// enemy kinds, spores, power-ups and particles. Factories make them, updaters
// move them, and the collision helpers answer "did these two touch?".

import { VIEW_W, VIEW_H, PLAYER, ENEMY, SPORE, BULLET, POWERUP } from './config.js';
import { range, chance } from './random.js';

export function makePlayer() {
  return {
    x: VIEW_W / 2, y: VIEW_H - 90, vx: 0, vy: 0,
    radius: PLAYER.radius, lives: PLAYER.startLives,
    fireTimer: 0, invuln: 0, shield: false, rapid: 0,
    bombs: 1, tilt: 0, alive: true,
  };
}

export function makeBullet(x, y) {
  return { x, y, vx: 0, vy: -PLAYER.bulletSpeed, radius: BULLET.radius, friendly: true, dead: false };
}

export function makeEnemy(kind, x, y, rng, wave) {
  const spec = ENEMY[kind];
  const speedBoost = 1 + (wave - 1) * 0.06;
  return {
    kind, x, y,
    vx: 0, vy: spec.speed * speedBoost * range(rng, 0.85, 1.15),
    radius: spec.radius, hp: spec.hp, score: spec.score,
    color: spec.color, glow: spec.glow,
    t: range(rng, 0, Math.PI * 2), wobble: range(rng, 0.8, 2.2),
    diveAt: kind === 'darter' ? range(rng, 120, 320) : Infinity,
    diving: false, dead: false, flash: 0,
  };
}

export function makeSpore(x, y, rng) {
  return {
    x, y,
    vx: range(rng, -24, 24), vy: SPORE.fallSpeed * range(rng, 0.8, 1.3),
    radius: SPORE.radius, life: SPORE.life, maxLife: SPORE.life,
    pulse: range(rng, 0, Math.PI * 2), dead: false,
  };
}

export function makePowerup(x, y, rng) {
  const kinds = ['shield', 'rapid', 'bomb', 'life'];
  const weights = [0.34, 0.34, 0.24, 0.08];
  let roll = rng();
  let kind = kinds[0];
  for (let i = 0; i < kinds.length; i++) {
    if (roll < weights[i]) { kind = kinds[i]; break; }
    roll -= weights[i];
  }
  return { x, y, vy: POWERUP.fallSpeed, radius: POWERUP.radius, kind, t: 0, dead: false };
}

export function makeParticle(x, y, color, count, speed, life) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    parts.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: life * (0.5 + Math.random() * 0.5), maxLife: life,
      size: 1.5 + Math.random() * 2.5, color, dead: false,
    });
  }
  return parts;
}

export function burst(state, x, y, color, count, speed, life) {
  state.particles.push(...makeParticle(x, y, color, count, speed, life));
}

// --- updates ---------------------------------------------------------------

export function updatePlayer(player, input, dt) {
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (ax !== 0 || ay !== 0) {
    const len = Math.hypot(ax, ay);
    player.vx += (ax / len) * PLAYER.accel * dt;
    player.vy += (ay / len) * PLAYER.accel * dt;
    input.mouse.active = false;
  } else if (input.mouse.active) {
    // Ease toward the mouse when the player steers with it.
    const dx = input.mouse.x - player.x;
    const dy = input.mouse.y - player.y;
    player.vx += dx * 14 * dt;
    player.vy += dy * 14 * dt;
  }
  player.vx -= player.vx * PLAYER.drag * dt;
  player.vy -= player.vy * PLAYER.drag * dt;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > PLAYER.maxSpeed) {
    player.vx = (player.vx / speed) * PLAYER.maxSpeed;
    player.vy = (player.vy / speed) * PLAYER.maxSpeed;
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  const m = PLAYER.radius + 6;
  player.x = Math.max(m, Math.min(VIEW_W - m, player.x));
  player.y = Math.max(VIEW_H * 0.35, Math.min(VIEW_H - m, player.y));
  player.tilt = Math.max(-0.35, Math.min(0.35, player.vx / PLAYER.maxSpeed * 0.5));
  if (player.fireTimer > 0) player.fireTimer -= dt;
  if (player.invuln > 0) player.invuln -= dt;
  if (player.rapid > 0) player.rapid -= dt;
}

export function updateBullets(state, dt) {
  for (const b of state.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y < -20 || b.y > VIEW_H + 20 || b.x < -20 || b.x > VIEW_W + 20) b.dead = true;
  }
  state.bullets = state.bullets.filter((b) => !b.dead);
}

export function updateEnemies(state, dt) {
  for (const e of state.enemies) {
    e.t += dt;
    if (e.flash > 0) e.flash -= dt;
    if (e.kind === 'mite') {
      e.x += Math.sin(e.t * e.wobble) * 42 * dt;
      e.y += e.vy * dt;
    } else if (e.kind === 'darter') {
      if (!e.diving && e.y > e.diveAt) e.diving = true;
      if (e.diving) {
        const dx = state.player.x - e.x;
        e.vx += Math.max(-260, Math.min(260, dx * 2.4)) * dt;
        e.vx = Math.max(-190, Math.min(190, e.vx));
        e.x += e.vx * dt;
        e.y += e.vy * 1.35 * dt;
      } else {
        e.x += Math.sin(e.t * e.wobble * 1.6) * 90 * dt;
        e.y += e.vy * dt;
      }
    } else {
      // splitter: slow, steady, drifts sideways.
      e.x += Math.sin(e.t * 0.7) * 26 * dt;
      e.y += e.vy * dt;
    }
    if (e.y > VIEW_H + 40 || e.x < -60 || e.x > VIEW_W + 60) e.dead = true;
  }
  state.enemies = state.enemies.filter((e) => !e.dead);
}

export function updateSpores(state, dt) {
  for (const s of state.spores) {
    s.pulse += dt * 5;
    s.x += s.vx * dt + Math.sin(s.pulse) * 12 * dt;
    s.y += s.vy * dt;
    s.life -= dt;
    if (s.life <= 0 || s.y > VIEW_H + 20) s.dead = true;
  }
  state.spores = state.spores.filter((s) => !s.dead);
}

export function updatePowerups(state, dt) {
  for (const p of state.powerups) {
    p.t += dt;
    p.y += p.vy * dt;
    p.x += Math.sin(p.t * 2) * 18 * dt;
    if (p.y > VIEW_H + 24) p.dead = true;
  }
  state.powerups = state.powerups.filter((p) => !p.dead);
}

export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 2.2 * dt;
    p.vy *= 1 - 2.2 * dt;
    p.life -= dt;
    if (p.life <= 0) p.dead = true;
  }
  state.particles = state.particles.filter((p) => !p.dead);
}

// --- collisions ------------------------------------------------------------

export function touching(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius;
  return dx * dx + dy * dy < r * r;
}

export function maybeDropPowerup(state, enemy, rng) {
  if (chance(rng, POWERUP.dropChance)) {
    state.powerups.push(makePowerup(enemy.x, enemy.y, rng));
  }
}
