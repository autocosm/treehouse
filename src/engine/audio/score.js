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
 * A pitch can move: `~E5` slides in from the note before it, `^E5` leans up into the note from a tone below, `E5_` falls away at the end.
 * @returns {{notes: {step: number, len: number, notes: number[], mute: boolean, vel: number, slide?: number, slow?: boolean, fall?: boolean}[], steps: number}}
 */
export function parseLine(text, chords = {}, { voicing = [0], shift = 0 } = {}) {
  const notes = [];
  let step = 0, last = null;
  for (const tok of unroll(text).split(/[\s|]+/).filter(Boolean)) {
    const [head, n = '1'] = tok.split(':'), len = Number(n);
    if (!(len > 0)) throw new Error(`score: bad length in "${tok}"`);
    if (head !== '-') {
      const vel = head.includes('!') ? 1 : 0.86, mute = head.includes('.'), name = head.replace(/[.!~^_]/g, '');
      const pitches = (chords[name] ?? name).split('+').flatMap((p) => voicing.map((v) => noteNumber(p) + v + shift));
      const note = { step, len, notes: pitches, mute, vel };
      if (head.includes('~')) {
        if (!last) throw new Error(`score: "${tok}" has no note to slide from`);
        note.slide = last.at(-1) - pitches.at(-1);
      } else if (head.includes('^')) { note.slide = -2; note.slow = true; }
      if (head.includes('_')) note.fall = true;
      notes.push(note); last = pitches;
    }
    step += len;
  }
  return { notes, steps: step };
}

const HIT = { x: 0.82, X: 1, o: 0.35 };
const ROLL = { '=': [2, 0.6], '#': [3, 0.6] }; // strokes in one step, and how hard
/** One drum piece's tab: `x` hit, `X` accent, `o` ghost note, `1`-`9` a hit that hard, `=` two quick strokes, `#` three, `-` nothing. */
export function parseTab(text, piece) {
  const tab = unroll(text).replace(/[\s|]/g, ''), notes = [];
  if (!DRUMS[piece]) throw new Error(`score: no drum "${piece}"`);
  for (let i = 0; i < tab.length; i++) {
    const [strokes, vel] = ROLL[tab[i]] ?? [1, HIT[tab[i]] ?? Number(tab[i]) / 10];
    if (vel > 0) for (let k = 0; k < strokes; k++) notes.push({ step: i + k / strokes, len: 1 / strokes, piece, vel });
    else if (tab[i] !== '-') throw new Error(`score: "${tab[i]}" in a drum tab`);
  }
  return { notes, steps: tab.length };
}

/**
 * Lay the whole song out. A line shorter than its pattern repeats to fill it, so a 7-step riff can
 * run against a 16-step beat; it must fit a whole number of times. A part of the form is a pattern
 * name, or { play, with, up, dyn, to, rest, fill }: `with` adds the lines of another pattern (they win over
 * the first one's), `up` transposes, `dyn` is how loud it is played (1 = as written) and `to` where
 * that has got to by its end, `rest` lists layers that sit it out. `fill` names a fill (or several) from
 * `fills`: it takes over its own layers for the last steps of the part, or up to a given step ("name@64"),
 * and its `land` lines are added on the beat it leads to, in the next part's key and loudness.
 * @param {object} score
 * @returns {{events: object[], steps: number, stepTime: number, sections: {name: string, step: number, steps: number, dyn: number, to: number, fills: {name: string, step: number, steps: number}[]}[]}} events sorted by `step`
 */
export function layOut(score) {
  const sections = [], bad = (why) => new Error(`score ${score.title}: ${why}`), { layers } = score;
  let events = [], at = 0;
  /** The notes of one pattern's layer, repeated over `steps`. */
  function* line(pat, layer, name, up, steps = pat.steps) {
    const spec = layers[layer], src = pat[layer] ?? pat[spec.follows];
    if (!src) return;
    for (const l of spec.inst === 'drums' ? Object.entries(src).map(([p, tab]) => parseTab(tab, p)) : [parseLine(src, score.chords, { voicing: spec.voicing, shift: (spec.shift ?? 0) + up })]) {
      const every = steps ?? l.steps;
      if (!l.steps || every % l.steps) throw bad(`${name}.${layer} is ${l.steps} steps, which does not fit ${steps}`);
      for (let r = 0; r < every; r += l.steps) for (const n of l.notes) yield { ...n, step: r + n.step, layer, inst: spec.inst };
    }
  }
  const check = (names, where) => { for (const l of names) if (l !== 'steps' && !layers[l]) throw bad(`${where} names no layer "${l}"`); };

  for (const part of score.form) {
    const { play, with: extra, up = 0, dyn = 1, to = dyn, rest = [], fill = [] } = typeof part === 'string' ? { play: part } : part, base = score.patterns[play];
    if (!base || (extra && !score.patterns[extra])) throw bad(`no pattern "${base ? extra : play}"`);
    const { steps } = base, pat = { ...base, ...(extra ? score.patterns[extra] : {}), steps };
    check([...rest, ...Object.keys(pat)], play);
    const fills = [fill].flat().map((f) => { const [name, end = steps] = f.split('@'), def = score.fills?.[name]; if (!def) throw bad(`no fill "${name}"`); return { name, step: Number(end) - def.steps, steps: def.steps }; });
    sections.push({ name: play, step: at, steps, dyn, to, up, fills });
    for (const layer of Object.keys(layers)) {
      if (rest.includes(layer)) continue;
      for (const n of line(pat, layer, play, up)) events.push({ ...n, vel: n.vel * (dyn + ((to - dyn) * n.step) / steps), step: at + n.step });
    }
    at += steps;
  }
  for (const [i, s] of sections.entries()) for (const f of s.fills) {
    const { dyn = 1, to = dyn, land = {}, ...pat } = score.fills[f.name], from = s.step + f.step, end = from + f.steps, taken = new Set();
    if (!(f.step >= 0 && f.step + f.steps <= s.steps)) throw bad(`fill ${f.name} does not fit in ${s.name}`);
    check([...Object.keys(pat), ...Object.keys(land)], `fill ${f.name}`);
    const added = [];
    for (const layer of Object.keys(layers)) {
      for (const n of line(pat, layer, f.name, s.up)) { taken.add(layer); added.push({ ...n, vel: n.vel * (dyn + ((to - dyn) * n.step) / f.steps) * (s.dyn + ((s.to - s.dyn) * (f.step + n.step)) / s.steps), step: from + n.step }); }
      const next = end < s.step + s.steps ? s : sections[(i + 1) % sections.length];
      for (const n of line({ [layer]: land[layer] }, layer, f.name, next.up)) added.push({ ...n, vel: n.vel * (next === s ? s.to : next.dyn), step: (end + n.step) % at, landing: true });
    }
    events = events.filter((e) => !(taken.has(e.layer) && e.step >= from && e.step < end));
    for (const e of events) if (taken.has(e.layer) && e.step < from && e.step + e.len > from && e.step >= s.step) e.len = from - e.step; // held notes let go for the fill
    // a landing never doubles a drum the next part already hits on that beat
    events.push(...added.filter((n) => !(n.landing && n.piece && events.some((e) => e.layer === n.layer && e.piece === n.piece && e.step === n.step))));
  }
  events.sort((a, b) => a.step - b.step);
  return { events, steps: at, stepTime: 60 / score.bpm / 4, sections };
}

/** The sound a note needs: notes that share a key share one baked buffer (made at the longest length used). */
export const soundKey = (e) => (e.piece ? `drums ${e.piece}` : `${e.inst} ${e.notes.join('+')}${e.mute ? ' mute' : ''}`);
