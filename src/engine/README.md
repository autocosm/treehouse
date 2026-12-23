# src/engine/

Fourteen engines, each a folder with an `index.js` public API. They know about pixels, bodies, tiles, chains, sounds and actions, never about treehouses (the check fails on game words here). Engines talk to the game through events and plain data.

| # | Engine | Folder | Status | Milestone |
| --- | --- | --- | --- | --- |
| 1 | Core loop | [core/](core/README.md) | Done: fixed 60 Hz loop, interpolation, pause, frame step, slow motion, events, seeded rng, scenes | M1 |
| 2 | Input | [input/](input/README.md) | Done (keyboard): actions, pressed / held / released, buffer, double tap, scripted input, runtime remap. Gamepad is a stub | M1 |
| 3 | Assets | [assets/](assets/README.md) | Done: loader, fallbacks, atlas | M1, M7 |
| 4 | Tilemap | [world/](world/README.md) | Done: flags, queries, patch / unpatch | M2 |
| 5 | Collision | [world/](world/README.md) | Done: X then Y, one-way, drop-through, ladder tops, hazards; stairs and terrain slopes; stair surfaces (rough, tread) | M2, M3, M10 |
| 6 | Physics | [world/](world/README.md) | Bodies, wind field, weather field, flexing surfaces and rides (lines, wheels on the ground) done | M2, M5, M13, M16, M17 |
| 7 | Verlet | [world/](world/README.md) | Done: chains, loads, lift, walkable height, sway | M5 |
| 8 | Entities | [ecs/](ecs/README.md) | Done: world, components, ordered systems | M3 |
| 9 | State machines | [ecs/](ecs/README.md) | Done | M2 |
| 10 | Structure | [structure/](structure/README.md) | Done: socket graph with load flowing down supports, integrity with wear sources, repair, debris collapse; anchor solver (what holds what up) | M4, M9 |
| 11 | Renderer | [render/](render/README.md) | Done: screen, layer stack, camera (M13: vertical look), chunked tiles with paint hook, sky gradient, parallax plates, smooth text, UI at display resolution, sprites, animation, 2x pixel density, rain and snow (M17) | M1, M2, M6, M7, M13, art pass 2, M17 |
| 12 | Lighting and particles | [render/](render/README.md) | Done: half-res lighting with coloured cut-outs and flash; pooled particles | M6 |
| 13 | Audio | [audio/](audio/README.md) | Done: mixer buses, procedural sfx presets, layered music from score JSON on a built-in synth | M7, music |
| 14 | UI and debug | [ui/](ui/README.md), [debug/](debug/README.md) | Prompts, widgets, HUD slots, bubbles, overlay, profiler, tunables panel, debug toolbar (with level jump; key 5 is the game's support view), side readout panel with meters, menus done | M1-M3, M6, M8, M9 |

Build order: each engine depends only on the ones above it.
