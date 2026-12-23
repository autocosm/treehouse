// The demo's hoists (the crate pulley, the block and tackle, the winch, the chain hoist): getting a load
// out of one (hoistFetch) and sending what's in hand up in one when that's the only way, or the shorter
// one (deliver). M19: split out of autopilot.js; a chain hoist can also be unloaded at the floors it stops
// at, so both pick the landing nearest to where the load goes. Milestone: demo, M14, M15, M19.

import { planRoute, floorOf, floorAt } from './navigate.js';
import { hoists, landings, winchPowered } from '../entities/pulley.js';
import { fits } from '../systems/loads.js';

const centre = (b) => b.x + b.w / 2;
const BESIDE = 0.8; // of the hoist's reach

/** Where to stand for hoist c at height y: right at it, or (M21) beside it when the deck stops short of its line. @returns {{x: number, floor: string|null}} */
function standAt(bot, sim, c, y) {
  const off = sim.T.pulley.reach * BESIDE;
  for (const x of [c.x, c.x - off, c.x + off]) { const floor = floorAt(bot.def.floors, x, y); if (floor) return { x, floor }; }
  return { x: c.x, floor: null };
}

/** The landing of hoist c with the shortest way on to (x, y): {top, cost}. */
function landingFor(bot, sim, c, x, y) {
  const F = bot.def.floors, to = floorAt(F, x, y);
  let best = { top: c.top, cost: Infinity };
  for (const top of landings(c)) {
    const { x: at, floor: from } = standAt(bot, sim, c, top), after = from && planRoute(bot.nav, sim, from, at, to), cost = after ? after.cost + Math.abs(x - at) : Infinity;
    if (cost < best.cost) best = { top, cost };
  }
  return best;
}

/** Does a `kind` lie at the foot of a loaded hoist? There L is the hoist's, so what is in it goes up first. */
function fellBeside(sim, c, kind) {
  return [...sim.world.query('item', 'body')].some((e) => {
    const b = sim.world.get(e, 'body');
    return sim.world.get(e, 'item').kind === kind && Math.abs(centre(b) - c.x) <= sim.T.pulley.reach && Math.abs(b.y + b.h - c.ground) <= 40;
  });
}

/** @param {object} h autopilot helpers: { goTo, tap, pressHold, targetOf } */
export function hoistHelpers(h) {
  /** Work toward taking a `kind` out of a hoist. @returns {'moving'|null} null: none has one, or it should be filled up first */
  function hoistFetch(bot, sim, kind, keys, dt, want) {
    const p = sim.player, F = bot.def.floors, fx = centre(p.body), c = hoists(sim).find((q) => q.load?.kind === kind);
    if (!c || (c.y >= c.ground - 0.5 && c.stack.filter((it) => it.kind === kind).length < want && fits(sim.T, c.stack, c.capacity, kind) && !fellBeside(sim, c, kind))) return null;
    const goal = h.targetOf(bot, sim), top = c.stops?.length && goal ? landingFor(bot, sim, c, goal.x, goal.y).top : c.top;
    if (c.winch && c.y > c.top + 0.5 && !winchPowered(sim) && sim.power?.tripped) { // M15: the winch needs the power back
      const at = sim.power.breaker ?? sim.power.gen; bot.goal = 'reset the breaker for the winch';
      if (h.goTo(bot, sim, at.x, at.y, keys, dt) === 'arrived') h.tap(bot, keys, 'interact');
      return 'moving';
    }
    if (c.winch && c.y > c.top + 0.5 && floorOf(F, fx, p.body.y + p.body.h) === floorAt(F, c.x, c.ground)) { // M15: haul from the motor end
      bot.goal = `winch the ${kind} up`;
      if (h.goTo(bot, sim, c.x, c.ground, keys, dt) === 'arrived') h.pressHold(bot, keys, 'interact', c.hoisting);
      return 'moving';
    }
    if (goal && c.y >= c.ground - 0.5 && floorAt(F, goal.x, goal.y) === floorAt(F, c.x, c.ground)) { // it went in by mistake: out again down here (S + L)
      bot.goal = `take the ${kind} back out`;
      if (h.goTo(bot, sim, c.x, c.ground, keys, dt) === 'arrived') { keys.down = true; if (bot.last.down) h.tap(bot, keys, 'interact'); }
      return 'moving';
    }
    bot.goal = Math.abs(c.y - top) <= 0.5 ? `take the ${kind} out of the crate` : `hoist the ${kind}`; // from the landing: haul, then take it out
    if (h.goTo(bot, sim, standAt(bot, sim, c, top).x, top, keys, dt) === 'arrived') h.pressHold(bot, keys, 'interact', c.hoisting);
    return 'moving';
  }

  /** Carry what's in hand to (x, y): walk it there, or send it up in a hoist when that's the
   *  only way (too heavy for every ladder) or the shorter one. */
  function deliver(bot, sim, x, y, keys, dt) {
    const p = sim.player, b = p.body, F = bot.def.floors, fx = centre(b);
    const from = floorOf(F, fx, b.y + b.h), to = floorAt(F, x, y);
    let c = null, crate = Infinity;
    for (const q of from && p.carry && !bot.nav.link ? hoists(sim) : []) { // the cheapest empty hoist from this floor
      if ((q.load && !(q.y >= q.ground - 0.5 && fits(sim.T, q.stack, q.capacity, p.carry.kind))) || from !== floorAt(F, q.x, q.ground)) continue;
      const cost = Math.abs(fx - q.x) + (bot.def.hoistCost ?? sim.T.demo.pulleyCost) + landingFor(bot, sim, q, x, y).cost;
      if (cost < crate) { c = q; crate = cost; }
      if (cost < Infinity && q.stack.some((it) => it.kind === p.carry.kind)) { c = q; crate = -Infinity; break; } // batching: it goes with the rest
    }
    if (c) {
      const walk = planRoute(bot.nav, sim, from, fx, to);
      if (!walk || crate < walk.cost + Math.abs(x - (walk.at(-1)?.exit ?? fx))) {
        bot.goal = `load the ${p.carry.kind} ${c.tackle || c.winch ? 'on the hook' : 'in the crate'}`;
        if (h.goTo(bot, sim, c.x, c.ground, keys, dt) === 'arrived') h.tap(bot, keys, 'interact');
        return 'moving';
      }
    }
    return h.goTo(bot, sim, x, y, keys, dt);
  }
  return { hoistFetch, deliver };
}
