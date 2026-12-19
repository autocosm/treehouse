// HUD container: named slots, each a draw function with an alpha that eases toward shown (1) or
// hidden (0), so panels fade in only when relevant. Slots draw in the order they were added.
// Milestone: M6.

/**
 * @param {{rate?: number}} [opts] fade speed in alpha per second
 */
export function createHud({ rate = 6 } = {}) {
  const slots = [];
  const byName = new Map();
  return {
    /** @param {string} name @param {(ctx: CanvasRenderingContext2D, alpha: number) => void} draw @param {boolean} [shown] */
    slot(name, draw, shown = true) { const s = { name, draw, want: shown, alpha: shown ? 1 : 0 }; slots.push(s); byName.set(name, s); return s; },
    show(name, on) { const s = byName.get(name); if (s) s.want = !!on; },
    alpha: (name) => byName.get(name)?.alpha ?? 0,
    update(dt) { for (const s of slots) s.alpha = Math.max(0, Math.min(1, s.alpha + (s.want ? 1 : -1) * rate * dt)); },
    draw(ctx) {
      for (const s of slots) {
        if (s.alpha <= 0.01) continue;
        ctx.save(); ctx.globalAlpha = s.alpha; s.draw(ctx, s.alpha); ctx.restore();
      }
    },
  };
}
