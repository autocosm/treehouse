// Demo pieces for Level 9 (Full House, M18): the elevator and the fire pole as route links (kinds "lift"
// and "pole" in navigate.js), and the step {mend: addition id}, which fixes that piece's worn boards.
// Milestone: M18.

import { elevatorPowered, elevatorLoad } from '../entities/elevator.js';
import { weakSpots } from '../systems/structure.js';

/** Can Luke take this lift or pole link now? */
export function fullhouseOpen(link, sim) {
  const p = sim.player, e = sim.elevator;
  if (link.kind === 'pole') return !!sim.pole && (p.carry?.weight ?? 0) <= sim.T.carry.ladderMaxWeight;
  return elevatorPowered(sim) && (p.fsm.state === 'lift' || elevatorLoad(sim, e) <= sim.T.elevator.capacity);
}

/**
 * Keys while taking a lift link: tap L (with S held for down) to call it and to ride it, nothing on the way.
 * @returns {boolean} false when it can't be taken any more (no power): plan another way
 */
export function liftKeys(link, sim, t, keys) {
  if (sim.player.fsm.state === 'lift') return true;
  if (!elevatorPowered(sim)) return false;
  if (sim.elevator.to != null || sim.player.fsm.state !== 'ground') return true; // on its way, or just stepping out
  for (const k of link.hold) if (k !== 'interact') keys[k] = true;
  keys.interact = Math.floor(t * 8) % 2 === 1;
  return true;
}

/** @param {object} h autopilot helpers: { goTo, tap, restock } */
export function fullhouseSteps(h) {
  return {
    mend(bot, sim, keys, dt, s) {
      const p = sim.player, spot = weakSpots(sim).find((w) => w.id === s.mend);
      if (!spot) return 'done';
      if (p.carry) { bot.goal = `put down the ${p.carry.kind}`; if (p.onGround) h.tap(bot, keys, 'interact'); return 'moving'; }
      if (p.inv.nails < sim.T.repair.nails) return h.restock(bot, sim, keys, dt);
      bot.goal = `fix the boards of ${s.mend}`;
      if (h.goTo(bot, sim, spot.x, spot.y, keys, dt, sim.T.repair.reach / 2) === 'arrived') h.tap(bot, keys, 'tool');
      return 'moving';
    },
  };
}
