import { test, eq, ok } from '../harness.js';
import { createInput } from '../../src/engine/input/index.js';

const DT = 1 / 60;
test('scripted input gives pressed / held / released', () => {
  const inp = createInput();
  inp.setScript({ jump: true }); inp.sample(DT);
  ok(inp.pressed('jump') && inp.held('jump'));
  inp.sample(DT); ok(!inp.pressed('jump') && inp.held('jump'));
  inp.setScript({}); inp.sample(DT); ok(inp.released('jump'));
});
test('jump buffer holds a press for the window', () => {
  const inp = createInput();
  inp.setScript({ jump: true }); inp.sample(DT); inp.setScript({});
  for (let i = 0; i < 5; i++) inp.sample(DT);
  ok(inp.buffered('jump', 0.1)); for (let i = 0; i < 2; i++) inp.sample(DT); ok(!inp.buffered('jump', 0.1));
});
test('double tap detects run', () => {
  const inp = createInput(); const tap = (on) => { inp.setScript(on ? { right: true } : {}); inp.sample(DT); };
  tap(true); tap(false); tap(false); tap(true);
  ok(inp.doubleTapped('right', 0.25));
});
test('debug actions are off without ?debug', () => {
  const inp = createInput(); inp.setScript({ debugOverlay: true }); inp.sample(DT); eq(inp.held('debugOverlay'), false);
});
