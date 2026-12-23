// Which song plays, and how hard (render-side only: it reads the simulation and never changes it).
// Scenes call cue(place): a level id, 'title' or 'intermission', looked up in data/music/playlist.json.
// follow(sim) turns what is going on into one 0..1 value, `intensity`, and the song's layers open and
// close with it (engine/audio/music.js): quiet when Luke stands about, guitars when he works, double
// kick when something is coming for him. Feel values: tunables.music. Debug: debugMusic. Milestone: music.

import { createMusic } from '../engine.js';
import { pestsOf, threatens } from './foes.js';

const clamp = (v) => Math.max(0, Math.min(1, v));

/**
 * What the moment calls for, 0..1.
 * @param {object} sim @param {object} M tunables.music @param {{still: number, scare: number}} s seconds since Luke last did anything, seconds of tension left
 * @returns {{level: number, why: string}}
 */
export function moodOf(sim, M, { still, scare }) {
  if (sim.complete) return { level: M.triumph, why: 'complete' };
  if (scare > 0) return { level: M.threat, why: 'threat' };
  const v = sim.values, idle = still > M.idleAfter;
  let level = idle ? M.idle : M.work, why = idle ? 'idle' : 'work';
  if (v.light < M.nightBelow) { level -= M.nightHush; why += ', night'; }
  const wind = Math.max(0, v.wind - M.windFrom) / (1 - M.windFrom);
  if (wind > 0) { level += wind * M.windGain; why += ', wind'; }
  if (sim.player.carry || sim.player.running) { level += M.effort; why += ', effort'; }
  return { level: clamp(level), why };
}

/**
 * @param {{mixer: object, assets: object, tunables: object}} game
 * @returns {{cue(place: string): Promise<void>, follow(sim: object, dt: number): void, frame(): void, pick(id: string|null): void, songs(): string[], readonly id: string|null, readonly intensity: number, readonly why: string, stats(): object}}
 */
export function createMusicDirector(game) {
  const music = createMusic(game.mixer), songs = new Map();
  let playlist = null, place = null, id = null, picked = null, target = 0.5, why = '-', still = 0, scare = 0, last = 0, followed = 0, watched = null;
  const M = () => game.tunables.music;
  async function load(name) {
    if (name && !songs.has(name)) songs.set(name, await game.assets.json(`music:${name}`, `data/music/${name}.json`));
    return songs.get(name) ?? null;
  }
  async function change() {
    playlist ??= (await game.assets.json('music:playlist', 'data/music/playlist.json')) ?? {};
    const name = picked ?? playlist[place] ?? playlist.default ?? null;
    if (name === id) return;
    id = name;
    await load(name);
  }
  return {
    /** Enter a place: its song fades in (or carries on, if it is the one playing). */
    cue(p) { place = p; still = 0; scare = 0; why = p; target = M().menu; return change(); },
    /** Once per step of play. */
    follow(sim, dt) {
      const T = M(), p = sim.player;
      if (watched !== sim) { // a new level: listen for the frights a look at the pests would miss
        watched = sim;
        for (const e of ['hurt', 'thwack', 'lightning', 'power:short', 'coyoteBite']) sim.events.on(e, () => { scare = Math.max(scare, M().scareHold); });
      }
      still = p.action || Math.abs(p.body.vx) > T.stillBelow || Math.abs(p.body.vy) > T.stillBelow ? 0 : still + dt;
      scare = pestsOf(sim).some(threatens) ? T.scareHold : Math.max(0, scare - dt);
      ({ level: target, why } = moodOf(sim, T, { still, scare }));
      followed = performance.now();
    },
    /** Once per drawn frame, in every scene, also while paused. */
    frame() {
      const T = M(), now = performance.now(), dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const held = watched && place?.startsWith('level') && now - followed > 300; // a menu is over the level
      if (held) why = 'paused';
      const to = held ? T.paused : target;
      music.intensity += (to - music.intensity) * (1 - Math.exp(-dt * (to > music.intensity ? T.rise : T.fall)));
      const silent = game.mixer.muted || !game.mixer.volume('music') || !game.mixer.volume('master');
      music.play(silent ? null : songs.get(id) ?? null); // nothing is baked for a player who has music off
      music.update();
    },
    /** Debug: play this song whatever the place, null to go back to the playlist. */
    pick(name) { picked = name; change(); },
    songs: () => [...new Set(Object.values(playlist ?? {}))],
    get id() { return id; },
    get intensity() { return music.intensity; },
    get why() { return why; },
    stats: () => music.stats(),
  };
}

/** Debug: the song, its section, why it is as loud as it is, and every layer's fader. */
export function debugMusic(director, overlay) {
  if (!director) return;
  const s = director.stats();
  overlay.section('MUSIC');
  overlay.value('song', `${director.id ?? 'none'}: ${s.section === 'baking' ? `baking ${Math.round(s.baked * 100)}%` : s.section}`);
  overlay.meter('intensity', director.intensity, { note: director.why, color: '#c86ad8' });
  overlay.value('layers', s.layers.filter((l) => l.level > 0.05).map((l) => l.name).join(' ') || '-');
  overlay.value('notes', `${s.voices} scheduled, ${s.sounds} sounds`);
}
