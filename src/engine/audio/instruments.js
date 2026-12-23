// Instruments, baked note by note into sample arrays (one array per channel): distorted guitar,
// clean guitar, bass, electric piano, synth lead, bell pluck, pad. Everything is computed, there are
// no sample files. Each takes ({ notes: midi numbers, dur: s, mute }, sr, seed). Milestone: music.

import { bakeDrum } from './drums.js';
import { filter, fades, midiHz, noiseGen, normalize, pluck } from './dsp.js';

const TAU = Math.PI * 2;
const alloc = (sr, dur, tail = 0) => new Float32Array(Math.ceil((dur + tail) * sr));

/** Every second sample of a buffer made at twice the rate (its cabinet filter already took the top off). */
function halve(x) { const y = new Float32Array(x.length >> 1); for (let i = 0; i < y.length; i++) y[i] = x[i * 2]; return y; }

/** One take of a high-gain guitar. All its strings go through one amp together, which is what makes a power chord growl. */
function ampTake({ notes, dur, mute }, sr, seed) {
  const hi = sr * 2, x = alloc(hi, dur, 0.02), cents = ((seed % 7) - 3) * 1.1;
  notes.forEach((m, i) => pluck(x, hi, midiHz(m + cents / 100), mute
    ? { decay: 0.32, bright: 0.72, pick: 0.09, seed: seed + i * 13, at: i * 0.0008, gain: i ? 0.8 : 1 }
    : { decay: 5, bright: 0.93, pick: 0.11, seed: seed + i * 13, at: i * 0.0016, gain: i ? 0.8 : 1 }));
  normalize(x, 1);
  filter(x, hi, 'high', mute ? 70 : 110); filter(x, hi, 'peak', 750, 0.6, 7); // tighten the lows before the gain
  const drive = mute ? 16 : 26;
  for (let i = 0; i < x.length; i++) { const v = x[i] * drive; x[i] = Math.tanh(v + 0.25) - 0.245; }
  filter(x, hi, 'high', 60); filter(x, hi, 'peak', 400, 0.8, -3);
  for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * 2.2);
  // the speaker cabinet: thump, a dip in the mud, bite, then nothing above 5 kHz
  filter(x, hi, 'high', 75, 0.9); filter(x, hi, 'peak', mute ? 115 : 130, 1.1, mute ? 7 : 4); filter(x, hi, 'peak', 480, 0.9, -3);
  filter(x, hi, 'peak', 2400, 1, 5); filter(x, hi, 'low', 4800, 0.8); filter(x, hi, 'low', 5600, 0.7);
  if (mute) for (let i = 0; i < x.length; i++) x[i] *= Math.exp(-i / hi / 0.13);
  return fades(normalize(halve(x), mute ? 0.8 : 0.62), sr, 0.0008, 0.018);
}

/** Double-tracked: two takes, one per ear. */
const heavy = (n, sr, seed) => [ampTake(n, sr, seed), ampTake(n, sr, seed + 101)];

function clean({ notes, dur }, sr, seed) {
  const x = alloc(sr, dur, 0.9);
  notes.forEach((m, i) => pluck(x, sr, midiHz(m), { decay: 3.2, bright: 0.8, pick: 0.2, seed: seed + i, at: i * 0.012 }));
  filter(x, sr, 'high', 120); filter(x, sr, 'peak', 2800, 0.9, 5);
  const n = x.length, L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) { // chorus: a copy that drifts, opposite ways in each ear
    const w = Math.sin((TAU * 0.8 * i) / sr) * 0.0022 * sr, a = i - 0.009 * sr, l = a + w, r = a - w;
    const at = (p) => { if (p < 0) return 0; const k = p | 0; return x[k] + ((x[k + 1] ?? 0) - x[k]) * (p - k); };
    L[i] = x[i] + 0.7 * at(l); R[i] = x[i] + 0.7 * at(r);
  }
  return [L, R].map((c) => fades(normalize(c, 0.7), sr, 0.001, 0.5));
}

function bass({ notes, dur, mute }, sr, seed) {
  const x = alloc(sr, dur, 0.02), hz = midiHz(notes[0]);
  pluck(x, sr, hz, { decay: mute ? 0.5 : 4, bright: 0.86, pick: 0.16, seed });
  normalize(x, 1);
  const grit = x.slice(); // clean lows under a driven copy, so it is heard on laptop speakers too
  filter(grit, sr, 'high', 180);
  for (let i = 0; i < x.length; i++) x[i] = x[i] * 0.8 + Math.tanh(grit[i] * 9) * 0.28 + Math.sin((TAU * hz * i) / sr) * 0.45 * Math.exp(-i / sr / (mute ? 0.15 : 1.4));
  filter(x, sr, 'high', 38); filter(x, sr, 'low', 3600);
  return [fades(normalize(x, 0.85), sr, 0.001, 0.02)];
}

/** Two-operator FM, the electric piano of every ballad. */
function epiano({ notes, dur }, sr) {
  const chans = [alloc(sr, dur, 0.25), alloc(sr, dur, 0.25)];
  notes.forEach((m, k) => {
    const hz = midiHz(m);
    chans.forEach((x, c) => {
      const w = TAU * hz * (1 + (c ? 0.0008 : -0.0008)) / sr;
      for (let i = 0; i < x.length; i++) {
        const t = i / sr, e = Math.exp(-t * 1.6);
        x[i] += e * (Math.sin(w * i + 1.5 * Math.exp(-t * 3) * Math.sin(w * i)) + 0.22 * Math.exp(-t * 9) * Math.sin(w * 7 * i)) * (1 - k * 0.06);
      }
    });
  });
  return chans.map((x) => fades(normalize(x, 0.6), sr, 0.002, 0.25));
}

/** Sum of sine partials up to 9 kHz: a saw (or pulse) wave with no aliasing. */
function table(hz, shape) {
  const N = 2048, t = new Float32Array(N + 1), top = Math.max(1, Math.min(40, Math.floor(9000 / hz)));
  for (let k = 1; k <= top; k++) {
    const a = shape === 'pulse' ? Math.sin(Math.PI * k * 0.3) / k : 1 / k;
    for (let i = 0; i <= N; i++) t[i] += a * Math.sin((TAU * k * i) / N) * (1 - (k / (top + 1)) ** 2);
  }
  return t;
}
function osc(x, sr, tab, hzAt, gain) {
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    ph += hzAt(i / sr) / sr; ph -= Math.floor(ph);
    const p = ph * 2048, k = p | 0;
    x[i] += (tab[k] + (tab[k + 1] - tab[k]) * (p - k)) * gain;
  }
}

/** A singing lead: scoops up into the note, then vibrato comes in late, the way a voice does it. */
function lead({ notes, dur }, sr) {
  const hz = midiHz(notes[0]), saw = table(hz, 'saw'), pulse = table(hz, 'pulse');
  const chans = [alloc(sr, dur, 0.08), alloc(sr, dur, 0.08)];
  chans.forEach((x, c) => {
    const f = (d) => (t) => hz * (1 + d) * 2 ** ((-0.7 * Math.exp(-t * 45) + 0.22 * Math.min(1, Math.max(0, t - 0.16) * 5) * Math.sin(TAU * 5.8 * t)) / 12);
    osc(x, sr, pulse, f(0), 0.8); osc(x, sr, saw, f(c ? 0.004 : -0.004), 0.5);
    filter(x, sr, 'low', Math.min(7500, hz * 7), 0.8); filter(x, sr, 'peak', 1700, 1, 4);
    for (let i = 0; i < x.length; i++) x[i] *= 0.75 + 0.25 * Math.exp((-i / sr) * 6);
  });
  return chans.map((x) => fades(normalize(x, 0.6), sr, 0.008, 0.08));
}

function bell({ notes }, sr) {
  const x = alloc(sr, 0.7), w = (TAU * midiHz(notes[0])) / sr;
  for (let i = 0; i < x.length; i++) { const t = i / sr; x[i] = Math.exp(-t * 7) * Math.sin(w * i + 2.2 * Math.exp(-t * 14) * Math.sin(w * 3 * i)) + 0.2 * Math.exp(-t * 12) * Math.sin(w * 2 * i); }
  return [fades(normalize(x, 0.6), sr, 0.001, 0.1)];
}

function pad({ notes, dur }, sr, seed) {
  const chans = [alloc(sr, dur, 0.35), alloc(sr, dur, 0.35)], rnd = noiseGen(seed);
  for (const m of notes) {
    const hz = midiHz(m), tab = table(hz, 'saw');
    for (const x of chans) for (let v = 0; v < 2; v++) { const d = 1 + rnd() * 0.006; osc(x, sr, tab, () => hz * d, 0.5); }
  }
  return chans.map((x) => { filter(x, sr, 'low', 1900, 0.6); filter(x, sr, 'high', 180); return fades(normalize(x, 0.5), sr, Math.min(0.12, dur / 3), 0.35); });
}

/** name -> maker. `drums` is separate (drums.js). */
export const INSTRUMENTS = { heavy, clean, bass, epiano, lead, bell, pad };

/**
 * Bake the sound one note needs: a drum (`piece`) or an instrument at a pitch, `dur` s long.
 * @param {{key: string, piece?: string, inst?: string, notes?: number[], mute?: boolean}} e @param {number} dur @param {number} sr
 * @returns {Float32Array[]} one array per channel
 */
export function bakeSound(e, dur, sr) {
  if (e.piece) return bakeDrum(e.piece, sr);
  let seed = 7;
  for (let i = 0; i < e.key.length; i++) seed = (seed * 31 + e.key.charCodeAt(i)) >>> 0;
  return INSTRUMENTS[e.inst]({ notes: e.notes, dur, mute: e.mute }, sr, seed % 9973);
}
