// Boot: read URL flags, build the engines, register scenes, start the loop.
// No globals except window.debug when ?debug is set.

import { Loop, createTime, cycleSlowMo, createEvents, createRng, createInput, createLoader,
  createScreen, createRenderer, createOverlay, createProfiler, createTunablesPanel, createDebugToolbar, createScenes,
  createMixer, createSfx, PANEL_W } from './game/engine.js';
import { tunables, tunableRanges, VIEW } from './game/tunables.js';
import { createBootScene } from './game/scenes/boot.js';
import { createPlayScene } from './game/scenes/play.js';
import { createGameOverScene } from './game/scenes/gameOver.js';
import { createTitleScene } from './game/scenes/title.js';
import { createPauseScene } from './game/scenes/pause.js';
import { createSettingsScene } from './game/scenes/settings.js';
import { createLevelCompleteScene } from './game/scenes/levelComplete.js';
import { createIntermissionScene } from './game/scenes/intermission.js';
import { createEndingScene } from './game/scenes/ending.js';
import { applySettings, updateSettings } from './game/ui/screens.js';
import { LEVEL_ORDER } from './game/progression.js';
import { demoParams } from './game/demo/demo-mode.js';
import { createMusicDirector } from './game/systems/music.js';

const params = new URLSearchParams(location.search);
const debug = params.has('debug');

const time = createTime();
const screen = createScreen(document.getElementById('screen'), { width: VIEW.w, height: VIEW.h, density: VIEW.density });
const game = {
  debug,
  themeId: params.get('theme'), // ?theme=winter: any level against another season's backdrop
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
game.music = createMusicDirector(game);
game.scenes = createScenes(game);
game.scenes.register('boot', createBootScene(game));
game.scenes.register('play', createPlayScene(game));
game.scenes.register('gameOver', createGameOverScene(game));
game.scenes.register('title', createTitleScene(game));
game.scenes.register('pause', createPauseScene(game));
game.scenes.register('settings', createSettingsScene(game));
game.scenes.register('levelComplete', createLevelCompleteScene(game));
game.scenes.register('intermission', createIntermissionScene(game));
game.scenes.register('ending', createEndingScene(game));
applySettings(game);
if (params.has('mute')) game.mixer.muted = true;
if (debug) {
  game.tunablesPanel = createTunablesPanel(document.getElementById('ui-root'), tunables, { storageKey: 'treehouse.tunables', ranges: tunableRanges });
}
const toolbar = createDebugToolbar(document.getElementById('ui-root'), { debug, actions: [
  { label: 'Overlay', key: '1', run: () => game.overlay.toggle(), active: () => game.overlay.visible },
  { label: 'Tunables', key: '2', run: () => { game.tunablesPanel?.toggle(); layoutPanels(); }, active: () => game.tunablesPanel?.visible },
  { label: 'Pause', key: '0', run: () => { time.paused = !time.paused; }, active: () => time.paused },
  { label: 'Step', key: '3', run: () => { time.paused = true; time.stepOnce = true; } },
  { label: 'Slow-mo', key: '4', run: () => cycleSlowMo(time), active: () => time.scale !== 1 },
  { label: 'Supports', key: '5', run: () => { game.showSupports = !game.showSupports; }, active: () => !!game.showSupports },
  { label: 'Level', key: '9', choices: levelChoices },
  { label: 'Song', key: '', choices: songChoices },
] });
game.toolbar = toolbar;
/** Debug level jump: every scene a tester may want to start from. `fresh` ignores the save's earlier builds. */
const JUMPS = [
  { label: 'Title screen', scene: 'title' },
  ...LEVEL_ORDER.flatMap((level, i) => [
    { label: `Level ${i + 1}`, scene: 'play', level },
    ...(i > 0 ? [{ label: `Level ${i + 1} (default earlier build)`, scene: 'play', level, fresh: true }] : []),
  ]),
  ...LEVEL_ORDER.map((level, i) => ({ label: `Demo: Level ${i + 1}`, scene: 'play', ...demoParams(level) })),
  { label: 'Intermission (after Level 1)', scene: 'intermission', from: 'level-01', next: 'level-02' },
  { label: 'Intermission (after Level 2)', scene: 'intermission', from: 'level-02', next: 'level-03' },
  { label: 'Intermission (after Level 3)', scene: 'intermission', from: 'level-03', next: 'level-04' },
  { label: 'Intermission (after Level 4)', scene: 'intermission', from: 'level-04', next: 'level-05' },
  { label: 'Intermission (after Level 5)', scene: 'intermission', from: 'level-05', next: 'level-06' },
  { label: 'Intermission (after Level 6)', scene: 'intermission', from: 'level-06', next: 'level-07' },
  { label: 'Intermission (after Level 7)', scene: 'intermission', from: 'level-07', next: 'level-08' },
  { label: 'Intermission (after Level 8)', scene: 'intermission', from: 'level-08', next: 'level-09' },
  { label: 'Intermission (after Level 9)', scene: 'intermission', from: 'level-09', next: 'level-10' },
  { label: 'Intermission (after Level 10)', scene: 'intermission', from: 'level-10', next: 'level-11' },
  { label: 'Intermission (after Level 11)', scene: 'intermission', from: 'level-11', next: 'level-12' },
  { label: 'Ending (after Level 12)', scene: 'ending' },
  { label: 'Credits', scene: 'ending', credits: true },
  { label: 'Test room', scene: 'play', level: 'test-room' },
  { label: 'Limb room (M13)', scene: 'play', level: 'limb-room' },
];
function jumpTo(j) { time.paused = false; game.scenes.go(j.scene, { level: j.level, fresh: j.fresh, from: j.from, next: j.next, demo: j.demo, credits: j.credits }); }
function levelChoices() {
  const cur = game.scenes.top()?.levelId;
  return JUMPS.map((j) => ({ label: j.label, current: !j.fresh && !j.demo && j.level && j.level === cur, run: () => jumpTo(j) }));
}
/** Debug: hear any song in any level; the first entry goes back to the playlist. */
function songChoices() { return [{ label: 'Playlist', run: () => game.music.pick(null) }, ...game.music.songs().map((id) => ({ label: id, current: id === game.music.id, run: () => game.music.pick(id) }))]; }
/** Digit9: the next level in the list after the one being played (wraps; from other screens, Level 2). */
function nextJump() {
  const cur = game.scenes.top()?.levelId;
  const plays = JUMPS.filter((j) => j.scene === 'play' && !j.fresh && !j.demo);
  jumpTo(plays[(plays.findIndex((j) => j.level === cur) + 1) % plays.length]);
}
/** Make room for the debug panels so they never cover play: readout on the left, tunables on the right. */
function layoutPanels() { screen.setInsets(game.overlay.visible ? PANEL_W : 0, game.tunablesPanel?.visible ? 320 : 0); }

function update(dt) {
  const { input } = game;
  input.sample(dt);
  if (input.pressed('debugOverlay')) game.overlay.toggle();
  if (input.pressed('slowMo')) cycleSlowMo(time);
  if (input.pressed('tunablesPanel')) { game.tunablesPanel?.toggle(); layoutPanels(); }
  if (input.pressed('debugPause')) time.paused = !time.paused;
  if (input.pressed('debugLevel')) nextJump();
  if (input.pressed('debugSupports')) game.showSupports = !game.showSupports;
  if (input.pressed('mute')) updateSettings(game, (st) => { st.muted = !game.mixer.muted; });
  game.scenes.update(dt);
  if (debug) toolbar.refresh();
}

function render(alpha) {
  const cam = game.camera;
  const view = cam.viewAt ? cam.viewAt(alpha) : cam;
  game.renderer.draw(view, alpha);
  game.overlay.draw(screen.ctx, view, game.profiler, game.renderer.stats);
  screen.present();
  game.renderer.drawUi(view, alpha);
  game.music.frame(game.menuOpen);
}

// While paused the fixed step stops, so sample input once per frame for unpause and F3 frame step.
function whilePaused() {
  game.input.sample(0);
  if (game.input.pressed('debugPause')) time.paused = false;
  if (game.input.pressed('debugLevel')) nextJump();
  if (game.input.pressed('stepFrame')) time.stepOnce = true;
  if (game.input.pressed('debugSupports')) game.showSupports = !game.showSupports;
  if (game.input.pressed('debugOverlay')) game.overlay.toggle();
  if (game.input.pressed('tunablesPanel')) { game.tunablesPanel?.toggle(); layoutPanels(); }
  if (debug) toolbar.refresh();
}

const loop = new Loop({ time, update, render, whilePaused, onFrameStats: (s) => game.profiler.frame(s) });
// ?level= starts that level directly (as before M8); ?demo starts the autoplay demo (at ?level= if given); otherwise the title screen.
if (params.has('demo')) game.scenes.go('play', demoParams(params.get('level') ?? 'level-01'));
else game.scenes.go(params.get('scene') ?? (params.has('level') ? 'play' : 'title'), { level: params.get('level') ?? 'level-01' });
loop.start();

if (debug) window.debug = { game, loop };
