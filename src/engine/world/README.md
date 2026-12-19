# engine/world/ · Tilemap, collision, physics, verlet (engines 4-7)

Units are pixels at 640x360 with 32 px tiles. **Status:** tilemap, collision, slopes and bodies done; verlet and wind at M5.

| File | Job | Status |
| --- | --- | --- |
| [`tilemap.js`](tilemap.js) | Tile layers from level JSON, flags (solid, oneway, ladder, hazard, shelter), queries, patch / unpatch for additions | done (M2) |
| [`collision.js`](collision.js) | Move and resolve X then Y; one-way platforms, drop-through, ladder tops as platforms, hazard contact | done (M2) |
| [`slopes.js`](slopes.js) | Slopes as line segments: opt-in stairs (Castlevania-style, pass-through from the air) and terrain hills / dips (always followed) | done (M2, M3) |
| [`physics.js`](physics.js) | Kinematic bodies: gravity, velocity caps (half a tile per step), forces, modifier stacking, interpolation | done (M2) |
| [`verlet.js`](verlet.js) | Point-and-stick chains for the rope bridge | stub (M5) |
| [`wind.js`](wind.js) | Wind field with seeded gusts and exposure | stub (M5) |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
