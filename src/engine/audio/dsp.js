// Small building blocks for baking instrument sounds into sample arrays: seeded noise, filters,
// a plucked string, pitch helpers. Plain math on Float32Array, no Web Audio, so it runs in Node too.
// Milestone: music.

/** Deterministic white noise, -1..1. @param {number} seed @returns {() => number} */
export function noiseGen(seed) {
  let s = (seed * 2654435761) >>> 0 || 0x2545f491;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) / 4294967296) * 2 - 1; };
}

/** MIDI note number to Hz (69 = A4 = 440). */
export const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);

/**
 * Biquad filter over a buffer, in place (Audio EQ Cookbook formulas).
 * @param {Float32Array} x @param {number} sr sample rate
 * @param {'low'|'high'|'band'|'peak'} type @param {number} f Hz @param {number} [q] @param {number} [db] gain, peak only
 */
export function filter(x, sr, type, f, q = 0.707, db = 0) {
  const w = 2 * Math.PI * Math.min(f / sr, 0.49), c = Math.cos(w), al = Math.sin(w) / (2 * q), A = 10 ** (db / 40);
  let b0, b1, b2, a0 = 1 + al, a2 = 1 - al;
  const a1 = -2 * c;
  if (type === 'low') { b1 = 1 - c; b0 = b2 = b1 / 2; }
  else if (type === 'high') { b1 = -(1 + c); b0 = b2 = -b1 / 2; }
  else if (type === 'band') { b0 = al; b1 = 0; b2 = -al; }
  else { b0 = 1 + al * A; b1 = a1; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
  b0 /= a0; b1 /= a0; b2 /= a0; a2 /= a0;
  const a = a1 / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a * y1 - a2 * y2;
    x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y;
  }
  return x;
}

/**
 * Add a plucked string (Karplus-Strong: a burst of noise going round a delay line that dulls it) to `out`.
 * @param {Float32Array} out @param {number} sr @param {number} hz
 * @param {{decay: number, bright: number, pick?: number, gain?: number, seed?: number, at?: number}} o
 *   decay s to fall 60 dB, bright 0..1 (1 = hardly dulls), pick = where along the string, at = s into the buffer
 */
export function pluck(out, sr, hz, { decay, bright, pick = 0.13, gain = 1, seed = 1, at = 0 }) {
  const rnd = noiseGen(seed), damp = 0.5 * (1 - bright);
  const period = sr / hz - damp, n = Math.floor(period), frac = period - n; // the damping filter delays by about `damp` samples
  const line = new Float32Array(n + 1), comb = Math.max(1, Math.round(n * pick));
  let lp = 0;
  for (let i = 0; i <= n; i++) { lp += (rnd() - lp) * (0.25 + 0.6 * bright); line[i] = lp; }
  const src = line.slice(); let mean = 0;
  for (let i = 0; i <= n; i++) { line[i] = src[i] - src[(i - comb + n + 1) % (n + 1)]; mean += line[i]; }
  mean /= n + 1;
  for (let i = 0; i <= n; i++) line[i] -= mean;
  const loop = 10 ** (-3 / (decay * hz));
  let p = 0, last = 0;
  for (let i = Math.round(at * sr); i < out.length; i++) {
    const a = line[p], q = p + 1 > n ? 0 : p + 1, v = a * frac + line[q] * (1 - frac);
    const d = v * (1 - damp) + last * damp; last = v;
    out[i] += v * gain;
    line[p] = d * loop;
    p = q;
  }
  return out;
}

/** Scale so the loudest sample is `peak`. */
export function normalize(x, peak = 0.9) {
  let m = 1e-9;
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]));
  for (let i = 0; i < x.length; i++) x[i] *= peak / m;
  return x;
}

/** Fade the ends so a buffer never clicks. @param {number} a s in @param {number} r s out */
export function fades(x, sr, a = 0.001, r = 0.01) {
  const na = Math.max(1, Math.round(a * sr)), nr = Math.min(x.length, Math.round(r * sr));
  for (let i = 0; i < na && i < x.length; i++) x[i] *= i / na;
  for (let i = 0; i < nr; i++) x[x.length - 1 - i] *= i / nr;
  return x;
}

/** One cycle of a wave as a table, built from sine partials up to 9 kHz so it never aliases. @param {number} hz @param {'saw'|'pulse'|'square'|'reed'} shape */
export function waveTable(hz, shape) {
  const N = 2048, t = new Float32Array(N + 1), top = Math.max(1, Math.min(40, Math.floor(9000 / hz)));
  for (let k = 1; k <= top; k++) {
    const a = shape === 'pulse' ? Math.sin(Math.PI * k * 0.3) / k : shape === 'square' ? (k % 2) / k : shape === 'reed' ? (k % 2 ? 1 : 0.55) / k ** 0.85 : 1 / k;
    if (a) for (let i = 0; i <= N; i++) t[i] += a * Math.sin((2 * Math.PI * k * i) / N) * (1 - (k / (top + 1)) ** 2);
  }
  return t;
}

/** Add a table wave to `x`, its pitch given each moment by hzAt(t). @param {number} [ph] start, 0..1 */
export function wave(x, sr, tab, hzAt, gain, ph = 0) {
  let hz = 0;
  for (let i = 0; i < x.length; i++) {
    if (!(i & 15)) hz = hzAt(i / sr) / sr; // pitch moves slowly: every 16th sample is plenty
    ph += hz; ph -= Math.floor(ph);
    const p = ph * 2048, k = p | 0;
    x[i] += (tab[k] + (tab[k + 1] - tab[k]) * (p - k)) * gain;
  }
}

/** Low-pass whose cutoff moves, in place (state variable filter). @param {(t: number) => number} hzAt */
export function sweep(x, sr, hzAt, q = 0.8) {
  let g = 0, a1 = 0, a2 = 0, a3 = 0, s1 = 0, s2 = 0;
  const k = 1 / q;
  for (let i = 0; i < x.length; i++) {
    if (!(i & 15)) { g = Math.tan(Math.PI * Math.min(0.45, hzAt(i / sr) / sr)); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
    const v3 = x[i] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
    s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; x[i] = v2;
  }
  return x;
}
