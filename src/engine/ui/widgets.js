// Screen-space drawing primitives for HUD: bevelled panel, meter bar, ring, icon + count, key glyph.
// Milestone: M6. See docs/MILESTONES.md.

/**
 * TODO(M6): implement.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {object} [style]
 */
export function panel(ctx, x, y, w, h, style) {
  void [ctx, x, y, w, h, style];
  // not implemented (M6)
}

/**
 * TODO(M6): implement.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {number} v
 * @param {object} colors
 */
export function meter(ctx, x, y, w, h, v, colors) {
  void [ctx, x, y, w, h, v, colors];
  // not implemented (M6)
}

/**
 * TODO(M6): implement.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} r
 * @param {number} v
 * @param {string} color
 */
export function ring(ctx, x, y, r, v, color) {
  void [ctx, x, y, r, v, color];
  // not implemented (M6)
}

/**
 * TODO(M6): implement.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} font
 * @param {number} x
 * @param {number} y
 * @param {string} label
 * @returns {number}
 */
export function keyGlyph(ctx, font, x, y, label) {
  void [ctx, font, x, y, label];
  throw new Error('keyGlyph: not implemented (M6)');
}
