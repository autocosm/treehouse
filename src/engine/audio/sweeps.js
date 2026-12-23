// Sounds that carry one part of a song into the next: a reversed cymbal, a riser, a falling wash and
// a deep drop. Unlike a drum hit each lasts exactly as long as its note, so it lands on the beat. Milestone: music.

import { filter, fades, midiHz, noiseGen, normalize, sweep, wave, waveTable } from './dsp.js';

const TAU = Math.PI * 2;
const pair = (sr, dur, tail) => [0, 1].map(() => new Float32Array(Math.ceil((dur + tail) * sr)));

/** A cymbal played backwards: out of nothing, brightest and loudest right before it is cut off. */
function swell({ dur }, sr, seed) {
  return pair(sr, dur, 0.03).map((x, c) => {
    const rnd = noiseGen(seed + c * 7), tones = [1, 1.342, 1.791, 2.613, 3.17, 3.89].map((r) => (TAU * 1450 * r) / sr);
    for (let i = 0; i < x.length; i++) {
      const k = Math.min(1, i / sr / dur);
      let v = rnd() * 0.9;
      for (const w of tones) v += 0.13 * Math.sin(w * i + 1.7 * Math.sin(w * 1.41 * i));
      x[i] = v * k ** 3;
    }
    filter(x, sr, 'high', 1700); sweep(x, sr, (t) => 1500 + 9500 * Math.min(1, t / dur) ** 2, 0.7);
    return fades(normalize(x, 0.7), sr, 0.01, 0.03);
  });
}

/** Tension: a buzz that climbs an octave to its note while hiss opens over it, pulsing faster and faster. */
function riser({ notes, dur }, sr, seed) {
  const hz = midiHz(notes[0]), tab = waveTable(hz, 'saw');
  return pair(sr, dur, 0.03).map((x, c) => {
    const rnd = noiseGen(seed + c * 7);
    for (const d of [0.994, 1.006]) wave(x, sr, tab, (t) => hz * (c ? d : 2 - d) * 2 ** (Math.min(1, t / dur) ** 1.5 - 1), 0.22);
    for (let i = 0; i < x.length; i++) {
      const k = Math.min(1, i / sr / dur);
      x[i] = (x[i] + rnd() * 0.5 * k) * (0.08 + 0.92 * k * k) * (0.72 + 0.28 * Math.sin(TAU * (3 * k + 7 * k * k) * Math.max(1, dur)));
    }
    sweep(x, sr, (t) => 350 + 7500 * Math.min(1, t / dur) ** 2, 1.5); filter(x, sr, 'high', 160);
    return fades(normalize(x, 0.65), sr, 0.02, 0.03);
  });
}

/** The way back down: a wash that sinks and darkens. */
function washout({ dur }, sr, seed) {
  return pair(sr, dur, 0.1).map((x, c) => {
    const rnd = noiseGen(seed + c * 7);
    for (let i = 0; i < x.length; i++) x[i] = rnd() * Math.exp((-i / sr / dur) * 3);
    sweep(x, sr, (t) => 250 + 6500 * Math.exp((-t / dur) * 4), 1.1); filter(x, sr, 'high', 200);
    return fades(normalize(x, 0.6), sr, 0.004, 0.1);
  });
}

/** A deep thud that sinks an octave to its note: under the first beat of a big part. */
function boom({ notes, dur }, sr) {
  const [x] = pair(sr, dur, 0.1), hz = midiHz(notes[0]);
  let ph = 0;
  for (let i = 0; i < x.length; i++) { const t = i / sr; ph += (hz * (1 + Math.exp(-t * 9))) / sr; x[i] = Math.tanh(Math.sin(TAU * ph) * 1.6) * Math.exp((-t / dur) * 3.5); }
  return [fades(normalize(x, 0.85), sr, 0.003, 0.1)];
}

export const SWEEPS = { swell, riser, washout, boom };
