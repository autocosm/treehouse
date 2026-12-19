# engine/input/ · Input (engine 2)

Game code asks about actions, never keys. **Status:** keyboard done (M1); gamepad and touch later.

| File | Job | Status |
| --- | --- | --- |
| [`input.js`](input.js) | Action layer sampled once per step: pressed / held / released, axis, press buffer, double tap, scripted input for tests; runtime remap (`rebind`, `bindings`, `applyBindings`, `resetBindings`, `captureNext`) | done (remap M8) |
| [`bindings.js`](bindings.js) | Default key -> action map (WASD, J/K/L, arrows, Z/X/C); debug actions (digit keys so a Mac needs no fn: 1 overlay, 2 tunables, 3 step, 4 slow-mo, 5 supports view (M9), 0 time pause, 9 next level) | done |
| [`keyboard.js`](keyboard.js) | Raw key state; `captureNext` hands the next key to a remap prompt | done |
| [`gamepad.js`](gamepad.js) | Same shape as keyboard, returns nothing yet | stub (post-MVP) |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
