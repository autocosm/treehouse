// Raking (Level 12, M21). With a rake in hand, J clears the leaves in front of him in one stroke; bare hands or the
// hammer still sweep a little at a time (systems/grip.js). Once every span of the level's `litter` is clean, the
// socket marked `play: 'leaves'` is done. Leaves left on the stairs can put the inspector on their back
// (entities/inspector.js). Feel values: tunables.rake. Debug: debugLeaves. Milestone: M21.

const spanAt = (sim, x, y) => sim.litter?.find((s) => x >= s.x0 && x <= s.x1 && Math.abs(s.y - y) <= 6) ?? null;
/** Leaves (0..1) lying at x, y. */
export const leavesAt = (sim, x, y) => spanAt(sim, x, y)?.amount ?? 0;
/** Spans not clean yet. */
export const leafPiles = (sim) => (sim.litter ?? []).filter((s) => s.amount > sim.T.rake.clean);

/** One stroke of the rake from the feet forward. @returns {boolean} there were leaves in it */
export function rakeAt(sim, fx, fy) {
  const R = sim.T.rake, dir = sim.player.facing, lo = Math.min(fx, fx + dir * R.reach), hi = Math.max(fx, fx + dir * R.reach);
  const hit = leafPiles(sim).filter((s) => s.x1 >= lo && s.x0 <= hi && Math.abs(s.y - fy) <= 6);
  for (const s of hit) s.amount = Math.max(0, s.amount - R.sweep);
  if (hit.length) sim.events.emit('rake', { x: (lo + hi) / 2, y: fy });
  return hit.length > 0;
}

export const leavesSystem = {
  name: 'leaves',
  update(sim) {
    for (const id of sim.world.query('socket')) {
      const s = sim.world.get(id, 'socket');
      if (s.play !== 'leaves' || s.filled || leafPiles(sim).length) continue;
      s.have = s.need; s.filled = true;
      sim.applyAddition(s.addition, 1);
      sim.events.emit('socketFilled', { socket: s, x: sim.player.body.x, y: sim.player.body.y + sim.player.body.h });
    }
  },
};

/** Debug view: how many spans are left, and how far a stroke reaches. */
export function debugLeaves(sim, overlay) {
  if (![...sim.world.query('socket')].some((id) => sim.world.get(id, 'socket').play === 'leaves')) return;
  const p = sim.player, fx = p.body.x + p.body.w / 2;
  overlay.section('LEAVES');
  overlay.value('spans to rake', `${leafPiles(sim).length}/${sim.litter.length}`);
  for (const s of sim.litter) overlay.label(s.x0, s.y - 16, `leaves ${s.amount.toFixed(2)}`);
  if (p.carry?.kind === 'rake') overlay.box(Math.min(fx, fx + p.facing * sim.T.rake.reach), p.body.y + p.body.h - 8, sim.T.rake.reach, 8, '#ffd24a');
}
