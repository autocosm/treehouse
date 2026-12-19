# Luke's Treehouse

A 2D pixel-art platformer for the browser, about a treehouse that keeps growing long after its original purpose (a playhouse for Luke's daughter) has passed. Built on our own engines in plain HTML, CSS and JavaScript ES modules: no framework, no bundler, no package manager, no third-party code.

## Run it

```sh
python3 -m http.server 8000     # from the repo root, then open http://localhost:8000/?debug
```

Modules don't load from `file://`; any static server works (see [tools/serve.md](tools/serve.md)). Right now the game boots Level 1 (Ground Work) in greybox. A/D move, Shift or double-tap to run, K or Space to jump (hold for higher). W climbs ladders and takes a stair when held at its foot, S takes it down from the top (W/S or A/D move along it). L takes, drops, builds (hold) and wears pickups. J swings (tap, or hold and release for a big swing), repairs a weak spot (hold) and cuts a beam at the saw (hold). S + jump drops through one-way platforms. Raccoons knock beams out of your hands and bite once it gets dark; a swing scares them off. Pieces wear under load and collapse at 0 integrity. Carry 3 beams from the pile by the house, over the hill and the dip, up the three switchback flights (beams are too heavy for the ladder), and build them onto the platform. With `?debug`: backtick toggles the overlay, F2 opens the live tunables panel, Esc pauses, F3 steps a frame, F4 cycles slow motion. `?level=test-room` opens the movement test room; `?scene=boot` the M1 smoke test.

## Milestones

| # | Milestone | Status |
| --- | --- | --- |
| 1 | Skeleton | Done |
| 2 | Greybox movement | Done |
| 3 | Carrying and sockets | Done: Level 1 completable in greybox |
| 4 | Raccoon, health, failure | Done |
| 5 | Level 2 systems | Next |
| 6 | Rendering pass | Not started |
| 7 | Art and audio | Not started |
| 8 | MVP wrap | Not started |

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
