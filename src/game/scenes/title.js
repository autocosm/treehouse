// Title screen: the yard vignette at dusk, the logo, and a menu: Continue (when a save has
// progress), New game, Watch demo, Settings. Any first key also unlocks audio. Milestone: M8.
// Demo mode: Watch demo, or tunables.demo.attractAfter s with no key pressed, starts the autoplay demo.

import { LAYER, createMenu } from '../engine.js';
import { loadSave, writeSave, hasProgress, newGame } from '../save.js';
import { addVignette } from '../ui/vignette.js';
import { loadFonts } from '../ui/fonts.js';
import { menuSounds, applySettings, INK, DIM, GOLD } from '../ui/screens.js';
import { demoParams, exitPressed } from '../demo/demo-mode.js';

export function createTitleScene(game) {
  let vig = null, menu = null, fonts = null, hud = null, t = 0, idle = 0, ready = false;
  const watch = () => game.scenes.go('play', demoParams());
  const start = (level, fresh) => game.scenes.go('play', { level, fresh });
  return {
    async enter() {
      ready = false; t = 0; idle = 0;
      applySettings(game);
      game.music?.cue('title');
      game.camera = { x: 0, y: 0 };
      fonts = await loadFonts(game);
      vig = await addVignette(game, { theme: 'dusk', stage: 2 });
      const save = loadSave();
      menu = createMenu([
        { label: 'Continue', disabled: () => !hasProgress(loadSave()), run: () => { const s = loadSave(); start(s.current ?? s.unlocked.at(-1) ?? 'level-01', false); } },
        { label: 'New game', run: () => { writeSave(newGame(loadSave())); start('level-01', true); } },
        { label: 'Watch demo', run: watch },
        { label: 'Settings', run: () => game.scenes.push('settings', { from: 'title' }) },
      ], menuSounds(game));
      menu.select(hasProgress(save) ? 0 : 1);
      hud = game.renderer.addLayer({ order: LAYER.HUD, parallax: 0, draw });
      ready = true;
    },
    exit() { for (const l of vig?.layers ?? []) game.renderer.removeLayer(l); if (hud) game.renderer.removeLayer(hud); vig = null; hud = null; },
    update(dt) {
      if (!ready) return;
      t += dt;
      game.camera.x = t * 6; // slow parallax drift
      vig.update(dt);
      menu.update(game.input);
      idle = exitPressed(game.input) ? 0 : idle + dt; // attract mode: the demo plays itself after a while
      const after = game.tunables.demo.attractAfter;
      if (after > 0 && idle > after) watch();
    },
    get menu() { return menu; },
  };

  function draw(ctx) {
    if (!fonts) return;
    const bob = Math.round(Math.sin(t * 1.4) * 1.5);
    fonts.huge.draw(ctx, "LUKE'S TREEHOUSE", 322, 34 + bob, '#2a1a24', 'center');
    fonts.huge.draw(ctx, "LUKE'S TREEHOUSE", 320, 32 + bob, GOLD, 'center');
    fonts.body.draw(ctx, 'It was supposed to be a playhouse.', 320, 64, INK, 'center');
    menu?.draw(ctx, fonts.body, 320, 96);
    fonts.body.draw(ctx, 'W/S choose   Enter or K select', 320, 346, DIM, 'center');
  }
}
