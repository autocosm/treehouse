// Mike's 2026-12-22 asks: wearables go on by touch (the thought bubbles were dropped); the prototype's bottom HUD; Level 1
// toolbox and nails (the toolbox rules themselves are in loads.test.js).
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim } from './helpers.js';
import { tunables } from '../../src/game/tunables.js';
import { itemName } from '../../src/game/ui/hud-bottom.js';

const L1 = await loadDefs('level-01');

test('walking into the hard hat puts it on, no key needed', () => {
  const sim = makeSim(L1), p = sim.player;
  let hat = null; for (const e of sim.world.query('pickup')) { const q = sim.world.get(e, 'pickup'); if (q.kind === 'hat') hat = q; }
  ok(!p.armor.hat, 'not yet');
  sim.put(hat.x + 60, hat.y); sim.run(5);
  ok(sim.until(() => p.armor.hat, 120, { left: true }), 'on by touch'); ok(hat.taken, 'taken');
});

test('the HUD names carried things plainly', () => {
  eq(itemName('gascan'), 'gas can'); eq(itemName('board'), 'the board'); eq(itemName('plank'), 'plank');
});

test('Level 1: nails at the toolbox never run out and each restock fills to 10', () => {
  const sim = makeSim(L1), p = sim.player;
  eq(tunables.supplies.nailsMax, 10);
  sim.put(1235, 640); sim.run(5);
  for (let i = 0; i < 5; i++) { p.inv.nails = 0; sim.tap({ interact: true }); eq(p.inv.nails, 10); }
});
