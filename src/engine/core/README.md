# engine/core/ · Core loop (engine 1)

**Status:** done (M1).

| File | Job | Status |
| --- | --- | --- |
| [`loop.js`](loop.js) | Fixed-step loop with an accumulator; render gets an interpolation alpha; pause, frame step, `stepN` for tests | done |
| [`time.js`](time.js) | `STEP` (1/60 s), frame counter, time scale for slow motion | done |
| [`events.js`](events.js) | Tiny pub/sub bus between engines and the game | done |
| [`rng.js`](rng.js) | Seeded mulberry32 rng and a stateless 2D hash. Simulation never uses the global random | done |
| [`scenes.js`](scenes.js) | Scene stack with overlays (pause over play) | done |
| [`math.js`](math.js) | clamp, lerp, approach, band (value -> named band) | done |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
