// Cinematic intermission between levels: the daughter growing up while the treehouse keeps growing.
// Three text cards over the yard vignette (the treehouse grows a stage per card); any key skips a
// card, Esc skips all. Then the next level starts on top of what was built. Milestone: M8. In the
// demo (params.demo) the cards run on their own, the next level is the demo, and any key returns to the title.

import { LAYER, wrapText } from '../engine.js';
import { addVignette } from '../ui/vignette.js';
import { loadFonts } from '../ui/fonts.js';
import { INK, DIM } from '../ui/screens.js';
import { exitPressed, demoParams } from '../demo/demo-mode.js';

const CARD_TIME = 3.2;
const ANY = ['jump', 'interact', 'confirm', 'tool'];

export function createIntermissionScene(game) {
  let vig = null, fonts = null, hud = null, lines = [], i = 0, t = 0, next = null, ready = false, demo = false;
  const finish = () => game.scenes.go('play', demo ? demoParams(next) : { level: next });
  return {
    async enter(ctx, params = {}) {
      ready = false; i = 0; t = 0; demo = !!params.demo;
      next = params.next ?? 'level-02';
      game.music?.cue('intermission');
      const table = await game.assets.json('strings:en', 'data/strings/en.json');
      lines = table?.[`intermission.${params.from ?? 'level-01'}`] ?? [];
      if (!lines.length) return finish();
      game.camera = { x: 0, y: 0 };
      fonts = await loadFonts(game);
      lines = lines.map((l) => wrapText(fonts.big, l, 560));
      vig = await addVignette(game, { theme: 'dusk', stage: 0 });
      hud = game.renderer.addLayer({ order: LAYER.HUD, parallax: 0, draw });
      ready = true;
    },
    exit() { for (const l of vig?.layers ?? []) game.renderer.removeLayer(l); if (hud) game.renderer.removeLayer(hud); vig = null; hud = null; },
    update(dt) {
      if (!ready) return;
      t += dt;
      game.camera.x += dt * 10;
      vig.update(dt);
      if (demo && exitPressed(game.input)) return game.scenes.go('title');
      if (game.input.pressed('pause')) return finish();
      if (t > CARD_TIME || (t > 0.3 && ANY.some((a) => game.input.pressed(a)))) {
        i++; t = 0;
        if (i >= lines.length) return finish();
        vig.stage = Math.min(2, i);
      }
    },
    get card() { return i; },
  };
  function draw(ctx) {
    if (!fonts) return;
    const a = Math.min(1, t / 0.5, (CARD_TIME - t) / 0.4);
    ctx.fillStyle = 'rgba(10,8,16,0.35)'; ctx.fillRect(0, 0, 640, 110);
    ctx.globalAlpha = Math.max(0, a);
    const rows = lines[i] ?? [], step = 24;
    rows.forEach((row, n) => fonts.big.draw(ctx, row, 320, 46 + (n - (rows.length - 1) / 2) * step, INK, 'center'));
    ctx.globalAlpha = 1;
    fonts.body.draw(ctx, demo ? 'DEMO   any key: title' : 'K skips   Esc skips all', 320, 346, DIM, 'center');
  }
}
