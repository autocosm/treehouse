# game/scenes/

Each scene is a plain object with `enter`, `exit`, `update`, `render` (see engine/core/scenes.js).

| File | Job | Status |
| --- | --- | --- |
| [`boot.js`](boot.js) | M1 smoke test: a box that moves (`?scene=boot`) | done |
| [`play.js`](play.js) | Loads a level, its strings and additions, builds the simulation (game/sim.js), steps and draws it. Esc / P pushes the pause menu; 2.5 s after the level-complete banner it pushes the level-complete screen; entering a level records it as the one to continue. With `demo: true` (game/demo/) the autopilot drives its own input, nothing is saved, Esc doesn't pause and any key returns to the title | done (M2-M8, demo) |
| [`title.js`](title.js) | Title screen over the yard vignette: Continue (when the save has progress), New game (keeps settings), Levels (M21: replay any level reached), Watch demo, Settings; after `tunables.demo.attractAfter` s idle the demo starts by itself. The default scene; `?level=` and `?demo` skip it | done (M8, demo) |
| [`pause.js`](pause.js) | Pause overlay: Resume, Settings, Restart level, Quit to title; Esc resumes | done (M8) |
| [`settings.js`](settings.js) | Settings overlay (from title or pause): volume, sound effects, music, mute, remap any game action (press a key; it is taken off other actions), reset keys. Saved with the game | done (M8) |
| [`levelComplete.js`](levelComplete.js) | Level-complete overlay: what this level built (not inherited), rewards, the beat line, the next-level teaser (`teaser` in the level JSON); Continue (intermission, then the next level; after the last one the ending) or Back to title. `completeSummary(sim)` is plain data for tests. In the demo it moves on by itself after `tunables.demo.completeHold` s | done (M8, demo) |
| [`intermission.js`](intermission.js) | Three text cards (`intermission.<level>` in strings) over the vignette while the treehouse grows a stage per card; K skips a card, Esc skips all; then the next level (in the demo: cards run on their own, any key returns to the title) | done (M8, demo) |
| [`ending.js`](ending.js) | M21: after Level 12: three cards while the daughter, grown, brings her child to the playhouse, then the credits, then the title. A key skips a card or hurries the credits, Esc skips it all; in the demo it runs by itself. Jump there with the debug Level list (Ending, Credits) | done (M21) |
| [`gameOver.js`](gameOver.js) | Lives at 0: overlay, K or L restarts the level | done (M4) |
