// The TV antenna on the crow's nest (Level 11, M20; addition spawn {type: 'antenna', x, y}). A gust can swing
// it off the station (knockAntenna, from systems/movie.js): the picture is snow until Luke climbs up and turns it back
// (hold L beside it, antenna.turnTime s). Feel values: tunables.antenna. Debug: debugMovie. Milestone: M20.

/** @param {object} sim @returns {Record<string, Function>} addition spawners */
export function antennaSpawners(sim) {
  sim.antenna = null;
  return { antenna: (sp) => { sim.antenna = { x: sp.x, y: sp.y, off: false, angle: 0 }; } };
}

/** The wind has it: off the station. */
export function knockAntenna(sim) {
  const A = sim.antenna;
  if (!A || A.off) return;
  A.off = true; sim.events.emit('antennaOff', { x: A.x, y: A.y });
}

/** Does the TV get a signal? */
export const signal = (sim) => !!sim.antenna && !sim.antenna.off;

/** Its part of the interaction pass (systems/carrying.js), empty-handed. @returns {boolean} handled */
export function antennaInteract(sim, head, fx, fy, grounded) {
  const A = sim.antenna, p = sim.player, K = sim.T.antenna;
  if (!A?.off || p.carry || !grounded || Math.abs(fx - A.x) > K.reach || Math.abs(fy - A.y) > 6) return false;
  sim.prompts.show('L', 'Turn antenna', head);
  if (sim.input.pressed('interact')) { p.action = { type: 'antenna', t: 0, dur: K.turnTime, target: A }; p.locked = true; p.body.vx = 0; }
  return true;
}

/** The hold finished (systems/carrying.js). */
export function finishAntenna(sim) {
  sim.antenna.off = false; sim.prompts.used('Turn antenna'); sim.events.emit('antennaOn', {});
}

/** Each step: it swings to where it points (drawing). */
export function updateAntenna(sim, dt) {
  const A = sim.antenna;
  if (A) A.angle += ((A.off ? 1 + 0.12 * Math.sin(sim.t * 6) : 0) - A.angle) * Math.min(1, dt * sim.T.antenna.swing);
}
