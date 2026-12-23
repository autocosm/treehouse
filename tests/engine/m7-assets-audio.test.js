import { test, eq, ok } from '../harness.js';
import { createAtlas } from '../../src/engine/assets/index.js';
import { createAnimator, imgW, imgH } from '../../src/engine/render/index.js';
import { createMixer, createSfx, resolvePreset } from '../../src/engine/audio/index.js';
import { readJson } from '../game/helpers.js';

const JSON_ = { meta: { frameSize: [16, 16], pivot: [8, 15], portrait: { x: 0, y: 32, w: 8, h: 8 } }, animations: {
  walk: { loop: true, frames: [{ x: 0, y: 0, ms: 100, event: 'step' }, { x: 16, y: 0, ms: 100 }] },
  hop: { loop: false, frames: [{ x: 0, y: 16, ms: 50 }, { x: 16, y: 16, ms: 50 }] } } };

test('atlas: frames, pivot, named rects; unknown clips fall back instead of throwing', () => {
  const a = createAtlas(null, JSON_);
  eq(a.names.join(), 'walk,hop'); eq(a.pivot.join(), '8,15');
  eq(a.anim('walk').frames[1].w, 16, 'frame size from meta'); eq(a.anim('walk').frames[0].event, 'step');
  eq(a.anim('nope').frames.length, 2, 'falls back to the first clip');
  eq(a.rect('portrait').w, 8); eq(a.rect('pivot'), null);
  ok(createAtlas(null, {}).anim('x').frames.length === 1, 'empty atlas still answers');
});

test('art density: sizes come back in game px, frames keep their anchor points, still rects are found by name', () => {
  eq(imgW({ width: 80, density: 2 }), 40); eq(imgH({ height: 30 }), 30, 'density defaults to 1');
  const a = createAtlas(null, { meta: { density: 2, frameSize: [20, 20] }, rects: { box: { x: 4, y: 0, w: 10, h: 6 } }, animations: { stand: { frames: [{ x: 0, y: 0, ms: 50, head: [1.5, -9] }] } } });
  eq(a.density, 2); eq(a.anim('stand').frames[0].head.join(), '1.5,-9'); eq(a.rect('box').w, 10);
});

test('animator: loops, holds the last frame, reports frame events, speed scales time', () => {
  const an = createAnimator(createAtlas(null, JSON_), 'walk');
  eq(an.update(0.05).length, 0); eq(an.index, 0);
  an.update(0.06); eq(an.index, 1);
  eq(an.update(0.1).join(), 'step', 'looping back to frame 0 fires its event'); eq(an.index, 0);
  an.play('hop'); an.update(0.06); eq(an.index, 1); an.update(1); ok(an.done, 'non-loop clip ends'); eq(an.index, 1, 'holds last frame');
  an.play('hop'); eq(an.done, true, 'play of the same clip is a no-op'); an.play('hop', true); eq(an.done, false, 'restart');
  an.play('walk'); an.speed = 0; an.update(5); eq(an.index, 0, 'speed 0 freezes');
});

test('luke.json: every clip exists with frames on the sheet grid, run has footsteps', async () => {
  const a = createAtlas(null, await readJson('assets/sprites/luke.json'));
  for (const n of ['idle', 'run', 'jump', 'fall', 'land', 'climb', 'carry_idle', 'carry_run', 'interact', 'hammer', 'hurt', 'balance', 'ko']) ok(a.has(n), n);
  ok(a.anim('run').frames.some((f) => f.event === 'step'), 'footstep events');
  for (const n of a.names) for (const f of a.anim(n).frames) ok(f.x % a.meta.frameSize[0] === 0 && f.y % a.meta.frameSize[1] === 0, `${n} on grid`);
});

test('sfx presets resolve to sane numbers; without Web Audio everything is a silent no-op', async () => {
  const presets = await readJson('data/sfx/presets.json');
  for (const [name, p] of Object.entries(presets)) {
    const v = resolvePreset(p);
    ok(v.dur > 0 && v.end >= v.dur && v.gain > 0 && v.gain <= 0.6, name);
    ok(v.noise || (v.f0 > 20 && v.f1 > 20), `${name} pitch`);
  }
  eq(resolvePreset({ freq: [100, 200] }, { pitch: 2 }).f1, 400, 'pitch scales the sweep');
  const mixer = createMixer({ target: null, AudioCtx: null });
  mixer.unlock(); eq(mixer.ctx, null); eq(mixer.bus('sfx'), null);
  const sfx = createSfx(mixer, presets);
  eq(sfx.play('jump'), false, 'silent, not an error'); ok(sfx.has('saw'));
  mixer.setVolume('sfx', 2); eq(mixer.volume('sfx'), 1, 'volume clamps');
});
