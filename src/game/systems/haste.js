// Haste 0..1: rises while running, faster while running with a load; decays otherwise. Above
// `stumbleAt`, running with a load can stumble: the item drops where it falls (seeded rng, so the
// same inputs give the same stumbles). Rushed builds use haste too (see carrying.js). Milestone: M3.

import { isRunning } from './stamina.js';
import { dropCarried } from './carrying.js';

export const hasteSystem = {
  name: 'haste',
  update(sim, dt) {
    const { player: p, T, input: I } = sim;
    const H = T.haste;
    const running = isRunning(p, I) && Math.abs(p.body.vx) > 10;
    if (running) p.haste += (p.carry ? H.carryGain : H.sprintGain) * dt;
    else p.haste -= H.decay * dt;
    p.haste = Math.max(0, Math.min(1, p.haste));
    if (p.carry && running && p.haste > H.stumbleAt && sim.rng.next() < H.stumbleRate * (p.haste - H.stumbleAt) * dt) {
      dropCarried(sim, p.facing * T.carry.dropToss * 2);
      sim.say(p, 'Whoa!');
      sim.events.emit('stumble', {});
    }
  },
};
