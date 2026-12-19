// Vertical look (M13): on a tall level the camera leans the way Luke is heading, so the next limb
// or landing is in frame. Up a ladder or a stair, or holding W while standing: look up
// (tunables.camera.lookUp px). Down a ladder or stair, holding S, or falling: look down (lookDown).
// The engine camera eases toward it (camera.lookLerp). Debug: the play scene's camera box shows
// the bias. Milestone: M13.

import { rampClimbSign } from '../engine.js';

/** Vertical camera bias for this step, px (negative looks up). */
export function lookBias(sim) {
  const p = sim.player, C = sim.T.camera, I = sim.input, st = p.fsm.state;
  if (st === 'climb') return p.body.vy < 0 ? -C.lookUp : p.body.vy > 0 ? C.lookDown : 0;
  if (st === 'ramp' && p.ramp?.kind === 'stair' && p.body.vx) return rampClimbSign(p.ramp, p.body.vx) > 0 ? -C.lookUp : C.lookDown;
  if (st === 'fall' && p.body.vy > 0) return C.lookDown;
  if (p.onGround && !p.body.vx) { if (I.held('up')) return -C.lookUp; if (I.held('down')) return C.lookDown; }
  return 0;
}
