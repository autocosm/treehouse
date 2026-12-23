// Demo steps for Level 12 (Final Inspection, M21): {rake: socket id} rakes every landing, {hook: kind} sends something
// along in the hoist with the next load, {water: socket id} turns the hot tub's water on, {refuel: true} tops up the
// generator, {inspection: true} waits for the inspector and keeps ahead of them: whatever they would tag, the worst
// first, until the permit is signed. Milestone: M21.

import { leafPiles } from '../systems/leaves.js';
import { openFaults } from '../systems/inspection.js';
import { tubFull } from '../entities/hottub.js';

const FIRST = ['power', 'cable', 'weak', 'load'];
const BY_TUB = 74, BY_BREAKER = 60; // px, where he waits
const centre = (b) => b.x + b.w / 2;

/** @param {object} h autopilot helpers: { goTo, tap, restock, fetch } */
export function inspectionSteps(h) {
  const go = (bot, sim, x, y, keys, dt, tol) => h.goTo(bot, sim, x, y, keys, dt, tol) === 'arrived';
  const press = (bot, sim, keys) => { if (sim.player.action) keys.interact = true; else h.tap(bot, keys, 'interact'); };
  const letGo = (bot, sim, keys) => { bot.goal = `put down the ${sim.player.carry.kind}`; if (sim.player.onGround) h.tap(bot, keys, 'interact'); return 'moving'; };

  function refuel(bot, sim, keys, dt) {
    const g = sim.power.gen;
    if (g.fuel < sim.T.power.refuelBelow && sim.player.carry?.kind !== 'gascan') return h.fetch(bot, sim, 'gascan', keys, dt);
    bot.goal = 'fill the generator';
    if (go(bot, sim, g.x, g.y, keys, dt)) press(bot, sim, keys);
    return 'moving';
  }

  function put(bot, sim, keys, dt, f) {
    const p = sim.player, T = sim.T;
    if (f.kind === 'power' && f.id === 'generator') return refuel(bot, sim, keys, dt);
    if (p.carry) return letGo(bot, sim, keys);
    if (f.kind === 'power') { bot.goal = 'reset the breaker'; if (go(bot, sim, f.x, f.y, keys, dt)) press(bot, sim, keys); return 'moving'; }
    if (f.kind === 'cable' ? p.inv.tape < T.power.tape : p.inv.nails < T.repair.nails) return h.restock(bot, sim, keys, dt);
    bot.goal = f.kind === 'cable' ? 'tape the cable' : `fix the ${f.id}`;
    if (go(bot, sim, f.x, f.y, keys, dt, T.repair.reach / 2)) h.tap(bot, keys, 'tool');
    return 'moving';
  }

  return {
    rake(bot, sim, keys, dt) {
      const p = sim.player, fx = centre(p.body), R = sim.T.rake, left = leafPiles(sim);
      if (!left.length) return p.carry?.kind === 'rake' ? letGo(bot, sim, keys) : 'done';
      if (p.carry?.kind !== 'rake') return h.fetch(bot, sim, 'rake', keys, dt);
      const s = left.reduce((a, b) => (Math.abs(b.y - p.body.y - p.body.h) < Math.abs(a.y - p.body.y - p.body.h) ? b : a));
      bot.goal = 'rake the leaves';
      const pad = Math.min(R.reach / 4, (s.x1 - s.x0) / 2); // well onto the leaves, or a stroke the wrong way misses them
      if (go(bot, sim, Math.max(s.x0 + pad, Math.min(s.x1 - pad, fx)), s.y, keys, dt, pad / 2) && (p.swingT ?? 0) <= 0) h.tap(bot, keys, 'tool');
      return 'moving';
    },
    hook(bot, sim, keys, dt, s) {
      const p = sim.player, w = sim.winch;
      if (!w || w.stack.some((it) => it.kind === s.hook)) return 'done';
      if (p.carry?.kind !== s.hook) return h.fetch(bot, sim, s.hook, keys, dt);
      bot.goal = `hook on the ${s.hook}`;
      if (go(bot, sim, w.x, w.ground, keys, dt)) h.tap(bot, keys, 'interact');
      return 'moving';
    },
    water(bot, sim, keys, dt) {
      const t = sim.tub;
      if (!t) return 'blocked';
      if (t.on || tubFull(sim)) return 'done';
      if (sim.player.carry) return letGo(bot, sim, keys);
      bot.goal = 'fill the hot tub';
      if (go(bot, sim, t.x, t.y, keys, dt, 20)) h.tap(bot, keys, 'interact');
      return 'moving';
    },
    refuel(bot, sim, keys, dt) {
      if (sim.power.gen.running && sim.power.gen.fuel >= sim.T.power.refuelBelow) return 'done';
      return refuel(bot, sim, keys, dt);
    },
    inspection(bot, sim, keys, dt) {
      const V = sim.inspection, p = sim.player;
      if (!V || V.phase === 'signed') return 'done';
      const bad = openFaults(sim).filter((f) => FIRST.includes(f.kind)).sort((a, b) => FIRST.indexOf(a.kind) - FIRST.indexOf(b.kind) || Math.abs(a.x - centre(p.body)) - Math.abs(b.x - centre(p.body)));
      if (bad.length) return put(bot, sim, keys, dt, bad[0]);
      if (p.carry) return letGo(bot, sim, keys);
      if (p.inv.nails < sim.T.demo.stormNails || p.inv.tape < sim.T.power.tape) return h.restock(bot, sim, keys, dt);
      bot.goal = V.who ? 'stay ahead of the inspector' : 'wait for 1 PM';
      const B = sim.power.breaker, up = V.sprung.size === V.def.problems.length && sim.tub; // in the middle of it all, by the breaker; then up to the tub to see it signed
      if (up) go(bot, sim, up.x + BY_TUB, up.y, keys, dt, 8);
      else if (B) go(bot, sim, B.x - BY_BREAKER, B.y, keys, dt, 16);
      return 'moving';
    },
  };
}
