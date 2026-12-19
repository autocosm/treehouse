# src/

All runtime code, as plain ES modules loaded straight by the browser (no build step).

| Path | Role |
| --- | --- |
| [`main.js`](main.js) | Boot: reads URL flags, builds the engines into one `game` object, registers scenes, starts the loop |
| [`engine/`](engine/README.md) | The 14 game-agnostic engines. Never imports `game/` |
| [`game/`](game/README.md) | Everything specific to Luke's Treehouse. Reaches engines only through `game/engine.js` |

`node tools/check.mjs` enforces the layering. See [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) for the step order and data flow.
