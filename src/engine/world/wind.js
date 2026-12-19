// Wind field: base force plus gusts from a seeded noise curve, scripted gust events, exposure
// (shelter tiles block it, height and bridges raise it). Output is a force vector and a 0..1 value.
// Milestone: M5. See docs/MILESTONES.md.

/**
 * TODO(M5): implement.
 * @param {{seed:number, baseForce:number, gustMax:number}} opts
 * @returns {{value: number, forceAt(x:number, y:number, exposure:number): {fx:number, fy:number}, gust(strength:number, duration:number): void, update(dt:number): void}}
 */
export function createWind(opts) {
  void [opts];
  throw new Error('createWind: not implemented (M5)');
}
