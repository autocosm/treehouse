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
  mute: ['KeyM'],
  // debug: digits work on a Mac without fn; IntlBackslash is the key left of 1 on ISO keyboards
  debugOverlay: ['Backquote', 'IntlBackslash', 'F1', 'Digit1'],
  tunablesPanel: ['F2', 'Digit2'],
  stepFrame: ['F3', 'Digit3'],
  slowMo: ['F4', 'Digit4'],
  debugPause: ['Digit0'], // Esc / P open the game's pause menu; this freezes time for frame stepping
  debugLevel: ['Digit9'], // jump to the next level in the game's list
  debugSupports: ['Digit5'], // the game's support view (what holds each piece up)
};

/** Actions that only work when the URL has ?debug. */
export const DEBUG_ACTIONS = ['debugOverlay', 'tunablesPanel', 'stepFrame', 'slowMo', 'debugPause', 'debugLevel', 'debugSupports'];
