// Bitmap pixel font from glyph rows ("#" = ink) in a font JSON (assets/fonts/). Glyphs are baked
// into one atlas canvas per colour the first time that colour is drawn, then each character is a
// drawImage. Lowercase falls back to uppercase when a font lacks it; unknown characters draw "?".
// measure() needs no canvas, so layout works in tests. Milestone: M6.

/**
 * @param {{height: number, baseline: number, gap: number, glyphs: Record<string, string[]>}} def
 * @param {{scale?: number}} [opts] whole-number pixel scale
 */
export function createPixelFont(def, { scale = 1 } = {}) {
  const glyphs = new Map();
  let ax = 0;
  for (const [ch, rows] of Object.entries(def.glyphs)) {
    const w = Math.max(1, ...rows.map((r) => r.length));
    glyphs.set(ch, { rows, w, x: ax });
    ax += w + 1;
  }
  const atlasW = ax, rowsH = Math.max(...[...glyphs.values()].map((g) => g.rows.length));
  const atlases = new Map();
  const glyph = (ch) => glyphs.get(ch) ?? glyphs.get(ch.toUpperCase()) ?? glyphs.get('?');
  const space = def.space ?? Math.max(2, Math.round((glyph('n') ?? glyph('N'))?.w * 0.6 || 3));

  function atlas(color) {
    let c = atlases.get(color);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = atlasW; c.height = rowsH;
    const g = c.getContext('2d');
    g.fillStyle = color;
    for (const gl of glyphs.values()) gl.rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') g.fillRect(gl.x + x, y, 1, 1); });
    atlases.set(color, c);
    return c;
  }

  const font = {
    height: def.height * scale,
    /** Width in px of `text`. */
    measure(text) {
      let w = 0;
      for (const ch of String(text)) w += (ch === ' ' ? space : (glyph(ch)?.w ?? 3)) + def.gap;
      return Math.max(0, w - def.gap) * scale;
    },
    /** Draw with the top-left at x, y (whole pixels). align: 'left' | 'center' | 'right'. */
    draw(ctx, text, x, y, color = '#ffffff', align = 'left') {
      const str = String(text);
      if (align !== 'left') x -= align === 'center' ? Math.round(font.measure(str) / 2) : font.measure(str);
      const img = atlas(color);
      let cx = Math.round(x);
      const cy = Math.round(y);
      for (const ch of str) {
        if (ch === ' ') { cx += (space + def.gap) * scale; continue; }
        const g = glyph(ch);
        if (!g) continue;
        ctx.drawImage(img, g.x, 0, g.w, rowsH, cx, cy, g.w * scale, rowsH * scale);
        cx += (g.w + def.gap) * scale;
      }
      return cx - x;
    },
  };
  return font;
}
