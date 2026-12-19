// Ramps as line segments in pixel space (level JSON "ramps"), not tiles: a 15-degree grade climbs
// about 8.6 px per 32 px tile, which doesn't fit the grid. Ramps are opt-in: the game decides when a
// body attaches (holding up at the foot); otherwise the body walks past on level ground. Milestone: M2.

/**
 * @typedef {{x0: number, y0: number, x1: number, y1: number}} Ramp  foot (x0, y0) to top (x1, y1), any direction
 */

/** Height (feet y) of the ramp surface at x, or null when x is outside the ramp. @param {Ramp} r */
export function rampHeightAt(r, x) {
  const lo = Math.min(r.x0, r.x1), hi = Math.max(r.x0, r.x1);
  if (x < lo || x > hi) return null;
  return r.y0 + ((x - r.x0) / (r.x1 - r.x0)) * (r.y1 - r.y0);
}

/** +1 when moving in direction `dir` climbs the ramp, -1 when it descends. @param {Ramp} r @param {number} dir */
export function rampClimbSign(r, dir) {
  return Math.sign(dir) * Math.sign(r.x1 - r.x0) * (r.y1 < r.y0 ? 1 : -1);
}

/**
 * Find a ramp whose foot is near the body's feet (for the opt-in prompt / attach).
 * @param {Ramp[]} ramps @param {number} feetX @param {number} feetY @param {number} reach px
 * @returns {Ramp | null}
 */
export function rampFootNear(ramps, feetX, feetY, reach) {
  for (const r of ramps) if (Math.abs(feetX - r.x0) <= reach && Math.abs(feetY - r.y0) <= reach) return r;
  return null;
}

/**
 * Keep a body's feet on the ramp. Returns false once the body has walked off either end.
 * @param {{x: number, y: number, w: number, h: number, vy: number}} body @param {Ramp} r
 */
export function snapToRamp(body, r) {
  const fx = body.x + body.w / 2;
  const y = rampHeightAt(r, fx);
  if (y === null) return false;
  body.y = y - body.h;
  body.vy = 0;
  return true;
}
