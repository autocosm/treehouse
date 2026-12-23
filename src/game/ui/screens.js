// Shared bits for the menu screens (title, pause, settings, level complete, intermission): a card
// panel, menu sounds, and applying saved settings (volume, mute, key remaps) to the
// mixer and input. Text styles are in fonts.js. Milestone: M8.

import { widgets } from '../engine.js';
import { loadSave, writeSave } from '../save.js';

export const INK = '#e8e0d0', DIM = '#8f87a0', GOLD = '#ffe25a', WARM = '#ffe9a8';

/** A dark card centred on x. */
export function card(ctx, x, y, w, h) {
  widgets.panel(ctx, Math.round(x - w / 2), y, w, h, { bg: 'rgba(18,14,22,0.88)', edge: '#4a3e58' });
}

/** Menu move / select sounds (silent until audio is unlocked). */
export const menuSounds = (game) => ({ onMove: () => game.sfx?.play('step', { pitch: 1.6, volume: 0.8 }), onRun: () => game.sfx?.play('pickup') });

/** Push saved settings into the mixer and input. */
export function applySettings(game, settings) {
  const s = settings ?? loadSave().settings;
  game.mixer?.setVolume('master', s.master);
  game.mixer?.setVolume('sfx', s.sfx);
  game.mixer?.setVolume('music', s.music);
  if (game.mixer) game.mixer.muted = !!s.muted;
  game.input.resetBindings?.();
  game.input.applyBindings?.(s.bindings ?? {});
}

/** Change settings through a function, save, and apply. */
export function updateSettings(game, fn) {
  const save = loadSave();
  fn(save.settings);
  writeSave(save);
  applySettings(game, save.settings);
  return save.settings;
}
