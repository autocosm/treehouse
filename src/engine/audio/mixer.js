// Web Audio mixer: master, sfx and music buses with volume, unlocked on the first user gesture.
// Without Web Audio (tests, old browsers) every call is a silent no-op. Milestone: M7.

/**
 * @param {{volumes?: Record<string, number>, target?: EventTarget|null, AudioCtx?: any}} [opts]
 * @returns {{readonly ctx: AudioContext|null, bus(name: string): GainNode|null, setVolume(bus: string, v: number): void,
 *   volume(bus: string): number, unlock(): void, readonly unlocked: boolean, muted: boolean, noise(): AudioBuffer|null}}
 */
export function createMixer({ volumes = {}, target = globalThis.window ?? null, AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext } = {}) {
  const vol = { master: 0.8, sfx: 1, music: 0.6, ...volumes };
  let ctx = null, buses = {}, noiseBuf = null, unlocked = false, muted = false;

  function build() {
    if (ctx || !AudioCtx) return;
    try { ctx = new AudioCtx(); } catch { ctx = null; return; }
    const master = ctx.createGain(); master.connect(ctx.destination);
    buses = { master };
    for (const name of Object.keys(vol)) if (name !== 'master') { const g = ctx.createGain(); g.connect(master); buses[name] = g; }
    for (const name of Object.keys(buses)) buses[name].gain.value = vol[name];
  }
  const api = {
    get ctx() { return ctx; },
    get unlocked() { return unlocked; },
    get muted() { return muted; },
    set muted(m) { muted = !!m; if (buses.master) buses.master.gain.value = muted ? 0 : vol.master; },
    bus: (name) => (unlocked ? buses[name] ?? null : null),
    volume: (name) => vol[name] ?? 0,
    setVolume(name, v) {
      vol[name] = Math.max(0, Math.min(1, v));
      if (buses[name]) buses[name].gain.value = name === 'master' && muted ? 0 : vol[name];
    },
    /** Browsers only allow audio after a gesture; called from the first key or pointer event. */
    unlock() {
      build();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume?.();
      unlocked = true;
    },
    /** One second of white noise, made once and shared by every noise preset. */
    noise() {
      if (!ctx) return null;
      if (!noiseBuf) {
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        let s = 0x2545f491; // xorshift: deterministic, and no global random in engine code
        for (let i = 0; i < d.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; d[i] = ((s >>> 0) / 4294967296) * 2 - 1; }
      }
      return noiseBuf;
    },
  };
  // a hidden tab stops the game loop, so stop the sound with it
  target?.document?.addEventListener?.('visibilitychange', () => { if (ctx && unlocked) (target.document.hidden ? ctx.suspend() : ctx.resume()); });
  if (target?.addEventListener) {
    const once = () => { api.unlock(); for (const e of ['keydown', 'pointerdown']) target.removeEventListener(e, once, true); };
    for (const e of ['keydown', 'pointerdown']) target.addEventListener(e, once, true);
  }
  return api;
}
