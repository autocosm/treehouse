# Luke's Treehouse

A 2D pixel-art platformer for the browser, about a treehouse that keeps growing long after its original purpose (a playhouse for Luke's daughter) has passed. Built on our own engines in plain HTML, CSS and JavaScript ES modules: no framework, no bundler, no package manager, no third-party code.

## Run it

```sh
python3 -m http.server 8000     # from the repo root, then open http://localhost:8000/?debug
```

Modules don't load from `file://`; any static server works (see [tools/serve.md](tools/serve.md)). The game opens on the title screen (Continue, New game, Watch demo, Settings; left alone for 30 s, or opened with `?demo`, it plays an autoplay demo of both levels with a caption per objective, and any key returns to the title); Esc or P in a level opens the pause menu (Resume, Settings with volume, mute and key remapping, Restart level, Quit to title). Level 1 (Ground Work) is fully dressed in baked pixel art, with sound after your first key press (M mutes, `?mute` starts muted). A/D move, Shift or double-tap to run, K or Space to jump (hold for higher). W climbs ladders and takes a stair when held at its foot, S takes it down from the top (W/S or A/D move along it). L takes, drops, builds (hold) and wears pickups. J swings (tap, or hold and release for a big swing), repairs a weak spot (hold) and cuts a beam at the saw (hold). S + jump drops through one-way platforms. Raccoons knock beams out of your hands and bite once it gets dark; a swing scares them off. Pieces wear under load and collapse at 0 integrity. Carry 3 beams from the pile by the house, over the hill and the dip, up the three switchback flights (beams are too heavy for the ladder), and build them onto the platform. When it is done, the level-complete screen lists what you built and Continue plays a short intermission, then Level 2 (Expansion Phase), which starts on top of what you built: get rope at a toolbox, tie the bridge anchor and lay 3 planks (cut beams at the saw, or the plank pile), add the railing (hold S on the bridge to brace in a gust; gloves stop rope burn), build the crate pulley on the far perch, send 2 beams up in the crate (load at the ground, hold L at the top), and frame the second platform. A raccoon gnaws the anchor stake; repair it with J. The board by the house rides with L (S + L carries it) and charges at the outlet: lean with A/D to drive, lean back to brake, and once slow it pivots round to roll the other way; slopes pull it downhill. K hops; K again in the air, or W + K, jumps off and the board rolls on. Debug tools: open the page with `?debug` (or click the faint "debug" link in the bottom-right corner). A toolbar appears there with Overlay, Tunables, Pause, Step, Slow-mo and Level buttons; the keys are 1 overlay (a readout panel to the left of the game), 2 tunables (a panel to the right), 0 freeze time, 3 step a frame, 4 slow motion, 9 next level (no fn needed on a Mac; backtick and F1-F4 also work). The Level button lists every level, Level 2 on the default earlier build, the intermission, the title and the test room, and jumps straight there (it also has Demo: Level 1 / Level 2). `?level=level-02` skips the title and starts Level 2 directly (with the save's Level 1 build, or the default platforms); `?level=test-room` opens the movement test room; `?scene=boot` the M1 smoke test.

## Milestones

| # | Milestone | Status |
| --- | --- | --- |
| 1 | Skeleton | Done |
| 2 | Greybox movement | Done |
| 3 | Carrying and sockets | Done: Level 1 completable in greybox |
| 4 | Raccoon, health, failure | Done |
| 5 | Level 2 systems | Done: Level 2 completable in greybox on top of Level 1 |
| 6 | Rendering pass | Done: plates, lighting, particles, pixel-font HUD |
| 7 | Art and audio | Done: baked pixel art for the world, Luke animated, procedural sound |
| 8 | MVP wrap | Done: title, pause, settings and key remap, level complete, intermission, save v2 |
| - | Level 2 tuning | Done: 4 lumber needed, slower wear, 11 PM lights out, sleep, 11 AM delivery |
| - | Demo mode | Done: autoplay of both levels' happy paths with objective captions |

Details and checks in [docs/MILESTONES.md](docs/MILESTONES.md); per-engine status in [src/engine/README.md](src/engine/README.md).

## Build and check

```sh
node tools/check.mjs    # syntax, layering rules, JSON, tests
tools/build.sh          # shell only: checks (if Node is installed), then assemble dist/ (the folder to deploy)
tools/build.sh --art    # also regenerate art from tools/art/ (python3 + Pillow)
```

There is no compile step: `dist/` is a checked copy of `index.html`, `styles.css`, `src/`, `data/` and `assets/`.

## Layout

| Folder | What lives there |
| --- | --- |
| `src/engine/` | The 14 game-agnostic engines, one folder each with an `index.js` public API |
| `src/game/` | Everything specific to Luke's Treehouse: tunables, scenes, entities, systems, HUD layout, procedural art |
| `data/` | Levels, additions, themes, sound presets and strings, all JSON |
| `assets/` | Shipped static files: AI background plates, sprite sheets, tiles, pixel fonts |
| `tools/` | Checks, build, local server notes, and the dev-time art generators |
| `tests/` | Zero-dependency tests that run in Node and in the browser (`/tests/`) |
| `docs/` | The MVP spec, architecture, milestones, design decisions, asset pipeline |

Every folder has a README.md describing its files and their status. Start with [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), then [src/engine/README.md](src/engine/README.md).
