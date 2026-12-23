// Music player: bakes the sounds a score needs (in a worker, so play never hitches), then schedules
// its notes ahead of time on the audio clock. Every layer of a song has its own fader, and
// `intensity` (0..1) opens and closes them, so the music follows the game without changing track.
// Without Web Audio, or before the first key, it only remembers what should be playing. Milestone: music.

import { DRUMS } from './drums.js';
import { bakeSound } from './instruments.js';
import { layOut, layerLevel, soundKey } from './score.js';
import { noiseGen } from './dsp.js';

const HEAD_START = 6; // s: a song starts once everything its first seconds need is baked
const SHORT = new Set(['heavy', 'bass']); // let go at once, the rest ring on a little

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

/** What a score needs baked, in the order it is first heard: key -> { e, dur, at }. */
function shopping(plan) {
  const need = new Map();
  for (const e of plan.events) {
    const key = soundKey(e), dur = e.len * plan.stepTime, n = need.get(key);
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
  let want = null, song = null, intensity = 0.5, room = null, glue = null, baker = null, asked = 0;
  const buffers = new Map(); // key -> { buf, dur }

  function rig(ctx) { // shared by all songs: a compressor to glue the mix, and the room
    glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -14; glue.ratio.value = 3; glue.attack.value = 0.012; glue.release.value = 0.16;
    glue.connect(mixer.bus('music'));
    room = ctx.createConvolver(); room.buffer = roomImpulse(ctx, 1.4); room.connect(glue);
  }
  function keep(ctx, { key, dur, chans }) {
    if (!song?.need.has(key)) return; // baked for a song that has already gone
    const buf = ctx.createBuffer(chans.length, chans[0].length, ctx.sampleRate);
    chans.forEach((c, i) => buf.getChannelData(i).set(c));
    buffers.set(key, { buf, dur }); song.need.delete(key);
  }
  const bakeHere = (ctx, key, { e, dur }) => keep(ctx, { key, dur, chans: bakeSound(e, dur, ctx.sampleRate) });
  function order(ctx) {
    if (worker && baker === null && typeof Worker !== 'undefined') {
      try {
        baker = new Worker(new URL('./bake-worker.js', import.meta.url), { type: 'module' });
        baker.onmessage = ({ data }) => keep(ctx, data);
        baker.onerror = (e) => { e.preventDefault(); baker = false; }; // no module workers here: update() bakes one a frame instead
      } catch { baker = false; }
    }
    if (baker) for (const { e, dur } of song.need.values()) baker.postMessage({ ...e, dur, sr: ctx.sampleRate });
  }
  const loudness = (s) => (s.score.gain ?? 1) * (0.7 + 0.4 * intensity); // the whole band leans in as well

  function start(ctx, score) {
    const plan = layOut(score), need = shopping(plan), out = ctx.createGain(), send = ctx.createGain(), faders = {};
    for (const k of buffers.keys()) if (!need.has(k)) buffers.delete(k); // what only the last song needed
    for (const [k, n] of need) if (buffers.get(k)?.dur >= n.dur) need.delete(k);
    out.connect(glue); send.connect(room);
    for (const [name, spec] of Object.entries(score.layers)) {
      const node = ctx.createGain(), level = layerLevel(spec, intensity);
      node.gain.value = level * (spec.gain ?? 1);
      let tail = node;
      if (spec.pan) { tail = ctx.createStereoPanner(); tail.pan.value = spec.pan; node.connect(tail); }
      tail.connect(out);
      if (spec.room) { const s = ctx.createGain(); s.gain.value = spec.room; tail.connect(s); s.connect(send); }
      faders[name] = { spec, node, level };
    }
    song = { score, plan, need, out, send, faders, t0: 0, i: 0, loop: 0, live: new Set(), lean: -1 };
    if (need.size) { asked = need.size; order(ctx); }
  }
  function note(ctx, s, e, t) {
    const buf = buffers.get(soundKey(e))?.buf;
    if (!buf) return;
    const src = ctx.createBufferSource(), g = ctx.createGain(), vel = e.vel * (e.piece ? DRUMS[e.piece].gain : 1), pan = e.piece ? DRUMS[e.piece].pan : 0;
    src.buffer = buf; src.start(t); src.connect(g); g.gain.setValueAtTime(vel, t);
    if (!e.piece && e.inst !== 'bell') { // let go at the note's own length: the buffer may be longer
      const end = t + e.len * s.plan.stepTime * 0.97, rel = SHORT.has(e.inst) ? 0.02 : 0.12;
      g.gain.setValueAtTime(vel, end); g.gain.linearRampToValueAtTime(0, end + rel); src.stop(end + rel + 0.01);
    }
    let tail = g;
    if (pan) { tail = ctx.createStereoPanner(); tail.pan.value = pan; g.connect(tail); }
    tail.connect(s.faders[e.layer].node);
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
    if (Math.abs(lean - song.lean) > 0.002) { song.lean = lean; for (const n of [song.out, song.send]) n.gain.setTargetAtTime(lean, now, 0.2); }
    for (const f of Object.values(song.faders)) {
      const level = layerLevel(f.spec, intensity);
      if (level === f.level || (Math.abs(level - f.level) < 0.01 && level > 0 && level < 1)) continue;
      f.level = level; f.node.gain.setTargetAtTime(level * (f.spec.gain ?? 1), now, 0.15);
    }
  }

  return {
    /** Ask for a song (its parsed JSON), or null for silence. Asking for the one already playing does nothing. */
    play(score) { want = score ?? null; },
    get title() { return want?.title ?? '-'; },
    get intensity() { return intensity; },
    set intensity(v) { intensity = Math.max(0, Math.min(1, v)); },
    /** For the debug view. */
    stats() {
      const at = song?.t0 ? Math.max(0, (mixer.ctx.currentTime - song.t0) / song.plan.stepTime) % song.plan.steps : 0;
      return {
        section: !song ? '-' : song.t0 ? song.plan.sections.findLast((x) => x.step <= at).name : 'baking',
        baked: song ? 1 - song.need.size / Math.max(1, asked) : 0,
        layers: song ? Object.entries(song.faders).map(([name, f]) => ({ name, level: f.level })) : [],
        voices: song?.live.size ?? 0, sounds: buffers.size,
      };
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
