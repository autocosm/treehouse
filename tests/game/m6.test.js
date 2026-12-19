import { test, eq, ok } from '../harness.js';
import { loadDefs, makeSim, readJson, DT } from './helpers.js';
import { createRng } from '../../src/engine/core/index.js';
import { createParticles } from '../../src/engine/render/index.js';
import { createEffects } from '../../src/game/systems/effects.js';

const L2 = await loadDefs('level-02');
const presets = await readJson('data/fx/particles.json');
const fakeLighting = () => ({ ambient: 0, lights: [], addLight(...a) { this.lights.push(a); }, update() {}, get count() { return this.lights.length; } });
const setup = () => {
  const sim = makeSim(L2, (T) => { T.raccoon.aggroRange = 0; });
  const rand = createRng(9).next;
  const particles = createParticles({ capacity: 400, rand }), lighting = fakeLighting();
  return { sim, particles, lighting, fx: createEffects(sim, { particles, lighting, presets, rand }) };
};

test('effects: sawing throws sawdust; effects never touch the simulation', () => {
  const saw = (withFx) => {
    const { sim, particles, fx } = setup();
    sim.put(1180, 640); sim.run(10);
    sim.player.carry = { kind: 'beam', weight: 1 };
    for (let i = 0; i < 40; i++) { sim.run(1, { tool: true }); if (withFx) fx.update(DT, { x: 900, y: 300 }); }
    return { live: particles.live(), after: sim.rng.next(), x: sim.player.body.x };
  };
  const a = saw(true), b = saw(false);
  ok(a.live > 5, `live ${a.live}`);
  eq(a.after, b.after, 'sim rng untouched'); eq(a.x, b.x);
});
test('effects: night turns on the lighting with lights from the house and string lights', () => {
  const { sim, lighting, fx } = setup();
  // Ground Work inherits Breaking Ground's string lights
  fx.update(DT, { x: 700, y: 300 }); eq(lighting.ambient, 0, 'afternoon: no darkness');
  sim.clock.t = 0.9; sim.run(2); fx.update(DT, { x: 700, y: 300 });
  ok(lighting.ambient > 0.5 && lighting.ambient <= 0.75, `ambient ${lighting.ambient}`);
  ok(lighting.lights.length >= 8, `lights ${lighting.lights.length}`);
});
test('effects: filling a socket puffs, so does a hard landing', () => {
  const { sim, particles, fx } = setup();
  sim.events.emit('socketFilled', { x: 100, y: 600 }); ok(particles.live() >= 10);
  particles.clear();
  sim.put(600, 300); sim.until(() => { fx.update(DT, { x: 300, y: 300 }); return sim.player.onGround; }, 200); fx.update(DT, { x: 300, y: 300 });
  ok(particles.live() > 0, 'landing dust');
});
