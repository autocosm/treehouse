// Mike's 2026-12-22 asks: thought bubbles over things to pick up; the prototype's bottom HUD; Level 1
// toolbox and nails (the toolbox rules themselves are in loads.test.js).
import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim } from './helpers.js';
import { tunables } from '../../src/game/tunables.js';
import { bubbleTargets } from '../../src/game/ui/pickup-bubbles.js';
import { itemName } from '../../src/game/ui/hud-bottom.js';

const L1 = await loadDefs('level-01');

test('bubbles mark loose items and wearables; a wearable stops once worn', () => {
  const sim = makeSim(L1), kinds = () => bubbleTargets(sim).map((q) => q.kind);
  ok(kinds().includes('lights'), 'the string lights'); ok(kinds().includes('hat'), 'the hard hat');
  sim.player.armor.hat = true; ok(!kinds().includes('hat'), 'worn: no bubble');
  ok(tunables.ui.bubbleRange > tunables.ui.bubbleHide, 'fades in from afar, hides in reach');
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
