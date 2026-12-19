// Darkness overlay at half resolution (320x180): ambient fill, each light erases a radial cut-out,
// scaled up with smoothing on and drawn with multiply. flash() for lightning. Max 24 lights.
// Milestone: M6. See docs/MILESTONES.md.

/**
 * TODO(M6): implement.
 * @param {{width: number, height: number, maxLights?: number}} opts
 * @returns {{order: number, parallax: number, ambient: number, color: string, addLight(x:number, y:number, r:number, intensity?:number): void, flash(strength:number): void, draw: Function}}
 */
export function createLighting(opts) {
  void [opts];
  throw new Error('createLighting: not implemented (M6)');
}
