// Rides: things that move along a path instead of walking it. A line is a straight run between two
// anchors that can sag in the middle (a rope); a rider slides along it under gravity, against
// rolling friction and air drag, up to a top speed. surfaceY finds the ground a wheeled thing rolls
// on (tile tops and terrain ramps), so a towed body can follow hills without a physics body of its
// own. Game-agnostic: no game names here. Milestone: M16.

import { FLAG } from './tilemap.js';
import { rampHeightAt } from './slopes.js';

/**
 * A rope or rail between two anchors. sag: px the middle hangs below the straight line.
 * @param {{x0: number, y0: number, x1: number, y1: number, sag?: number}} o
 */
export function createLine({ x0, y0, x1, y1, sag = 0 }) {
  return { x0, y0, x1, y1, sag, len: Math.hypot(x1 - x0, y1 - y0) };
}

const tAt = (line, x) => (x - line.x0) / ((line.x1 - line.x0) || 1);

/** Height of the line at x (a parabola through both anchors, sag deep in the middle); null outside it. */
export function lineY(line, x) {
  const t = tAt(line, x);
  if (t < 0 || t > 1) return null;
  return line.y0 + (line.y1 - line.y0) * t + line.sag * 4 * t * (1 - t);
}

/** dy/dx of the line at x (positive = going down as x grows). */
export function lineSlope(line, x) {
  const t = Math.max(0, Math.min(1, tAt(line, x))), dx = (line.x1 - line.x0) || 1;
  return (line.y1 - line.y0) / dx + (line.sag * 4 * (1 - 2 * t)) / dx;
}

/**
 * Slide a rider one step. rider.v is px/s along x (signed). Gravity pulls downhill (scaled by gain),
 * friction and drag slow it, maxSpeed caps it.
 * @param {{x: number, v: number}} rider
 * @param {ReturnType<typeof createLine>} line
 * @param {{gravity: number, gain?: number, friction?: number, drag?: number, maxSpeed?: number}} P
 * @returns {'start'|'end'|null} the end reached this step, if any (the rider is clamped to it)
 */
export function stepAlong(rider, line, P, dt) {
  const k = lineSlope(line, rider.x), cos = 1 / Math.sqrt(1 + k * k), sin = k * cos;
  let a = P.gravity * (P.gain ?? 1) * sin; // along +x: down the slope when k > 0
  const v = rider.v;
  if (v) a -= Math.sign(v) * ((P.friction ?? 0) + (P.drag ?? 0) * v * v);
  rider.v = v + a * dt;
  if (v && Math.sign(rider.v) !== Math.sign(v) && Math.abs(a) <= (P.friction ?? 0)) rider.v = 0; // friction stops, never reverses
  const max = P.maxSpeed ?? Infinity;
  rider.v = Math.max(-max, Math.min(max, rider.v));
  rider.x += rider.v * cos * dt;
  const lo = Math.min(line.x0, line.x1), hi = Math.max(line.x0, line.x1);
  if (rider.x <= lo || rider.x >= hi) {
    rider.x = Math.max(lo, Math.min(hi, rider.x));
    return Math.abs(rider.x - line.x0) < Math.abs(rider.x - line.x1) ? 'start' : 'end';
  }
  return null;
}

/**
 * The ground under x for something on wheels, searching from `fromY - up` down to `fromY + down`:
 * terrain ramps first, then solid or one-way tile tops.
 * @param {{tileSize: number, flagsAt: Function}} map @param {object[]} ramps
 * @returns {{y: number, ramp: object|null} | null}
 */
export function surfaceY(map, ramps, x, fromY, up = 20, down = 64) {
  let best = null;
  for (const r of ramps) {
    if (r.kind !== 'terrain') continue;
    const y = rampHeightAt(r, x);
    if (y != null && y >= fromY - up && y <= fromY + down && (!best || y < best.y)) best = { y, ramp: r };
  }
  const T = map.tileSize;
  for (let ty = Math.floor((fromY - up) / T); ty * T <= fromY + down; ty++) {
    const top = ty * T;
    if (top < fromY - up) continue;
    const f = map.flagsAt(Math.floor(x / T), ty);
    if ((f & FLAG.SOLID || f & FLAG.ONEWAY) && !(map.flagsAt(Math.floor(x / T), ty - 1) & FLAG.SOLID)) {
      if (!best || top < best.y) best = { y: top, ramp: null };
      break;
    }
  }
  return best;
}
