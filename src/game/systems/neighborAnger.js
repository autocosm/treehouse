// Neighbor anger 0..1: building, hammering and sawing after dark (light below quietBelowLight) add
// to it; it decays slowly (values.js). At appearAt the neighbor pops up over the fence with a
// one-liner and calms a little. Milestone: M4.
// M19 (Level 10): with the neighbor sitting in the yard (entities/neighbor-yard.js) a noise has a place
// and carries only so far (neighbor.earshot px, fading with distance). It counts while they nap and after
// dark; drums and cymbals (`loud`) count at any hour. A lemonade takes the edge off (neighbor.lemonade); once they are Luke's guest at the movies (M20) nothing bothers them.
// At appearAt they get up. sim.noise(amount, {x, loud, what}): x defaults to Luke. Debug: debugNoise.

import { yardAsleep, isGuest } from '../entities/neighbor-yard.js';

const LOG_FOR = 3; // s a noise stays in the debug list

export function createNoise(sim) {
  sim.heard = {}; // what -> {made, got, at}: the latest noises, for the debug view
  return (amount, o = {}) => {
    const n = sim.neighbor?.yard, dark = sim.values.light < sim.T.neighbor.quietBelowLight;
    if (!n) { if (dark) sim.values.anger = Math.min(1, sim.values.anger + amount); return; }
    const got = isGuest(n) ? 0 : o.loud || dark || yardAsleep(sim) ? amount * carries(sim, n, o.x) * (n.lemonade ? sim.T.neighbor.lemonade : 1) : 0, what = o.what ?? 'work';
    const h = sim.heard[what], fresh = h && sim.t - h.at < LOG_FOR;
    sim.heard[what] = { made: (fresh ? h.made : 0) + amount, got: (fresh ? h.got : 0) + got, at: sim.t, x: o.x ?? sim.player.body.x };
    sim.values.anger = Math.min(1, sim.values.anger + got);
  };
}

/** Share of a noise at x that reaches the neighbor. */
function carries(sim, n, x = sim.player.body.x + sim.player.body.w / 2) {
  return Math.max(0, 1 - Math.abs(x - n.x) / sim.T.neighbor.earshot);
}

export const neighborAngerSystem = {
  name: 'neighborAnger',
  update(sim) {
    const v = sim.values, N = sim.T.neighbor;
    if (v.anger < N.appearAt) return;
    v.anger = N.appearAt * 0.5;
    if (sim.neighbor?.yard?.up) return; // already on their feet about it
    sim.events.emit('neighbor:appear', { line: sim.strings.get(sim.neighbor?.yard ? 'neighbor.yard' : sim.power?.gen?.running ? 'neighbor.generator' : 'neighbor.night') }); // Level 4: the generator
  },
};

/** Debug view: how loud each recent noise was, how much of it the neighbor heard, and where it came from. */
export function debugNoise(sim, overlay) {
  const n = sim.neighbor?.yard, N = sim.T.neighbor;
  if (!n) return;
  overlay.section('NEIGHBOR');
  overlay.value('state', `${n.fsm.state}${yardAsleep(sim) ? ', nap hours' : ''}${n.lemonade ? ', had a lemonade' : ''}`);
  overlay.meter('anger', sim.values.anger / N.appearAt, { note: `${sim.values.anger.toFixed(2)}/${N.appearAt}, up ${n.trips}x`, color: sim.values.anger > N.stirAt ? '#ff8a5a' : null });
  for (const [what, h] of Object.entries(sim.heard)) {
    if (sim.t - h.at > LOG_FOR) continue;
    overlay.value(what, `made ${h.made.toFixed(2)}, heard ${h.got.toFixed(2)}`);
    overlay.box(h.x - 10, n.y - 14, 20, 10, h.got > 0 ? '#ff8a5a' : '#777');
  }
  overlay.box(n.x - 16, n.y - 50, 32, 50, n.up ? '#ff5a4a' : '#8fe08a');
}
