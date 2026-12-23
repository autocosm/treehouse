// Music player: bakes the sounds a score needs (in a worker, so play never hitches), then schedules
// its notes ahead of time on the audio clock. A song is one fixed performance: its quiet and loud parts
// are written in the score. `duck` turns the whole band down, for a menu over play.
// Without Web Audio, or before the first key, it only remembers what should be playing. Milestone: music.

import { DRUMS } from './drums.js';
import { bakeSound } from './instruments.js';
import { layOut, soundKey } from './score.js';
import { noiseGen } from './dsp.js';

const HEAD_START = 6; // s: a song starts once everything its first seconds need is baked
// How long a note takes to die once let go, s; RINGS are struck or plucked and simply ring out.
const RELEASE = { heavy: 0.02, bass: 0.02, synbass: 0.02, swell: 0.02, riser: 0.02, accordion: 0.04, stab: 0.1, strings: 0.26, choir: 0.4, pad: 0.3, piano: 0.22, clean: 0.4 };
const RINGS = new Set(['bell', 'harp', 'koto', 'pizz', 'marimba', 'timpani']);
const SLIDE = { least: 0.07, each: 0.006, slow: 0.17, skip: 0.035, fall: -5, fallTime: 0.22, spare: 0.2 }; // s and semitones: see bend()

/** A room to play in: stereo noise that dies away over `time` s. */
function roomImpulse(ctx, time) {
  const buf = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * time), ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c), rnd = noiseGen(40 + c);
    let lp = 0;
    for (let i = 0; i < d.length; i++) { lp += (rnd() - lp) * 0.45; d[i] = lp * (1 - i / d.length) ** 3; }
  }
  return buf;
}

/**
 * Move a note's pitch while it sounds, by playing its buffer slower or faster: `slide` starts that many
 * semitones off and glides home (a `slow` one leans in, the way a guitarist pushes a string), `fall` drops away at the end.
 */
function bend(src, e, t, dur) {
  const rate = src.playbackRate, at = (semis) => 2 ** (semis / 12);
  if (e.slide) {
    const time = Math.min(dur * 0.5, e.slow ? SLIDE.slow : SLIDE.least + SLIDE.each * Math.abs(e.slide));
    rate.setValueAtTime(at(e.slide), t); rate.exponentialRampToValueAtTime(1, t + time);
  }
  if (e.fall) { const time = Math.min(dur * 0.45, SLIDE.fallTime); rate.setValueAtTime(1, t + dur - time); rate.exponentialRampToValueAtTime(at(SLIDE.fall), t + dur + 0.05); }
}

/** What a score needs baked, in the order it is first heard: key -> { e, dur, at }. */
function shopping(plan) {
  const need = new Map();
  for (const e of plan.events) {
    const key = soundKey(e), dur = e.len * plan.stepTime + (e.slide !== undefined ? SLIDE.spare : 0), n = need.get(key);
    if (!n) need.set(key, { e: { key, piece: e.piece, inst: e.inst, notes: e.notes, mute: e.mute }, dur, at: e.step * plan.stepTime });
    else n.dur = Math.max(n.dur, dur);
  }
  return need;
}

/**
 * @param {{readonly ctx: BaseAudioContext|null, bus(name: string): AudioNode|null}} mixer
 * @param {{lookahead?: number, fade?: number, worker?: boolean}} [opts] lookahead s scheduled (covers slow frames), fade s between songs,
 *   worker false bakes everything at once on this thread (offline rendering)
 */
export function createMusic(mixer, { lookahead = 1.5, fade = 1.2, worker = true } = {}) {
  let want = null, song = null, duck = 1, room = null, glue = null, baker = null, asked = 0, busy = 0;
  const buffers = new Map(); // key -> { buf, dur }

  function rig(ctx) { // shared by all songs: a compressor to glue the mix, and the room
    glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -9; glue.ratio.value = 2; glue.attack.value = 0.012; glue.release.value = 0.16;
    glue.connect(mixer.bus('music'));
    room = ctx.createConvolver(); room.buffer = roomImpulse(ctx, 1.4); room.connect(glue);
  }
  function keep(ctx, { key, dur, chans }) {
    if (!(song?.need.get(key)?.dur <= dur)) return; // baked for a song that has already gone
    const buf = ctx.createBuffer(chans.length, chans[0].length, ctx.sampleRate);
    chans.forEach((c, i) => buf.getChannelData(i).set(c));
    buffers.set(key, { buf, dur }); song.need.delete(key);
  }
  const bakeHere = (ctx, key, { e, dur }) => keep(ctx, { key, dur, chans: bakeSound(e, dur, ctx.sampleRate) });
  function order(ctx) {
    if (baker && busy > 0) { baker.terminate(); baker = null; } // still on the last song's list: drop it
    busy = song.need.size;
    if (worker && baker === null && typeof Worker !== 'undefined') {
      try {
        baker = new Worker(new URL('./bake-worker.js', import.meta.url), { type: 'module' });
        baker.onmessage = ({ data }) => { busy--; keep(ctx, data); };
        baker.onerror = (e) => { e.preventDefault(); baker = false; }; // no module workers here: update() bakes one a frame instead
      } catch { baker = false; }
    }
    if (baker) for (const { e, dur } of song.need.values()) baker.postMessage({ ...e, dur, sr: ctx.sampleRate });
  }
  const loudness = (s) => (s.score.gain ?? 1) * duck;

  function start(ctx, score) {
    const plan = layOut(score), need = shopping(plan), out = ctx.createGain(), send = ctx.createGain(), inputs = {};
    for (const k of buffers.keys()) if (!need.has(k)) buffers.delete(k); // what only the last song needed
    for (const [k, n] of need) if (buffers.get(k)?.dur >= n.dur) need.delete(k);
    out.connect(glue); send.connect(room);
    for (const [name, spec] of Object.entries(score.layers)) {
      const node = ctx.createGain();
      node.gain.value = spec.gain ?? 1;
      let tail = node;
      if (spec.pan) { tail = ctx.createStereoPanner(); tail.pan.value = spec.pan; node.connect(tail); }
      tail.connect(out);
      if (spec.room) { const s = ctx.createGain(); s.gain.value = spec.room; tail.connect(s); s.connect(send); }
      inputs[name] = node;
    }
    song = { score, plan, need, out, send, inputs, t0: 0, i: 0, loop: 0, live: new Set(), lean: -1 };
    if (need.size) { asked = need.size; order(ctx); }
  }
  function note(ctx, s, e, t) {
    const buf = buffers.get(soundKey(e))?.buf;
    if (!buf) return;
    const src = ctx.createBufferSource(), g = ctx.createGain(), vel = e.vel * (e.piece ? DRUMS[e.piece].gain : 1), pan = e.piece ? DRUMS[e.piece].pan : 0;
    const ring = RINGS.has(e.inst), joined = e.slide !== undefined && !e.slow && !ring && !e.piece; // a sung slide has no new attack
    src.buffer = buf; src.connect(g); bend(src, e, t, e.len * s.plan.stepTime);
    if (joined) { src.start(t, SLIDE.skip); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.012); } else { src.start(t); g.gain.setValueAtTime(vel, t); }
    if (!e.piece && !ring) { // let go at the note's own length: the buffer may be longer
      const end = t + e.len * s.plan.stepTime * 0.97, rel = RELEASE[e.inst] ?? 0.12;
      g.gain.setValueAtTime(vel, end); g.gain.linearRampToValueAtTime(0, end + rel); src.stop(end + rel + 0.01);
    }
    let tail = g;
    if (pan) { tail = ctx.createStereoPanner(); tail.pan.value = pan; g.connect(tail); }
    tail.connect(s.inputs[e.layer]);
    s.live.add(src);
    src.onended = () => { s.live.delete(src); tail.disconnect(); };
  }
  function stop(ctx, s) {
    const now = ctx.currentTime;
    for (const n of [s.out, s.send]) n.gain.setTargetAtTime(0, now, fade / 4);
    for (const src of s.live) src.stop(now + fade);
    setTimeout(() => { s.out.disconnect(); s.send.disconnect(); }, (fade + 1) * 1000);
  }
  function mix(now) {
    const lean = loudness(song);
    if (Math.abs(lean - song.lean) > 0.002) { for (const n of [song.out, song.send]) { if (song.lean < 0) n.gain.setValueAtTime(lean, now); else n.gain.setTargetAtTime(lean, now, 0.2); } song.lean = lean; }
  }

  return {
    /** Ask for a song (its parsed JSON), or null for silence. Asking for the one already playing does nothing. */
    play(score) { want = score ?? null; },
    get title() { return want?.title ?? '-'; },
    /** Jump to a step of the song (sections in layOut start at one). */
    seek(step) {
      if (!song?.t0) return;
      const now = mixer.ctx.currentTime, { events, stepTime } = song.plan;
      for (const src of song.live) src.stop(now + 0.05);
      song.t0 = now + 0.1 - step * stepTime; song.loop = 0;
      song.i = Math.max(0, events.findIndex((e) => e.step >= step));
    },
    /** 0..1 on top of the volume. */
    get duck() { return duck; },
    set duck(v) { duck = Math.max(0, Math.min(1, v)); },
    /** For the debug view. */
    stats() {
      if (!song?.t0) return { section: song ? 'baking' : '-', index: -1, at: 0, level: 0, baked: song ? 1 - song.need.size / Math.max(1, asked) : 0, layers: [], voices: 0, sounds: buffers.size };
      const { steps, stepTime, sections, events } = song.plan, at = Math.max(0, (mixer.ctx.currentTime - song.t0) / stepTime) % steps;
      const index = sections.findLastIndex((x) => x.step <= at), s = sections[index], layers = new Set();
      for (const e of events) { if (e.step > at) break; if (e.step + Math.max(e.len, 4) > at) layers.add(e.layer); }
      const fill = s.fills.find((f) => at >= s.step + f.step && at < s.step + f.step + f.steps)?.name;
      return { section: s.name, fill, index, at: at / steps, level: s.dyn + ((s.to - s.dyn) * (at - s.step)) / s.steps, baked: 1, layers: [...layers], voices: song.live.size, sounds: buffers.size };
    },
    /** Call once per drawn frame (also while the game is paused). */
    update() {
      const ctx = mixer.ctx;
      if (!ctx || !mixer.bus('music')) return;
      if (!glue) rig(ctx);
      if ((song?.score ?? null) !== want) {
        if (song) stop(ctx, song);
        song = null;
        if (want) start(ctx, want);
      }
      if (!song) return;
      if (!worker) for (const [k, n] of song.need) bakeHere(ctx, k, n);
      else if (!baker) for (const [k, n] of song.need) { bakeHere(ctx, k, n); break; }
      const now = ctx.currentTime, { events, steps, stepTime } = song.plan;
      if (!song.t0) {
        for (const n of song.need.values()) { if (n.at < HEAD_START) return; break; } // in order of first use
        song.t0 = now + 0.12;
      }
      mix(now);
      for (;;) {
        const e = events[song.i], t = song.t0 + (song.loop * steps + e.step) * stepTime;
        if (t > now + lookahead) break;
        if (t > now - 0.02) note(ctx, song, e, Math.max(now, t)); // after a long stall, missed notes stay missed
        if (++song.i >= events.length) { song.i = 0; song.loop++; }
      }
    },
  };
}
