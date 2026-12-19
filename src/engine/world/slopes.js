// Slopes as line segments in pixel space (level JSON "ramps"), not tiles: a 15-degree grade climbs
// about 8.6 px per 32 px tile, which doesn't fit the grid. Two kinds:
//  - "stair": opt-in, like stairs in early Castlevania games. Hold up at the foot or down at the top to
//    get on; once on, you stay on it until you walk off an end (or jump). Bodies pass through stairs
//    from the air, so stairs can cross over each other (switchbacks).
//  - "terrain": hills and dips. Always followed when walking, and bodies land on them from the air.
//  - any segment with `walkable: true` and its own heightAt(x) (a rope bridge) behaves like terrain.
// The game decides when a body attaches; this module only does geometry. Milestone: M2 (stairs), M3 (terrain).
// M10: a stair carries a `surface` ("rough": a bare stringer, "tread": finished steps; later "smooth",
// "icy") that the game reads as speed and drain multipliers.

/**
 * @typedef {{x0: number, y0: number, x1: number, y1: number, kind?: 'stair'|'terrain'}} Ramp
 * After normalizeRamp, (x0, y0) is the low end (foot) and (x1, y1) the high end (top).
 */

/** Make (x0, y0) the foot and default the kind to stair. Returns a new object. @param {Ramp} r */
export function normalizeRamp(r) {
  const flip = r.y0 < r.y1;
  return { ...r, kind: r.kind ?? 'stair', x0: flip ? r.x1 : r.x0, y0: flip ? r.y1 : r.y0, x1: flip ? r.x0 : r.x1, y1: flip ? r.y0 : r.y1 };
}

/** A ramp's surface: its own `surface`, else "tread" for stairs and "ground" for terrain. @param {Ramp} r */
export const rampSurface = (r) => r.surface ?? (r.kind === 'terrain' ? 'ground' : 'tread');

/** Height (feet y) of the ramp surface at x, or null when x is outside the ramp. @param {Ramp} r */
export function rampHeightAt(r, x) {
  if (r.heightAt) return r.heightAt(x); // dynamic surfaces (a rope bridge) provide their own
  const lo = Math.min(r.x0, r.x1), hi = Math.max(r.x0, r.x1);
  if (x < lo || x > hi) return null;
  return r.y0 + ((x - r.x0) / (r.x1 - r.x0)) * (r.y1 - r.y0);
}

/** Horizontal direction that climbs the ramp (+1 right, -1 left). @param {Ramp} r */
export const rampUpDir = (r) => Math.sign(r.x1 - r.x0);

/** +1 when moving in direction `dir` climbs the ramp, -1 when it descends. @param {Ramp} r @param {number} dir */
export function rampClimbSign(r, dir) {
  const up = Math.sign(r.x1 - r.x0) * (r.y1 < r.y0 ? 1 : -1);
  return Math.sign(dir) * up;
}

/**
 * Find a ramp of `kind` whose foot or top is near the feet.
 * @param {Ramp[]} ramps @param {number} fx @param {number} fy @param {number} reach px
 * @param {'foot'|'top'} end @param {'stair'|'terrain'} [kind]
 */
export function rampEndNear(ramps, fx, fy, reach, end, kind = 'stair') {
  for (const r of ramps) {
    if (r.kind !== kind) continue;
    const ex = end === 'foot' ? r.x0 : r.x1, ey = end === 'foot' ? r.y0 : r.y1;
    if (Math.abs(fx - ex) <= reach && Math.abs(fy - ey) <= reach) return r;
  }
  return null;
}
/** Back-compat helper: stair foot near. */
export const rampFootNear = (ramps, fx, fy, reach) => rampEndNear(ramps, fx, fy, reach, 'foot', 'stair');

/**
 * Terrain under the feet: a terrain ramp whose surface is within `snap` px of the feet (walking), or
 * that the feet crossed this step (landing from the air: prevFy above, fy at or below the surface).
 * With `stairs`, a stair also catches feet that cross it from above (a bail off a ladder).
 * @param {Ramp[]} ramps @param {number} fx @param {number} fy @param {number} prevFy @param {number} snap @param {boolean} [stairs]
 */
export function terrainUnder(ramps, fx, fy, prevFy, snap, stairs = false) {
  for (const r of ramps) {
    const stair = stairs && r.kind === 'stair';
    if (r.kind !== 'terrain' && !r.walkable && !stair) continue;
    const y = rampHeightAt(r, fx);
    if (y === null) continue;
    if ((!stair && Math.abs(fy - y) <= snap) || (prevFy <= y + 0.5 && fy >= y)) return r;
  }
  return null;
}

/**
 * Keep a body's feet on the ramp. Returns false once the body has walked off either end.
 * @param {{x: number, y: number, w: number, h: number, vy: number}} body @param {Ramp} r
 */
export function snapToRamp(body, r) {
  const y = rampHeightAt(r, body.x + body.w / 2);
  if (y === null) return false;
  body.y = y - body.h;
  body.vy = 0;
  return true;
}
