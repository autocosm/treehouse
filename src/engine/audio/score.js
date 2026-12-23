// Scores: music written as JSON text, turned into a flat, timed list of notes (what a MIDI file
// holds, but readable in a diff). The notation is described in data/README.md. Pure data in, pure
// data out; used by the player (music.js), the tests and tools/music/. Milestone: music.

import { DRUMS } from './drums.js';

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 'C#4' -> 61. @returns {number} */
export function noteNumber(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`score: not a note "${name}"`);
  return SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
}

/** "[a b]*3" -> "a b a b a b" (no nesting). */
const unroll = (s) => s.replace(/\[([^\]]*)\]\*(\d+)/g, (_, body, n) => `${body} `.repeat(Number(n)));

/**
 * One line of notes: tokens `pitch[.][!][:steps]`, `-` a rest, `.` palm-muted, `!` accented, a chord as `C4+E4` or a name from `chords`.
 * @returns {{notes: {step: number, len: number, notes: number[], mute: boolean, vel: number}[], steps: number}}
 */
export function parseLine(text, chords = {}, { voicing = [0], shift = 0 } = {}) {
  const notes = [];
  let step = 0;
  for (const tok of unroll(text).split(/[\s|]+/).filter(Boolean)) {
    const [head, n = '1'] = tok.split(':'), len = Number(n);
    if (!(len > 0)) throw new Error(`score: bad length in "${tok}"`);
    if (head !== '-') {
      const vel = head.includes('!') ? 1 : 0.86, mute = head.includes('.'), name = head.replace(/[.!]/g, '');
      const pitches = (chords[name] ?? name).split('+').flatMap((p) => voicing.map((v) => noteNumber(p) + v + shift));
      notes.push({ step, len, notes: pitches, mute, vel });
    }
    step += len;
  }
  return { notes, steps: step };
}

const HIT = { x: 0.82, X: 1, o: 0.35 };
/** One drum piece's tab: `x` hit, `X` accent, `o` ghost note, `-` nothing. */
export function parseTab(text, piece) {
  const tab = unroll(text).replace(/[\s|]/g, ''), notes = [];
  if (!DRUMS[piece]) throw new Error(`score: no drum "${piece}"`);
  for (let i = 0; i < tab.length; i++) {
    if (HIT[tab[i]]) notes.push({ step: i, len: 1, piece, vel: HIT[tab[i]] });
    else if (tab[i] !== '-') throw new Error(`score: "${tab[i]}" in a drum tab`);
  }
  return { notes, steps: tab.length };
}

/**
 * Lay the whole song out. A line shorter than its pattern repeats to fill it, so a 7-step riff can
 * run against a 16-step beat; it must fit a whole number of times.
 * @param {object} score
 * @returns {{events: object[], steps: number, stepTime: number, sections: {name: string, step: number}[]}} events sorted by `step`
 */
export function layOut(score) {
  const events = [], sections = [];
  let at = 0;
  for (const part of score.form) {
    const { play, up = 0 } = typeof part === 'string' ? { play: part } : part, pat = score.patterns[play];
    if (!pat) throw new Error(`score ${score.title}: no pattern "${play}"`);
    sections.push({ name: play, step: at });
    for (const [layer, spec] of Object.entries(score.layers)) {
      let src = pat[spec.follows ?? layer];
      if (pat[layer] !== undefined) src = pat[layer];
      if (!src) continue;
      const own = spec.follows && pat[layer] === undefined ? spec.shift ?? 0 : 0;
      const lines = spec.inst === 'drums' ? Object.entries(src).map(([p, tab]) => parseTab(tab, p)) : [parseLine(src, score.chords, { voicing: spec.voicing, shift: own + up })];
      for (const line of lines) {
        if (!line.steps || pat.steps % line.steps) throw new Error(`score ${score.title}: ${play}.${layer} is ${line.steps} steps, which does not fit ${pat.steps}`);
        for (let r = 0; r < pat.steps; r += line.steps) for (const n of line.notes) events.push({ ...n, step: at + r + n.step, layer, inst: spec.inst });
      }
    }
    at += pat.steps;
  }
  events.sort((a, b) => a.step - b.step);
  return { events, steps: at, stepTime: 60 / score.bpm / 4, sections };
}

/** The sound a note needs: notes that share a key share one baked buffer (made at the longest length used). */
export const soundKey = (e) => (e.piece ? `drums ${e.piece}` : `${e.inst} ${e.notes.join('+')}${e.mute ? ' mute' : ''}`);

/** How loud a layer is at an intensity: fades in around `from`, out around `until`. @param {{from?: number, until?: number}} l */
export function layerLevel({ from = 0, until = 2 }, intensity, width = 0.1) {
  const ramp = (v) => Math.max(0, Math.min(1, v / width + 0.5));
  return (from <= 0 ? 1 : ramp(intensity - from)) * (until > 1 ? 1 : ramp(until - intensity));
}
