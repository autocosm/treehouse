// Demo steps for Level 8's storm (M17): {storm: true} waits for the front and rides it out (resets a
// tripped breaker, patches leaks, restocks nails when low, else stands by in the cabin), {shovel: true}
// clears the roof with the snow shovel. Two reflexes as well: hold a roofing panel flat in a gust, and
// keep still while patching (autopilot.js). Milestone: M17.

import { rampEndNear, FLAG } from '../engine.js';
import { snowLeft, tooDark } from '../systems/cabin.js';

const centre = (b) => b.x + b.w / 2;

/** Hold the panel flat (S) in a gust, unless S would take Luke down a stair or a ladder here. */
export function panelReflex(sim, keys) {
  const p = sim.player, b = p.body, map = sim.level.map;
  if (p.carry?.kind !== 'panel' || p.action || !p.onGround || p.fsm.state !== 'ground' || sim.wind.gust <= sim.T.panel.warnGust) return '';
  const fx = centre(b), fy = b.y + b.h, tx = Math.floor(fx / map.tileSize);
  if (map.flagsAt(tx, Math.floor(fy / map.tileSize)) & FLAG.LADDER || rampEndNear(p.ramps, fx, fy, sim.T.slope.footReach + 4, 'top', 'stair')) return '';
  keys.down = true;
  return 'hold the panel flat';
}

/** @param {object} h autopilot helpers: { goTo, tap, restock, fetch } */
export function stormSteps(h) {
  return {
    storm(bot, sim, keys, dt) {
      const W = sim.weather, p = sim.player, P = sim.power;
      if (!W || W.phase === 'snow' || W.phase === 'after') return 'done';
      if (p.carry) { bot.goal = `put down the ${p.carry.kind}`; if (p.onGround) h.tap(bot, keys, 'interact'); return 'moving'; }
      if (P.tripped) {
        const at = P.breaker ?? P.gen; bot.goal = 'reset the breaker';
        if (h.goTo(bot, sim, at.x, at.y, keys, dt) === 'arrived') h.tap(bot, keys, 'interact');
        return 'moving';
      }
      if (p.inv.nails < sim.T.demo.stormNails) return h.restock(bot, sim, keys, dt);
      const leak = !tooDark(sim) && W.leaks.filter((l) => l.open).sort((a, b) => Math.abs(a.x - centre(p.body)) - Math.abs(b.x - centre(p.body)))[0];
      if (leak) { bot.goal = 'patch the leak'; if (h.goTo(bot, sim, leak.x, leak.y, keys, dt, sim.T.cabin.leakReach / 2) === 'arrived') h.tap(bot, keys, 'tool'); return 'moving'; }
      bot.goal = W.phase === 'before' ? 'wait for the rain' : 'ride out the storm';
      h.goTo(bot, sim, (W.def.roof.x0 + W.def.roof.x1) / 2, W.def.cabin.floor, keys, dt, 12);
      return 'moving';
    },
    shovel(bot, sim, keys, dt) {
      const W = sim.weather, p = sim.player;
      if (!W || snowLeft(W) <= 0) return 'done';
      if (p.carry?.kind !== 'shovel') return h.fetch(bot, sim, 'shovel', keys, dt);
      const d = W.drifts.find((q) => q.amount > 0);
      bot.goal = 'shovel the roof';
      if (h.goTo(bot, sim, (d.x0 + d.x1) / 2, W.def.roof.y, keys, dt, 14) === 'arrived' && (p.swingT ?? 0) <= 0) h.tap(bot, keys, 'tool');
      return 'moving';
    },
  };
}
