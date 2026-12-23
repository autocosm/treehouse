import { test, eq, ok } from '../harness.js';
import { ramp, mix, pack, unpack, vnoise, fbm, dith, MATERIALS } from '../../src/game/art/palette.js';
import { createPixelBuffer } from '../../src/game/art/pixelbuffer.js';
import { lukeClip } from '../../src/game/art/luke.js';
import { createSound } from '../../src/game/systems/sound.js';
import { createAtlas } from '../../src/game/engine.js';
import { loadDefs, makeSim, readJson, DT } from './helpers.js';

test('palette: hue-shifted ramps, packing round trip, wrapping noise, ordered dither', () => {
  const r = ramp('#b98a55', 5);
  eq(r.length, 5); eq(r.join(), ramp('#b98a55', 5).join(), 'deterministic');
  ok(r.every((c) => /^#[0-9a-f]{6}$/.test(c)));
  eq(unpack(pack('#102030')).join(), '16,32,48'); eq(mix('#000000', '#ffffff', 0.5), '#808080');
  ok(Math.abs(vnoise(0.3, 0.7, 1, 8) - vnoise(8.3, 8.7, 1, 8)) < 1e-9, 'period wraps');
  ok(Math.abs(fbm(1.2, 3.4, 2, 2, 8) - fbm(9.2, 11.4, 2, 2, 8)) < 1e-9, 'fbm wraps');
  ok(['#000000', '#ffffff'].includes(dith(['#000000', '#ffffff'], 0.5, 1, 2)));
  for (const k of Object.keys(MATERIALS)) eq(MATERIALS[k].length, 5, k);
});

test('pixel buffer: rect, disc, poly, line, outline, all without a DOM', () => {
  const pb = createPixelBuffer(20, 20);
  pb.rect(2, 2, 4, 3, '#ff0000'); eq(pb.opaque(), 12);
  ok(pb.has(2, 2) && !pb.has(6, 2)); eq(unpack(pb.get(3, 3)).join(), '255,0,0');
  pb.disc(14, 14, 3, '#00ff00'); ok(pb.has(14, 14) && !pb.has(14, 18));
  pb.poly([[0, 10], [5, 10], [0, 15]], '#0000ff'); ok(pb.has(1, 11));
  pb.line(0, 19, 19, 19, '#ffffff'); ok(pb.has(10, 19));
  const before = pb.opaque(); pb.outline('#000000'); ok(pb.opaque() > before, 'outline adds a ring');
  pb.set(-1, -1, '#ffffff'); pb.set(99, 0, '#ffffff'); // out of range is ignored
  const fine = createPixelBuffer(4, 4), seen = new Set(); // shapes rasterise at 2 pixels per game pixel
  fine.fill(0, 0, 4, 1, (x) => { seen.add(x); return x < 1 ? '#ff0000' : null; });
  ok(seen.has(0.5), 'callbacks get half steps'); eq(fine.W, 8); eq(fine.opaque(), 1, 'areas stay in game px');
});

test('drawn sheets: Luke has his anchors, every creature its clips, every item its picture', async () => {
  const sheet = async (n) => createAtlas(null, await readJson(`assets/sprites/${n}.json`));
  const luke = await sheet('luke');
  for (const n of luke.names) for (const f of luke.anim(n).frames) ok(f.head?.length === 2 && f.grip?.length === 2, `${n} head and grip`);
  ok(luke.anim('idle').frames[0].head[1] < -70 && luke.anim('idle').frames[0].head[1] > -80, 'about 74 px tall');
  for (const [n, clips] of Object.entries({ raccoon: ['walk', 'busy', 'idle', 'startled'], coyote: ['trot', 'stand', 'stalk', 'lunge'], squirrel: ['walk', 'busy', 'idle', 'zapped'], crow: ['perch', 'fly'], hawk: ['perch', 'fly', 'hover', 'dive', 'strike'] })) {
    const a = await sheet(n); for (const c of clips) ok(a.has(c), `${n} ${c}`);
  }
  const props = (await readJson('assets/sprites/props.json')).rects;
  for (const k of ['toolbox', 'saw', 'sawhorse', 'crate', 'board', 'hat', 'gloves', 'rubber', 'gascan', 'cable', 'breaker', 'lamp', 'fridge', 'generator', 'winch', 'cooler', 'horn', 'bucket', 'lights', 'hammock', 'sign', 'bolt', 'heart', 'telescope', 'house', 'playhouse', 'shed', 'fence', 'neighbor1', 'neighbor2', 'handL', 'handR', 'portrait']) ok(props[k]?.w > 0, k);
});

const P = (over = {}) => ({ fsm: { state: 'ground' }, body: { vx: 0, vy: 0 }, quarters: 12, carry: null, action: null, swingT: 0, riding: null, ...over });
test('Luke picks the right clip for what he is doing', () => {
  const s = { landT: 0, hurtT: 0 };
  eq(lukeClip(P(), s), 'idle'); eq(lukeClip(P({ body: { vx: 200 } }), s), 'run');
  eq(lukeClip(P({ fsm: { state: 'air' } }), s), 'jump'); eq(lukeClip(P({ fsm: { state: 'fall' } }), s), 'fall');
  eq(lukeClip(P({ fsm: { state: 'climb' } }), s), 'climb');
  eq(lukeClip(P({ carry: { kind: 'beam' }, body: { vx: 200 } }), s), 'carry_run');
  eq(lukeClip(P({ carry: { kind: 'beam' }, fsm: { state: 'air' } }), s), 'carry_idle', 'the beam stays on his shoulder in a jump');
  eq(lukeClip(P({ carry: { kind: 'lights' } }), s), 'idle', 'small items are drawn over his head');
  eq(lukeClip(P({ action: { type: 'build' } }), s), 'hammer'); eq(lukeClip(P({ action: { type: 'saw' } }), s), 'saw');
  eq(lukeClip(P({ riding: {} }), s), 'balance'); eq(lukeClip(P({ riding: {}, carry: { kind: 'plank' } }), s), 'carry_idle', 'M11: a plank on the board stays on his shoulder'); eq(lukeClip(P(), { landT: 0.1, hurtT: 0 }), 'land');
  eq(lukeClip(P(), { landT: 0, hurtT: 0.2 }), 'hurt'); eq(lukeClip(P({ quarters: 0 }), s), 'ko');
});

test('sound: two chimes when the evening starts, four bells at the late hour', async () => {
  const { createSound } = await import('../../src/game/systems/sound.js');
  const played = [], on = {}, sim = { events: { on: (k, f) => (on[k] = f) }, player: { fsm: { state: 'ground' }, body: { vy: 0, x: 0, w: 24 } } };
  const snd = createSound(sim, { play: (n) => { played.push(n); return true; } });
  on.evening(); for (let i = 0; i < 180; i++) snd.update(1 / 60);
  eq(played.join(), 'chime,chime');
  on.lateHour(); for (let i = 0; i < 180; i++) snd.update(1 / 60);
  eq(played.slice(2).join(), 'bell,bell,bell,bell');
});
test('sound: jumps, landings, pickups and sim events play presets; the sim is unchanged by it', async () => {
  const L2 = await loadDefs('level-02');
  const played = [];
  const sim = makeSim(L2), quiet = makeSim(L2);
  const sound = createSound(sim, { play: (n) => { played.push(n); return true; } });
  for (const s of [sim, quiet]) { s.put(600, 600); s.run(30); }
  for (let i = 0; i < 40; i++) { sim.run(1, { jump: i < 8 }); quiet.run(1, { jump: i < 8 }); sound.update(DT); }
  ok(played.includes('jump'), played.join()); ok(played.includes('land'), played.join());
  sim.events.emit('hurt', {}); ok(played.includes('hurt'));
  eq(Math.round(sim.player.body.x * 100), Math.round(quiet.player.body.x * 100), 'same position with or without sound');
  eq(sound.last, played.at(-1));
});
