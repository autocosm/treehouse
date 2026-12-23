# src/game/

Everything specific to Luke's Treehouse. Imports engines only through [`engine.js`](engine.js).

| Path | Role | Status |
| --- | --- | --- |
| [`tunables.js`](tunables.js) | Every feel value, edited live by the F2 panel; read each step, never cached | grows each milestone |
| [`engine.js`](engine.js) | The game's single door into the engines | done |
| [`levels.js`](levels.js) | Builds a level (tilemap, stairs and terrain slopes) from data/levels JSON; `left` sets the camera's left bound | done (M2) |
| [`progression.js`](progression.js) | Applies and records additions; level order (Levels 1-10; M10: Breaking Ground is Level 1); additions can lay stair flights, finish them (`rampSurface`) and rail them (`rampRail`); re-applying saved additions; M14: Level 5 (Going Up) joins the order | done (M3, M5): `inheritedFor` / `applyInherited` re-apply a level's inherited additions (saved, or `defaultInherited`); `nextLevel` |
| [`raise.js`](raise.js) | M14: taller levels. A level's `raise` {"<n>": px} lowers every addition from levels before n as the sim loads it (tiles and ladders in rows, spawn y keys in px), so the earlier yard sits under more sky | done |
| [`values.js`](values.js) | Value model: named bands, couplings (light -> raccoon boldness, anger decay), debug readout | done (M4) |
| [`sim.js`](sim.js) | One level's simulation: state plus systems in a fixed order; no DOM, so tests run the same code | done (M3, M4) |
| [`save.js`](save.js) | localStorage save with versioning: unlocked levels and additions per level | levels + additions (M5); `hearts`: which of the three heart containers he has (`bridge`, `nest`, `sycamore`; 2026-12-23); `bolts`: lag bolts found and the pieces bolted; v2: settings (volume, mute, key remaps), the level to continue, v1 migration, new game keeps settings; v3 (M10): v2 saves move every level and addition id one up, and Breaking Ground's default build stands under the later levels | done (M8, M10) |
| [`scenes/`](scenes/README.md) | Boot, play, and the screens around it | |
| [`entities/`](entities/README.md) | Player, materials, sockets, stations, raccoon, squirrel, neighbor, pickups, bridge, pulley, board | |
| [`systems/`](systems/README.md) | Stamina, haste, carrying, checkpoints, objectives, damage, structure, clock, wind, workday, power (Level 4) | |
| [`ui/`](ui/README.md) | HUD layout and strings | |
| [`demo/`](demo/README.md) | Autoplay demo: route planner, goal-step autopilot with reflexes, scene glue | done (demo mode) |
| [`art/`](art/README.md) | Procedural art baked at load (ported from the sandbox); Level 4 power art | done (M7, Level 4) |
