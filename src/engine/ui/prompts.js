// Context prompts: a key glyph plus one verb next to an anchor (usually the player). Each verb fades
// after `fadeAfter` uses and hides after `hideAfter`, so the screen stays clean once you know it.
// The game calls show() each step it wants the prompt, and used() when the action happens.
// Uses the canvas system font until the pixel font lands (M6). Milestone: M3.

/** @param {{fadeAfter: number, hideAfter: number}} opts read each frame, so tunables apply live */
export function createPrompts(opts) {
  const uses = new Map();
  let current = null;
  return {
    /** @param {string} glyph key label, e.g. "L" @param {string} verb @param {{x: number, y: number}} at world px */
    show(glyph, verb, at, blocked = false) { current = { glyph, verb, at, blocked }; },
    clear() { current = null; },
    used(verb) { uses.set(verb, (uses.get(verb) ?? 0) + 1); },
    get current() { return current; },
    /** @param {CanvasRenderingContext2D} ctx @param {{x: number, y: number}} view */
    draw(ctx, view) {
      const c = current;
      current = null;
      if (!c) return;
      const n = uses.get(c.verb) ?? 0;
      if (n >= opts.hideAfter && !c.blocked) return;
      const alpha = n >= opts.fadeAfter && !c.blocked ? 0.45 : 1;
      const x = Math.round(c.at.x - view.x), y = Math.round(c.at.y - view.y);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '8px monospace'; ctx.textBaseline = 'middle';
      const w = Math.ceil(ctx.measureText(c.verb).width);
      const total = 12 + 3 + w;
      const x0 = x - Math.round(total / 2);
      ctx.fillStyle = '#e8e0d0'; ctx.fillRect(x0, y - 6, 11, 11);
      ctx.fillStyle = '#2a2236'; ctx.fillText(c.glyph, x0 + 3, y);
      ctx.fillStyle = 'rgba(18,14,22,0.7)'; ctx.fillRect(x0 + 13, y - 6, w + 4, 11);
      ctx.fillStyle = c.blocked ? '#ffb45a' : '#ffffff'; ctx.fillText(c.verb, x0 + 15, y);
      ctx.restore();
    },
  };
}
