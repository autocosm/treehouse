// Bitmap pixel font: glyph rows from a font JSON (assets/fonts/), baked into a per-colour atlas once,
// then drawn with drawImage. Measures text for layout.
// Milestone: M6. See docs/MILESTONES.md.

/**
 * TODO(M6): implement.
 * @param {{height: number, baseline: number, gap: number, glyphs: Record<string, string[]>}} def
 * @returns {{draw(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string): void, measure(text: string): number, height: number}}
 */
export function createPixelFont(def) {
  void [def];
  throw new Error('createPixelFont: not implemented (M6)');
}
