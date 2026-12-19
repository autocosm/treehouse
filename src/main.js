// Boot: read URL flags, build the engines, register scenes, start the loop.
// No globals except window.debug when ?debug is set.

import { Loop, createTime, cycleSlowMo, createEvents, createRng, createInput, createLoader,
  createScreen, createRenderer, createOverlay, createProfiler } from './game/engine.js';
import { createScenes } from './engine/core/scenes.js';
import { tunables, VIEW } from './game/tunables.js';
import { createBootScene } from './game/scenes/boot.js';

const params = new URLSearchParams(location.search);
const debug = params.has('debug');

const time = createTime();
const screen = createScreen(document.getElementById('screen'), { width: VIEW.w, height: VIEW.h });
const game = {
  debug,
  time,
  tunables,
  events: createEvents(),
  rng: createRng(Number(params.get('seed') ?? 1)),
  input: createInput({ debug }),
  assets: createLoader(),
  screen,
  renderer: createRenderer(screen),
  overlay: createOverlay(),
  profiler: createProfiler(),
  camera: { x: 0, y: 0 },
};
game.scenes = createScenes(game);
game.scenes.register('boot', createBootScene(game));

function update(dt) {
  const { input } = game;
  input.sample(dt);
  if (input.pressed('debugOverlay')) game.overlay.toggle();
  if (input.pressed('slowMo')) cycleSlowMo(time);
  if (input.pressed('pause')) time.paused = !time.paused;
  game.scenes.update(dt);
}

function render(alpha) {
  game.renderer.draw(game.camera, alpha);
  game.overlay.draw(screen.ctx, game.camera, game.profiler, game.renderer.stats);
  screen.present();
}

// While paused the fixed step stops, so sample input once per frame for unpause and F3 frame step.
function whilePaused() {
  game.input.sample(0);
  if (game.input.pressed('pause')) time.paused = false;
  if (game.input.pressed('stepFrame')) time.stepOnce = true;
  if (game.input.pressed('debugOverlay')) game.overlay.toggle();
}

const loop = new Loop({ time, update, render, whilePaused, onFrameStats: (s) => game.profiler.frame(s) });
game.scenes.go(params.get('scene') ?? 'boot');
loop.start();

if (debug) window.debug = { game, loop };
