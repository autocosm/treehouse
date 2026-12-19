// Screen-space HUD primitives, all whole-pixel: bevelled panel, meter bar, stamina-style ring, key
// glyph, icon + count. Colours come in a style object so the game owns the palette. Milestone: M6.

const DEF = { bg: 'rgba(18,14,22,0.78)', edge: '#3a2e44', hi: 'rgba(255,255,255,0.08)' };

/** Bevelled panel. */
export function panel(ctx, x, y, w, h, style = {}) {
  const s = { ...DEF, ...style };
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  ctx.fillStyle = s.bg; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = s.edge; ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x + w - 1, y, 1, h);
  ctx.fillStyle = s.hi; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y, 1, h);
}

/** Horizontal meter 0..1 with a track. colors: {fill, track, warn?, warnBelow?}. */
export function meter(ctx, x, y, w, h, v, colors = {}) {
  const c = { track: '#2a2236', fill: '#8fe08a', ...colors };
  const t = Math.max(0, Math.min(1, v));
  ctx.fillStyle = c.track; ctx.fillRect(Math.round(x), Math.round(y), w, h);
  ctx.fillStyle = c.warn && t < (c.warnBelow ?? 0.4) ? c.warn : c.fill;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w * t), h);
}

/** Ring (arc) 0..1 around a centre, starting at the top, with a faint full ring behind. */
export function ring(ctx, x, y, r, v, color = '#8fe08a', width = 2) {
  ctx.save();
  ctx.lineWidth = width;
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, v))); ctx.stroke();
  ctx.restore();
}

/** A key cap with its label; returns the width drawn. */
export function keyGlyph(ctx, font, x, y, key, style = {}) {
  const w = Math.max(9, font.measure(key) + 4), h = font.height + 2;
  ctx.fillStyle = style.cap ?? '#e8e0d0'; ctx.fillRect(Math.round(x), Math.round(y), w, h);
  ctx.fillStyle = style.shadow ?? '#8a8090'; ctx.fillRect(Math.round(x), Math.round(y) + h - 1, w, 1);
  font.draw(ctx, key, x + Math.round((w - font.measure(key)) / 2), y + 1, style.ink ?? '#2a2236');
  return w;
}

/** A small square icon colour + "xN" count; returns the width drawn. */
export function iconCount(ctx, font, x, y, color, count, ink = '#e8e0d0') {
  ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y) + 1, 6, 6);
  return 8 + font.draw(ctx, `${count}`, x + 8, y, ink);
}
