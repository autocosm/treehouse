// Owns the buffer context (game pixels, scaled by the screen's density) and the ordered layer stack. Draws layers in order with the camera
// and counts draw calls for the profiler. Layers round every draw position to whole pixels.
// Layers from LAYER.UI_FROM up (HUD, menus) are drawn by drawUi() at the display's own resolution, after
// the buffer has been copied to the screen. Milestone: M1 (stack), M6 (full layer set).

import { LAYER } from './layers.js';

/**
 * A layer: { order, parallax, draw(ctx, camera, alpha), update?(dt), visible? }
 * @param {{ctx: CanvasRenderingContext2D, width: number, height: number, density?: number}} screen
 */
export function createRenderer(screen) {
  const layers = [];
  const stats = { drawCalls: 0 }, D = screen.density ?? 1;
  return {
    ctx: screen.ctx,
    stats,
    addLayer(layer) { layers.push(layer); layers.sort((a, b) => a.order - b.order); return layer; },
    removeLayer(layer) { const i = layers.indexOf(layer); if (i >= 0) layers.splice(i, 1); },
    update(dt) { for (const l of layers) l.update?.(dt); },
    /** @param {{x: number, y: number}} view pixel-snapped camera offset for this frame */
    draw(view, alpha) {
      stats.drawCalls = 0;
      const ctx = screen.ctx;
      ctx.setTransform(D, 0, 0, D, 0, 0);
      ctx.clearRect(0, 0, screen.width, screen.height);
      for (const l of layers) if (l.visible !== false && l.order < LAYER.UI_FROM) l.draw(ctx, view, alpha, stats);
    },
    /** Draw the UI layers over the presented frame. Still in game px: only the scale differs. */
    drawUi(view, alpha) {
      const ctx = screen.uiCtx, S = screen.scale;
      ctx.save();
      ctx.setTransform(S, 0, 0, S, 0, 0);
      ctx.imageSmoothingEnabled = S % D !== 0;
      for (const l of layers) if (l.visible !== false && l.order >= LAYER.UI_FROM) l.draw(ctx, view, alpha, stats);
      ctx.restore();
    },
  };
}
