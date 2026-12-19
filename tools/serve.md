# Running the game locally

ES modules don't load from `file://`, so serve the repo folder over http. Any static server works; nothing is installed by this project.

```sh
python3 -m http.server 8000          # then open http://localhost:8000
npx --yes serve .                     # if you already have Node (fetches a server, not a project dependency)
```

Useful URL flags:

| Flag | Effect |
| --- | --- |
| `?debug` | Enables the debug keys (backtick / F1 overlay, F2 tunables, F3 frame step, F4 slow motion) and `window.debug` |
| `?scene=boot` | Start in a given scene (boot is the engine smoke test) |
| `?seed=7` | Seed for the simulation RNG |
| `?level=test-room` | Start a given level (from M2) |
| `?plates=proc` | Procedural plates instead of the AI plates (from M6) |

Tests run in the browser at `/tests/` or in Node with `node tests/run.js`. `node tools/check.mjs` runs every check; `tools/build.sh` checks and assembles `dist/`.
