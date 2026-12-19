# engine/structure/ · Structure (engine 10)

Game-agnostic: nodes are ids with numbers. The game glue is `src/game/systems/structure.js`. **Status:** done (M4).

| File | Job | Status |
| --- | --- | --- |
| [`graph.js`](graph.js) | Socket graph: nodes with capacity and load, load flowing down supports, extra load (a body standing on it) | done (M4) |
| [`integrity.js`](integrity.js) | Per-node integrity 0..1, wear from overload and named sources, repair, instant damage, weak / ok / collapse events | done (M4) |
| [`collapse.js`](collapse.js) | Break a failed node's rects into spinning debris that falls, settles and fades | done (M4) |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
