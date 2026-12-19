# engine/structure/ · Structure (engine 10)

Game-agnostic: nodes are ids with numbers. The game glue is `src/game/systems/structure.js`. **Status:** stub until M4.

| File | Job | Status |
| --- | --- | --- |
| [`graph.js`](graph.js) | Socket graph: nodes with capacity and load, load flowing down supports | stub (M4) |
| [`integrity.js`](integrity.js) | Per-node integrity 0..1, wear sources, repair, weak / collapse events | stub (M4) |
| [`collapse.js`](collapse.js) | Turn a failed node into falling debris and reopen its socket | stub (M4) |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
