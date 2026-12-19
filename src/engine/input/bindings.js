// Default key -> action map. Game code asks about actions, never keys.
// The game may pass its own map; settings can remap at runtime (save.js stores overrides).
// Keys are KeyboardEvent.code values.

/** @type {Record<string, string[]>} */
export const DEFAULT_BINDINGS = {
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  run: ['ShiftLeft', 'ShiftRight'],
  jump: ['KeyK', 'Space', 'KeyZ'],
  interact: ['KeyL', 'KeyX'],
  tool: ['KeyJ', 'KeyC'],
  pause: ['Escape', 'KeyP'],
  confirm: ['Enter', 'NumpadEnter'],
  debugOverlay: ['Backquote', 'F1'],
  tunablesPanel: ['F2'],
  stepFrame: ['F3'],
  slowMo: ['F4'],
};

/** Actions that only work when the URL has ?debug. */
export const DEBUG_ACTIONS = ['debugOverlay', 'tunablesPanel', 'stepFrame', 'slowMo'];
