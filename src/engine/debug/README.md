# engine/debug/ · Debug (engine 14b)

Everything here is active only with `?debug`. **Status:** done.

| File | Job | Status |
| --- | --- | --- |
| [`overlay.js`](overlay.js) | Backtick / F1 overlay: boxes, labels, FPS, update / render ms, draw calls, values | done (M1) |
| [`profiler.js`](profiler.js) | Rolling frame timings and counters | done (M1) |
| [`tunables-panel.js`](tunables-panel.js) | F2 sliders for every number in tunables, save / load preset, reset, copy JSON | done (M2) |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
