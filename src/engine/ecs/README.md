# engine/ecs/ · Entities and state machines (engines 8-9)

**Status:** done.

| File | Job | Status |
| --- | --- | --- |
| [`entities.js`](entities.js) | Entity world: ids, plain-object components, tags, queued spawn / despawn, queries in spawn order | done (M3) |
| [`components.js`](components.js) | Generic component factories (position, trigger, health, sprite) | done (M3) |
| [`systems.js`](systems.js) | Ordered system runner with per-system timings | done (M3) |
| [`fsm.js`](fsm.js) | Finite state machine with enter / update / exit and time-in-state | done (M2) |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
