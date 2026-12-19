// Demo step {ride: {x, floor}} (M11, the board hauls): walk to the board, get on (with whatever
// plank is in hand), ride to x on that floor and step off. Routes use the demo's stair links only
// (no ladders on the board): roll to a flight's foot, turn the nose uphill (a slow pivot), then hold
// W and lean up the flight; on landings brake and pivot for the next flight. Braking starts at the
// v² / 2·brake distance (on a flight too, so a short landing doesn't fly by) and lets go below the pivot speed so a brake never turns into a pivot.
// A stall or a bail ends the step on foot; later steps carry on from there. Milestone: M11.

import { floorOf, planRoute } from './navigate.js';

const centre = (b) => b.x + b.w / 2;
const tapKey = (bot, keys, a) => { keys[a] = !bot.last[a]; };

function nearestBoard(sim, x) {
  let best = null;
  for (const e of sim.world.query('item', 'board')) {
    const b = sim.world.get(e, 'body'), bx = centre(b);
    if (!best || Math.abs(bx - x) < Math.abs(best.x - x)) best = { x: bx, y: b.y + b.h };
  }
  return best;
}

/** Lean toward x and brake in time; true once there and slow. */
function rollTo(sim, x, keys, tol) {
  const p = sim.player, B = sim.T.board, v = p.body.vx, d = x - centre(p.body);
  const slow = Math.abs(v) < B.pivotSpeed;
  if (Math.abs(d) <= tol) {
    if (!slow && Math.sign(v) === p.facing) keys[v > 0 ? 'left' : 'right'] = Math.abs(v) > B.pivotSpeed + 10; // brake, never pivot
    return slow;
  }
  const toward = Math.sign(d) === Math.sign(v), stop = (v * v) / (2 * B.brake);
  if (toward && Math.abs(d) <= stop + tol) { if (Math.abs(v) > B.pivotSpeed + 10 && Math.sign(v) === p.facing) keys[d > 0 ? 'left' : 'right'] = true; return false; }
  keys[d > 0 ? 'right' : 'left'] = true;
  return false;
}

/** @param walk (x, y) => navigate result, to walk to the board @returns {'done'|'moving'|'blocked'} */
export function rideStep(bot, sim, keys, dt, s, walk) {
  const p = sim.player, b = p.body, fx = centre(b), F = bot.def.floors, t = s.ride, D = sim.T.demo;
  const floor = floorOf(F, fx, b.y + b.h);
  if (p.fsm.state !== 'ride') {
    if (s.mounted) { // stepped off, stalled or bailed: done either way
      if (!p.onGround) return 'moving';
      return 'done';
    }
    const board = nearestBoard(sim, fx);
    if (!board) return 'blocked';
    bot.goal = p.carry ? `ride the ${p.carry.kind} on the board` : 'get on the board';
    if (walk(board.x, board.y) === 'arrived') tapKey(bot, keys, 'interact');
    return 'moving';
  }
  s.mounted = true;
  const r = p.riding;
  if (r.surface?.kind === 'stair' && !r.surface.walkable) { // on a flight: keep leaning along it
    const v = b.vx, B = sim.T.board, toStop = s.stopX - fx;
    if (Math.sign(toStop) === Math.sign(v) && Math.abs(toStop) <= (v * v) / (2 * B.brake) + 8 && Math.abs(v) > B.pivotSpeed + 10) {
      keys[v > 0 ? 'left' : 'right'] = true; bot.goal = 'brake for the landing';
      return 'moving';
    }
    keys[s.climb > 0 ? 'right' : 'left'] = true; keys[s.climbKey] = true;
    bot.goal = 'ride the flight';
    return 'moving';
  }
  if (!floor || !p.onGround) return 'moving';
  const nav = { ...bot.nav, links: bot.nav.links.filter((l) => l.kind === 'stair') };
  const route = planRoute(nav, sim, floor, fx, t.floor);
  if (!route) { bot.goal = `no board route to ${t.floor}`; return 'blocked'; }
  if (!route.length) { // the last stretch: roll to x and step off
    bot.goal = `ride to ${t.x}`;
    if (rollTo(sim, t.x, keys, t.tol ?? 24)) tapKey(bot, keys, 'interact');
    return 'moving';
  }
  const l = route[0], dir = Math.sign(l.exit - l.at) || 1, key = l.hold.includes('down') ? 'down' : 'up';
  bot.goal = `ride ${key} the flight at ${l.at}`;
  if (!rollTo(sim, l.at, keys, D.arriveTol + 2)) return 'moving';
  if (p.facing !== dir) { keys[dir > 0 ? 'right' : 'left'] = true; return 'moving'; } // slow: this pivots the nose round
  const next = planRoute(nav, sim, l.to, l.exit, t.floor); // where to stop on the landing at the top
  s.climb = dir; s.climbKey = key; s.stopX = next?.length ? next[0].at : t.x;
  keys[key] = true; keys[dir > 0 ? 'right' : 'left'] = true;
  return 'moving';
}
