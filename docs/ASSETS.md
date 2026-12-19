# Assets and art pipeline

Nothing is generated at runtime. Everything under `assets/` is a static file; procedural art in `src/game/art/` is baked into offscreen canvases once at level load (never `getImageData`, `filter` or `shadowBlur` during play).

| Folder | Contents | Made by |
| --- | --- | --- |
| `assets/plates/<theme>/` | `sky.png`, `far.png`, `town.png`, `near.png` and `plates.json` (each plate's y, w, h) for dusk, overcast and afternoon | Figma AI images, processed by `tools/art/plates/process.py` |
| `assets/sprites/` | `luke.png` + `luke.json` (atlas), more sheets per character | `tools/art/luke_v3.py` |
| `assets/tiles/` | 32 px tilesets matching the plate palette | to do (M7) |
| `assets/fonts/` | `pixel-5x7.json`, `pixel-3x5.json` glyph rows | extracted from the sandbox v4 fonts |

## Plates
Spec layers 1-4 only (sky 0, far 0.1, town 0.3, near 0.5 parallax). Each plate is drawn next to its mirror image so the seam always lines up. Night is procedural (lit windows, stars and moon follow the clock) and fades in over the AI plates at dusk. `?plates=proc` forces procedural plates. To regenerate, put the raw Figma PNGs (`<layer>_<theme>.png`) in a folder and run `PLATES_RAW=/path tools/build.sh --art`. The raw images are kept in the project files, not in the repo, to keep it small.

## Atlas JSON
```json
{ "meta": { "image": "luke.png", "frameSize": [64, 64], "pivot": [32, 63], "facing": "right" },
  "animations": { "idle": { "loop": true, "frames": [{ "x": 0, "y": 0, "w": 64, "h": 64, "ms": 220 }] } } }
```
Frames face right; flip for left. The pivot is between the feet. Luke's atlas also has a `portrait` rect for the HUD. A frame may carry `"event": "step"` (or any name): the animator reports it when the frame starts, for footstep sounds.

## Fallbacks
Every image load has a coloured-box fallback (`engine/assets/fallback.js`), so a missing file never stops the game, and the game is fully playable in greybox before any art exists.
