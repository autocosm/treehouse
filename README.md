# Luke's Treehouse

A 2D pixel-art platformer for the browser, about a treehouse that keeps growing long after its original purpose (a playhouse for Luke's daughter) has passed. Built on our own engines in plain HTML, CSS and JavaScript ES modules: no framework, no bundler, no package manager, no third-party code.

## Run it

```sh
python3 -m http.server 8000     # from the repo root, then open http://localhost:8000/?debug
```

Modules don't load from `file://`; any static server works (see [tools/serve.md](tools/serve.md)). Right now the game boots the milestone 2 movement test room in greybox: A/D move, Shift or double-tap to run, K or Space to jump (hold for higher), W climbs ladders and takes a 15° ramp when held at its foot, S + jump drops through one-way platforms. With `?debug`: backtick toggles the overlay, F2 opens the live tunables panel, Esc pauses, F3 steps a frame, F4 cycles slow motion. `?scene=boot` runs the milestone 1 smoke test.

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

Start with [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), then [docs/MILESTONES.md](docs/MILESTONES.md).
