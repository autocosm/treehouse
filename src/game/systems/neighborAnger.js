// Neighbor anger 0..1: building, hammering and sawing after dark (light below quietBelowLight) add
// to it; it decays slowly (values.js). At appearAt the neighbor pops up over the fence with a
// one-liner and calms a little. Milestone: M4.

export function createNoise(sim) {
  return (amount) => { if (sim.values.light < sim.T.neighbor.quietBelowLight) sim.values.anger = Math.min(1, sim.values.anger + amount); };
}

export const neighborAngerSystem = {
  name: 'neighborAnger',
  update(sim) {
    const v = sim.values, N = sim.T.neighbor;
    if (v.anger < N.appearAt) return;
    v.anger = N.appearAt * 0.5;
    sim.events.emit('neighbor:appear', { line: sim.strings.get(sim.power?.gen?.running ? 'neighbor.generator' : 'neighbor.night') }); // Level 3: the generator
  },
};
