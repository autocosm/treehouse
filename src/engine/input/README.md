# engine/input/ · Input (engine 2)

Game code asks about actions, never keys. **Status:** keyboard done (M1); gamepad and touch later.

| File | Job | Status |
| --- | --- | --- |
| [`input.js`](input.js) | Action layer sampled once per step: pressed / held / released, axis, press buffer, double tap, scripted input for tests | done |
| [`bindings.js`](bindings.js) | Default key -> action map (WASD, J/K/L, arrows, Z/X/C); debug actions | done |
| [`keyboard.js`](keyboard.js) | Raw key state | done |
| [`gamepad.js`](gamepad.js) | Same shape as keyboard, returns nothing yet | stub (post-MVP) |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
