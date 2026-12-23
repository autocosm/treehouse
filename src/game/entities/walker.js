// Somebody who walks a set route through the treehouse (Level 12, M21: the inspector, the neighbor on the way to
// their seat). A route is a list of points {x, y, by?, stop?}: from each to the next on foot, up a flight or a slope
// (any two heights), over the rope bridge where one hangs, up a ladder (`by: 'ladder'`), or in the elevator
// (`by: 'lift'`: called, waited for, and shared with Luke's rules about power). Milestone: M21.

import { approach, surfaceY } from '../engine.js';
import { callElevator, elevatorPowered, stopAt } from './elevator.js';

/** @param {{x: number, y: number}[]} route */
export const createWalker = (route) => ({ route, i: 0, x: route[0].x, y: route[0].y, face: 1, mode: 'walk', waiting: false });

/** The point the walker is on its way to, or null at the end. */
export const nextPoint = (w) => w.route[w.i + 1] ?? null;

/**
 * One step along the route. @param {{speed: number, climb: number}} v px/s
 * @returns {object|null} the point just reached
 */
export function stepWalker(sim, w, v, dt) {
  const a = w.route[w.i], b = nextPoint(w);
  if (!b) return null;
  w.waiting = false;
  if (b.by === 'lift') { if (!ride(sim, w, b, v, dt)) return null; } else if (b.by === 'ladder') { w.mode = 'climb'; w.x = b.x; w.y = approach(w.y, b.y, v.climb * dt); if (w.y !== b.y) return null; } else {
    w.mode = 'walk';
    if (b.x !== w.x) w.face = Math.sign(b.x - w.x);
    w.x = approach(w.x, b.x, v.speed * dt);
    w.y = w.x === b.x ? b.y : footing(sim, a, b, w);
    if (w.x !== b.x) return null;
  }
  w.i++;
  return b;
}

/** Feet height on the way from a to b: the slope between them, the hang of the bridge, or whatever lies on a level floor. */
function footing(sim, a, b, w) {
  if (a.y !== b.y) return a.y + ((b.y - a.y) * (w.x - a.x)) / (b.x - a.x);
  const s = sim.bridge?.surface;
  if (s && Math.abs(s.y0 - a.y) < 4 && w.x > s.x0 && w.x < s.x1) return s.heightAt(w.x);
  return surfaceY(sim.level.map, sim.level.ramps, w.x, w.y, 20, 60)?.y ?? a.y;
}

/** The elevator: call it, step in, ride. Without one, or without power, wait at the gate. @returns {boolean} there */
function ride(sim, w, b, v, dt) {
  const e = sim.elevator;
  w.mode = 'lift';
  if (!e?.car) { w.y = approach(w.y, b.y, v.climb * dt); return w.y === b.y; } // no car: up the rails, muttering
  if (w.aboard) {
    w.y = e.y;
    if (e.to != null) return false;
    w.aboard = false;
    if (Math.abs(e.y - b.y) < 1) { w.y = b.y; return true; }
    return false; // the brake let it down, or Luke sent it elsewhere: call it again from here
  }
  w.waiting = true;
  if (e.to != null || !elevatorPowered(sim)) return false;
  const here = stopAt(e, w.y), goal = stopAt(e, b.y);
  if (here < 0) { w.y = approach(w.y, b.y, v.climb * dt); return w.y === b.y; }
  if (e.at !== here) { callElevator(sim, here); return false; }
  callElevator(sim, goal); w.aboard = true; w.waiting = false;
  return false;
}
