// Game over (lives at 0): an overlay over the frozen level. Jump or interact restarts the level
// from the start; earlier levels' additions are kept (they live in the save, M5). Milestone: M4.

import { LAYER } from '../engine.js';

export function createGameOverScene(game) {
  let level = null, layer = null;
  return {
    overlay: true,
    enter(ctx, params = {}) {
      level = params.level;
      layer = game.renderer.addLayer({ order: LAYER.HUD + 0.5, parallax: 0, draw });
    },
    exit() { game.renderer.removeLayer(layer); },
    update() {
      if (game.input.pressed('jump') || game.input.pressed('interact')) game.scenes.go('play', { level });
    },
  };
}

function draw(ctx) {
  ctx.fillStyle = 'rgba(10,8,16,0.75)'; ctx.fillRect(0, 0, 640, 360);
  ctx.fillStyle = '#ffffff'; ctx.font = '16px monospace'; ctx.textAlign = 'center';
  ctx.fillText('GAME OVER', 320, 160);
  ctx.font = '8px monospace'; ctx.fillText('K or L to restart the level. Your earlier treehouse stays.', 320, 186);
  ctx.textAlign = 'left';
}
