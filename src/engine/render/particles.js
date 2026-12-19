// Fixed pool of up to 400 particles, no allocation per frame. Emitters are presets (sawdust, leaves,
// debris, sparks, rain) passed as data.
// Milestone: M6. See docs/MILESTONES.md.

/**
 * TODO(M6): implement.
 * @param {number} [capacity]
 * @returns {{emit(preset: object, x: number, y: number, count?: number): void, update(dt: number): void, live(): number, draw: Function, order: number, parallax: number}}
 */
export function createParticles(capacity) {
  void [capacity];
  throw new Error('createParticles: not implemented (M6)');
}
