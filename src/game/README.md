# src/game/

Everything specific to Luke's Treehouse. Imports engines only through [`engine.js`](engine.js).

| Path | Role | Status |
| --- | --- | --- |
| [`tunables.js`](tunables.js) | Every feel value, edited live by the F2 panel; read each step, never cached | grows each milestone |
| [`engine.js`](engine.js) | The game's single door into the engines | done |
| [`levels.js`](levels.js) | Builds a level (tilemap, stairs and terrain slopes) from data/levels JSON | done (M2) |
| [`progression.js`](progression.js) | Applies and records additions; level order (Levels 1-3); re-applying saved additions | done (M3, M5): `inheritedFor` / `applyInherited` re-apply a level's inherited additions (saved, or `defaultInherited`); `nextLevel` |
| [`values.js`](values.js) | Value model: named bands, couplings (light -> raccoon boldness, anger decay), debug readout | done (M4) |
| [`sim.js`](sim.js) | One level's simulation: state plus systems in a fixed order; no DOM, so tests run the same code | done (M3, M4) |
| [`save.js`](save.js) | localStorage save with versioning: unlocked levels and additions per level | levels + additions (M5); v2: settings (volume, mute, key remaps), the level to continue, v1 migration, new game keeps settings | done (M8) |
| [`scenes/`](scenes/README.md) | Boot, play, and the screens around it | |
| [`entities/`](entities/README.md) | Player, materials, sockets, stations, raccoon, squirrel, neighbor, pickups, bridge, pulley, board | |
| [`systems/`](systems/README.md) | Stamina, haste, carrying, checkpoints, objectives, damage, structure, clock, wind, workday, power (Level 3) | |
| [`ui/`](ui/README.md) | HUD layout and strings | |
| [`demo/`](demo/README.md) | Autoplay demo: route planner, goal-step autopilot with reflexes, scene glue | done (demo mode) |
| [`art/`](art/README.md) | Procedural art baked at load (ported from the sandbox); Level 3 power art | done (M7, Level 3) |
