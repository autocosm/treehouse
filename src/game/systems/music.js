// Which song plays where (render-side only; it never touches the simulation). Scenes call
// cue(place): a level id, 'title' or 'intermission', looked up in data/music/playlist.json. A song is
// one fixed performance with its own quiet and loud parts; the action does not change it (Mike,
// 2026-12-23), only a menu over a level turns it down. Volumes: tunables.music. Debug: debugMusic. Milestone: music.

import { createMusic } from '../engine.js';

/**
 * @param {{mixer: object, assets: object, tunables: object}} game
 * @returns {{cue(place: string): Promise<void>, frame(menu?: boolean): void, pick(id: string|null): void, songs(): string[], readonly id: string|null, readonly duck: number, stats(): object}}
 */
export function createMusicDirector(game) {
  const music = createMusic(game.mixer), songs = new Map();
  let playlist = null, place = null, id = null, picked = null;
  async function change() {
    playlist ??= (await game.assets.json('music:playlist', 'data/music/playlist.json')) ?? {};
    id = picked ?? playlist[place] ?? playlist.default ?? null;
    const name = id;
    if (name && !songs.has(name)) songs.set(name, await game.assets.json(`music:${name}`, `data/music/${name}.json`));
  }
  return {
    /** Enter a place: its song fades in (or carries on, if it is the one playing). */
    cue(p) { place = p; return change(); },
    /** Once per drawn frame, in every scene, also while paused. @param {boolean} [menu] a menu is over the level */
    frame(menu = false) {
      const M = game.tunables.music, silent = game.mixer.muted || !game.mixer.volume('music') || !game.mixer.volume('master');
      music.duck = M.level * (menu ? M.paused : 1);
      music.play(silent ? null : songs.get(id) ?? null); // nothing is baked for a player who has music off
      music.update();
    },
    /** Debug: play this song whatever the place, null to go back to the playlist. */
    pick(name) { picked = name; change(); },
    songs: () => [...new Set(Object.values(playlist ?? {}))],
    get id() { return id; },
    get duck() { return music.duck; },
    stats: () => music.stats(),
  };
}

/** Debug: the song, how far in, how loud this part is written, and who is playing. */
export function debugMusic(director, overlay) {
  if (!director) return;
  const s = director.stats();
  overlay.section('MUSIC');
  overlay.value('song', director.id ?? 'none');
  overlay.meter('position', s.at, { note: s.section === 'baking' ? `baking ${Math.round(s.baked * 100)}%` : s.section + (s.fill ? ` + ${s.fill}` : ''), color: '#c86ad8' });
  overlay.meter('dynamics', Math.min(1, s.level / 1.1), { note: `volume x${director.duck.toFixed(2)}`, color: '#c86ad8' });
  overlay.value('playing', s.layers.join(' ') || '-');
  overlay.value('notes', `${s.voices} scheduled, ${s.sounds} sounds`);
}
