// The drum kit, baked into sample arrays: every piece is a few swept sines and filtered noise.
// Heads get a big tuned body with a hard click on the front; metal is a cluster of clashing tones.
// Letters in a score name the pieces (DRUMS keys). Milestone: music.

import { filter, fades, noiseGen, normalize } from './dsp.js';

const TAU = Math.PI * 2;

/** A drum head: a sine that drops from f0 to f1 Hz, plus a noise click. */
function head(sr, { f0, f1, drop, dur, ring, click, clickHz, drive = 1.5, seed = 5 }) {
  const n = Math.ceil(dur * sr), x = new Float32Array(n), c = new Float32Array(n), rnd = noiseGen(seed);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    ph += (f1 + (f0 - f1) * Math.exp(-t / drop)) / sr;
    x[i] = Math.sin(TAU * ph) * Math.exp(-t / ring) + 0.25 * Math.sin(TAU * ph * 1.59) * Math.exp((-t / ring) * 2.5);
    c[i] = rnd() * Math.exp(-t / 0.006);
  }
  filter(c, sr, 'band', clickHz, 0.8);
  for (let i = 0; i < n; i++) x[i] = Math.tanh((x[i] + c[i] * click) * drive);
  return x;
}

function snare(sr) {
  const x = head(sr, { f0: 290, f1: 188, drop: 0.02, dur: 0.42, ring: 0.09, click: 2, clickHz: 3200, drive: 1.8 });
  const n = x.length, w = new Float32Array(n), room = new Float32Array(n), rnd = noiseGen(77);
  for (let i = 0; i < n; i++) { const t = i / sr; w[i] = rnd() * (Math.exp(-t / 0.055) + 0.18 * Math.exp(-t / 0.14)); room[i] = rnd() * Math.min(1, t * 90) * Math.exp(-t / 0.11); }
  filter(w, sr, 'high', 1300); filter(w, sr, 'peak', 4800, 0.8, 5); filter(w, sr, 'low', 9500);
  filter(room, sr, 'band', 1100, 0.5);
  for (let i = 0; i < n; i++) x[i] = Math.tanh(x[i] * 0.8 + w[i] * 0.95 + room[i] * 0.7);
  return x;
}

/** Clashing square-ish partials and noise over `low` Hz: hats, ride, crash, china. */
function metal(sr, { dur, ring, low, base, noise, ping = 0, seed = 9, attack = 0 }) {
  const n = Math.ceil(dur * sr), x = new Float32Array(n), rnd = noiseGen(seed);
  const tones = [1, 1.342, 1.523, 1.791, 2.107, 2.613, 3.17, 3.89].map((r) => (TAU * base * r) / sr);
  for (let i = 0; i < n; i++) {
    let v = 0;
    for (const w of tones) v += Math.sin(w * i + 1.7 * Math.sin(w * 1.41 * i));
    const t = i / sr, e = (0.6 * Math.exp((-t / ring) * 4) + 0.4 * Math.exp(-t / ring)) * (attack ? Math.min(1, t / attack) : 1);
    x[i] = (v * 0.12 + rnd() * noise) * e + ping * Math.sin(tones[4] * i) * Math.exp((-t / ring) * 1.5);
  }
  filter(x, sr, 'high', low); filter(x, sr, 'high', low * 0.8); filter(x, sr, 'low', 13000);
  return x;
}

function clap(sr) {
  const n = Math.ceil(0.25 * sr), x = new Float32Array(n), rnd = noiseGen(31);
  for (let i = 0; i < n; i++) { const t = i / sr; let e = Math.exp(-Math.max(0, t - 0.024) / 0.05) * (t > 0.024 ? 1 : 0); for (const a of [0, 0.011]) if (t >= a) e += Math.exp(-(t - a) / 0.004) * 0.8; x[i] = rnd() * e; }
  return filter(filter(x, sr, 'band', 1500, 0.9), sr, 'high', 600);
}

/** A tick of filtered noise. */
function speck(sr, hz, ring, seed) {
  const n = Math.ceil((ring * 8 + 0.02) * sr), x = new Float32Array(n), rnd = noiseGen(seed);
  for (let i = 0; i < n; i++) x[i] = rnd() * Math.exp(-i / sr / ring);
  return filter(x, sr, 'band', hz, 1.4);
}
/** A handful of specks, like a needle on dust. */
function crackle(sr) {
  const x = new Float32Array(Math.ceil(0.16 * sr)), rnd = noiseGen(64);
  for (let k = 0; k < 9; k++) { const at = Math.floor(Math.abs(rnd()) * 0.11 * sr), g = 0.4 + Math.abs(rnd()); for (let i = 0; i < 0.004 * sr; i++) x[at + i] += rnd() * g * Math.exp(-i / sr / 0.0012); }
  return filter(filter(x, sr, 'high', 1500), sr, 'low', 8000);
}
/** The 1980s: a snare in a big room with the door slammed on it. */
function gated(sr) {
  const x = head(sr, { f0: 340, f1: 170, drop: 0.05, dur: 0.26, ring: 0.12, click: 1, clickHz: 2500 }), rnd = noiseGen(65), w = new Float32Array(x.length);
  for (let i = 0; i < w.length; i++) { const t = i / sr; w[i] = rnd() * (t < 0.17 ? 0.8 - t * 1.5 : 0.5 * Math.exp((0.17 - t) / 0.012)); }
  filter(w, sr, 'band', 2200, 0.4);
  for (let i = 0; i < w.length; i++) x[i] = Math.tanh(x[i] * 0.6 + w[i] * 1.5) * (i / sr < 0.17 ? 1 : Math.exp((0.17 - i / sr) / 0.015));
  return x;
}

/** letter -> { make(sr), gain, pan }: k kick, s snare, h / o hats, r ride, b bell, c crash, n china, 1-4 toms high to floor, p clap,
 * u deep electronic kick, e gated electronic snare, i / j tiny clicks, z crackle, y shaker, w wood block. */
export const DRUMS = {
  k: { gain: 1, pan: 0, make: (sr) => head(sr, { f0: 190, f1: 50, drop: 0.022, dur: 0.38, ring: 0.1, click: 3.2, clickHz: 3600, drive: 2 }) },
  s: { gain: 0.95, pan: 0, make: snare },
  h: { gain: 0.4, pan: 0.3, make: (sr) => metal(sr, { dur: 0.09, ring: 0.03, low: 6500, base: 2700, noise: 0.5 }) },
  o: { gain: 0.36, pan: 0.3, make: (sr) => metal(sr, { dur: 0.5, ring: 0.2, low: 5800, base: 2700, noise: 0.6 }) },
  r: { gain: 0.28, pan: -0.35, make: (sr) => metal(sr, { dur: 0.9, ring: 0.4, low: 3800, base: 1650, noise: 0.15, ping: 0.35 }) },
  b: { gain: 0.32, pan: -0.35, make: (sr) => metal(sr, { dur: 1, ring: 0.45, low: 1300, base: 620, noise: 0.04, ping: 0.7 }) },
  c: { gain: 0.42, pan: -0.25, make: (sr) => metal(sr, { dur: 2, ring: 0.75, low: 2600, base: 1450, noise: 0.9, attack: 0.002 }) },
  n: { gain: 0.36, pan: 0.45, make: (sr) => metal(sr, { dur: 1, ring: 0.3, low: 1500, base: 940, noise: 1, seed: 21, attack: 0.002 }) },
  1: { gain: 0.8, pan: 0.35, make: (sr) => head(sr, { f0: 260, f1: 165, drop: 0.05, dur: 0.5, ring: 0.16, click: 1.6, clickHz: 2600 }) },
  2: { gain: 0.85, pan: 0.1, make: (sr) => head(sr, { f0: 200, f1: 122, drop: 0.05, dur: 0.6, ring: 0.2, click: 1.6, clickHz: 2400 }) },
  3: { gain: 0.95, pan: -0.2, make: (sr) => head(sr, { f0: 150, f1: 88, drop: 0.06, dur: 0.7, ring: 0.25, click: 1.6, clickHz: 2200 }) },
  4: { gain: 1, pan: -0.45, make: (sr) => head(sr, { f0: 120, f1: 66, drop: 0.06, dur: 0.9, ring: 0.32, click: 1.5, clickHz: 2000 }) },
  p: { gain: 0.6, pan: 0.08, make: clap },
  u: { gain: 1, pan: 0, make: (sr) => head(sr, { f0: 130, f1: 43, drop: 0.03, dur: 0.7, ring: 0.22, click: 0.7, clickHz: 1800, drive: 1.3 }) },
  e: { gain: 0.75, pan: 0, make: (sr) => gated(sr) },
  i: { gain: 0.4, pan: 0.4, make: (sr) => speck(sr, 5200, 0.0025, 61) },
  j: { gain: 0.4, pan: -0.45, make: (sr) => speck(sr, 2700, 0.005, 62) },
  z: { gain: 0.35, pan: -0.2, make: (sr) => crackle(sr) },
  y: { gain: 0.3, pan: -0.3, make: (sr) => { const x = speck(sr, 6800, 0.028, 63); for (let i = 0; i < 0.012 * sr; i++) x[i] *= i / (0.012 * sr); return x; } },
  w: { gain: 0.5, pan: 0.3, make: (sr) => head(sr, { f0: 1180, f1: 1120, drop: 0.01, dur: 0.14, ring: 0.018, click: 0.5, clickHz: 3000 }) },

};

/** @param {string} piece a DRUMS key @param {number} sr @returns {Float32Array[]} */
export const bakeDrum = (piece, sr) => [fades(normalize(DRUMS[piece].make(sr), 0.9), sr, 0.0004, 0.02)];
