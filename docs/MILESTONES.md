# Milestones

Each milestone ends in something playable in the browser. Don't start the next until the current one passes its check. Stub files carry `TODO(Mn)` and a `Milestone:` line in their header, so `grep -rn "TODO(M2)" src` lists the work for M2.

| # | Milestone | Done when | Main files |
| --- | --- | --- | --- |
| 1 | Skeleton | A box moves with the keys at a steady 60 updates/s; debug overlay shows FPS | engine/core, engine/input, engine/render/screen.js + renderer.js, engine/debug/overlay.js + profiler.js, engine/assets/loader.js, game/scenes/boot.js, main.js |
| 2 | Greybox movement | Movement feels right in data/levels/test-room.json with every value live-tunable (done) | engine/world/tilemap, collision, slopes, physics; engine/ecs/fsm; engine/render/camera, tiles; engine/debug/tunables-panel; game/entities/player + player-states; game/levels.js; game/scenes/play.js |
| 3 | Carrying and sockets | Level 1's goal is completable in greybox (done) | engine/ecs/entities, components, systems; engine/ui/prompts; game/entities/material, socket, stations; game/systems/carrying, stamina, haste, checkpoints, objectives; game/progression.js; data/levels/level-01.json; data/additions/l1-* |
| 4 | Raccoon, health, failure | Every row of the failure table can be triggered (done) | engine/structure/*; game/entities/raccoon, neighbor, pickups; game/systems/damage, structure, repair, clock, neighborAnger; game/values.js; game/scenes/gameOver.js |
| 5 | Level 2 systems | Level 2 is completable in greybox on top of a saved Level 1 | engine/world/verlet, wind; game/entities/bridge, pulley, board; game/systems/precarity; data/levels/level-02.json; data/additions/l2-* |
| 6 | Rendering pass | Greybox levels read clearly with placeholder plates | engine/render/layers, lighting, particles, pixelfont; engine/ui/*; game/ui/hud-layout.js; game/art/themes.js |
| 7 | Art and audio | Both levels are fully dressed | engine/assets/atlas; engine/render/sprite, animation; engine/audio/*; game/art/*; assets/; data/sfx |
| 8 | MVP wrap | A friend can play both levels from a fresh browser without help | engine/ui/menu; game/scenes/title, pause, levelComplete, intermission; game/save.js |

**Status**

| # | Status | Notes |
| --- | --- | --- |
| 1 | Done | Loop, input, scaled screen, overlay, boot scene |
| 2 | Done | Movement in the test room, live tunables. Stairs became Castlevania-style (W at the foot, S at the top) with 15° switchbacks; terrain hills and dips added during M3 |
| 3 | Done | Items, carrying penalties, ladder weight limit, sockets (hold to build, interruptible, rushed builds weaker), saw, toolbox, stamina, haste stumbles, checkpoints and respawn, objectives, additions patching the map, greybox HUD and prompts. Level 1 is completable in greybox (`/?debug`, or `?level=test-room` for the movement room) |
| 4 | Done | Raccoon FSM (knocks items, steals nails, bites when it's dark, flees from swings), hearts in quarters, hard hat / gloves, lives and game over, fall and hazard damage, structure load / wear / repair / collapse with debris and reopened sockets, day clock and light, neighbor anger, pickups, objective failure. Every row of the failure table can be triggered (tests/game/m4.test.js) |
| 5 | Done | Verlet rope bridge (anchor, planks, railing; sway, brace, rope burn), wind with gusts and shelter, precarity, crate pulley, the board (ride, balance, bail, charge, outlet), rope supplies, raccoon gnawing, localStorage save of applied additions, Level 2 greybox on top of Level 1 (Enter after the Level 1 banner, or `?level=level-02`). Completable in tests/game/m5.test.js |
| 6 | Done | Theme sky blended toward night by the clock, AI plates with parallax (fading at night), half-res lighting with night lights (string lights, windows), pooled particles (sawdust, dust, sparks, wind leaves), foreground leaves that fade when Luke is behind, pixel-font HUD in fading slots, speech bubbles, debug toolbar. Greybox levels read clearly day and night (screenshots in project files) |
| 7 | Done | Baked procedural art from the theme palette: grass and soil tiles, slope wedges, deck planks, ladders, windbreaks, stair flights, oaks, Luke's house, playhouse, props, piles, pickups, raccoon frames, neighbor and fence, rope bridge planks, pulley crate, foreground leaves. Luke on his v3 sheet with 13 animations (carry, climb, hammer, balance, hurt...). Procedural sound for jump, land, footsteps, pickup, drop, build, swing, saw, hurt, creak, collapse, complete, neighbor (M mutes, `?mute`). Screenshots in project files |
| 8 | Done | Title screen over a yard vignette (Continue / New game / Settings), pause menu on Esc (Resume, Settings, Restart, Quit), settings with volume, mute and key remapping saved with the game (save v2, v1 migrates), level-complete screen (built, earned, beat, Level 3 teaser), intermission cards between levels. Debug: readout panel moved beside the game with sandbox-style 0..1 meters, digit 0 freezes time, Level list on the toolbar (and 9) jumps to any level. Wind no longer slides a standing Luke (`wind.footing`). Tests in tests/engine/m8-ui.test.js and tests/game/m8.test.js |
| Tuning | Done | Level 2 balance (Mike, 2026-12-19): bridge deck takes 2 planks (lumber needed 5 -> 4, one spare plank), raccoon gnaw and bridge sway wear slowed a lot, workday with lights out at 11 PM, sleep and next-day resume, 11 AM lumber delivery from day 2. Tests in tests/game/workday.test.js |
