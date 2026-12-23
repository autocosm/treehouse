// More instruments, baked like those in instruments.js: strings, brass, choir, a solo voice, piano,
// harp, pizzicato, marimba, timpani, accordion, clarinet, tuba, and synth bass, sub, stab and square lead.
// A muted note (`.` in a score) is a short one: spiccato strings, a damped piano key. Milestone: music.

import { filter, fades, midiHz, noiseGen, normalize, pluck, sweep, wave, waveTable } from './dsp.js';

const TAU = Math.PI * 2;
const pair = (sr, dur, tail) => [0, 1].map(() => new Float32Array(Math.ceil((dur + tail) * sr)));
const cents = (c) => 2 ** (c / 1200);
/** Vibrato that arrives late: semitones at time t. */
const vib = (t, depth, rate, late = 0.25) => depth * Math.min(1, Math.max(0, t - late) * 4) * Math.sin(TAU * rate * t);

/** A section: several players a few cents and a little time apart. Spiccato when muted. */
function strings({ notes, dur, mute }, sr, seed) {
  const chans = pair(sr, mute ? 0.22 : dur, mute ? 0 : 0.3), rnd = noiseGen(seed);
  for (const m of notes) {
    const hz = midiHz(m), tab = waveTable(hz, 'saw');
    for (const x of chans) for (let v = 0; v < 3; v++) {
      const f = hz * cents(rnd() * 11), rate = 5.2 + rnd() * 0.7, ph = rnd();
      wave(x, sr, tab, (t) => f * 2 ** (vib(t + ph * 0.05, 0.13, rate) / 12), 0.4, Math.abs(ph));
    }
  }
  return chans.map((x) => {
    filter(x, sr, 'high', 150); filter(x, sr, 'peak', 480, 1, 3); filter(x, sr, 'peak', 1300, 1.2, 2); // the wooden body
    if (mute) { sweep(x, sr, (t) => 900 + 3200 * Math.exp(-t * 22), 0.7); for (let i = 0; i < x.length; i++) x[i] *= Math.exp((-i / sr) * 15); }
    else filter(x, sr, 'low', 3000, 0.6);
    return fades(normalize(x, 0.6), sr, mute ? 0.004 : Math.min(0.09, dur / 3), mute ? 0.04 : 0.28);
  });
}

/** Horns: the tone opens as they lean in. */
function brass({ notes, dur, mute }, sr, seed) {
  const chans = pair(sr, dur, 0.1), rnd = noiseGen(seed);
  for (const m of notes) {
    const hz = midiHz(m), tab = waveTable(hz, 'saw');
    for (const x of chans) for (let v = 0; v < 2; v++) { const f = hz * cents(rnd() * 7); wave(x, sr, tab, (t) => f * 2 ** ((-0.5 * Math.exp(-t * 60) + vib(t, 0.1, 5, 0.4)) / 12), 0.5, Math.abs(rnd())); }
  }
  const top = Math.min(4200, midiHz(notes[0]) * 9);
  return chans.map((x) => {
    sweep(x, sr, (t) => 300 + top * Math.min(1, t * 22) * (mute ? Math.exp(-t * 9) : 0.55 + 0.45 * Math.exp(-t * 5)), 0.9);
    filter(x, sr, 'high', 90);
    return fades(normalize(x, 0.65), sr, 0.015, 0.1);
  });
}

const VOWELS = { ah: [[760, 0], [1180, -4], [2650, -14], [3300, -18]], oo: [[340, 0], [820, -10], [2400, -24], [3100, -28]] };
/** Voices: a buzz through the resonances of a mouth. */
function sing(x, sr, vowel) {
  const out = new Float32Array(x.length);
  for (const [f, db] of VOWELS[vowel]) { const y = filter(x.slice(), sr, 'band', f, 5), g = 10 ** (db / 20) * 4; for (let i = 0; i < y.length; i++) out[i] += y[i] * g; }
  for (let i = 0; i < x.length; i++) out[i] += x[i] * 0.05;
  return filter(out, sr, 'low', 5000);
}
function choir({ notes, dur }, sr, seed) {
  const chans = pair(sr, dur, 0.45), rnd = noiseGen(seed);
  for (const m of notes) {
    const hz = midiHz(m), tab = waveTable(hz, 'saw');
    for (const x of chans) for (let v = 0; v < 3; v++) { const f = hz * cents(rnd() * 14), rate = 5 + rnd(); wave(x, sr, tab, (t) => f * 2 ** (vib(t, 0.2, rate, 0.1) / 12), 0.4, Math.abs(rnd())); }
  }
  return chans.map((x) => fades(normalize(sing(x, sr, 'ah'), 0.6), sr, Math.min(0.14, dur / 3), 0.42));
}
/** One singer: slides up to the note, opens from "oo" to "ah", then lets it shake. */
function voice({ notes, dur }, sr, seed) {
  const [x] = pair(sr, dur, 0.14), hz = midiHz(notes[0]), rnd = noiseGen(seed);
  wave(x, sr, waveTable(hz, 'saw'), (t) => hz * 2 ** ((-1.6 * Math.exp(-t * 26) + vib(t, 0.38, 5.6, 0.22)) / 12), 1);
  for (let i = 0; i < x.length; i++) x[i] += rnd() * 0.05;
  const oo = normalize(sing(x, sr, 'oo'), 1), ah = normalize(sing(x, sr, 'ah'), 1);
  for (let i = 0; i < x.length; i++) { const k = Math.min(1, i / sr / 0.16); x[i] = oo[i] * (1 - k) * 0.8 + ah[i] * k; }
  return [fades(normalize(x, 0.65), sr, 0.03, 0.14)];
}

/** Struck strings: partials a touch sharp of true, each dying at its own rate, and the knock of the hammer. */
function piano({ notes, dur, mute }, sr, seed) {
  const chans = pair(sr, mute ? 0.18 : dur, mute ? 0.06 : 0.4), rnd = noiseGen(seed);
  for (const m of notes) {
    const hz = midiHz(m), stiff = 0.00035 * 2 ** ((m - 60) / 14), top = Math.min(22, Math.floor(7500 / hz)), spread = Math.max(-0.35, Math.min(0.35, (m - 60) / 60));
    for (let k = 1; k <= top; k++) {
      const f = hz * k * Math.sqrt(1 + stiff * k * k), a = (Math.abs(Math.sin(Math.PI * k * 0.125)) + 0.08) / k ** 1.05, slow = (0.55 + 0.16 * k) * 2 ** ((m - 60) / 16);
      chans.forEach((x, c) => {
        const g = a * (1 + (c ? spread : -spread)), w1 = (TAU * f * cents(c ? 0.9 : -0.7)) / sr, w2 = (TAU * f * cents(c ? -0.5 : 1.1)) / sr, p = rnd() * 3;
        let fast = 0.7, long = 0.5; // two strings: a quick bright part and a long quiet one
        const df = Math.exp((-slow * 3.2) / sr), dl = Math.exp((-slow * 0.75) / sr);
        for (let i = 0; i < x.length; i++) { x[i] += g * (fast * Math.sin(w1 * i + p) + long * Math.sin(w2 * i + p)); fast *= df; long *= dl; }
      });
    }
    for (const x of chans) { let lp = 0; for (let i = 0; i < 0.03 * sr && i < x.length; i++) { lp += (rnd() - lp) * 0.2; x[i] += lp * 0.5 * Math.exp(-i / sr / 0.006); } }
  }
  return chans.map((x) => fades(normalize(x, 0.75), sr, 0.0015, mute ? 0.05 : 0.38));
}

/** Plucks: harp rings, pizzicato thuds, the koto snaps. */
const plucked = ({ decay, bright, pick, tail, body }) => ({ notes, dur }, sr, seed) => {
  const chans = pair(sr, Math.min(dur, decay), tail);
  notes.forEach((m, i) => chans.forEach((x, c) => pluck(x, sr, midiHz(m), { decay, bright, pick: pick + c * 0.02, seed: seed + i, at: i * 0.014 })));
  return chans.map((x) => { filter(x, sr, 'high', 80); filter(x, sr, 'peak', body, 1, 5); return fades(normalize(x, 0.65), sr, 0.001, tail); });
};

/** Bars and skins: a few pure tones that die away, [ratio, level, seconds]. */
const struck = (modes, length, bend = 0) => ({ notes }, sr, seed) => {
  const x = new Float32Array(Math.ceil(length * sr)), hz = midiHz(notes[0]), rnd = noiseGen(seed);
  for (const [r, g, ring] of modes) { let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; ph += (hz * r * (1 + bend * Math.exp(-t * 30))) / sr; x[i] += g * Math.exp(-t / ring) * Math.sin(TAU * ph); } }
  for (let i = 0; i < 0.008 * sr; i++) x[i] += rnd() * 0.15;
  return [fades(normalize(x, 0.75), sr, 0.001, 0.08)];
};

/** Free reeds, two to a note and out of tune with each other on purpose. */
function accordion({ notes, dur, mute }, sr, seed) {
  const chans = pair(sr, mute ? Math.min(dur, 0.12) : dur, 0.05);
  for (const m of notes) { const hz = midiHz(m), tab = waveTable(hz, 'reed'); chans.forEach((x, c) => { for (const d of [0, 13, -11]) wave(x, sr, tab, () => hz * cents(d + c * 2), 0.4, ((seed + d * 7 + 90) % 10) / 10); }); }
  return chans.map((x) => { filter(x, sr, 'peak', 900, 0.8, 4); filter(x, sr, 'low', 4200); filter(x, sr, 'high', 170); return fades(normalize(x, 0.55), sr, 0.014, 0.05); });
}
const wind = (shape, { attack, low, breath }) => ({ notes, dur, mute }, sr, seed) => {
  const [x] = pair(sr, dur, 0.06), hz = midiHz(notes[0]), rnd = noiseGen(seed);
  wave(x, sr, waveTable(hz, shape), (t) => hz * 2 ** ((-0.4 * Math.exp(-t * 50) + vib(t, 0.12, 5.2, 0.3)) / 12), 1);
  for (let i = 0; i < x.length; i++) x[i] = (x[i] + rnd() * breath) * (mute ? Math.exp((-i / sr) * 11) : 0.8 + 0.2 * Math.exp((-i / sr) * 8));
  filter(x, sr, 'low', low);
  return [fades(normalize(x, 0.7), sr, attack, 0.06)];
};

/** Synths whose filter snaps shut after each note. */
const synth = ({ shape, open, base, close, q = 1.6, drive = 1, spread = 0, tail = 0.03, sub = 0 }) => ({ notes, dur, mute }, sr) => {
  const chans = pair(sr, dur, tail).slice(0, spread ? 2 : 1), snap = mute ? close * 2.2 : close;
  for (const m of notes) {
    const hz = midiHz(m), tab = waveTable(hz, shape);
    chans.forEach((x, c) => {
      for (const d of spread ? [spread, -spread * 0.8, 1] : [0]) wave(x, sr, tab, () => hz * cents(d * (c ? -1 : 1)), 0.5, d > 0 ? 0.3 : 0.8);
      if (sub) for (let i = 0; i < x.length; i++) x[i] += sub * Math.sin((TAU * hz * i) / sr);
    });
  }
  return chans.map((x) => {
    sweep(x, sr, (t) => base + open * Math.exp(-t * snap), q);
    if (drive > 1) { normalize(x, 1); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * drive); }
    return fades(normalize(x, 0.7), sr, 0.002, tail);
  });
};

export const ORCHESTRA = {
  strings, brass, choir, voice, piano, accordion,
  harp: plucked({ decay: 2.6, bright: 0.66, pick: 0.3, tail: 0.6, body: 300 }),
  pizz: plucked({ decay: 0.4, bright: 0.45, pick: 0.25, tail: 0.15, body: 420 }),
  koto: plucked({ decay: 1.5, bright: 0.9, pick: 0.06, tail: 0.3, body: 1100 }),
  marimba: struck([[1, 1, 0.22], [3.93, 0.35, 0.05], [9.6, 0.12, 0.02]], 0.8),
  timpani: struck([[1, 1, 0.5], [1.5, 0.5, 0.35], [1.99, 0.35, 0.28], [2.44, 0.2, 0.2]], 1.6, 0.05),
  clarinet: wind('square', { attack: 0.025, low: 3400, breath: 0.02 }),
  tuba: wind('reed', { attack: 0.018, low: 620, breath: 0.03 }),
  synbass: synth({ shape: 'saw', open: 2400, base: 170, close: 9, q: 2.2, drive: 1.8, sub: 0.5 }),
  sub: synth({ shape: 'square', open: 260, base: 110, close: 5, q: 0.7, sub: 1.2, tail: 0.06 }),
  stab: synth({ shape: 'saw', open: 4200, base: 380, close: 8, spread: 9, tail: 0.12 }),
  square: synth({ shape: 'square', open: 2600, base: 1500, close: 6, q: 0.9, spread: 4, tail: 0.06 }),
};
