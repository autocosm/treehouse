// Guard rails (Level 9, M18): an addition spawn {type: 'guardrail', x, y, side} closes off a deck's edge at x
// (side -1: its left end, 1: its right end). On foot, Luke can't be blown, knocked or walked over it; a
// jump still clears it. `x0` and `x1` say how far along the deck its pickets are drawn (art/draw-fullhouse.js).
// Feel values: tunables.guardrail. Debug: a box at each rail. Milestone: M18.

/** @param {object} sim @returns {Record<string, Function>} addition spawner */
export function railSpawners(sim) {
  sim.rails = [];
  return { guardrail: (sp, add) => sim.rails.push({ ...sp, node: add.id }) };
}

/** Hold Luke back at a rail he is walking or sliding into. Runs after the wind and the pests have pushed him. */
export const railSystem = {
  name: 'guardrails',
  update(sim) {
    const p = sim.player, b = p.body;
    p.atRail = false;
    if (!sim.rails.length || (p.fsm.state !== 'ground' && p.fsm.state !== 'fall')) return;
    const fy = b.y + b.h;
    for (const r of sim.rails) {
      if (fy < r.y - sim.T.guardrail.height || fy > r.y + 1) continue;
      const over = r.side > 0 ? b.x + b.w - r.x : r.x - b.x;
      if (over <= 0 || over > b.w) continue; // clear of it, or already on the far side
      b.x -= r.side * over; b.vx = 0; p.atRail = true;
    }
  },
};

/** Debug view: each rail's stop. */
export function debugRails(sim, overlay) {
  if (!sim.rails.length) return;
  for (const r of sim.rails) overlay.box(r.x - 2, r.y - sim.T.guardrail.height, 4, sim.T.guardrail.height, '#f9c');
  overlay.section('ELEVATOR');
  overlay.value('guard rails', `${sim.rails.length}${sim.player.atRail ? ', holding Luke' : ''}`);
}
