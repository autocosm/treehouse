// Boot: read URL flags, build the engines, register scenes, start the loop.
// No globals except window.debug when ?debug is set.

import { Loop, createTime, cycleSlowMo, createEvents, createRng, createInput, createLoader,
  createScreen, createRenderer, createOverlay, createProfiler, createTunablesPanel, createDebugToolbar, createScenes,
  createMixer, createSfx, PANEL_W } from './game/engine.js';
import { tunables, tunableRanges, VIEW } from './game/tunables.js';
import { createBootScene } from './game/scenes/boot.js';
import { createPlayScene } from './game/scenes/play.js';
import { createGameOverScene } from './game/scenes/gameOver.js';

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
  overlay: createOverlay({ root: document.getElementById('ui-root'), onShow: () => layoutPanels() }),
  profiler: createProfiler(),
  camera: { x: 0, y: 0 },
};
// Sound: silent until the first key or click (browser rule); presets arrive asynchronously.
const sfxPresets = {};
game.mixer = createMixer({ volumes: { master: params.has('mute') ? 0 : 0.8 } });
game.sfx = createSfx(game.mixer, sfxPresets);
game.assets.json('sfx:presets', 'data/sfx/presets.json').then((p) => Object.assign(sfxPresets, p ?? {}));
game.scenes = createScenes(game);
game.scenes.register('boot', createBootScene(game));
game.scenes.register('play', createPlayScene(game));
game.scenes.register('gameOver', createGameOverScene(game));
if (debug) {
  game.tunablesPanel = createTunablesPanel(document.getElementById('ui-root'), tunables, { storageKey: 'treehouse.tunables', ranges: tunableRanges });
}
const toolbar = createDebugToolbar(document.getElementById('ui-root'), { debug, actions: [
  { label: 'Overlay', key: '1', run: () => game.overlay.toggle(), active: () => game.overlay.visible },
  { label: 'Tunables', key: '2', run: () => { game.tunablesPanel?.toggle(); layoutPanels(); }, active: () => game.tunablesPanel?.visible },
  { label: 'Pause', key: 'P', run: () => { time.paused = !time.paused; }, active: () => time.paused },
  { label: 'Step', key: '3', run: () => { time.paused = true; time.stepOnce = true; } },
  { label: 'Slow-mo', key: '4', run: () => cycleSlowMo(time), active: () => time.scale !== 1 },
] });
game.toolbar = toolbar;
/** Make room for the debug panels so they never cover play: readout on the left, tunables on the right. */
function layoutPanels() { screen.setInsets(game.overlay.visible ? PANEL_W : 0, game.tunablesPanel?.visible ? 320 : 0); }

function update(dt) {
  const { input } = game;
  input.sample(dt);
  if (input.pressed('debugOverlay')) game.overlay.toggle();
  if (input.pressed('slowMo')) cycleSlowMo(time);
  if (input.pressed('tunablesPanel')) { game.tunablesPanel?.toggle(); layoutPanels(); }
  if (input.pressed('pause')) time.paused = !time.paused;
  if (input.pressed('mute')) game.mixer.muted = !game.mixer.muted;
  game.scenes.update(dt);
  if (debug) toolbar.refresh();
}

function render(alpha) {
  const cam = game.camera;
  const view = cam.viewAt ? cam.viewAt(alpha) : cam;
  game.renderer.draw(view, alpha);
  game.overlay.draw(screen.ctx, view, game.profiler, game.renderer.stats);
  screen.present();
}

// While paused the fixed step stops, so sample input once per frame for unpause and F3 frame step.
function whilePaused() {
  game.input.sample(0);
  if (game.input.pressed('pause')) time.paused = false;
  if (game.input.pressed('stepFrame')) time.stepOnce = true;
  if (game.input.pressed('debugOverlay')) game.overlay.toggle();
  if (game.input.pressed('tunablesPanel')) { game.tunablesPanel?.toggle(); layoutPanels(); }
  if (debug) toolbar.refresh();
}

const loop = new Loop({ time, update, render, whilePaused, onFrameStats: (s) => game.profiler.frame(s) });
game.scenes.go(params.get('scene') ?? 'play', { level: params.get('level') ?? 'level-01' });
loop.start();

if (debug) window.debug = { game, loop };
