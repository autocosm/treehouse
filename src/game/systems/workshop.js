// The workshop under the second oak's platform (Level 10, M19). The bench (addition spawn {type:
// 'boltBench', x, y, w}) turns a spare beam into a lag bolt, one a day (workshop.perDay): the first one is
// the level's own socket (spawn {type: 'madeBolt', id}), later ones are made at the bench with a beam in
// hand (hold L; never one the build still needs, objectives.js spareOf). It saws, so it is loud. The loft's
// light ({type: 'loftLight'}) is one more device on the power. The one-wheel's dock is an outlet that runs
// off the generator (spawn shedOutlet with `dock`). Feel values: tunables.workshop. Debug: debugWorkshop.
// Milestone: M19.

import { findBolt } from './bolts.js';
import { spareOf } from './objectives.js';

const VERB = 'Make lag bolt';

/** Addition spawners for the workshop. */
export const workshopSpawners = (sim) => ({
  boltBench: (sp, add) => { sim.bench = { x: sp.x, y: sp.y, w: sp.w, by: add.id, day: 0, made: 0 }; },
  madeBolt: (sp) => { if (!sim.inherited) return; if (sim.bench) usedToday(sim); findBolt(sim, sp.id); }, // built now, not carried over from an earlier level
  loftLight: (sp) => { sim.power.devices.push({ kind: 'loftLight', x: sp.x, y: sp.y, wire: sp.wire ?? null }); },
});

function usedToday(sim) { const B = sim.bench; if (B.day !== sim.day) { B.day = sim.day; B.made = 0; } B.made++; }
const leftToday = (sim) => sim.T.workshop.perDay - (sim.bench.day === sim.day ? sim.bench.made : 0);

/** The bench's part of the interaction pass (systems/carrying.js), with a beam in hand. @returns {boolean} handled */
export function benchInteract(sim, head, fx, fy, grounded) {
  const B = sim.bench, p = sim.player;
  if (!B || p.carry?.kind !== 'beam' || !grounded || Math.abs(fx - B.x) > B.w / 2 || Math.abs(fy - B.y) > 6) return false;
  if (leftToday(sim) <= 0) { sim.prompts.show('L', 'One bolt a day', head, true); return false; } // falls through to Drop
  if (spareOf(sim, 'beam') < 1) { sim.prompts.show('L', 'Needed for the build', head, true); return false; }
  sim.prompts.show('L', VERB, head);
  if (sim.input.pressed('interact')) { p.action = { type: 'bolt', t: 0, dur: sim.T.workshop.boltTime, target: B }; p.locked = true; p.body.vx = 0; }
  return true;
}

/** The hold at the bench finished (systems/carrying.js). */
export function finishBenchBolt(sim) {
  sim.player.carry = null;
  usedToday(sim);
  findBolt(sim, `made-${sim.level.def.id}-${sim.day}-${sim.bench.made}`);
  sim.prompts.used(VERB);
}

/** Debug view: the bench and how many bolts it has in it today. */
export function debugWorkshop(sim, overlay) {
  const B = sim.bench;
  if (!B) return;
  overlay.section('WORKSHOP');
  overlay.value('bolts today', `${sim.T.workshop.perDay - leftToday(sim)}/${sim.T.workshop.perDay}`);
  overlay.value('spare beams', spareOf(sim, 'beam'));
  overlay.box(B.x - B.w / 2, B.y - 40, B.w, 40, leftToday(sim) > 0 ? '#8fe08a' : '#777');
}
