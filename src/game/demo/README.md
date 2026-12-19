# game/demo/

Autoplay demo mode: Luke plays each level's happy path by himself, with a caption per step that explains the objective. The autopilot presses the same actions a player would, through the demo's own scripted input (engine `createInput` with no keyboard), so the simulation is the real one, nothing is saved, and the run is the same every time (its own seeded rng). Scripts are JSON in [`data/demo/`](../../data/demo/).

| File | Job | Status |
| --- | --- | --- |
| [`navigate.js`](navigate.js) | Route planner: `floorOf` (which floor band Luke stands on), `planRoute` (cheapest chain of stairs, ladders and the bridge; ladders closed to heavy loads or when exhausted, the bridge only once built), `walkTo` (hold left / right and let go in time to brake), `navigate` (one step toward x on a floor; re-planned every step from wherever Luke is) | done |
| [`autopilot.js`](autopilot.js) | Runs a script's goal steps (`wait`, `goto`, `wear`, `restock`, `take`, `cut`, `build`) and checks each against the sim every frame. `build` fetches the material it needs (from the crate, a loose one, or a pile), restocks when short on nails or rope, and sends a load up the crate pulley when that is the only or the shorter way. Reflexes first: wait out lights-out, hop off the board, brace on the railing in a gust, set a load down and shoo a raccoon coming for it (quick or big swing), patch a weak spot in reach. A step that takes over `tunables.demo.stepTimeout` is skipped and logged. `debugAutopilot` is the overlay's DEMO section (step, goal, route, reflex, keys, skipped; magenta boxes at the planned link entries) | done |
| [`demo-mode.js`](demo-mode.js) | Scene glue: `loadDemo` (script, scripted input, seeded rng, `feed(dt)` before each sim step, the caption strip and DEMO tag), `exitPressed` (any gameplay key ends the demo; debug digits and M don't), `demoParams(level)` | done |

Flow: title (Watch demo, or `tunables.demo.attractAfter` s idle; `?demo` in the URL; Demo entries in the debug Level list) -> Level 1 -> level-complete card for `completeHold` s -> intermission -> Level 2 on the default Level 1 build -> level-complete card -> title. Any key at any point returns to the title.

Feel values in `tunables.demo`: `attractAfter`, `completeHold`, `arriveTol`, `settleSpeed`, `linkTimeout`, `stepTimeout`, `pulleyCost`, `braceSway`, `guardRange`, `repair` (1 = patch weak spots in reach), `seed`.
