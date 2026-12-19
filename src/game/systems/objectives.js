// Objectives: the main goal is "every required socket filled"; extras are optional sockets. Emits
// levelComplete once. Failure conditions (lost material with no spare, timers) arrive with M4.
// Milestone: M3.

export const objectivesSystem = {
  name: 'objectives',
  update(sim) {
    if (sim.complete) return;
    let required = 0, filled = 0;
    for (const id of sim.world.query('socket')) {
      const s = sim.world.get(id, 'socket');
      if (!s.required) continue;
      required++; if (s.filled) filled++;
    }
    sim.progress = { required, filled };
    if (required > 0 && filled === required) { sim.complete = true; sim.events.emit('levelComplete', { applied: [...sim.applied] }); }
  },
};

/** Objective lines for the HUD: [{text, done, extra}] */
export function objectiveLines(sim) {
  const lines = [];
  const main = sim.level.def.objectives?.main;
  if (main) lines.push({ text: sim.strings.get(main), done: sim.complete, progress: sim.progress });
  for (const id of sim.world.query('socket')) {
    const s = sim.world.get(id, 'socket');
    if (!s.required) lines.push({ text: sim.strings.get(s.id), done: s.filled, extra: true });
  }
  return lines;
}
