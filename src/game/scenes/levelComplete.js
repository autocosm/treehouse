// Level-complete screen (an overlay over the finished level): what was built, rewards earned, the
// comedic beat, and Continue (intermission, then the next level) or Back to title. The save was
// already written by the play scene when the level completed. The last level teases Level 4
// (an extension cord up the tree) and Continue returns to the title. Milestone: M8. In the demo
// (params.demo) it runs itself after tunables.demo.completeHold s, and any key returns to the title.

import { LAYER, createMenu } from '../engine.js';
import { nextLevel } from '../progression.js';
import { loadFonts } from '../ui/fonts.js';
import { card, menuSounds, INK, DIM, GOLD, WARM } from '../ui/screens.js';
import { exitPressed } from '../demo/demo-mode.js';

/**
 * Summary lines for a finished sim (plain data, testable without a canvas).
 * @param {object} sim @returns {{title: string, built: string[], rewards: string[], beat: string, teaser: string|null, next: string|null, from: string}}
 */
export function completeSummary(sim) {
  const def = sim.level.def, s = sim.strings;
  const inherited = new Set(sim.inherited ?? []);
  const built = sim.applied.filter((id) => !inherited.has(id)).map((id) => sim.additions?.[id]?.name ?? id);
  const p = sim.player, rewards = [];
  if (p.tokens) rewards.push(`${p.tokens} token${p.tokens === 1 ? '' : 's'}`);
  if (p.strength > 1) rewards.push(`strength ${p.strength}`);
  if (p.armor?.hat) rewards.push('hard hat');
  if (p.armor?.gloves) rewards.push('gloves');
  const next = nextLevel(def.id);
  return {
    title: s.get(`${def.id}.complete`), built, rewards,
    beat: sim.beatLine ?? '', teaser: def.teaser ? s.get(def.teaser) : null, next, from: def.id,
  };
}

export function createLevelCompleteScene(game) {
  let menu = null, fonts = null, layer = null, info = null, t = 0, demo = false;
  return {
    overlay: true,
    async enter(ctx, params = {}) {
      t = 0; demo = !!params.demo;
      info = completeSummary(params.sim);
      fonts = await loadFonts(game);
      const nextName = info.next ? params.sim.strings.get(`${info.next}.name`) : null;
      menu = createMenu([
        { label: nextName ? `Continue to ${nextName.replace(/^Level \d+: /, '')}` : 'Back to title',
          run: () => (info.next ? game.scenes.go('intermission', { from: params.sim.level.def.id, next: info.next }) : game.scenes.go('title')) },
        ...(info.next ? [{ label: 'Back to title', run: () => game.scenes.go('title') }] : []),
      ], menuSounds(game));
      layer = game.renderer.addLayer({ order: LAYER.HUD + 0.6, parallax: 0, draw });
    },
    exit() { if (layer) game.renderer.removeLayer(layer); layer = null; },
    update(dt) {
      t += dt;
      if (demo) { // the demo moves on by itself: intermission and the next level, or the title
        if (exitPressed(game.input)) return game.scenes.go('title');
        if (t > game.tunables.demo.completeHold) game.scenes.go(info.next ? 'intermission' : 'title', info.next ? { from: info.from, next: info.next, demo: true } : {});
        return;
      }
      if (t > 0.4) menu?.update(game.input);
    },
    get menu() { return menu; },
    get info() { return info; },
  };
  function draw(ctx) {
    if (!fonts || !info) return;
    const a = Math.min(1, t / 0.4);
    ctx.fillStyle = `rgba(10,8,16,${0.55 * a})`; ctx.fillRect(0, 0, 640, 360);
    card(ctx, 320, 56, 360, 248);
    fonts.big.draw(ctx, info.title.toUpperCase(), 320, 70, GOLD, 'center');
    let y = 100;
    fonts.body.draw(ctx, 'BUILT', 320, y, DIM, 'center'); y += 12;
    for (const b of info.built.slice(0, 6)) { fonts.body.draw(ctx, b, 320, y, INK, 'center'); y += 10; }
    if (info.rewards.length) { y += 4; fonts.body.draw(ctx, 'EARNED', 320, y, DIM, 'center'); y += 12; fonts.body.draw(ctx, info.rewards.join(' / '), 320, y, INK, 'center'); y += 10; }
    if (info.beat) { y += 8; fonts.body.draw(ctx, `"${info.beat.replace(/^\.\.\.\s*/, '')}"`, 320, y, WARM, 'center'); y += 10; }
    if (info.teaser) { y += 6; fonts.big.draw(ctx, info.teaser, 320, y, GOLD, 'center'); }
    if (demo) fonts.body.draw(ctx, 'DEMO', 320, 266, DIM, 'center');
    else menu?.draw(ctx, fonts.body, 320, 262, { bg: 'rgba(0,0,0,0)' });
  }
}
