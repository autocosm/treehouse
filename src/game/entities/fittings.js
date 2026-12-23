// Small fittings a build leaves in view (Level 12, M21): the X brace between two posts (w px apart, h px high), the ground rod, the house
// number and the permit on the stair tree. Addition spawns {type: 'crossBrace' | 'groundRod' | 'plaque' | 'permit',
// x, y}; art/draw-inspection.js draws them for as long as their piece stands. Milestone: M21.

const KINDS = ['crossBrace', 'groundRod', 'plaque', 'permit'];

/** @param {object} sim @returns {Record<string, Function>} addition spawners */
export function fittingSpawners(sim) {
  sim.fittings = [];
  sim.events.on('collapsed', ({ id }) => { sim.fittings = sim.fittings.filter((f) => f.node !== id); });
  return Object.fromEntries(KINDS.map((kind) => [kind, (sp, add) => sim.fittings.push({ ...sp, kind, node: add.id })]));
}
