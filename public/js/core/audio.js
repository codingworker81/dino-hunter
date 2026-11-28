// Web Audio로 효과음을 직접 합성한다(오디오 파일 없음).
// iOS·크롬은 사용자 입력 전에는 소리를 낼 수 없으므로, 첫 터치·키 입력 때 AudioContext를 만들거나 resume한다.

// 각 효과음: 소리 조각 목록. 조각 = { type, f0, f1(끝 주파수), t(시작), d(길이), v(크기) } 또는 noise
const SOUNDS = {
  jump: [{ type: 'square', f0: 280, f1: 620, d: 0.12, v: 0.12 }],
  swing: [{ noise: true, d: 0.08, v: 0.18, hp: 1800 }],
  kill: [
    { type: 'square', f0: 220, f1: 60, d: 0.12, v: 0.18 },
    { noise: true, d: 0.1, v: 0.2, hp: 600 },
  ],
  hurt: [{ type: 'sawtooth', f0: 420, f1: 110, d: 0.25, v: 0.16 }],
  lose: [
    { type: 'triangle', f0: 520, f1: 260, d: 0.18, v: 0.2 },
    { type: 'triangle', f0: 300, f1: 120, t: 0.16, d: 0.3, v: 0.2 },
  ],
  item: [
    { type: 'sine', f0: 880, d: 0.07, v: 0.16 },
    { type: 'sine', f0: 1320, t: 0.06, d: 0.1, v: 0.16 },
  ],
  weapon: [
    { type: 'square', f0: 523, d: 0.08, v: 0.12 },
    { type: 'square', f0: 659, t: 0.08, d: 0.08, v: 0.12 },
    { type: 'square', f0: 784, t: 0.16, d: 0.08, v: 0.12 },
    { type: 'square', f0: 1047, t: 0.24, d: 0.18, v: 0.12 },
  ],
  bossHit: [
    { type: 'square', f0: 160, f1: 70, d: 0.15, v: 0.22 },
    { noise: true, d: 0.12, v: 0.22, hp: 300 },
  ],
  thud: [
    { type: 'sine', f0: 90, f1: 40, d: 0.3, v: 0.35 },
    { noise: true, d: 0.2, v: 0.2, hp: 100 },
  ],
  roar: [
    { type: 'sawtooth', f0: 110, f1: 70, d: 0.7, v: 0.22, tremolo: 22 },
    { noise: true, d: 0.6, v: 0.1, hp: 400 },
  ],
  rock: [{ noise: true, d: 0.12, v: 0.15, hp: 250 }],
  clear: [
    { type: 'square', f0: 523, d: 0.12, v: 0.12 },
    { type: 'square', f0: 659, t: 0.12, d: 0.12, v: 0.12 },
    { type: 'square', f0: 784, t: 0.24, d: 0.12, v: 0.12 },
    { type: 'square', f0: 1047, t: 0.36, d: 0.35, v: 0.12 },
  ],
  ending: [
    { type: 'square', f0: 392, d: 0.15, v: 0.12 },
    { type: 'square', f0: 523, t: 0.15, d: 0.15, v: 0.12 },
    { type: 'square', f0: 659, t: 0.3, d: 0.15, v: 0.12 },
    { type: 'square', f0: 784, t: 0.45, d: 0.15, v: 0.12 },
    { type: 'square', f0: 1047, t: 0.6, d: 0.6, v: 0.12 },
  ],
  gameover: [
    { type: 'triangle', f0: 392, d: 0.25, v: 0.2 },
    { type: 'triangle', f0: 330, t: 0.25, d: 0.25, v: 0.2 },
    { type: 'triangle', f0: 262, t: 0.5, d: 0.6, v: 0.2 },
  ],
  menu: [{ type: 'square', f0: 660, d: 0.05, v: 0.08 }],
  select: [
    { type: 'square', f0: 660, d: 0.06, v: 0.1 },
    { type: 'square', f0: 990, t: 0.06, d: 0.08, v: 0.1 },
  ],
};

export const SOUND_NAMES = Object.keys(SOUNDS);

export function createAudio({ muted = false } = {}) {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let isMuted = muted;

  function ensure() {
    if (!AC) return null;
    if (!ctx) {
      try {
        ctx = new AC();
      } catch {
        return null;
      }
      master = ctx.createGain();
      master.gain.value = 0.8;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.8), ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  // 사용자 입력 때마다 호출해도 된다(멈춘 컨텍스트를 다시 깨운다)
  const unlock = () => ensure();
  for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, unlock, { passive: true });

  function piece(p, start) {
    const t0 = start + (p.t || 0);
    const t1 = t0 + p.d;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(p.v, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t1);
    let src;
    if (p.noise) {
      src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const f = ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = p.hp || 500;
      src.connect(f);
      f.connect(g);
    } else {
      src = ctx.createOscillator();
      src.type = p.type;
      src.frequency.setValueAtTime(p.f0, t0);
      if (p.f1) src.frequency.exponentialRampToValueAtTime(p.f1, t1);
      if (p.tremolo) {
        const lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        lfo.frequency.value = p.tremolo;
        depth.gain.value = p.v * 0.6;
        lfo.connect(depth);
        depth.connect(g.gain);
        lfo.start(t0);
        lfo.stop(t1);
      }
      src.connect(g);
    }
    g.connect(master);
    src.start(t0);
    src.stop(t1 + 0.02);
  }

  return {
    play(name) {
      if (isMuted) return;
      const def = SOUNDS[name];
      if (!def || !ensure() || ctx.state !== 'running') return;
      const now = ctx.currentTime + 0.005;
      for (const p of def) piece(p, now);
    },
    setMuted(m) {
      isMuted = !!m;
    },
    get muted() {
      return isMuted;
    },
  };
}
