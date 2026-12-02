// All drawing: the neon starfield background, every entity, the HUD (score at
// the top, lives in a corner, wave number), and the title, pause, wave-clear
// and game-over screens. The game renders into a fixed 960x600 view that is
// letterboxed to the window, so a screenshot always shows the same frame.

import { VIEW_W, VIEW_H, PALETTE, PLAYER } from './config.js';
import { makeRng } from './random.js';

function makeStars(seed, count, layer) {
  const rng = makeRng(seed + layer * 7919);
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * VIEW_W, y: rng() * VIEW_H,
      size: 0.6 + rng() * (layer === 0 ? 1.0 : 1.8),
      tw: rng() * Math.PI * 2, speed: layer === 0 ? 6 : layer === 1 ? 16 : 34,
    });
  }
  return stars;
}

function makeNebula(seed) {
  const cv = document.createElement('canvas');
  cv.width = VIEW_W;
  cv.height = VIEW_H;
  const g = cv.getContext('2d');
  const rng = makeRng(seed);
  const blobs = [
    { color: PALETTE.nebulaA, n: 5 },
    { color: PALETTE.nebulaB, n: 4 },
    { color: PALETTE.nebulaC, n: 3 },
  ];
  for (const { color, n } of blobs) {
    for (let i = 0; i < n; i++) {
      const x = rng() * VIEW_W;
      const y = rng() * VIEW_H;
      const r = 90 + rng() * 190;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  return cv;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const stars = [makeStars(11, 70, 0), makeStars(23, 46, 1), makeStars(47, 26, 2)];
  const nebula = makeNebula(99);
  let shake = 0;
  let time = 0;

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  }
  fit();
  window.addEventListener('resize', fit);

  function transform() {
    const scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
    const ox = (canvas.width - VIEW_W * scale) / 2;
    const oy = (canvas.height - VIEW_H * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    return scale;
  }

  function drawBackground(dt) {
    time += dt;
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, PALETTE.bgTop);
    grad.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.drawImage(nebula, 0, 0);
    for (let layer = 0; layer < stars.length; layer++) {
      for (const s of stars[layer]) {
        const y = (s.y + time * s.speed) % VIEW_H;
        const a = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.4 + s.tw));
        ctx.globalAlpha = a * (0.45 + layer * 0.25);
        ctx.fillStyle = '#dfe8ff';
        ctx.fillRect(s.x, y, s.size, s.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawShip(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.tilt);
    if (p.invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
    if (p.shield) {
      ctx.strokeStyle = 'rgba(126, 240, 212, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Hull: a little firefly ship with a glowing belly lamp.
    ctx.shadowColor = PALETTE.shipGlow;
    ctx.shadowBlur = 16;
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(12, 10);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 12);
    ctx.lineTo(-5, 6);
    ctx.lineTo(-12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff8c9';
    ctx.beginPath();
    ctx.arc(0, -4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Engine flame, flickering.
    const flame = 8 + Math.sin(time * 31) * 3 + Math.random() * 2;
    ctx.fillStyle = 'rgba(255, 176, 46, 0.9)';
    ctx.beginPath();
    ctx.moveTo(-5, 12);
    ctx.lineTo(0, 12 + flame);
    ctx.lineTo(5, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawEnemy(e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.shadowColor = e.glow;
    ctx.shadowBlur = e.flash > 0 ? 22 : 12;
    ctx.fillStyle = e.flash > 0 ? '#ffffff' : e.color;
    if (e.kind === 'mite') {
      // A spiky void mite.
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + e.t;
        const r = i % 2 === 0 ? e.radius : e.radius * 0.55;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#1b0a12';
      ctx.beginPath();
      ctx.arc(-4, -2, 3, 0, Math.PI * 2);
      ctx.arc(4, -2, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'darter') {
      ctx.rotate(Math.atan2(e.vy, e.vx) + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -e.radius - 4);
      ctx.lineTo(e.radius, e.radius);
      ctx.lineTo(0, e.radius * 0.45);
      ctx.lineTo(-e.radius, e.radius);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.arc(0, -3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // splitter: a big hex crystal.
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + e.t * 0.4;
        ctx.lineTo(Math.cos(a) * e.radius, Math.sin(a) * e.radius);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(e.hp), 0, 1);
    }
    ctx.restore();
  }

  function drawSpore(s) {
    const fade = Math.min(1, s.life / 2);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.shadowColor = '#7ef0d4';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#b8ffe9';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius * (0.85 + 0.15 * Math.sin(s.pulse)), 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPowerup(p) {
    const colors = { shield: '#7ef0d4', rapid: '#ffd166', bomb: '#ff5d7a', life: '#ff8fd1' };
    const labels = { shield: 'S', rapid: 'R', bomb: 'B', life: '+' };
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.shadowColor = colors[p.kind];
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(8, 14, 34, 0.9)';
    ctx.strokeStyle = colors[p.kind];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = colors[p.kind];
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[p.kind], 0, 1);
    ctx.restore();
  }

  function drawHeart(x, y, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = filled ? '#ff5d7a' : 'rgba(255, 93, 122, 0.25)';
    ctx.shadowColor = '#ff5d7a';
    ctx.shadowBlur = filled ? 8 : 0;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-9, -3, -5, -9, 0, -4);
    ctx.bezierCurveTo(5, -9, 9, -3, 0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHud(state) {
    const p = state.player;
    // Score, top center — the biggest number on screen.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.hud;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(String(state.score).padStart(6, '0'), VIEW_W / 2, 38);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('S C O R E', VIEW_W / 2, 54);
    if (state.combo > 1) {
      ctx.fillStyle = PALETTE.accent;
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(`COMBO x${state.combo}`, VIEW_W / 2, 76);
    }
    // Lives, top left.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('HULL', 18, 22);
    for (let i = 0; i < PLAYER.startLives; i++) {
      drawHeart(30 + i * 26, 40, i < p.lives);
    }
    if (p.shield) {
      ctx.fillStyle = '#7ef0d4';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText('SHIELD', 18, 66);
    }
    // Wave, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('WAVE', VIEW_W - 18, 22);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(String(state.wave), VIEW_W - 18, 48);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 11px system-ui, sans-serif';
    // The mites-left count only means something while a wave is running.
    if (state.mode === 'playing' || state.mode === 'waveclear') {
      const left = state.director.toSpawn + state.enemies.length;
      ctx.fillText(left > 0 ? `${left} MITES LEFT` : 'CLEAR!', VIEW_W - 18, 66);
    }
    // Bombs, bottom left.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('BOMBS  [B]', 18, VIEW_H - 34);
    for (let i = 0; i < p.bombs; i++) {
      ctx.fillStyle = '#ff5d7a';
      ctx.beginPath();
      ctx.arc(26 + i * 22, VIEW_H - 16, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(24 + i * 22, VIEW_H - 26, 4, 4);
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('P pause · M mute', VIEW_W - 18, VIEW_H - 16);
  }

  function drawBanner(text) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = PALETTE.accent;
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#fff3b0';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(text, VIEW_W / 2, VIEW_H / 2 - 40);
    ctx.restore();
  }

  function drawPanel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.stroke();
  }

  function drawTitle(state) {
    drawPanel(VIEW_W / 2 - 330, 92, 660, 330);
    ctx.textAlign = 'center';
    ctx.shadowColor = PALETTE.shipGlow;
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#b8ffe9';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText('STARLIGHT', VIEW_W / 2, 168);
    ctx.fillText('HARVEST', VIEW_W / 2, 228);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('BLAST THE VOID MITES · GATHER THE FALLING SPORES', VIEW_W / 2, 262);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Move: WASD / arrows or mouse      Fire: hold SPACE or click', VIEW_W / 2, 306);
    ctx.fillText('Bomb: B      Spores chain your combo up to x8      3 hulls, good luck', VIEW_W / 2, 330);
    ctx.fillStyle = '#fff3b0';
    ctx.font = 'bold 20px system-ui, sans-serif';
    const blink = 0.65 + 0.35 * Math.sin(time * 4);
    ctx.globalAlpha = blink;
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY', VIEW_W / 2, 386);
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('An original arcade game — no two waves play the same', VIEW_W / 2, 452);
  }

  function drawGameOver(state) {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.62)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawPanel(VIEW_W / 2 - 300, 110, 600, 330);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5d7a';
    ctx.shadowColor = '#ff5d7a';
    ctx.shadowBlur = 20;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('GAME OVER', VIEW_W / 2, 178);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('F I N A L   S C O R E', VIEW_W / 2, 216);
    ctx.fillStyle = '#fff3b0';
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillText(String(state.score).padStart(6, '0'), VIEW_W / 2, 282);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText(`Wave reached: ${state.wave}     Best combo: x${state.bestCombo}     Mites blasted: ${state.kills}`, VIEW_W / 2, 322);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 18px system-ui, sans-serif';
    const blink = 0.65 + 0.35 * Math.sin(time * 4);
    ctx.globalAlpha = blink;
    ctx.fillText('PRESS R TO PLAY AGAIN', VIEW_W / 2, 392);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hud;
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press P to resume', VIEW_W / 2, VIEW_H / 2 + 34);
  }

  function draw(state, dt) {
    if (shake > 0) shake = Math.max(0, shake - dt * 26);
    transform();
    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }
    drawBackground(dt);
    for (const b of state.bullets) {
      ctx.save();
      ctx.shadowColor = PALETTE.bullet;
      ctx.shadowBlur = 10;
      ctx.fillStyle = PALETTE.bullet;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const s of state.spores) drawSpore(s);
    for (const p of state.powerups) drawPowerup(p);
    for (const e of state.enemies) drawEnemy(e);
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    if (state.player.alive) drawShip(state.player);
    drawHud(state);
    if (state.director.bannerTimer > 0 && state.mode !== 'title') {
      drawBanner(state.director.banner);
    }
    if (state.mode === 'title') drawTitle(state);
    if (state.mode === 'gameover') drawGameOver(state);
    if (state.paused) drawPaused();
    ctx.restore();
    // Letterbox bars are the page background; nothing to paint outside the view.
  }

  return {
    draw,
    addShake(amount) { shake = Math.min(18, shake + amount); },
    get time() { return time; },
  };
}
