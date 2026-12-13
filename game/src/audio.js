// Lanternmere's sound: every noise is synthesised with WebAudio oscillators
// and filtered noise, so the game ships no audio files at all. The context
// is created lazily on the first player gesture (browsers insist), and the
// M key mutes the whole lake.

let ctx = null;
let master = null;
let muted = false;
let ambienceNodes = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  startAmbience();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}

export function isMuted() {
  return muted;
}

// A soft looping wash of filtered noise: water against the dock piles.
function startAmbience() {
  const seconds = 3;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.06;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start();
  lfo.start();
  ambienceNodes = { source, lfo };
}

function tone({ freq, end, type = 'sine', dur = 0.18, gain = 0.2, delay = 0 }) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env);
  env.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.25, gain = 0.25, freq = 1200, delay = 0 }) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 0.8;
  const env = ctx.createGain();
  env.gain.value = gain;
  source.connect(filter);
  filter.connect(env);
  env.connect(master);
  source.start(t0);
}

// Named cues the game logic fires; each is a small composed gesture.
export const sfx = {
  castWhoosh() {
    noiseBurst({ dur: 0.32, gain: 0.14, freq: 900 });
    tone({ freq: 620, end: 240, type: 'sine', dur: 0.3, gain: 0.05 });
  },
  splash(big = false) {
    noiseBurst({ dur: big ? 0.5 : 0.3, gain: big ? 0.34 : 0.2, freq: big ? 700 : 1100 });
    tone({ freq: big ? 220 : 340, end: 90, type: 'sine', dur: 0.28, gain: 0.12 });
  },
  nibble() {
    tone({ freq: 880, end: 660, type: 'triangle', dur: 0.09, gain: 0.1 });
  },
  bite() {
    tone({ freq: 1240, type: 'square', dur: 0.1, gain: 0.08 });
    tone({ freq: 1560, type: 'square', dur: 0.14, gain: 0.08, delay: 0.09 });
    noiseBurst({ dur: 0.2, gain: 0.18, freq: 1500 });
  },
  hookSet() {
    tone({ freq: 300, end: 720, type: 'triangle', dur: 0.16, gain: 0.18 });
    noiseBurst({ dur: 0.25, gain: 0.22, freq: 800 });
  },
  reelClick() {
    tone({ freq: 2100, type: 'square', dur: 0.03, gain: 0.035 });
  },
  surge() {
    tone({ freq: 180, end: 420, type: 'sawtooth', dur: 0.4, gain: 0.07 });
  },
  snap() {
    noiseBurst({ dur: 0.12, gain: 0.3, freq: 2600 });
    tone({ freq: 900, end: 140, type: 'sawtooth', dur: 0.35, gain: 0.12, delay: 0.03 });
  },
  escape() {
    tone({ freq: 520, end: 260, type: 'triangle', dur: 0.4, gain: 0.12 });
  },
  catchJingle(rarity = 1) {
    const base = 523.25;
    const steps = [0, 4, 7, 12];
    steps.forEach((semi, i) => {
      tone({
        freq: base * Math.pow(2, semi / 12),
        type: 'triangle',
        dur: 0.32,
        gain: 0.16,
        delay: i * 0.09,
      });
    });
    if (rarity >= 4) {
      [16, 19, 24].forEach((semi, i) => {
        tone({
          freq: base * Math.pow(2, semi / 12),
          type: 'sine',
          dur: 0.5,
          gain: 0.14,
          delay: 0.38 + i * 0.11,
        });
      });
    }
  },
  coin() {
    tone({ freq: 1568, type: 'square', dur: 0.08, gain: 0.06 });
    tone({ freq: 2093, type: 'square', dur: 0.16, gain: 0.06, delay: 0.07 });
  },
  buy() {
    tone({ freq: 784, type: 'triangle', dur: 0.14, gain: 0.14 });
    tone({ freq: 1046, type: 'triangle', dur: 0.22, gain: 0.14, delay: 0.1 });
    sfx.coin();
  },
  denied() {
    tone({ freq: 220, end: 180, type: 'square', dur: 0.18, gain: 0.08 });
  },
  dayBell() {
    tone({ freq: 659, type: 'sine', dur: 1.1, gain: 0.16 });
    tone({ freq: 988, type: 'sine', dur: 1.3, gain: 0.08, delay: 0.02 });
    tone({ freq: 659, type: 'sine', dur: 1.4, gain: 0.12, delay: 0.55 });
  },
};
