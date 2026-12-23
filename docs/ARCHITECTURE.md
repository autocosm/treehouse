# Architecture

> **Level numbering (M10, 2026-12-19):** Breaking Ground became the new Level 1, so the old Levels 1, 2 and 3 are now Levels 2, 3 and 4 (data ids `level-0N` and `lN-*` shifted one up). Text written before M10 uses the old numbers.

How the source is organised, what depends on what, and how a build turns it into the browser game. The full design is in [SPEC.md](SPEC.md); this file is the map of the code.

## Three layers

| Layer | Knows about | Rule |
| --- | --- | --- |
| `src/engine/` | Pixels, bodies, tiles, chains, sounds, actions | Never imports `src/game/`, never mentions treehouse things. Talks to the game through events (`engine/core/events.js`) and plain data |
| `src/game/` | Luke, raccoons, sockets, beams, the value model | Imports engines only through `src/game/engine.js`, which re-exports each engine's `index.js` |
| `data/` + `assets/` | Levels, additions, themes, sfx presets, strings; images and fonts | JSON and static files only. Levels and additions are data, never code |

`node tools/check.mjs` enforces these rules, so a layering mistake fails the build.

## The 14 engines

Built in this order; each one only depends on engines above it.

| # | Engine | Folder | Public API (index.js) | Milestone |
| --- | --- | --- | --- | --- |
| 1 | Core loop | `engine/core/` | `Loop`, `createTime`, `cycleSlowMo`, `createEvents`, `createRng`, `createScenes`, math helpers | M1 (done) |
| 2 | Input | `engine/input/` | `createInput` (actions, pressed/held/released, buffer, double tap, scripted input), `DEFAULT_BINDINGS` | M1 (done) |
| 3 | Assets | `engine/assets/` | `createLoader` (images, JSON, progress, fallbacks), `createAtlas`, `fallbackImage` | M1 (loader done), M7 (atlas) |
| 4 | Tilemap | `engine/world/tilemap.js` | `createTilemap`, `FLAG` | M2 |
| 5 | Collision | `engine/world/collision.js`, `slopes.js` | `moveAndCollide`, `overlaps`, `rampHeightAt`, `snapToRamp` | M2 |
| 6 | Physics | `engine/world/physics.js`, `wind.js` | `createBody`, `integrate`, `combineModifiers`, `createWind` | M2, M5 (wind) |
| 7 | Verlet | `engine/world/verlet.js` | `createChain`, `stepChain`, `applyLoad`, `chainSway` | M5 |
| 8 | Entities | `engine/ecs/entities.js`, `components.js`, `systems.js` | `createWorld`, `components`, `createSystems` | M3 |
| 9 | State machines | `engine/ecs/fsm.js` | `createFSM` | M2 |
| 10 | Structure | `engine/structure/` | `createStructure`, `updateIntegrity`, `repair`, `collapseNode`, `stepDebris` | M4 |
| 11 | Renderer | `engine/render/` | `createScreen`, `createRenderer`, `LAYER`, `plateLayer`, `gradientLayer`, `createCamera`, `drawFrame`, `createAnimator`, `createTileRenderer`, `createTextFont`, `wrapText` | M1 (screen, stack), M2, M6, M7 |
| 12 | Lighting and particles | `engine/render/lighting.js`, `particles.js` | `createLighting`, `createParticles` | M6 |
| 13 | Audio | `engine/audio/` | `createMixer`, `createSfx` | M7 |
| 14 | UI and debug | `engine/ui/`, `engine/debug/` | `widgets`, `createHud`, `createBubbles`, `createPrompts`, `createMenu`; `createOverlay`, `createTunablesPanel`, `createProfiler`, `createDebugToolbar` | M1 (overlay), M2 (panel), M3, M6, M8 |

The spec placed the structure engine's logic in `game/systems/structure.js`. Here the game-agnostic part (socket graph, load, integrity, collapse) is its own engine folder, and `game/systems/structure.js` is only the glue that feeds it wind, sway, gnawing and rushed-build wear. Persistence and level progression stay in the game layer, as the spec says.

## One simulation step

`src/main.js` builds the engines into one `game` object and runs the fixed 60 Hz loop. The play scene (M2) steps in a fixed order so the result is deterministic:

1. `input.sample(dt)`, debug keys (main.js)
2. player: FSM and controller, which moves its own body (ground, air, fall, climb, ramp)
3. items: loose materials fall and settle
4. stamina, then haste (stumbles)
5. carrying: the one interaction in reach, timed actions (build, cut), carry penalties for the next step
6. checkpoints (respawn), objectives (level complete)
7. text timers, camera follow
8. from M4: raccoons, damage, value couplings (`game/values.js`), structure wear and collapse; from M5: wind, verlet, precarity

`createSim()` in `game/scenes/play.js` builds this state without the DOM, so tests drive the same code with scripted input.

Render runs once per display frame with an interpolation alpha and draws the 13 spec layers (`LAYER` in `engine/render/layers.js`) in order, then the HUD and debug overlay, then one scaled copy to the screen.

## Data flow for persistent additions

A filled socket applies an addition from `data/additions/` (tile patches, spawns, load and capacity). `game/scenes/play.js` records the applied ids in the save (`game/save.js`) when a level is complete; when the next level loads, `game/levels.js` builds the base map from `data/levels/level-0N.json` and `game/progression.js` (`inheritedFor`, `applyInherited`) re-applies the saved additions in order (or the level's `defaultInherited` list when there is no save), so the Level 1 treehouse stands in Level 2.

## Build

There is no compile step; the repo root runs as-is from any static server. `tools/build.sh` runs `tools/check.mjs` (syntax, layering, no global random in simulation, JSON, tests, file length) and then copies `index.html`, `styles.css`, `src/`, `data/` and `assets/` into `dist/`, the folder to deploy. `tools/build.sh --art` first regenerates the sprites, textures and AI plates with the Python scripts in `tools/art/`.

## File tree

```
treehouse/
├── assets/
│   ├── fonts/
│   │   ├── OFL.txt
│   │   └── cabin-500.woff2, cabin-700.woff2
│   ├── plates/   one folder per season: far, town, near, town_lit, near_lit .png + plates.json; skies/
│   ├── sprites/
│   │   └── luke, raccoon, coyote, squirrel, crow, hawk, props: .png + .json
│   ├── textures/   wood, bark, leaves .png + textures.json
│   └── README.md
├── data/
│   ├── additions/
│   │   ├── l1-keep-out-sign.json
│   │   ├── l1-platform-1.json
│   │   ├── l1-platform-2.json
│   │   ├── l1-platform-3.json
│   │   ├── l1-string-lights.json
│   │   ├── l2-bridge-anchor.json
│   │   ├── l2-bridge-planks.json
│   │   ├── l2-bridge-railing.json
│   │   ├── l2-hammock.json
│   │   ├── l2-pulley.json
│   │   └── l2-second-platform.json
│   ├── levels/
│   │   ├── level-01.json
│   │   ├── level-02.json
│   │   └── test-room.json
│   ├── fx/
│   │   ├── README.md
│   │   └── particles.json
│   ├── music/
│   │   └── playlist, load-bearing, sunday-carpenter, idol-hands, kigumi, plumb-bob-polka, out-of-square .json
│   ├── sfx/
│   │   └── presets.json
│   ├── strings/
│   │   └── en.json
│   ├── themes/
│   │   └── afternoon, dusk, overcast, autumn, lateautumn, frost, winter, spring, night .json
│   └── README.md
├── docs/
│   ├── ARCHITECTURE.md
│   ├── ASSETS.md
│   ├── DESIGN-DECISIONS.md
│   ├── MILESTONES.md
│   ├── README.md
│   └── SPEC.md
├── src/
│   ├── engine/
│   │   ├── assets/
│   │   │   ├── README.md
│   │   │   ├── atlas.js
│   │   │   ├── fallback.js
│   │   │   ├── index.js
│   │   │   └── loader.js
│   │   ├── audio/
│   │   │   ├── README.md
│   │   │   ├── bake-worker.js
│   │   │   ├── drums.js
│   │   │   ├── dsp.js
│   │   │   ├── index.js
│   │   │   ├── instruments.js
│   │   │   ├── mixer.js
│   │   │   ├── music.js
│   │   │   ├── score.js
│   │   │   └── sfx.js
│   │   ├── core/
│   │   │   ├── README.md
│   │   │   ├── events.js
│   │   │   ├── index.js
│   │   │   ├── loop.js
│   │   │   ├── math.js
│   │   │   ├── rng.js
│   │   │   ├── scenes.js
│   │   │   └── time.js
│   │   ├── debug/
│   │   │   ├── README.md
│   │   │   ├── index.js
│   │   │   ├── overlay.js
│   │   │   ├── profiler.js
│   │   │   ├── toolbar.js
│   │   │   └── tunables-panel.js
│   │   ├── ecs/
│   │   │   ├── README.md
│   │   │   ├── components.js
│   │   │   ├── entities.js
│   │   │   ├── fsm.js
│   │   │   ├── index.js
│   │   │   └── systems.js
│   │   ├── input/
│   │   │   ├── README.md
│   │   │   ├── bindings.js
│   │   │   ├── gamepad.js
│   │   │   ├── index.js
│   │   │   ├── input.js
│   │   │   └── keyboard.js
│   │   ├── render/
│   │   │   ├── README.md
│   │   │   ├── animation.js
│   │   │   ├── camera.js
│   │   │   ├── index.js
│   │   │   ├── layers.js
│   │   │   ├── lighting.js
│   │   │   ├── particles.js
│   │   │   ├── textfont.js
│   │   │   ├── renderer.js
│   │   │   ├── screen.js
│   │   │   ├── sprite.js
│   │   │   └── tiles.js
│   │   ├── structure/
│   │   │   ├── README.md
│   │   │   ├── collapse.js
│   │   │   ├── graph.js
│   │   │   ├── index.js
│   │   │   └── integrity.js
│   │   ├── ui/
│   │   │   ├── README.md
│   │   │   ├── bubbles.js
│   │   │   ├── hud.js
│   │   │   ├── index.js
│   │   │   ├── menu.js
│   │   │   ├── prompts.js
│   │   │   └── widgets.js
│   │   ├── world/
│   │   │   ├── README.md
│   │   │   ├── collision.js
│   │   │   ├── index.js
│   │   │   ├── physics.js
│   │   │   ├── slopes.js
│   │   │   ├── tilemap.js
│   │   │   ├── verlet.js
│   │   │   └── wind.js
│   │   └── README.md
│   ├── game/
│   │   ├── art/
│   │   │   ├── README.md
│   │   │   ├── backdrop.js
│   │   │   ├── bake-creatures.js
│   │   │   ├── bake-env.js
│   │   │   ├── bake-ground.js
│   │   │   ├── bake-props.js
│   │   │   ├── draw-world.js
│   │   │   ├── kit.js
│   │   │   ├── luke.js
│   │   │   ├── palette.js
│   │   │   ├── pixelbuffer.js
│   │   │   └── themes.js
│   │   ├── entities/
│   │   │   ├── README.md
│   │   │   ├── board.js
│   │   │   ├── bridge.js
│   │   │   ├── material.js
│   │   │   ├── neighbor.js
│   │   │   ├── pickups.js
│   │   │   ├── player-states.js
│   │   │   ├── player.js
│   │   │   ├── pulley.js
│   │   │   ├── raccoon.js
│   │   │   ├── socket.js
│   │   │   └── stations.js
│   │   ├── scenes/
│   │   │   ├── README.md
│   │   │   ├── boot.js
│   │   │   ├── gameOver.js
│   │   │   ├── intermission.js
│   │   │   ├── levelComplete.js
│   │   │   ├── pause.js
│   │   │   ├── play.js
│   │   │   ├── settings.js
│   │   │   └── title.js
│   │   ├── systems/
│   │   │   ├── README.md
│   │   │   ├── carrying.js
│   │   │   ├── checkpoints.js
│   │   │   ├── clock.js
│   │   │   ├── damage.js
│   │   │   ├── effects.js
│   │   │   ├── haste.js
│   │   │   ├── music.js
│   │   │   ├── neighborAnger.js
│   │   │   ├── objectives.js
│   │   │   ├── precarity.js
│   │   │   ├── repair.js
│   │   │   ├── sound.js
│   │   │   ├── stamina.js
│   │   │   ├── structure.js
│   │   │   └── wind.js
│   │   ├── ui/
│   │   │   ├── README.md
│   │   │   ├── hud-layout.js
│   │   │   ├── screens.js
│   │   │   ├── strings.js
│   │   │   └── vignette.js
│   │   ├── README.md
│   │   ├── engine.js
│   │   ├── levels.js
│   │   ├── progression.js
│   │   ├── save.js
│   │   ├── tunables.js
│   │   └── values.js
│   ├── README.md
│   └── main.js
├── tests/
│   ├── engine/
│   │   ├── core.test.js
│   │   ├── input.test.js
│   │   └── world.test.js
│   ├── game/
│   │   ├── level01.test.js
│   │   └── player.test.js
│   ├── README.md
│   ├── harness.js
│   ├── index.html
│   └── run.js
├── tools/
│   ├── art/
│   │   ├── plates/
│   │   │   ├── frost.py
│   │   │   ├── process.py
│   │   │   └── windows.py
│   │   ├── sprites/   process.py, characters.py, props.py, textures.py
│   │   ├── README.md
│   │   └── build-art.sh
│   ├── levels/
│   │   ├── README.md
│   │   ├── level01.py
│   │   ├── level02.py
│   │   └── testroom.py
│   ├── README.md
│   ├── build.sh
│   ├── check.mjs
│   └── serve.md
├── .editorconfig
├── .gitignore
├── CLAUDE.md
├── README.md
├── index.html
└── styles.css
```
