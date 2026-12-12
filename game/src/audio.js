// Cinderbound sound: every effect is synthesized with WebAudio — no files,
// no network. A low ember drone underpins the run; hits, blocks and card
// plays get short shaped-noise / oscillator blips. M toggles mute.

let ctx = null;
let master = null;
let muted = false;
let droneNodes = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.18, slideTo = null, delay = 0) {
  if (!ensureAudio()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.2, freq = 900, delay = 0) {
  if (!ensureAudio()) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  playCard() { noise(0.12, 0.12, 1800); tone(520, 0.09, 'triangle', 0.08, 760); },
  hit() { noise(0.16, 0.28, 500); tone(150, 0.16, 'sawtooth', 0.14, 60); },
  heavyHit() { noise(0.28, 0.36, 320); tone(95, 0.3, 'sawtooth', 0.2, 42); },
  block() { tone(300, 0.14, 'square', 0.07, 240); noise(0.08, 0.08, 2400); },
  hurt() { tone(220, 0.22, 'sawtooth', 0.16, 110); noise(0.18, 0.16, 700); },
  heal() { tone(523, 0.18, 'sine', 0.12); tone(659, 0.22, 'sine', 0.12, null, 0.09); tone(784, 0.3, 'sine', 0.12, null, 0.18); },
  coin() { tone(988, 0.09, 'square', 0.07); tone(1319, 0.16, 'square', 0.07, null, 0.07); },
  draw() { noise(0.07, 0.07, 2600); },
  shuffle() { noise(0.2, 0.1, 1500); noise(0.16, 0.08, 1100, 0.08); },
  kill() { tone(392, 0.16, 'triangle', 0.16, 196); noise(0.3, 0.2, 420, 0.03); },
  victory() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.34, 'triangle', 0.15, null, i * 0.13)); },
  defeat() { [330, 262, 196, 131].forEach((f, i) => tone(f, 0.42, 'sine', 0.16, null, i * 0.17)); },
  click() { tone(700, 0.05, 'triangle', 0.06, 900); },
  error() { tone(180, 0.14, 'square', 0.08, 140); },
  boss() { tone(65, 1.1, 'sawtooth', 0.22, 49); tone(98, 1.1, 'sawtooth', 0.14, 73, 0.05); noise(0.9, 0.1, 240); },
};

export function startDrone() {
  if (!ensureAudio() || droneNodes) return;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  const a = ctx.createOscillator(); a.type = 'sawtooth'; a.frequency.value = 55;
  const b = ctx.createOscillator(); b.type = 'sawtooth'; b.frequency.value = 55 * 1.5;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 90;
  lfo.connect(lfoGain).connect(filter.frequency);
  a.connect(filter); b.connect(filter);
  filter.connect(gain).connect(master);
  a.start(); b.start(); lfo.start();
  droneNodes = { a, b, lfo, gain };
}
