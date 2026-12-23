# engine/render/ · Renderer, lighting and particles (engines 11-12)

Never call getImageData, ctx.filter or shadowBlur during play; round every draw position. **Status:** done through M7 (sprites, animation, tile paint hook).

| File | Job | Status |
| --- | --- | --- |
| [`screen.js`](screen.js) | 640x360 buffer (times `density` image pixels per game pixel) scaled by the largest whole number of game pixels that fits, one copy per frame; the copy is smoothed only when that number isn't a multiple of the density; `uiCtx` takes the UI after that copy | done (M1, density: art pass 2) |
| [`renderer.js`](renderer.js) | Ordered layer stack, draw-call count; sets the density transform so layers draw in game px; `drawUi` draws the layers from `LAYER.UI_FROM` up (HUD, menus) at the display's resolution | done (M1, art pass 2) |
| [`layers.js`](layers.js) | `LAYER` order constants; `viewSize`; gradient sky (fixed stops or a function, re-baked only on change); parallax plate layer (tiled next to its mirror image or plain, any image density, its own vertical parallax from a reference view y, a changeable image with others faded over it); `mixColor` | done (M2, M6) |
| [`camera.js`](camera.js) | Deadzone, look-ahead, vertical look bias (`target.lookY`, M13), bounds clamp, shake, sway offset, interpolated pixel-snapped view | done (M2, M13) |
| [`tiles.js`](tiles.js) | Tile layer baked into 512 px chunk canvases cut to the tiles they hold (empty ones skipped), at the screen's density, re-baked when the map changes; optional `paint` hook draws tiles (greybox colours otherwise) | done (M2, M7, art pass 2) |
| [`sprite.js`](sprite.js) | `drawFrame` (atlas frame at its pivot, flip), `blit` (corner), `stand` (bottom centre), `blitPart`, `drawFrameTinted` (a flash over the sprite's shape), `drawPatch` (a small picture that belongs over a frame), `imgW` / `imgH`: all in game px whatever the image's own density | done (M7, art pass 2) |
| [`animation.js`](animation.js) | `createAnimator`: ms frame timing, loop or hold last, frame events, speed (0 freezes), restart | done (M7) |
| [`textfont.js`](textfont.js) | `createTextFont`: smooth text from a bundled font file at any scale (measure, align, check marks and arrows as strokes, equal-width digits for clocks), estimates widths without a canvas; `wrapText` | done |
| [`lighting.js`](lighting.js) | Half-resolution darkness overlay: ambient fill, coloured radial light cut-outs (max 24), multiplied over the world, lightning flash | done (M6) |
| [`particles.js`](particles.js) | Fixed pool (default 400), data presets, wind push, seeded rand passed in (render side) | done (M6) |
| [`precip.js`](precip.js) | `drawPrecip` (M17): rain streaks and snowflakes at two depths, worked out from the time alone (no pool), slanted by the wind, kept out of `covers` rects | done (M17) |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
