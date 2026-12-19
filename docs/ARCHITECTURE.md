# Architecture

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
| 11 | Renderer | `engine/render/` | `createScreen`, `createRenderer`, `LAYER`, `plateLayer`, `gradientLayer`, `createCamera`, `drawFrame`, `createAnimator`, `createTileRenderer`, `createPixelFont` | M1 (screen, stack), M2, M6, M7 |
| 12 | Lighting and particles | `engine/render/lighting.js`, `particles.js` | `createLighting`, `createParticles` | M6 |
| 13 | Audio | `engine/audio/` | `createMixer`, `createSfx` | M7 |
| 14 | UI and debug | `engine/ui/`, `engine/debug/` | `widgets`, `createHud`, `createBubbles`, `createPrompts`, `createMenu`; `createOverlay`, `createTunablesPanel`, `createProfiler` | M1 (overlay), M2 (panel), M3, M6, M8 |

The spec placed the structure engine's logic in `game/systems/structure.js`. Here the game-agnostic part (socket graph, load, integrity, collapse) is its own engine folder, and `game/systems/structure.js` is only the glue that feeds it wind, sway, gnawing and rushed-build wear. Persistence and level progression stay in the game layer, as the spec says.

## One simulation step

`src/main.js` builds the engines into one `game` object and runs the fixed 60 Hz loop. The play scene (M2) steps in a fixed order so the result is deterministic:

1. `input.sample(dt)`, debug keys
2. player FSM and controller (reads tunables every step)
3. entity systems: raccoons, materials, sockets, stations, bridge, pulley, board
4. physics and collision, wind field, verlet chains
5. value couplings (`game/values.js`): stamina, haste, precarity, light, anger
6. structure: load, wear, weak spots, collapse
7. objectives, checkpoints, progression events
8. camera follow, HUD state

Render runs once per display frame with an interpolation alpha and draws the 13 spec layers (`LAYER` in `engine/render/layers.js`) in order, then the HUD and debug overlay, then one scaled copy to the screen.

## Data flow for persistent additions

A filled socket applies an addition from `data/additions/` (tile patches, spawns, load and capacity). `game/progression.js` records the ids in the save; when the next level loads, `game/levels.js` builds the base map from `data/levels/level-0N.json` and re-applies the saved additions in order, so the Level 1 treehouse stands in Level 2.

## Build

There is no compile step; the repo root runs as-is from any static server. `tools/build.sh` runs `tools/check.mjs` (syntax, layering, no global random in simulation, JSON, tests, file length) and then copies `index.html`, `styles.css`, `src/`, `data/` and `assets/` into `dist/`, the folder to deploy. `tools/build.sh --art` first regenerates the Luke sheet and the AI plates with the Python scripts in `tools/art/`.

## File tree

```
treehouse/
├── assets/
│   ├── fonts/
│   │   ├── pixel-3x5.json
│   │   └── pixel-5x7.json
│   ├── plates/   dusk/ overcast/ afternoon/: sky, far, town, near .png + plates.json
│   ├── sprites/
│   │   ├── luke.json
│   │   └── luke.png
│   └── tiles/
├── data/
│   ├── additions/
│   │   ├── l1-first-platform.json
│   │   ├── l1-keep-out-sign.json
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
│   ├── sfx/
│   │   └── presets.json
│   ├── strings/
│   │   └── en.json
│   └── themes/
│       ├── afternoon.json
│       ├── dusk.json
│       ├── night.json
│       └── overcast.json
├── docs/
│   ├── ARCHITECTURE.md
│   ├── ASSETS.md
│   ├── DESIGN-DECISIONS.md
│   ├── MILESTONES.md
│   └── SPEC.md
├── src/
│   ├── engine/
│   │   ├── assets/
│   │   │   ├── atlas.js
│   │   │   ├── fallback.js
│   │   │   ├── index.js
│   │   │   └── loader.js
│   │   ├── audio/
│   │   │   ├── index.js
│   │   │   ├── mixer.js
│   │   │   └── sfx.js
│   │   ├── core/
│   │   │   ├── events.js
│   │   │   ├── index.js
│   │   │   ├── loop.js
│   │   │   ├── math.js
│   │   │   ├── rng.js
│   │   │   ├── scenes.js
│   │   │   └── time.js
│   │   ├── debug/
│   │   │   ├── index.js
│   │   │   ├── overlay.js
│   │   │   ├── profiler.js
│   │   │   └── tunables-panel.js
│   │   ├── ecs/
│   │   │   ├── components.js
│   │   │   ├── entities.js
│   │   │   ├── fsm.js
│   │   │   ├── index.js
│   │   │   └── systems.js
│   │   ├── input/
│   │   │   ├── bindings.js
│   │   │   ├── gamepad.js
│   │   │   ├── index.js
│   │   │   ├── input.js
│   │   │   └── keyboard.js
│   │   ├── render/
│   │   │   ├── animation.js
│   │   │   ├── camera.js
│   │   │   ├── index.js
│   │   │   ├── layers.js
│   │   │   ├── lighting.js
│   │   │   ├── particles.js
│   │   │   ├── pixelfont.js
│   │   │   ├── renderer.js
│   │   │   ├── screen.js
│   │   │   ├── sprite.js
│   │   │   └── tiles.js
│   │   ├── structure/
│   │   │   ├── collapse.js
│   │   │   ├── graph.js
│   │   │   ├── index.js
│   │   │   └── integrity.js
│   │   ├── ui/
│   │   │   ├── bubbles.js
│   │   │   ├── hud.js
│   │   │   ├── index.js
│   │   │   ├── menu.js
│   │   │   ├── prompts.js
│   │   │   └── widgets.js
│   │   └── world/
│   │       ├── collision.js
│   │       ├── index.js
│   │       ├── physics.js
│   │       ├── slopes.js
│   │       ├── tilemap.js
│   │       ├── verlet.js
│   │       └── wind.js
│   ├── game/
│   │   ├── art/
│   │   │   ├── bake-env.js
│   │   │   ├── bake-props.js
│   │   │   ├── palette.js
│   │   │   ├── pixelbuffer.js
│   │   │   └── themes.js
│   │   ├── entities/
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
│   │   │   ├── boot.js
│   │   │   ├── gameOver.js
│   │   │   ├── intermission.js
│   │   │   ├── levelComplete.js
│   │   │   ├── pause.js
│   │   │   ├── play.js
│   │   │   └── title.js
│   │   ├── systems/
│   │   │   ├── carrying.js
│   │   │   ├── checkpoints.js
│   │   │   ├── clock.js
│   │   │   ├── damage.js
│   │   │   ├── haste.js
│   │   │   ├── neighborAnger.js
│   │   │   ├── objectives.js
│   │   │   ├── precarity.js
│   │   │   ├── repair.js
│   │   │   ├── stamina.js
│   │   │   └── structure.js
│   │   ├── ui/
│   │   │   ├── hud-layout.js
│   │   │   └── strings.js
│   │   ├── engine.js
│   │   ├── levels.js
│   │   ├── progression.js
│   │   ├── save.js
│   │   ├── tunables.js
│   │   └── values.js
│   └── main.js
├── tests/
│   ├── engine/
│   │   ├── core.test.js
│   │   └── input.test.js
│   ├── harness.js
│   ├── index.html
│   └── run.js
├── tools/
│   ├── art/
│   │   ├── __pycache__/
│   │   │   └── luke_sprites.cpython-313.pyc
│   │   ├── plates/
│   │   │   ├── meta_afternoon.json
│   │   │   ├── meta_dusk.json
│   │   │   ├── meta_overcast.json
│   │   │   └── process.py
│   │   ├── README.md
│   │   ├── build-art.sh
│   │   ├── luke64.py
│   │   ├── luke_sprites.py
│   │   └── luke_v3.py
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
