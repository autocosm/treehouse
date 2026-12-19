// Procedural sound effects from JSON parameter presets (oscillator or noise, pitch sweep, filter,
// LFO wobble, ADSR envelope). No sample files. Preset format: data/sfx/README.md. Milestone: M7.

/**
 * Turn a preset into plain numbers (node-safe, used by tests and by play()).
 * @param {{wave?: string, freq?: number[]|number, dur?: number, env?: number[], vol?: number, filter?: [string, number], lfo?: number[]}} p
 * @param {{pitch?: number, volume?: number}} [opts]
 */
export function resolvePreset(p, { pitch = 1, volume = 1 } = {}) {
  const f = Array.isArray(p.freq) ? p.freq : [p.freq ?? 440, p.freq ?? 440];
  const [a = 0.005, d = 0.05, s = 0.5, r = 0.05] = p.env ?? [];
  const dur = Math.max(0.01, p.dur ?? 0.1);
  return {
    wave: p.wave ?? 'square', noise: p.wave === 'noise',
    f0: f[0] * pitch, f1: (f[1] ?? f[0]) * pitch, dur,
    attack: a, decay: d, sustain: Math.max(0, Math.min(1, s)), release: r,
    gain: Math.max(0, (p.vol ?? 0.3) * volume),
    filter: p.filter ? { type: p.filter[0], freq: p.filter[1] * pitch } : null,
    lfo: p.lfo ? { rate: p.lfo[0], depth: p.lfo[1] } : null,
    end: dur + r,
  };
}

/**
 * @param {ReturnType<import('./mixer.js').createMixer>} mixer
 * @param {Record<string, object>} presets
 * @param {{bus?: string, maxVoices?: number}} [opts]
 * @returns {{play(name: string, opts?: {pitch?: number, volume?: number, pan?: number}): boolean, has(name: string): boolean, readonly voices: number, readonly played: string[]}}
 */
export function createSfx(mixer, presets, { bus = 'sfx', maxVoices = 16 } = {}) {
  let voices = 0;
  const played = []; // last few names, for the debug overlay
  return {
    has: (name) => !!presets?.[name],
    get voices() { return voices; },
    played,
    /** Play a preset now. Returns false when silent (locked, unknown, or too many voices). */
    play(name, opts = {}) {
      const p = presets?.[name], out = mixer.bus(bus), ctx = mixer.ctx;
      if (!p || !out || !ctx || voices >= maxVoices) return false;
      const v = resolvePreset(p, opts), t0 = ctx.currentTime;
      let src;
      if (v.noise) { src = ctx.createBufferSource(); src.buffer = mixer.noise(); src.loop = true; src.playbackRate.value = Math.max(0.25, opts.pitch ?? 1); }
      else {
        src = ctx.createOscillator(); src.type = v.wave;
        src.frequency.setValueAtTime(v.f0, t0);
        src.frequency.exponentialRampToValueAtTime(Math.max(20, v.f1), t0 + v.dur);
        if (v.lfo) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = v.lfo.rate; lg.gain.value = v.lfo.depth; l.connect(lg).connect(src.frequency); l.start(t0); l.stop(t0 + v.end); }
      }
      let node = src;
      if (v.filter) { const f = ctx.createBiquadFilter(); f.type = v.filter.type; f.frequency.value = v.filter.freq; node.connect(f); node = f; }
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(v.gain, t0 + v.attack);
      g.gain.linearRampToValueAtTime(v.gain * v.sustain, t0 + v.attack + v.decay);
      g.gain.setValueAtTime(v.gain * v.sustain, t0 + v.dur);
      g.gain.linearRampToValueAtTime(0, t0 + v.end);
      node.connect(g);
      if (opts.pan && ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = Math.max(-1, Math.min(1, opts.pan)); g.connect(pn).connect(out); } else g.connect(out);
      src.start(t0); src.stop(t0 + v.end + 0.02);
      voices++; src.onended = () => { voices--; };
      played.unshift(name); played.length = Math.min(played.length, 5);
      return true;
    },
  };
}
