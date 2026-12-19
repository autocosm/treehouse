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
 * TODO(M6): implement.
 * @param {[number, string][]} stops
 * @param {number} order
 * @returns {{order: number, parallax: number, draw: Function}}
 */
export function gradientLayer(stops, order) {
  void [stops, order];
  throw new Error('gradientLayer: not implemented (M6)');
}
