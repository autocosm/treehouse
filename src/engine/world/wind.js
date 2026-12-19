// Wind field: a 0..1 value from a base level, a seeded value-noise curve and scripted gusts, plus
// a horizontal force for a given exposure (0 = sheltered, 1 = open ground, more on bridges and
// high up). Deterministic: the curve is a function of time and seed. Milestone: M5.

import { hash2 } from '../core/rng.js';

const smooth = (t) => t * t * (3 - 2 * t);
function noise1(t, seed) {
  const i = Math.floor(t), f = t - i;
  return hash2(i, 0, seed) + (hash2(i + 1, 0, seed) - hash2(i, 0, seed)) * smooth(f);
}

/**
 * @param {{seed: number, base: number, gusts?: {at: number, strength: number, duration: number}[], dir?: number}} o
 */
export function createWind({ seed = 1, base = 0, gusts = [], dir = 1 } = {}) {
  const w = {
    t: 0, value: base, gust: 0, dir, base, scripted: gusts.map((g) => ({ ...g })),
    /** @param {number} dt @param {{gustMax: number}} [p] */
    update(dt) {
      w.t += dt;
      const n = noise1(w.t * 0.35, seed) * 0.6 + noise1(w.t * 1.3, seed + 7) * 0.4;   // 0..1
      let gust = Math.max(0, n - 0.55) / 0.45;                                          // natural gusts
      for (const g of w.scripted) if (w.t >= g.at && w.t < g.at + g.duration) gust = Math.max(gust, g.strength * Math.sin(Math.PI * (w.t - g.at) / g.duration));
      w.gust = Math.min(1, gust);
      w.value = Math.min(1, w.base * (0.7 + 0.6 * n) + w.gust * (1 - w.base * 0.5));
    },
    /** Horizontal acceleration (px/s²) for an exposure, using base / gust forces. */
    force(exposure, baseForce, gustMax) { return w.dir * exposure * (baseForce * w.value + gustMax * w.gust); },
  };
  return w;
}
