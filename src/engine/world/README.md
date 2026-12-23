# engine/world/ · Tilemap, collision, physics, verlet (engines 4-7)

Units are pixels at 640x360 with 32 px tiles. **Status:** tilemap, collision, slopes, bodies, verlet chains, wind, weather, flexing surfaces and rides done.

| File | Job | Status |
| --- | --- | --- |
| [`tilemap.js`](tilemap.js) | Tile layers from level JSON, flags (solid, oneway, ladder, hazard, shelter), queries, patch / unpatch for additions | done (M2) |
| [`collision.js`](collision.js) | Move and resolve X then Y; one-way platforms, drop-through, ladder tops as platforms, hazard contact | done (M2) |
| [`slopes.js`](slopes.js) | Slopes as line segments: opt-in stairs (Castlevania-style, pass-through from the air) and terrain hills / dips (always followed); `rampSurface` (M10: rough, tread); `terrainUnder(..., stairs)` lets a stair catch a fall from above (a bail off a ladder) | done (M2, M3, M10) |
| [`physics.js`](physics.js) | Kinematic bodies: gravity, velocity caps (half a tile per step), forces, modifier stacking, interpolation | done (M2) |
| [`verlet.js`](verlet.js) | Point-and-stick chains (pinned ends, loads, external lift, fixed iterations): `heightAt` makes one walkable; `chainSway` 0..1 | done (M5) |
| [`flex.js`](flex.js) | A flexing walkable segment (M13): dips with the moment of its loads (`give`, `stiffness`), sways with wind, wears when the stress passes 1 and breaks; `heightAt` makes it walkable, null once broken | done (M13) |
| [`ride.js`](ride.js) | Rides (M16): a line between two anchors that sags (`createLine`, `lineY`, `lineSlope`), a rider sliding along it under gravity, friction and drag up to a top speed (`stepAlong`), and `surfaceY`, the ground under a wheeled thing (terrain ramps and tile tops) | done (M16) |
| [`wind.js`](wind.js) | Wind value 0..1 from base + seeded value noise + scripted gusts; `force(exposure, base, gustMax)` | done (M5) |
| [`weather.js`](weather.js) | Weather field (M17): fronts (intensity, cold, lightning) the sky eases toward; rain and snow with squalls, wetness, ice, lying cover, seeded flashes, the push along the wind, and a sampled history for graphs | done (M17) |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
