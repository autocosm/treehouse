# engine/debug/ · Debug (engine 14b)

Everything here is active only with `?debug` (the toolbar shows a corner link to turn it on). **Status:** done.

| File | Job | Status |
| --- | --- | --- |
| [`toolbar.js`](toolbar.js) | On-screen buttons for overlay, tunables, pause, step, slow motion (no function keys needed); a corner "debug" link when the flag is off | done (M6) |
| [`overlay.js`](overlay.js) | 1 / backtick / F1 overlay: boxes, labels, FPS, update / render ms, draw calls, values | done (M1) |
| [`profiler.js`](profiler.js) | Rolling frame timings and counters | done (M1) |
| [`tunables-panel.js`](tunables-panel.js) | 2 / F2 sliders for every number in tunables, save / load preset, reset, copy JSON | done (M2) |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
