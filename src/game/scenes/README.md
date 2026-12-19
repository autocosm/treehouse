# game/scenes/

Each scene is a plain object with `enter`, `exit`, `update`, `render` (see engine/core/scenes.js).

| File | Job | Status |
| --- | --- | --- |
| [`boot.js`](boot.js) | M1 smoke test: a box that moves (`?scene=boot`) | done |
| [`play.js`](play.js) | Loads a level, its strings and additions, builds the simulation (game/sim.js), steps and draws it | done (M2-M4) |
| [`title.js`](title.js) | Title screen | stub (M8) |
| [`pause.js`](pause.js) | Pause overlay | stub (M8) |
| [`levelComplete.js`](levelComplete.js) | Level-complete screen (M3 shows a banner in play) | stub (M8) |
| [`intermission.js`](intermission.js) | Cinematic intermission between levels | stub (M8) |
| [`gameOver.js`](gameOver.js) | Lives at 0: overlay, K or L restarts the level | done (M4) |
