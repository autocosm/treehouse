// Pause menu (Esc or P during play): the level freezes underneath; Resume, Settings, Restart level,
// Quit to title. Esc again resumes. Debug frame stepping uses the toolbar / 0 and 3 instead.
// Milestone: M8.

import { LAYER, createMenu } from '../engine.js';
import { loadFonts } from '../ui/fonts.js';
import { card, menuSounds, INK, DIM, GOLD } from '../ui/screens.js';

export function createPauseScene(game) {
  let menu = null, fonts = null, layer = null, level = null;
  return {
    overlay: true,
    async enter(ctx, params = {}) {
      level = params.level ?? 'level-01';
      game.menuOpen = true; // the music dips
      fonts = await loadFonts(game);
      menu = createMenu([
        { label: 'Resume', run: () => game.scenes.pop() },
        { label: 'Settings', run: () => game.scenes.push('settings', { from: 'pause' }) },
        { label: 'Restart level', run: () => game.scenes.go('play', { level }) },
        { label: 'Quit to title', run: () => game.scenes.go('title') },
      ], menuSounds(game));
      layer = game.renderer.addLayer({ order: LAYER.HUD + 0.6, parallax: 0, draw });
    },
    exit() { game.menuOpen = false; if (layer) game.renderer.removeLayer(layer); layer = null; },
    update() { if (menu?.update(game.input) === 'back') game.scenes.pop(); },
    get menu() { return menu; },
  };
  function draw(ctx) {
    if (!fonts || game.scenes.top()?.menu !== menu) return; // settings draws itself on top
    ctx.fillStyle = 'rgba(10,8,16,0.55)'; ctx.fillRect(0, 0, 640, 360);
    card(ctx, 320, 96, 220, 150);
    fonts.big.draw(ctx, 'PAUSED', 320, 108, GOLD, 'center');
    menu.draw(ctx, fonts.body, 320, 142, { bg: 'rgba(0,0,0,0)' });
    fonts.body.draw(ctx, 'Esc resumes', 320, 230, DIM, 'center');
    void INK;
  }
}
