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
 * run against a 16-step beat; it must fit a whole number of times. A part of the form is a pattern
 * name, or { play, with, up, dyn, to, rest }: `with` adds the lines of another pattern (they win over
 * the first one's), `up` transposes, `dyn` is how loud it is played (1 = as written) and `to` where
 * that has got to by its end, `rest` lists layers that sit it out.
 * @param {object} score
 * @returns {{events: object[], steps: number, stepTime: number, sections: {name: string, step: number, steps: number, dyn: number, to: number}[]}} events sorted by `step`
 */
export function layOut(score) {
  const events = [], sections = [];
  let at = 0;
  for (const part of score.form) {
    const { play, with: extra, up = 0, dyn = 1, to = dyn, rest = [] } = typeof part === 'string' ? { play: part } : part, base = score.patterns[play];
    if (!base || (extra && !score.patterns[extra])) throw new Error(`score ${score.title}: no pattern "${base ? extra : play}"`);
    const { steps } = base, pat = { ...base, ...(extra ? score.patterns[extra] : {}), steps };
    for (const l of [...rest, ...Object.keys(pat)]) if (l !== 'steps' && !score.layers[l]) throw new Error(`score ${score.title}: ${play} names no layer "${l}"`);
    sections.push({ name: play, step: at, steps, dyn, to });
    for (const [layer, spec] of Object.entries(score.layers)) {
      const src = pat[layer] ?? pat[spec.follows];
      if (!src || rest.includes(layer)) continue;
      const lines = spec.inst === 'drums' ? Object.entries(src).map(([p, tab]) => parseTab(tab, p)) : [parseLine(src, score.chords, { voicing: spec.voicing, shift: (spec.shift ?? 0) + up })];
      for (const line of lines) {
        if (!line.steps || steps % line.steps) throw new Error(`score ${score.title}: ${play}.${layer} is ${line.steps} steps, which does not fit ${steps}`);
        for (let r = 0; r < steps; r += line.steps) for (const n of line.notes) {
          const k = (r + n.step) / steps;
          events.push({ ...n, vel: n.vel * (dyn + (to - dyn) * k), step: at + r + n.step, layer, inst: spec.inst });
        }
      }
    }
    at += steps;
  }
  events.sort((a, b) => a.step - b.step);
  return { events, steps: at, stepTime: 60 / score.bpm / 4, sections };
}

/** The sound a note needs: notes that share a key share one baked buffer (made at the longest length used). */
export const soundKey = (e) => (e.piece ? `drums ${e.piece}` : `${e.inst} ${e.notes.join('+')}${e.mute ? ' mute' : ''}`);
