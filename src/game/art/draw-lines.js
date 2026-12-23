// Ropes, cables and pulley wheels drawn in place each frame: an ink edge under a coloured line, so
// they read at the same weight as the drawn sprites. Milestone: art pass 2.

const path = (ctx, pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };

/** An inked line through points in screen px. */
export function cord(ctx, pts, w, colour, ink = '#24140e') {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink; ctx.lineWidth = w + 1; path(ctx, pts);
  ctx.strokeStyle = colour; ctx.lineWidth = w; path(ctx, pts);
  ctx.lineWidth = 1;
}

/** Manila rope: an inked line with a lay of darker strands. */
export function rope(ctx, pts, w = 2) {
  cord(ctx, pts, w, '#cfae74');
  ctx.setLineDash([1, 2]); ctx.strokeStyle = '#8d6c3c'; ctx.lineWidth = Math.max(0.5, w - 1); path(ctx, pts);
  ctx.setLineDash([]); ctx.lineWidth = 1;
}

/** A steel sheave in its cheek plate. */
export function wheel(ctx, x, y, r) {
  const disc = (q, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, q, 0, Math.PI * 2); ctx.fill(); };
  disc(r + 0.5, '#1c1a20'); disc(r, '#8a96a4'); disc(r - 1.5, '#5a6470'); disc(r - 3, '#c4ccd6'); disc(1, '#1c1a20');
}

/** A box with an ink edge, a lit top and a shaded foot (small fittings with no sprite). */
export function box(ctx, x, y, w, h, colour) {
  ctx.fillStyle = '#1c1418'; ctx.fillRect(x - 0.5, y - 0.5, w + 1, h + 1);
  ctx.fillStyle = colour; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.fillRect(x, y, w, 1);
  ctx.fillStyle = 'rgba(20,8,16,0.32)'; ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x + w - 0.5, y, 0.5, h);
}
