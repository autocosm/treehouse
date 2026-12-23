// Music: score notation, every shipped song, layers, instruments, and what the game asks of it.
import { test, ok, eq } from '../harness.js';
import { createMixer, createMusic, layOut, layerLevel, noteNumber, parseLine, parseTab, INSTRUMENTS, DRUMS, bakeSound } from '../../src/engine/audio/index.js';
import { moodOf } from '../../src/game/systems/music.js';
import { tunables } from '../../src/game/tunables.js';
import { LEVEL_ORDER } from '../../src/game/progression.js';
import { readJson } from '../game/helpers.js';

const playlist = await readJson('data/music/playlist.json');
const songs = {};
for (const id of new Set(Object.values(playlist))) songs[id] = await readJson(`data/music/${id}.json`);

test('score notation: pitches, lengths, mutes, chords, repeats, drum tabs', () => {
  eq(noteNumber('A4'), 69); eq(noteNumber('C2'), 36); eq(noteNumber('Bb1'), 34);
  const l = parseLine('C2.:2 | [D2 -]*2 Cm!:4', { Cm: 'C3+Eb3+G3' });
  eq(l.steps, 10); eq(l.notes.length, 4);
  ok(l.notes[0].mute && !l.notes[1].mute); eq(l.notes[3].notes.join(), '48,51,55'); eq(l.notes[3].step, 6); ok(l.notes[3].vel > l.notes[0].vel);
  eq(parseLine('D2', {}, { voicing: [0, 7, 12], shift: -12 }).notes[0].notes.join(), '26,33,38');
  const t = parseTab('x-X- o---', 's');
  eq(t.steps, 8); eq(t.notes.map((n) => n.step).join(), '0,2,4'); ok(t.notes[1].vel > t.notes[0].vel && t.notes[0].vel > t.notes[2].vel);
  let threw = 0;
  for (const f of [() => noteNumber('H2'), () => parseTab('x?', 'k'), () => parseTab('x', 'z'), () => layOut({ title: 't', bpm: 100, layers: { a: { inst: 'bass' } }, patterns: { p: { steps: 16, a: 'C2:7' } }, form: ['p'] })]) try { f(); } catch { threw++; }
  eq(threw, 4, 'mistakes in a score are errors');
});

test('every place has a song; every song lays out, keeps to its bars and uses real instruments', () => {
  for (const place of ['title', 'intermission', 'default', ...LEVEL_ORDER]) ok(songs[playlist[place]], place);
  for (const [id, s] of Object.entries(songs)) {
    const plan = layOut(s), secs = plan.steps * plan.stepTime;
    ok(secs > 60 && secs < 240, `${id} ${secs}`); ok(plan.events.length > 500, id);
    for (const [name, l] of Object.entries(s.layers)) { ok(l.inst === 'drums' || INSTRUMENTS[l.inst], `${id}.${name}`); ok(plan.events.some((e) => e.layer === name), `${id}.${name} is heard`); }
    for (const e of plan.events) ok(e.piece || e.notes.every((n) => n >= 22 && n <= 100), `${id} ${e.layer} ${e.notes}`);
    for (const [p, pat] of Object.entries(s.patterns)) for (const [name, line] of Object.entries(pat)) {
      if (typeof line !== 'string' || !line.includes('|')) continue;
      const bars = line.split('|').map((b) => parseLine(b, s.chords).steps);
      ok(bars.every((b) => b === bars[0]), `${id} ${p}.${name}: bars ${bars}`);
    }
  }
});

test('layers open and close with intensity, and every song gets heavier', () => {
  eq(layerLevel({}, 0), 1); eq(layerLevel({ from: 0.5 }, 0.3), 0); eq(layerLevel({ from: 0.5 }, 0.7), 1); eq(layerLevel({ until: 0.4 }, 0.6), 0);
  for (const [id, s] of Object.entries(songs)) {
    const at = (i) => Object.entries(s.layers).filter(([, l]) => layerLevel(l, i) > 0.5).map(([n]) => n);
    ok(at(0.1).length >= 3, `${id}: still music when quiet`); ok(!at(tunables.music.idle).includes('guitar'), `${id}: no guitar when idle`);
    ok(at(tunables.music.threat).includes('guitar') && at(tunables.music.threat).includes('twin'), `${id}: guitar and double kick on a threat`);
  }
});

test('instruments bake finite, unclipped, repeatable sound that ends in silence', () => {
  const sr = 22050;
  const sounds = [...Object.keys(DRUMS).map((piece) => ({ key: piece, piece })), ...Object.keys(INSTRUMENTS).map((inst) => ({ key: inst, inst, notes: [50, 57] })), { key: 'm', inst: 'heavy', notes: [36, 43, 48], mute: true }];
  for (const s of sounds) {
    const a = bakeSound(s, 0.3, sr), b = bakeSound(s, 0.3, sr);
    for (const [c, x] of a.entries()) {
      let peak = 0;
      for (const v of x) peak = Math.max(peak, Number.isFinite(v) ? Math.abs(v) : 99);
      ok(peak > 0.3 && peak <= 1, `${s.key} peak ${peak}`); ok(Math.abs(x.at(-1)) < 0.01, `${s.key} ends quiet`);
      eq(x[1000], b[c][1000], `${s.key} repeats`);
    }
  }
});

test('the mood of play: idle < work < threat; night hushes, wind and effort push', () => {
  const M = tunables.music, sim = (o = {}, p = {}) => ({ values: { light: 1, wind: 0, ...o }, player: { carry: null, running: false, ...p } });
  const at = (s, still = 0, scare = 0) => moodOf(s, M, { still, scare }).level;
  const work = at(sim());
  eq(work, M.work); ok(at(sim(), 60) < work); ok(at(sim(), 0, 1) > work);
  ok(at(sim({ light: 0 })) < work); ok(at(sim({ wind: 0.9 })) > work); ok(at(sim({}, { carry: {} })) > work);
  eq(moodOf({ ...sim(), complete: true }, M, { still: 0, scare: 0 }).why, 'complete');
});

test('without Web Audio the player is a silent no-op', () => {
  const m = createMusic(createMixer({ target: null, AudioCtx: null }));
  m.play(songs['load-bearing']); m.update(); m.intensity = 5;
  eq(m.intensity, 1); eq(m.stats().voices, 0); eq(m.title, 'Load Bearing');
});
