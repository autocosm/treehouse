# Milestones

Each milestone ends in something playable in the browser. Don't start the next until the current one passes its check. Stub files carry `TODO(Mn)` and a `Milestone:` line in their header, so `grep -rn "TODO(M2)" src` lists the work for M2.

| # | Milestone | Done when | Main files |
| --- | --- | --- | --- |
| 1 | Skeleton | A box moves with the keys at a steady 60 updates/s; debug overlay shows FPS | engine/core, engine/input, engine/render/screen.js + renderer.js, engine/debug/overlay.js + profiler.js, engine/assets/loader.js, game/scenes/boot.js, main.js |
| 2 | Greybox movement | Movement feels right in data/levels/test-room.json with every value live-tunable (done) | engine/world/tilemap, collision, slopes, physics; engine/ecs/fsm; engine/render/camera, tiles; engine/debug/tunables-panel; game/entities/player + player-states; game/levels.js; game/scenes/play.js |
| 3 | Carrying and sockets | Level 1's goal is completable in greybox | engine/ecs/entities, components, systems; engine/ui/prompts; game/entities/material, socket, stations; game/systems/carrying, stamina, haste, checkpoints, objectives; game/progression.js; data/levels/level-01.json; data/additions/l1-* |
| 4 | Raccoon, health, failure | Every row of the failure table can be triggered | engine/structure/*; game/entities/raccoon, neighbor, pickups; game/systems/damage, structure, repair, clock, neighborAnger; game/values.js; game/scenes/gameOver.js |
| 5 | Level 2 systems | Level 2 is completable in greybox on top of a saved Level 1 | engine/world/verlet, wind; game/entities/bridge, pulley, board; game/systems/precarity; data/levels/level-02.json; data/additions/l2-* |
| 6 | Rendering pass | Greybox levels read clearly with placeholder plates | engine/render/layers, lighting, particles, pixelfont; engine/ui/*; game/ui/hud-layout.js; game/art/themes.js |
| 7 | Art and audio | Both levels are fully dressed | engine/assets/atlas; engine/render/sprite, animation; engine/audio/*; game/art/*; assets/; data/sfx |
| 8 | MVP wrap | A friend can play both levels from a fresh browser without help | engine/ui/menu; game/scenes/title, pause, levelComplete, intermission; game/save.js |

**Status**
- M1 done with the scaffold (loop, input, scaled screen, overlay, boot scene, tests).
- M2 done: tilemap, collision (X then Y, one-way, drop-through, ladder tops, hazards), 15° opt-in ramps as line segments, body physics, FSM, camera, chunked tile renderer, sky gradient, live tunables panel (F2), player with run / double-tap run / jump buffer / coyote / jump cut / air control / ladders / ramps, play scene on `data/levels/test-room.json`. Check: open `/?debug` and tune with F2.
- Everything else is a stub with its public API and JSDoc.
