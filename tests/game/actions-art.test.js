// Luke's work poses, his gloves and sore hands, the pests' moods, the comic words, and the vehicle
// and storm gear sheet (Mike's asks, 2026-12-23).
import { test, eq, ok, near } from '../harness.js';
import { loadDefs, makeSim, readJson } from './helpers.js';
import { createAtlas } from '../../src/game/engine.js';
import { tunables } from '../../src/game/tunables.js';
import { lukeClip } from '../../src/game/art/luke.js';
import { createHands, glovesOn } from '../../src/game/art/luke-hands.js';
import { crankTurn, crankHub, standAt } from '../../src/game/art/luke-props.js';
import { flashOf } from '../../src/game/art/foe-alerts.js';
import { createWordFx, wordScale } from '../../src/game/art/word-fx.js';
import { stackRows } from '../../src/game/art/draw-yard.js';
import { blowOf, pestsOf, threatens } from '../../src/game/systems/foes.js';

const L2 = await loadDefs('level-02');
const isNode = typeof process !== 'undefined' && process.versions?.node;
const P = (over = {}) => ({ fsm: { state: 'ground' }, body: { vx: 0, vy: 0 }, quarters: 12, carry: null, action: null, swingT: 0, riding: null, facing: 1, armor: {}, T: tunables, ...over });
const listen = (sim) => { const words = []; sim.events.on('word', (w) => words.push(w.word)); return words; };
const raccoon = (sim) => sim.world.get([...sim.world.query('raccoon')][0], 'raccoon');
/** A raccoon coming at Luke, dx px in front of him. */
const facing = (dx, tune) => {
  const sim = makeSim(L2, tune); sim.put(1350, 640); sim.run(10);
  const c = raccoon(sim), p = sim.player; p.facing = 1; c.fsm.go('approach'); c.body.x = p.body.x + p.body.w / 2 + dx - c.body.w / 2; c.body.y = p.body.y + p.body.h - c.body.h;
  return { sim, c };
};

test('Luke has a pose for each job: starter cord, crank, saw, zip line, sore hands', () => {
  const s = { landT: 0, hurtT: 0, soreT: 0 };
  eq(lukeClip(P({ action: { type: 'pull' } }), s), 'pull'); eq(lukeClip(P({ cranking: {} }), s), 'crank');
  eq(lukeClip(P({ action: { type: 'saw' }, carry: { kind: 'beam' } }), s), 'saw'); eq(lukeClip(P({ repairing: { prune: 'l' } }), s), 'saw', 'pruning a limb too');
  eq(lukeClip(P({ fsm: { state: 'zip' }, carry: { kind: 'plank' } }), s), 'zip'); eq(lukeClip(P({ bracing: true }), s), 'interact', 'hands on the railing');
  eq(lukeClip(P(), { ...s, soreT: 1 }), 'sore'); eq(lukeClip(P({ body: { vx: 200 } }), { ...s, soreT: 1 }), 'run', 'he can still run');
});

test('the crank follows the rope, and Luke stands where his hands meet the prop', () => {
  const c = { x: 500, top: 400, ground: 640, y: 640 }, turn = tunables.pulley.crankTravel;
  eq([0, 0.25, 0.5, 0.75, 1].map((u) => { c.y = c.ground - turn * u - 0.01; return crankTurn(c, tunables); }), [0, 1, 2, 3, 0]);
  const [dx] = standAt(P({ cranking: c, facing: -1 }), {}, 510, 400); ok(510 + dx > crankHub(c, tunables).x, 'on the far side of the axle, reaching for it');
  eq(standAt(P(), {}, 510, 400), [0, 0], 'nowhere special otherwise');
});

test('every pose of Luke has gloves drawn for it, in three looks', async () => {
  const json = await readJson('assets/sprites/luke.json'), luke = createAtlas(null, json);
  for (const n of ['pull', 'crank', 'saw', 'zip', 'sore']) ok(luke.has(n), n);
  for (const n of luke.names) for (const f of luke.anim(n).frames) { ok(f.hands?.length === 6, `${n}: gloves`); ok(f.hand?.length === 2, `${n}: hand`); ok(f.hands[0] + f.hands[2] <= json.meta.handsStep, `${n}: inside its block`); }
});

test('gloves show when worn; bare hands heat up on the rope and stay sore after a burn', () => {
  eq(glovesOn(P()), null); eq(glovesOn(P({ armor: { gloves: true } })), 'gloves'); eq(glovesOn(P({ armor: { gloves: true, rubber: true } })), 'rubber');
  const sim = makeSim(L2), H = createHands(sim), p = sim.player;
  eq(H.red(p), 0);
  sim.bridge = { braceT: tunables.wind.braceTime / 2 }; p.bracing = true; ok(H.red(p) > 0.3, 'warming while he braces');
  p.armor.gloves = true; eq(H.red(p), 0, 'gloves stop it'); p.armor.gloves = false; p.bracing = false;
  sim.events.emit('hurt', { kind: 'bite' }); eq(H.sore, 0, 'a bite is not his hands');
  sim.events.emit('hurt', { kind: 'ropeBurn' }); eq(H.need, 'gloves'); ok(H.red(p) > 0.5);
  sim.events.emit('hurt', { kind: 'shock' }); eq(H.need, 'rubber');
  H.update(tunables.hands.soreTime + 0.01); eq(H.sore, 0); eq(H.need, null);
});

test('a swing up close is a hit, further off a scare; each pops its own word and no speech bubble', () => {
  eq(blowOf({ T: tunables }, { plank: true }, 90), 'plank'); eq(blowOf({ T: tunables }, {}, 30), 'hammer'); eq(blowOf({ T: tunables }, {}, tunables.foes.hitReach + 1), null);
  const near1 = facing(30), words = listen(near1.sim), said = near1.sim.texts?.length ?? 0;
  near1.sim.events.emit('swing', { x: near1.sim.player.body.x + near1.sim.player.body.w / 2, y: 640, facing: 1, reach: 96, big: true });
  eq(words, ['bonk']); eq(near1.c.fsm.state, 'thwacked'); ok(!near1.c.scared); eq(near1.sim.texts?.length ?? 0, said, 'no bubble');
  ok(near1.sim.until(() => near1.c.fsm.state === 'flee', 90)); ok(near1.c.scared && near1.c.spookAt != null, 'then it runs, scared');
  const far = facing(70), w2 = listen(far.sim);
  far.sim.events.emit('swing', { x: far.sim.player.body.x + far.sim.player.body.w / 2, y: 640, facing: 1, reach: 96, big: true });
  eq(w2, ['shoo']); eq(far.c.fsm.state, 'flee'); ok(far.c.scared && far.c.hitAt == null);
});

test('a pest coming for Luke is a threat; a spooked one is not, and it flashes for a moment', () => {
  const { sim, c } = facing(60); sim.run(2);
  const f = () => pestsOf(sim).find((q) => q.c === c);
  c.tv = -10; ok(threatens(f()), 'approaching'); c.scared = true; ok(!threatens(f())); c.scared = false; c.fsm.go('patrol'); ok(!threatens(f()), 'only wandering');
  const F = tunables.foes;
  eq(flashOf({}, 5, F), null); ok(flashOf({ hitAt: 5 }, 5.01, F).alpha > 0.8, 'white hot at the blow');
  const seen = new Set(); for (let t = 0; t < F.flashTime; t += 1 / 60) seen.add(flashOf({ spookAt: 5 }, 5 + t, F)?.colour ?? 'plain');
  eq([...seen].sort(), ['#ffc61a', 'plain']); eq(flashOf({ spookAt: 5 }, 5 + F.flashTime + 0.01, F), null);
});

test('comic words: they pop past full size, make room for each other and go', () => {
  const W = tunables.words; near(wordScale(W.pop, W), W.over, 1e-6); eq(wordScale(1, W), 1);
  const sim = makeSim(L2), fx = createWordFx(sim);
  sim.events.emit('word', { word: 'pow', x: 900, y: 500 }); sim.events.emit('word', { word: 'bonk', x: 905, y: 500 });
  ok(Math.abs(fx.words[0].y - fx.words[1].y) >= 44, 'one above the other');
  sim.events.emit('hurt', { kind: 'ropeBurn' }); eq(fx.words.at(-1).word, 'ouch');
  fx.update(W.time + 0.01); eq(fx.words.length, 0);
});

test('words and gear: every picture is on its sheet, and the files are there', async () => {
  const words = (await readJson('assets/sprites/words.json')).rects, gear = (await readJson('assets/sprites/gear.json')).rects;
  for (const k of ['thwack', 'pow', 'bonk', 'wham', 'shoo', 'scram', 'git', 'honk', 'ouch', 'zap', 'star', 'alert']) ok(words[k]?.w > 0, k);
  for (const k of ['truck', 'cart', 'trolley', 'brake', 'heater', 'shovel', 'lantern', 'battery', 'tarp', 'tarped', 'door', 'cabinDoor', 'gutter', 'floodlight', 'floodlightOff', 'gate', 'vane', 'plug', 'backFence', 'mud', 'gravel']) ok(gear[k]?.w > 0, k);
  if (isNode) { const { existsSync } = await import('node:fs'); for (const f of ['words', 'gear', 'luke_hands']) ok(existsSync(new URL(`../../assets/sprites/${f}.png`, import.meta.url)), f); }
});

test('the truck bed: lumber lies in rows, end to end, and never past the bed', () => {
  const at = stackRows([...Array(5).fill({ kind: 'plank' }), { kind: 'beam' }], 136);
  eq(at.length, 6); ok(at.every((q) => q.x + (q.kind === 'beam' ? 38 : 22) <= 136)); eq(new Set(at.map((q) => q.y)).size, 3, 'two rows of planks, one beam on top');
});
