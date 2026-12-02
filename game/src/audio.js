// Synthesized sound effects with plain WebAudio — no audio files, no network.
// The context is created lazily on the first user gesture, so the page never
// asks for audio before the player has touched it. M mutes everything.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const len = Math.floor(ctx.sampleRate * 0.25);
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (muted) return;
    const ac = ensure();
    if (!ac || !noiseBuffer) return;
    const t0 = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    filter.frequency.exponentialRampToValueAtTime(120, t0 + dur);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    shoot() { tone(880, 0.07, 'square', 0.05, 420); },
    enemyDown() { noise(0.22, 0.22, 2400); tone(220, 0.18, 'sawtooth', 0.10, 55); },
    spore(combo) { tone(520 + combo * 60, 0.12, 'sine', 0.12, 940 + combo * 60); },
    playerHit() { noise(0.4, 0.3, 1600); tone(160, 0.35, 'sawtooth', 0.16, 40); },
    powerup() { tone(440, 0.1, 'triangle', 0.12, 660); tone(660, 0.14, 'triangle', 0.12, 990); },
    bomb() { noise(0.7, 0.4, 900); tone(90, 0.6, 'sine', 0.25, 28); },
    waveClear() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.12), i * 90)); },
    gameOver() { [392, 311, 233, 175].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.12), i * 160)); },
    click() { tone(660, 0.06, 'sine', 0.08, 880); },
  };
}
