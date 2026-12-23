# engine/assets/ · Assets (engine 3)

**Status:** done (loader M1, atlas M7).

| File | Job | Status |
| --- | --- | --- |
| [`loader.js`](loader.js) | Images, JSON and font files with progress; a missing file never throws | done |
| [`fallback.js`](fallback.js) | Coloured-box stand-ins so greybox works without art | done |
| [`atlas.js`](atlas.js) | Sprite atlas: frames, durations, pivots, frame events, named rects (portrait), image density, per-frame anchor points in game px (any [x, y] key on a frame) and patches (six numbers); unknown clips fall back; works without an image (tests) | done (M7, art pass 2) |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
