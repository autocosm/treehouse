// The county inspector (Level 12, M21): on foot, through the whole treehouse, on the route in the level's
// `inspection` block (entities/walker.js). They walk, stop to look, write, tag or approve, slip once on every landing
// that was left covered in leaves, and end up in the hot tub. What they look at and decide is systems/inspection.js.
// Feel values: tunables.inspector. Milestone: M21.

import { createWalker, stepWalker } from './walker.js';
import { leavesAt } from '../systems/leaves.js';

/** @param {object} sim @param {{x: number, y: number}[]} route */
export function createInspector(sim, route) {
  return { ...createWalker(route), clip: 'stand', clipT: 0, slipT: 0, slipped: new Set(), line: '', lineT: 0 };
}

/** Hold a pose for s seconds (sheet assets/sprites/inspector.json). */
export function pose(w, clip, s = 0) { w.clip = clip; w.clipT = s; }

/** Something to say, over their head. */
export function speak(sim, w, line) { w.line = line; w.lineT = sim.T.inspector.lineTime; }

/** Walk on. @returns {object|null} the route point just reached */
export function walkInspector(sim, w, dt) {
  const I = sim.T.inspector;
  if (w.slipT > 0) {
    w.slipT -= dt;
    if (w.slipT > 0) return null;
  }
  const at = stepWalker(sim, w, I, dt);
  w.clip = w.waiting || w.mode === 'lift' ? 'stand' : 'walk';
  const pile = sim.litter?.find((s) => w.x >= s.x0 && w.x <= s.x1 && Math.abs(s.y - w.y) <= 6);
  if (pile && !w.slipped.has(pile) && leavesAt(sim, w.x, w.y) > I.slipAt) { // whoops
    w.slipped.add(pile); w.slipT = I.slipTime; w.clip = 'stunned';
    speak(sim, w, sim.strings.get('l12.slip')); sim.events.emit('inspectorSlip', { x: w.x, y: w.y });
  }
  return at;
}

/** Run down the timers of a pose and a line. */
export function tickInspector(w, dt) { w.clipT = Math.max(0, w.clipT - dt); w.lineT = Math.max(0, w.lineT - dt); }
