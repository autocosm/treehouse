// The ending, after Level 12 (M21): the last intermission, years later, over the yard vignette: his daughter, grown,
// walks in with a child of her own, who runs ahead to the playhouse's pink door. Then the credits roll and the title
// comes back, with every level open to replay. A key skips a card or hurries the credits; Esc skips it all. In the
// demo it runs by itself, and any key returns to the title. Milestone: M21.

import { LAYER, approach, wrapText, drawFrame } from '../engine.js';
import { addVignette } from '../ui/vignette.js';
import { loadArt, frameAt } from '../art/sprites.js';
import { loadFonts } from '../ui/fonts.js';
import { INK, DIM, GOLD } from '../ui/screens.js';
import { exitPressed } from '../demo/demo-mode.js';

const CARD_TIME = 4, ANY = ['jump', 'interact', 'confirm', 'tool'];
const GROUND = 323, ROW = 15, SCROLL = 26, FAST = 5, FLOOR = 326, DARK = 0.7; // px, px/s, x while a key is held, px where a credit comes in, the dark behind them
// where each comes in and stops (px), and px/s: she walks, the child runs on to the pink door
const HER = { from: 700, to: 214, speed: 46 }, CHILD = { from: 668, to: 172, speed: 74 };

export function createEndingScene(game) {
  let vig = null, fonts = null, layers = [], cards = [], credits = [], family = null, i = 0, t = 0, clock = 0, y = 0, ready = false, demo = false, rolling = false;
  let her = HER.from, child = CHILD.from;
  const finish = () => game.scenes.go('title');
  return {
    async enter(ctx, params = {}) {
      ready = false; i = 0; t = 0; clock = 0; y = 0; rolling = !!params.credits; demo = !!params.demo; her = HER.from; child = CHILD.from;
      game.music?.cue('ending');
      const table = await game.assets.json('strings:en', 'data/strings/en.json');
      game.camera = { x: 0, y: 0 };
      fonts = await loadFonts(game);
      cards = (table?.['intermission.level-12'] ?? []).map((l) => wrapText(fonts.big, l, 560));
      credits = table?.['ending.credits'] ?? [];
      family = (await loadArt(game.assets))?.family ?? null;
      vig = await addVignette(game, { theme: 'autumn', stage: 2 });
      layers = [game.renderer.addLayer({ order: LAYER.TREES + 0.1, parallax: 0, draw: drawFamily }), game.renderer.addLayer({ order: LAYER.HUD, parallax: 0, draw })];
      ready = true;
    },
    exit() { for (const l of [...(vig?.layers ?? []), ...layers]) game.renderer.removeLayer(l); vig = null; layers = []; ready = false; },
    update(dt) {
      if (!ready) return;
      t += dt; clock += dt;
      game.camera.x += dt * 6;
      vig.update(dt);
      her = approach(her, HER.to, HER.speed * dt); child = approach(child, CHILD.to, CHILD.speed * dt);
      if (demo && exitPressed(game.input)) return finish();
      if (game.input.pressed('pause')) return finish();
      if (!rolling) {
        if (t > CARD_TIME || (t > 0.3 && ANY.some((a) => game.input.pressed(a)))) { i++; t = 0; if (i >= cards.length) rolling = true; }
        return;
      }
      y += SCROLL * (!demo && ANY.some((a) => game.input.held(a)) ? FAST : 1) * dt;
      if (y > 360 + credits.length * ROW) finish();
    },
    get card() { return i; },
    get rolling() { return rolling; },
  };

  function drawFamily(ctx) {
    if (!family) return;
    const still = her === HER.to, near = child === CHILD.to;
    drawFrame(ctx, family, frameAt(family, still ? 'grown_point' : 'grown_walk', clock), Math.round(her), GROUND, true);
    drawFrame(ctx, family, frameAt(family, near ? 'child_look' : 'child_run', clock), Math.round(child), GROUND, true);
  }

  function draw(ctx) {
    if (!fonts) return;
    if (!rolling) {
      ctx.fillStyle = 'rgba(10,8,16,0.4)'; ctx.fillRect(0, 0, 640, 110);
      ctx.globalAlpha = Math.max(0, Math.min(1, t / 0.5, (CARD_TIME - t) / 0.4));
      const rows = cards[i] ?? [];
      rows.forEach((row, n) => fonts.big.draw(ctx, row, 320, 46 + (n - (rows.length - 1) / 2) * 24, INK, 'center'));
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = `rgba(10,8,16,${Math.min(DARK, y / 90).toFixed(2)})`; ctx.fillRect(0, 0, 640, 360);
      credits.forEach((line, n) => {
        const ly = Math.round(360 - y + n * ROW), first = n === 0;
        if (line && ly > -24 && ly < FLOOR) (first ? fonts.big : fonts.body).draw(ctx, line, 320, ly - (first ? 8 : 0), first ? GOLD : credits[n - 1] === '' ? DIM : INK, 'center');
      });
    }
    fonts.body.draw(ctx, demo ? 'DEMO   any key: title' : rolling ? 'Hold K faster   Esc skips' : 'K skips   Esc skips all', 320, 346, DIM, 'center');
  }
}
