# engine/debug/ · Debug (engine 14b)

Everything here is active only with `?debug` (the toolbar shows a corner link to turn it on). **Status:** done.

| File | Job | Status |
| --- | --- | --- |
| [`toolbar.js`](toolbar.js) | On-screen buttons for overlay, tunables, pause, step, slow motion and a Level pop-up list (an action with `choices`), so no function keys are needed; a corner "debug" link when the flag is off | done (M6, choices M8) |
| [`overlay.js`](overlay.js) | 1 / backtick / F1: world boxes and labels on the canvas, plus a readout panel to the left of the game (`PANEL_W`, the screen insets so it never covers play) with sections, 0..1 meters in the sandbox style (`meter`, `meterColor`) and text values; `graph` (M17): several 0..1 series over time in one small chart | done (M1; side panel and meters M8) |
| [`profiler.js`](profiler.js) | Rolling frame timings and counters | done (M1) |
| [`tunables-panel.js`](tunables-panel.js) | 2 / F2 sliders for every number in tunables, save / load preset, reset, copy JSON | done (M2) |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
