// M9: trees hold things up. The anchor solver on its own, then every level and every build step:
// no piece floats and no support end touches nothing.
import { test, eq, ok } from '../harness.js';
import { solveAnchors } from '../../src/engine/structure/index.js';
import { loadDefs, makeSim } from './helpers.js';
import { supportReport, lightsPath } from '../../src/game/systems/supports.js';
import { LEVEL_ORDER } from '../../src/game/progression.js';

test('anchor solver: posts carry a deck, chains anchor up, a deck on nothing floats', () => {
  const nodes = [
    { id: 'ground', root: true, rect: { x: 0, y: 100, w: 500, h: 20 } },
    { id: 'low', rect: { x: 10, y: 60, w: 50, h: 8 } },
    { id: 'high', rect: { x: 10, y: 20, w: 50, h: 8 } },
    { id: 'lost', rect: { x: 300, y: 20, w: 50, h: 8 } },
    { id: 'flight', seg: { x0: 100, y0: 100, x1: 160, y1: 60 } },
  ];
  const links = [
    { id: 'p1', x0: 12, y0: 68, x1: 12, y1: 100 }, // low on the ground
    { id: 'p2', x0: 30, y0: 28, x1: 30, y1: 60 },  // high on low
    { id: 'f', held: 'flight', x0: 100, y0: 100, x1: 100, y1: 100 }, // a flight rests on its foot
    { id: 'air', x0: 400, y0: 10, x1: 400, y1: 40 }, // touches nothing
  ];
  const r = solveAnchors(nodes, links);
  ok(r.anchored.has('low') && r.anchored.has('high') && r.anchored.has('flight'), 'chain anchored');
  eq(r.floating, ['lost']);
  eq(r.dangling, ['air']);
  // a flight touching a deck does not hold the deck up
  const r2 = solveAnchors([...nodes.slice(0, 2), { id: 'flight', seg: { x0: 100, y0: 100, x1: 160, y1: 60 } }],
    [{ id: 'f', held: 'flight', x0: 100, y0: 100, x1: 100, y1: 100 }, { id: 'g', held: 'flight', x0: 160, y0: 60, x1: 160, y1: 60 }]);
  eq(r2.floating, ['low']);
});

const sockets = (sim) => [...sim.world.query('socket')].map((e) => sim.world.get(e, 'socket'));
const report = (sim) => { const r = supportReport(sim); return `floating [${r.floating}] dangling [${r.dangling}]`; };
const clean = (sim) => { const r = supportReport(sim); return !r.floating.length && !r.dangling.length; };

for (const id of LEVEL_ORDER) {
  test(`${id}: nothing floats at the start or after any build step`, async () => {
    const defs = await loadDefs(id);
    const sim = makeSim(defs, (T) => { T.raccoon.aggroRange = 0; T.raccoon.gnawRate = 0; });
    ok(clean(sim), `start: ${report(sim)}`);
    let n = 0;
    for (let pass = 0; pass < 4; pass++) for (const s of sockets(sim)) { // sockets in an order their requirements allow
      if (s.filled || (s.requires ?? []).some((r) => !/^(prune|weather|inspection):/.test(r) && !sim.applied.includes(sockets(sim).find((o) => o.id === r)?.addition))) continue;
      s.filled = true; s.have = s.need; sim.applyAddition(s.addition); n++;
      ok(clean(sim), `after ${s.id}: ${report(sim)}`);
    }
    ok(n === sockets(sim).length, `every socket built (${n}/${sockets(sim).length})`);
    const R = supportReport(sim);
    ok(R.nodes.some((x) => x.id.startsWith('tree:stair')), 'the stair tree is a root');
    ok(R.links.length >= 6, 'scaffold supports present');
  });
}

test('the stair tree runs above the top of the level and its limbs are dormant', async () => {
  const { def } = await loadDefs('level-02');
  const tree = def.objects.find((o) => o.type === 'poplar');
  ok(tree && tree.species === 'tulip poplar', 'tulip poplar (Q2.1 default)');
  const limbs = def.objects.filter((o) => o.type === 'limb' && !o.id.startsWith('acorn-bough'));
  ok(limbs.length >= 3 && limbs.every((l) => l.state === 'dormant' && l.tree === tree.id), 'dormant limbs on the stair tree');
  ok(tree.canopyY < 120, 'canopy mostly out of frame');
});

test('string lights hang from a cup hook on the stair tree to the house gutter, with a readable sag', async () => {
  const defs = await loadDefs('level-01');
  const sim = makeSim(defs);
  sim.applyAddition('l1-string-lights');
  const d = [...sim.world.query('deco')].map((e) => sim.world.get(e, 'deco')).find((x) => x.type === 'lights');
  const pts = lightsPath(d), mid = pts[pts.length >> 1], straight = (d.y0 + d.y1) / 2;
  ok(mid.y - straight > 40, `sags (${(mid.y - straight).toFixed(0)} px)`);
  ok(Math.min(...pts.map((q) => 640 - q.y)) > 100, 'clears Luke on the ground');
  ok(clean(sim), report(sim));
});

test('a collapsed platform takes its own supports with it', async () => {
  const defs = await loadDefs('level-02');
  const sim = makeSim(defs);
  sim.applyAddition('l2-platform-1');
  const before = supportReport(sim).links.length;
  sim.events.emit('structure:collapse', { id: 'l2-platform-1' });
  ok(supportReport(sim).links.length < before, "the post went with it");
  ok(clean(sim), report(sim));
});
