// Speech bubbles for one-liners, anchored to a world position (or a getter, to follow a speaker),
// with a timer, a little rise, a tail, and clamping to the screen. Milestone: M6.

import { panel } from './widgets.js';

/**
 * @param {ReturnType<import('../render/pixelfont.js').createPixelFont>} font
 * @param {{w: number, h: number, max?: number}} view
 */
export function createBubbles(font, { w: VW, h: VH, max = 6 }) {
  const list = [];
  return {
    get count() { return list.length; },
    /** @param {{x: number, y: number} | (() => {x: number, y: number})} anchor world px @param {string} text */
    say(anchor, text, seconds = 1.8, color = '#ffffff') {
      if (list.length >= max) list.shift();
      list.push({ anchor, text, t: seconds, life: seconds, color });
    },
    update(dt) { for (const b of list) b.t -= dt; for (let i = list.length - 1; i >= 0; i--) if (list[i].t <= 0) list.splice(i, 1); },
    draw(ctx, view) {
      for (const b of list) {
        const a = typeof b.anchor === 'function' ? b.anchor() : b.anchor;
        const tw = font.measure(b.text), w = tw + 8, h = font.height + 4;
        const rise = Math.round((1 - b.t / b.life) * 6);
        const ax = Math.round(a.x - view.x), ay = Math.round(a.y - view.y) - rise;
        const x = Math.max(2, Math.min(VW - w - 2, ax - Math.round(w / 2))), y = Math.max(2, Math.min(VH - h - 8, ay - h - 4));
        ctx.save();
        ctx.globalAlpha = Math.min(1, b.t * 4);
        panel(ctx, x, y, w, h, { bg: 'rgba(250,246,236,0.95)', edge: '#8a7a6a', hi: 'rgba(255,255,255,0.4)' });
        ctx.fillStyle = 'rgba(250,246,236,0.95)';
        const tx = Math.max(x + 3, Math.min(x + w - 6, ax - 2));
        ctx.fillRect(tx, y + h, 4, 2); ctx.fillRect(tx + 1, y + h + 2, 2, 2);
        font.draw(ctx, b.text, x + 4, y + 2, b.color === '#ffffff' ? '#2a2236' : b.color);
        ctx.restore();
      }
    },
  };
}
