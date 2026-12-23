# Running the game locally

ES modules don't load from `file://`, so serve the repo folder over http. Any static server works; nothing is installed by this project.

```sh
python3 -m http.server 8000          # then open http://localhost:8000/?debug
```

Any other static server works too (your editor's live server, `php -S localhost:8000`, `ruby -run -e httpd . -p 8000`, `busybox httpd -f -p 8000`). Nothing is installed by this project.

Useful URL flags:

| Flag | Effect |
| --- | --- |
| `?debug` | Shows the debug toolbar (bottom right) and enables the debug keys: 1 overlay, 2 tunables, 3 frame step, 4 slow motion (also backtick and F1-F4), 5 supports view, 0 time pause, 9 next level, plus `window.debug`. Without it, the faint "debug" corner link reloads with it |
| `?scene=boot` | Start in a given scene (boot is the engine smoke test) |
| `?seed=7` | Seed for the simulation RNG |
| `?demo` | Start the autoplay demo (Levels 1, 2 and 3 in turn); with `?level=level-04` the demo starts at that level |
| `?level=test-room` | Start a given level (default: the movement test room) |
| `?theme=winter` | Show the level in another season (names in data/themes/) |

Tests run in the browser at `/tests/` or in Node with `node tests/run.js`. `node tools/check.mjs` runs every check. `tools/build.sh` needs only a shell: it runs the checks when Node is present and assembles `dist/`.
