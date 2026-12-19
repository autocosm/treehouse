// Action layer: merges sources into per-action pressed / held / released, sampled once per
// simulation step so input is deterministic and replayable. Also provides an axis helper,
// a press buffer (jump buffer) and double-tap detection (run).

import { DEFAULT_BINDINGS, DEBUG_ACTIONS } from './bindings.js';
import { createKeyboard } from './keyboard.js';
import { createGamepad } from './gamepad.js';

/**
 * @param {{bindings?: Record<string,string[]>, debug?: boolean, target?: EventTarget}} [opts]
 */
export function createInput({ bindings: initial = DEFAULT_BINDINGS, debug = false, target } = {}) {
  const defaults = structuredClone(initial), bindings = structuredClone(initial);
  const captured = new Set(Object.values(bindings).flat());
  const kb = typeof window !== 'undefined' ? createKeyboard(target ?? window, captured) : null;
  const pad = createGamepad();
  const actions = Object.keys(bindings);
  const held = {}, prev = {}, lastPress = {}, prevPress = {};
  for (const a of actions) { held[a] = false; prev[a] = false; lastPress[a] = -Infinity; prevPress[a] = -Infinity; }
  let now = 0;
  /** @type {Record<string, boolean> | null} scripted input (tests, replays) replaces devices */
  let script = null;

  return {
    actions,
    /** Call once at the start of every simulation step. */
    sample(dt) {
      now += dt;
      const padState = pad.poll();
      for (const a of actions) {
        prev[a] = held[a];
        if (!debug && DEBUG_ACTIONS.includes(a)) { held[a] = false; continue; }
        held[a] = script ? !!script[a] : bindings[a].some((c) => kb?.isDown(c)) || Math.abs(padState[a] ?? 0) > 0.5;
        if (held[a] && !prev[a]) { prevPress[a] = lastPress[a]; lastPress[a] = now; }
      }
    },
    held: (a) => held[a],
    pressed: (a) => held[a] && !prev[a],
    released: (a) => !held[a] && prev[a],
    /** -1..1 from two opposing actions. */
    axis: (neg, pos) => (held[pos] ? 1 : 0) - (held[neg] ? 1 : 0),
    /** True if `a` was pressed within the last `window` seconds (jump buffer). */
    buffered: (a, window) => now - lastPress[a] <= window,
    consume(a) { lastPress[a] = -Infinity; },
    /** True on the press that completes a double tap within `window` seconds. */
    doubleTapped: (a, window) => held[a] && !prev[a] && lastPress[a] - prevPress[a] <= window,
    /** Feed scripted input (object of action -> bool), or null to return to devices. */
    setScript(s) { script = s; },
    /** Replace an action's keys (settings remap). Each key belongs to one action: it is taken off others. */
    rebind(action, codes) {
      for (const a of actions) if (a !== action) bindings[a] = bindings[a].filter((c) => !codes.includes(c));
      bindings[action] = [...codes]; codes.forEach((c) => captured.add(c));
    },
    /** Current keys per action (a copy). */
    bindings: () => structuredClone(bindings),
    /** Apply saved overrides {action: codes[]}; unknown actions are ignored. */
    applyBindings(over = {}) { for (const [a, codes] of Object.entries(over)) if (a in bindings && Array.isArray(codes)) this.rebind(a, codes); },
    resetBindings() { for (const a of actions) bindings[a] = [...defaults[a]]; },
    /** Remap helper: the next key pressed is handed to cb instead of the game. No-op without a keyboard. */
    captureNext(cb) { kb?.captureNext(cb); return !!kb; },
    dispose() { kb?.dispose(); pad.dispose(); },
  };
}
