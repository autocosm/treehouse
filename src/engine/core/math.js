// Small numeric helpers shared by every engine. Pure functions, no state.

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const clamp01 = (v) => clamp(v, 0, 1);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => (a === b ? 0 : (v - a) / (b - a));
export const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));
export const sign = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);
export const px = Math.round; // snap a draw position to a whole pixel

/**
 * Map a 0..1 value to a named band.
 * @param {number} v
 * @param {{name: string, from: number}[]} bands sorted by `from`, ascending
 * @returns {string}
 */
export function band(v, bands) {
  let name = bands[0].name;
  for (const b of bands) if (v >= b.from) name = b.name;
  return name;
}
