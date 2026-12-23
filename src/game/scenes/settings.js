// Settings (from the title or the pause menu): master, sound and music volume, mute, and key remapping
// (pick an action, press the new key; Esc cancels), reset keys. Saved with the game (save.js) and
// applied at once. Milestone: M8.

import { LAYER, createMenu } from '../engine.js';
import { loadSave } from '../save.js';
import { loadFonts } from '../ui/fonts.js';
import { card, menuSounds, updateSettings, INK, DIM, GOLD, WARM } from '../ui/screens.js';

/** Actions a player can remap, with their labels. */
export const REMAP = [['left', 'Left'], ['right', 'Right'], ['up', 'Up / climb'], ['down', 'Down'], ['jump', 'Jump'], ['tool', 'Tool'], ['interact', 'Interact'], ['run', 'Run'], ['pause', 'Pause']];
const pct = (v) => `${Math.round(v * 100)}%`;
/** Short name for a KeyboardEvent.code. */
export const keyName = (code) => code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Arrow(.*)/, (m, d) => ({ Left: '←', Right: '→', Up: '↑', Down: '↓' })[d]).replace('ShiftLeft', 'Shift').replace('ShiftRight', 'RShift').replace('Escape', 'Esc');

export function createSettingsScene(game) {
  let menu = null, fonts = null, layer = null, waiting = null, note = '';
  const S = () => loadSave().settings;
  const vol = (key) => (dir) => updateSettings(game, (s) => { s[key] = Math.max(0, Math.min(1, Math.round((s[key] + dir * 0.1) * 10) / 10)); });
  const keysOf = (a) => (game.input.bindings?.()[a] ?? []).slice(0, 2).map(keyName).join(' / ');
  function remap(action, label) {
    waiting = label; note = '';
    const ok = game.input.captureNext?.((code) => {
      waiting = null;
      if (code === 'Escape' && action !== 'pause') { note = 'Cancelled'; return; }
      game.input.rebind(action, [code]);
      updateSettings(game, (s) => { s.bindings = game.input.bindings(); });
      note = `${label}: ${keyName(code)}`;
    });
    if (!ok) waiting = null;
  }
  return {
    overlay: true,
    async enter() {
      fonts = await loadFonts(game);
      waiting = null; note = '';
      menu = createMenu([
        { label: 'Volume', value: () => pct(S().master), adjust: vol('master') },
        { label: 'Sound effects', value: () => pct(S().sfx), adjust: vol('sfx') },
        { label: 'Music', value: () => pct(S().music), adjust: vol('music') },
        { label: 'Mute', value: () => (S().muted ? 'on' : 'off'), adjust: () => updateSettings(game, (s) => { s.muted = !s.muted; }), run: () => updateSettings(game, (s) => { s.muted = !s.muted; }) },
        ...REMAP.map(([a, label]) => ({ label, value: () => keysOf(a), run: () => remap(a, label) })),
        { label: 'Reset keys', run: () => { game.input.resetBindings(); updateSettings(game, (s) => { s.bindings = {}; }); note = 'Keys reset'; } },
        { label: 'Back', run: () => game.scenes.pop() },
      ], { ...menuSounds(game), actions: { ok: ['confirm', 'interact'] } }); // K is remappable, so only Enter / L select here
      layer = game.renderer.addLayer({ order: LAYER.HUD + 0.8, parallax: 0, draw });
    },
    exit() { if (layer) game.renderer.removeLayer(layer); layer = null; },
    update() {
      if (waiting || !menu) return;
      if (menu.update(game.input) === 'back') game.scenes.pop();
    },
    get menu() { return menu; },
    get waiting() { return waiting; },
  };
  function draw(ctx) {
    if (!fonts || !menu) return;
    ctx.fillStyle = 'rgba(10,8,16,0.6)'; ctx.fillRect(0, 0, 640, 360);
    card(ctx, 320, 20, 300, 322);
    fonts.big.draw(ctx, 'SETTINGS', 320, 30, GOLD, 'center');
    menu.draw(ctx, fonts.body, 320, 58, { bg: 'rgba(0,0,0,0)', row: 16 });
    const msg = waiting ? `Press a key for ${waiting} (Esc cancels)` : note || 'A/D change   Enter select   Esc back';
    fonts.body.draw(ctx, msg, 320, 326, waiting ? WARM : DIM, 'center');
    void INK;
  }
}
