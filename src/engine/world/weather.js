// Weather field: precipitation as a value and a force. A front is a target (how hard it comes down,
// how cold it is, how often lightning flashes) that the sky eases toward; rain and snow are the warm
// and the cold share of it. Out of those come the slow values a game reads: wet (ground wetness), ice
// (wetness that froze) and cover (lying snow). Lightning runs on its own seeded clock, so a seed and
// the same fronts always give the same storm. Game-agnostic: it knows no buildings. Milestone: M17.

import { createRng, hash2 } from '../core/rng.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (v, to, step) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));

/**
 * @typedef {{ease: number, squall: number, wetRate: number, dryRate: number, freezeRate: number, thawRate: number, coverRate: number,
 *   boltEvery: number, sampleEvery: number, samples: number}} WeatherParams
 *   ease: change of intensity and cold per s; squall: share of the intensity that comes and goes; *Rate: per s at full
 *   strength; boltEvery: mean s between flashes at lightning 1; sampleEvery / samples: the history kept for graphs
 */

/** @param {{seed?: number}} [o] */
export function createWeather({ seed = 1 } = {}) {
  const rng = createRng(seed);
  const w = {
    t: 0, intensity: 0, cold: 0, rain: 0, snow: 0, wet: 0, ice: 0, cover: 0, bolt: null, bolts: 0,
    target: { intensity: 0, cold: 0, lightning: 0 },
    /** @type {{rain: number, snow: number, wet: number, ice: number}[]} */
    history: [], sampleT: 0,
    /** Head for a new front; what is left out stays as it was. @param {{intensity?: number, cold?: number, lightning?: number}} front */
    front(front) { Object.assign(w.target, front); },
    /** @param {number} dt @param {WeatherParams} P @returns {{strength: number} | null} a lightning flash this step */
    update(dt, P) {
      w.t += dt;
      w.intensity = ease(w.intensity, w.target.intensity, P.ease * dt);
      w.cold = ease(w.cold, w.target.cold, P.ease * dt);
      const i = Math.floor(w.t * 0.25), f = w.t * 0.25 - i, squall = hash2(i, 3, seed) * (1 - f) + hash2(i + 1, 3, seed) * f;
      const fall = w.intensity * (1 - P.squall * squall);
      w.rain = fall * (1 - w.cold); w.snow = fall * w.cold;
      w.wet = clamp01(w.wet + (w.rain * P.wetRate - (1 - Math.min(1, w.rain * 4)) * P.dryRate) * dt);
      w.ice = clamp01(w.ice + (w.cold > 0.5 ? w.wet * P.freezeRate : -P.thawRate) * dt);
      w.cover = clamp01(w.cover + (w.snow * P.coverRate - w.rain * P.thawRate) * dt);
      w.sampleT += dt;
      if (w.sampleT >= P.sampleEvery) { w.sampleT = 0; w.history.push({ rain: w.rain, snow: w.snow, wet: w.wet, ice: w.ice }); if (w.history.length > P.samples) w.history.shift(); }
      return lightning(dt, P);
    },
    /** Sideways push (px/s²) of what is falling, along the wind: `dir` -1 or 1, `exposure` 0 under a roof .. 1 in the open. */
    force: (dir, exposure, gain) => dir * exposure * gain * (w.rain + w.snow * 0.5),
  };
  function lightning(dt, P) {
    const rate = w.target.lightning * w.rain;
    if (rate <= 0.01) { w.bolt = null; return null; }
    w.bolt ??= P.boltEvery * (0.5 + rng.next());
    w.bolt -= dt * Math.min(1, rate * 1.5);
    if (w.bolt > 0) return null;
    w.bolt = P.boltEvery * (0.5 + rng.next()); w.bolts++;
    return { strength: 0.4 + 0.5 * rng.next() };
  }
  return w;
}
