// Demo steps for Level 11 (Pizza and a Movie, M20): {pizza: true} bakes one and takes it out of the oven; {movie: socket id}
// waits for the show and keeps it going: whatever is wrong, the worst first, wherever it is; a pizza in hand goes to
// the bench; with nothing wrong he waits by the audience. Milestone: M20.

import { ovenLit, pizzaState } from '../entities/oven.js';
import { troubles } from '../systems/movie.js';

const FIRST = ['breaker', 'cable', 'antenna', 'fuel', 'pizza', 'raccoon']; // no picture comes before no pizza
const centre = (b) => b.x + b.w / 2;

/** @param {object} h autopilot helpers: { goTo, tap, restock, fetch } */
export function movieSteps(h) {
  const press = (bot, sim, keys) => { if (sim.player.action) keys.interact = true; else h.tap(bot, keys, 'interact'); };
  const go = (bot, sim, x, y, keys, dt, tol) => h.goTo(bot, sim, x, y, keys, dt, tol) === 'arrived';
  const letGo = (bot, sim, keys) => { bot.goal = `put down the ${sim.player.carry.kind}`; if (sim.player.onGround) h.tap(bot, keys, 'interact'); return 'moving'; };

  function atOven(bot, sim, keys, dt) {
    bot.goal = pizzaState(sim) === 'baking' ? 'wait for the pizza' : 'take the pizza out';
    if (go(bot, sim, sim.oven.x - 34, sim.oven.y, keys, dt)) h.tap(bot, keys, 'interact');
    return 'moving';
  }
  const fix = {
    breaker(bot, sim, keys, dt) { const b = sim.power.breaker; bot.goal = 'reset the breaker'; if (go(bot, sim, b.x, b.y, keys, dt)) press(bot, sim, keys); },
    cable(bot, sim, keys, dt) {
      const r = sim.power.runs['l11-cable'];
      if (r.fray < sim.T.power.frayAt) { fix.breaker(bot, sim, keys, dt); return; }
      if (sim.player.inv.tape < sim.T.power.tape) { h.restock(bot, sim, keys, dt); return; }
      bot.goal = 'tape the cable'; if (go(bot, sim, r.x, r.y, keys, dt, 14)) h.tap(bot, keys, 'tool');
    },
    antenna(bot, sim, keys, dt) { const a = sim.antenna; bot.goal = 'turn the antenna back'; if (go(bot, sim, a.x, a.y, keys, dt, 10)) press(bot, sim, keys); },
    fuel(bot, sim, keys, dt) {
      const p = sim.player, g = sim.power.gen;
      if (g.fuel < sim.T.power.refuelBelow && p.carry?.kind !== 'gascan') { h.fetch(bot, sim, 'gascan', keys, dt); return; }
      bot.goal = 'fill the generator'; if (go(bot, sim, g.x, g.y, keys, dt)) press(bot, sim, keys);
    },
    pizza: atOven,
    raccoon(bot, sim, keys, dt, q) { const fx = centre(sim.player.body); bot.goal = 'shoo the raccoon'; if (go(bot, sim, q.x + Math.sign(fx - q.x || 1) * 34, sim.bigBench.y, keys, dt, 12)) keys[q.x > fx ? 'right' : 'left'] = true; },
  };
  return {
    pizza(bot, sim, keys, dt) {
      if (sim.player.carry?.kind === 'pizza') return 'done';
      if (!ovenLit(sim)) return 'blocked';
      return sim.player.carry ? letGo(bot, sim, keys) : atOven(bot, sim, keys, dt);
    },
    movie(bot, sim, keys, dt) {
      const M = sim.movie, p = sim.player, B = sim.bigBench;
      if (!M || sim.complete || M.phase === 'done') return 'done';
      const open = troubles(sim).sort((a, b) => FIRST.indexOf(a.kind) - FIRST.indexOf(b.kind))[0], kind = open?.kind;
      if (p.carry?.kind === 'pizza' && M.phase === 'on') { bot.goal = 'pizza to the bench'; if (go(bot, sim, B.x, B.y, keys, dt, 14)) h.tap(bot, keys, 'interact'); return 'moving'; }
      if (p.carry && !(p.carry.kind === 'gascan' && kind === 'fuel')) return letGo(bot, sim, keys);
      if (kind) { fix[kind](bot, sim, keys, dt, open); return 'moving'; }
      if (sim.power.gen && !sim.power.gen.running) { fix.fuel(bot, sim, keys, dt); return 'moving'; }
      if (sim.power.tripped) { fix.breaker(bot, sim, keys, dt); return 'moving'; }
      bot.goal = M.phase === 'on' ? 'watch the movie' : 'wait for 8:30';
      go(bot, sim, B.x - 60, B.y, keys, dt, 16);
      return 'moving';
    },
  };
}
