// Owns the 640x360 buffer context and the ordered layer stack. Draws layers in order with the camera
// and counts draw calls for the profiler. Layers round every draw position to whole pixels.
// Milestone: M1 (stack), M6 (full layer set).

/**
 * A layer: { order, parallax, draw(ctx, camera, alpha), update?(dt), visible? }
 * @param {{ctx: CanvasRenderingContext2D, width: number, height: number}} screen
 */
export function createRenderer(screen) {
  const layers = [];
  const stats = { drawCalls: 0 };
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
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, screen.width, screen.height);
      for (const l of layers) if (l.visible !== false) l.draw(ctx, view, alpha, stats);
    },
  };
}
