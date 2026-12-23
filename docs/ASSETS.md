# Assets and art pipeline

Nothing is generated at runtime. Everything under `assets/` is a static file; procedural art in `src/game/art/` is baked into offscreen canvases once at level load (never `getImageData`, `filter` or `shadowBlur` during play).

| Folder | Contents | Made by |
| --- | --- | --- |
| `assets/plates/<theme>/` | `sky.png`, `far.png`, `town.png`, `near.png` and `plates.json` (each plate's y, w, h) for dusk, overcast and afternoon | Figma AI images, processed by `tools/art/plates/process.py` |
| `assets/sprites/` | A sheet + atlas each for Luke, raccoon, coyote, squirrel, crow; `props.png` + `props.json` (named rects) | Figma AI images, processed by `tools/art/sprites/process.py` |
| `assets/textures/` | `wood.png`, `bark.png`, `leaves.png`, `textures.json` | the same script |
| `assets/fonts/` | `pixel-5x7.json`, `pixel-3x5.json` glyph rows | extracted from the sandbox v4 fonts |

## Plates
Spec layers 1-4 only (sky 0, far 0.1, town 0.3, near 0.5 parallax). Each plate is drawn next to its mirror image so the seam always lines up. Night is procedural (lit windows, stars and moon follow the clock) and fades in over the AI plates at dusk. `?plates=proc` forces procedural plates. To regenerate, put the raw Figma PNGs (`<layer>_<theme>.png`) in a folder and run `PLATES_RAW=/path tools/build.sh --art`. The raw images are kept in the project files, not in the repo, to keep it small.

## Sprites and textures
Sheets hold 2 image pixels per game pixel (`meta.density`), which matches the 1280x720 frame buffer. Game code keeps drawing in 640x360 game pixels. Lumber, decks, stairs, ground and trees are not sprites: they are painted at level load from the textures in the theme's colours, so any length or slope works. To regenerate, run `SPRITES_RAW=/path tools/build.sh --art`; the raw images are kept in the project files.

## Atlas JSON
```json
{ "meta": { "image": "luke.png", "density": 2, "frameSize": [160, 168], "pivot": [74, 165], "facing": "right" },
  "animations": { "idle": { "loop": true, "frames": [{ "x": 320, "y": 168, "head": [1.2, -73.5], "grip": [-0.5, -55.4], "ms": 620 }] } } }
```
`x`, `y`, `frameSize` and `pivot` are image pixels; the pivot is between the feet. Any other `[x, y]` key on a frame is an anchor in game pixels from the feet, facing the sheet's way: Luke has `head` (hat, overhead items) and `grip` (lumber), the coyote has `eye`. `meta.facing` says which way the frames look; flip for the other. A frame may carry `"event": "step"` (or any name): the animator reports it when the frame starts, for footstep sounds.

## Fallbacks
Every image load has a coloured-box fallback (`engine/assets/fallback.js`), so a missing file never stops the game, and the game is fully playable in greybox before any art exists.
