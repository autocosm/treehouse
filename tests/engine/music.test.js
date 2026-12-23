// Music: score notation, every shipped song, dynamics, instruments.
import { test, ok, eq } from '../harness.js';
import { createMixer, createMusic, layOut, noteNumber, parseLine, parseTab, INSTRUMENTS, DRUMS, bakeSound } from '../../src/engine/audio/index.js';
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
  for (const f of [() => noteNumber('H2'), () => parseTab('x?', 'k'), () => parseTab('x', 'q'), () => layOut({ title: 't', bpm: 100, layers: { a: { inst: 'bass' } }, patterns: { p: { steps: 16, a: 'C2:7' } }, form: ['p'] })]) try { f(); } catch { threw++; }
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
      ok(bars.every((b) => b % Math.min(...bars) === 0), `${id} ${p}.${name}: bars ${bars}`);
    }
  }
});

test('a part of the form: dynamics swell, layers rest, another pattern lies over it, all of it transposes', () => {
  const s = { title: 't', bpm: 120, layers: { a: { inst: 'bass' }, b: { inst: 'lead', follows: 'a', shift: 12 }, c: { inst: 'bell' } },
    patterns: { p: { steps: 8, a: 'C2:2' }, q: { steps: 8, c: 'C5:8', b: 'E4:8' } }, form: [{ play: 'p', dyn: 0.5, to: 1 }, { play: 'p', with: 'q', up: 2, rest: ['a'] }] };
  const { events, sections } = layOut(s), first = events.filter((e) => e.step < 8), then = events.filter((e) => e.step >= 8);
  eq(first.length, 8); ok(first.at(-1).vel > first[0].vel * 1.6, 'swells'); eq(first.find((e) => e.layer === 'b').notes[0], 48, 'follows, shifted');
  eq(then.map((e) => `${e.layer}${e.notes}`).sort().join(), 'b78,c74'); eq(sections[1].step, 8);
  let threw = 0;
  for (const bad of [{ play: 'x' }, { play: 'p', with: 'x' }, { play: 'p', rest: ['zz'] }]) try { layOut({ ...s, form: [bad] }); } catch { threw++; }
  eq(threw, 3);
});

test('every song has quiet and loud parts, a varied form, and keeps the distorted guitar rare', () => {
  for (const [id, s] of Object.entries(songs)) {
    const { events, sections, steps } = layOut(s), dyn = sections.map((x) => x.dyn);
    ok(Math.max(...dyn) - Math.min(...dyn) >= 0.3, `${id} dynamics`); ok(new Set(sections.map((x) => x.name)).size >= 5, `${id} form`);
    const guitar = events.filter((e) => e.inst === 'heavy').reduce((n, e) => n + e.len, 0) / steps;
    ok(guitar < 0.15, `${id}: guitar for ${Math.round(guitar * 100)}% of the song`);
  }
});

test('instruments bake finite, unclipped, repeatable sound that ends in silence', () => {
  const sr = 22050;
  const sounds = [...Object.keys(DRUMS).map((piece) => ({ key: piece, piece })), ...Object.keys(INSTRUMENTS).map((inst) => ({ key: inst, inst, notes: [50, 57] })), ...['heavy', 'strings', 'brass', 'piano', 'accordion'].map((inst) => ({ key: `${inst} mute`, inst, notes: [48, 55], mute: true }))];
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

test('without Web Audio the player is a silent no-op', () => {
  const m = createMusic(createMixer({ target: null, AudioCtx: null }));
  m.play(songs['load-bearing']); m.update(); m.duck = 5; m.seek(4);
  eq(m.duck, 1); eq(m.stats().voices, 0); eq(m.title, 'Load Bearing');
});
