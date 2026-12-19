// Layer helpers: solid colour or gradient sky, tiled parallax plate (mirror-tiled so seams always
// match), cached static canvas, and the spec's layer order constants.
// Milestone: M6. See docs/MILESTONES.md.

/** Spec draw order (docs/SPEC.md, "Graphics layering"). */
export const LAYER = Object.freeze({
  SKY: 1, DISTANT: 2, MIDGROUND: 3, NEIGHBORHOOD: 4, TREES: 5, TILES: 6, ADDITIONS: 7,
  ENTITIES: 8, PARTICLES: 9, FOREGROUND: 10, LIGHTING: 11, HUD: 12, DEBUG: 13,
});

/**
 * TODO(M6): implement.
 * @param {CanvasImageSource} image
 * @param {{order: number, parallax: number, y: number, mirror?: boolean}} opts
 * @returns {{order: number, parallax: number, draw: Function}}
 */
export function plateLayer(image, opts) {
  void [image, opts];
  throw new Error('plateLayer: not implemented (M6)');
}

/**
 * Vertical gradient sky, cached to a canvas once per stops change. parallax 0 (screen space).
 * @param {[number, string][]} stops [offset 0..1, colour]
 * @param {number} order
 */
export function gradientLayer(stops, order) {
  let cache = null;
  return {
    order, parallax: 0,
    /** @param {CanvasRenderingContext2D} ctx */
    draw(ctx, view, alpha, stats) {
      if (!cache) {
        cache = document.createElement('canvas');
        cache.width = ctx.canvas.width; cache.height = ctx.canvas.height;
        const g = cache.getContext('2d');
        const grad = g.createLinearGradient(0, 0, 0, cache.height);
        for (const [o, c] of stops) grad.addColorStop(o, c);
        g.fillStyle = grad; g.fillRect(0, 0, cache.width, cache.height);
      }
      ctx.drawImage(cache, 0, 0);
      if (stats) stats.drawCalls++;
    },
  };
}
