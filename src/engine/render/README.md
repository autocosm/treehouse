# engine/render/ · Renderer, lighting and particles (engines 11-12)

Never call getImageData, ctx.filter or shadowBlur during play; round every draw position. **Status:** greybox rendering done; art layers at M6-M7.

| File | Job | Status |
| --- | --- | --- |
| [`screen.js`](screen.js) | 640x360 buffer scaled by the largest whole number that fits, one copy per frame | done (M1) |
| [`renderer.js`](renderer.js) | Ordered layer stack, draw-call count | done (M1) |
| [`layers.js`](layers.js) | `LAYER` order constants; gradient sky (fixed stops or a function, re-baked only on change); parallax plate layer (mirror-tiled strip, vertical parallax from a reference view y, alpha); `mixColor` | done (M2, M6) |
| [`camera.js`](camera.js) | Deadzone, look-ahead, bounds clamp, shake, sway offset, interpolated pixel-snapped view | done (M2) |
| [`tiles.js`](tiles.js) | Tile layer baked into 512 px chunk canvases, re-baked when the map changes | done (M2) |
| [`sprite.js`](sprite.js) | Draw an atlas frame at a pivot with flip | stub (M7) |
| [`animation.js`](animation.js) | Frame timing, loop / hold, frame events | stub (M7) |
| [`pixelfont.js`](pixelfont.js) | Bitmap font from assets/fonts JSON: per-colour atlas baked on first use, measure without a canvas, align, lowercase fallback | done (M6) |
| [`lighting.js`](lighting.js) | Half-resolution darkness overlay: ambient fill, coloured radial light cut-outs (max 24), multiplied over the world, lightning flash | done (M6) |
| [`particles.js`](particles.js) | Fixed pool (default 400), data presets, wind push, seeded rand passed in (render side) | done (M6) |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
