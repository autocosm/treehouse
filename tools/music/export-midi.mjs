// Scores to standard MIDI files, for GarageBand, Logic or any other music program:
//   node tools/music/export-midi.mjs [out folder, default dist-midi]
// One track per layer, General MIDI instruments, drums on channel 10. Node only, no dependencies.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { layOut } from '../../src/engine/audio/index.js';

const DIR = new URL('../../data/music/', import.meta.url), out = process.argv[2] ?? 'dist-midi';
const PROGRAM = { heavy: 30, clean: 27, bass: 34, epiano: 4, lead: 81, bell: 10, pad: 89, strings: 48, brass: 61, choir: 52, voice: 53, piano: 0, accordion: 21,
  harp: 46, pizz: 45, koto: 107, marimba: 12, timpani: 47, clarinet: 71, tuba: 58, synbass: 38, sub: 39, stab: 90, square: 80,
  swell: 119, riser: 97, washout: 122, boom: 118 };
const SWEEP = new Set(['swell', 'riser', 'washout', 'boom']), SHARED = 15; // these take turns on one channel: MIDI has only sixteen
const BEND = 12; // semitones the pitch wheel covers, set on every channel
const DRUM = { k: 36, s: 38, h: 42, o: 46, r: 51, b: 53, c: 49, n: 52, 1: 50, 2: 47, 3: 43, 4: 41, p: 39, u: 35, e: 40, i: 75, j: 37, z: 70, y: 82, w: 76 };
const TICKS = 120; // per step, 480 per quarter note

const vlq = (n) => { const b = [n & 127]; while ((n >>= 7)) b.unshift((n & 127) | 128); return b; };
const text = (type, s) => { const b = [...Buffer.from(s)]; return [0xff, type, ...vlq(b.length), ...b]; };
/** @param {{at: number, off?: boolean, bytes: number[]}[]} events */
function track(events) {
  events.sort((a, b) => a.at - b.at || (b.off ? 1 : 0) - (a.off ? 1 : 0));
  let now = 0;
  const body = events.flatMap((e) => { const d = vlq(e.at - now); now = e.at; return [...d, ...e.bytes]; });
  body.push(0, 0xff, 0x2f, 0);
  const head = Buffer.alloc(8); head.write('MTrk'); head.writeUInt32BE(body.length, 4);
  return Buffer.concat([head, Buffer.from(body)]);
}

/** Pitch wheel, `semis` away from the note. */
function wheel(ch, at, semis) {
  const v = Math.max(0, Math.min(16383, Math.round(8192 + (semis / BEND) * 8192)));
  return { at, off: true, bytes: [0xe0 | ch, v & 127, v >> 7] };
}

mkdirSync(out, { recursive: true });
for (const f of readdirSync(DIR).filter((n) => n.endsWith('.json') && n !== 'playlist.json')) {
  const score = JSON.parse(readFileSync(new URL(f, DIR), 'utf8')), plan = layOut(score), tempo = Math.round(6e7 / score.bpm);
  const tracks = [track([{ at: 0, bytes: text(3, score.title) }, { at: 0, bytes: [0xff, 0x51, 3, tempo >> 16, (tempo >> 8) & 255, tempo & 255] },
    ...plan.sections.map((s) => ({ at: s.step * TICKS, bytes: text(6, s.name) }))])];
  let next = 0;
  for (const [name, layer] of Object.entries(score.layers)) {
    const drums = layer.inst === 'drums', sweep = SWEEP.has(layer.inst), ch = drums ? 9 : sweep ? SHARED : next === 9 ? (next = 11, 10) : next++;
    if (ch > 15 || (ch === SHARED && !sweep && Object.values(score.layers).some((l) => SWEEP.has(l.inst)))) throw new Error(`${f}: more layers than MIDI has channels`);
    const events = [{ at: 0, bytes: text(3, name) }];
    if (!drums) events.push({ at: 0, bytes: [0xc0 | ch, PROGRAM[layer.inst]] }, ...[[101, 0], [100, 0], [6, BEND], [38, 0]].map((c) => ({ at: 0, bytes: [0xb0 | ch, ...c] })));
    for (const e of plan.events) {
      if (e.layer !== name) continue;
      const at = Math.round(e.step * TICKS), len = Math.max(1, Math.round(e.len * TICKS * (e.mute ? 0.5 : 0.97)));
      if (sweep) events.push({ at, off: true, bytes: [0xc0 | ch, PROGRAM[layer.inst]] });
      if (e.slide) for (let k = 0; k <= 8; k++) events.push(wheel(ch, at + Math.round((k / 8) * Math.min(len / 2, TICKS)), e.slide * (1 - k / 8)));
      if (e.fall) for (let k = 0; k <= 9; k++) events.push(wheel(ch, at + Math.round(len * (0.6 + k * 0.045)), k < 9 ? -k / 1.6 : 0));
      for (const n of drums ? [DRUM[e.piece]] : e.notes) events.push({ at, bytes: [0x90 | ch, n, Math.max(1, Math.min(127, Math.round(e.vel * 100)))] }, { at: at + len, off: true, bytes: [0x80 | ch, n, 0] });
    }
    tracks.push(track(events));
  }
  const head = Buffer.alloc(14); head.write('MThd'); head.writeUInt32BE(6, 4); head.writeUInt16BE(1, 8); head.writeUInt16BE(tracks.length, 10); head.writeUInt16BE(TICKS * 4, 12);
  const file = `${out}/${f.replace('.json', '.mid')}`;
  writeFileSync(file, Buffer.concat([head, ...tracks]));
  console.log(`${file}: ${tracks.length} tracks, ${plan.events.length} notes`);
}
