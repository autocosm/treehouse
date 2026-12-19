// Debug overlay (backtick / F1, only with ?debug): collision boxes, triggers, labels, and a readout of
// FPS, update ms, render ms, draw calls and custom values. Milestone: M1 (readout), M2+ (boxes).
// Uses the canvas system font until the pixel font lands (M6); debug-only, so it is exempt from the art rules.

export function createOverlay() {
  const boxes = [], labels = [], values = new Map();
  return {
    visible: false,
    toggle() { this.visible = !this.visible; },
    box(x, y, w, h, color = '#0f0') { boxes.push({ x, y, w, h, color }); },
    label(x, y, text) { labels.push({ x, y, text }); },
    value(name, v) { values.set(name, v); },
    /** @param {CanvasRenderingContext2D} ctx */
    draw(ctx, camera, profiler, renderStats) {
      if (!this.visible) { boxes.length = 0; labels.length = 0; return; }
      const cx = camera?.x ?? 0, cy = camera?.y ?? 0;
      ctx.save();
      ctx.lineWidth = 1;
      for (const b of boxes) { ctx.strokeStyle = b.color; ctx.strokeRect(Math.round(b.x - cx) + 0.5, Math.round(b.y - cy) + 0.5, b.w - 1, b.h - 1); }
      ctx.font = '8px monospace'; ctx.textBaseline = 'top';
      for (const l of labels) { ctx.fillStyle = '#fff'; ctx.fillText(l.text, Math.round(l.x - cx), Math.round(l.y - cy)); }
      const lines = [
        `fps ${profiler.fps().toFixed(0)}`,
        `upd ${profiler.avg('update').toFixed(2)} ms`,
        `rnd ${profiler.avg('render').toFixed(2)} ms`,
        `draws ${renderStats?.drawCalls ?? 0}`,
        ...[...values].map(([k, v]) => `${k} ${typeof v === 'number' ? v.toFixed(2) : v}`),
      ];
      const w = Math.min(ctx.canvas.width / 2, Math.max(96, ...lines.map((s) => Math.ceil(ctx.measureText(s).width) + 6)));
      const x0 = ctx.canvas.width - w - 4; // top-right, clear of the game's top-left HUD; as wide as the longest line
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x0, 4, w, lines.length * 9 + 4);
      ctx.fillStyle = '#9f9';
      lines.forEach((s, i) => ctx.fillText(s, x0 + 3, 6 + i * 9));
      ctx.restore();
      boxes.length = 0; labels.length = 0;
    },
  };
}
