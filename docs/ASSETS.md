# Assets and art pipeline

Nothing is generated at runtime. Everything under `assets/` is a static file; procedural art in `src/game/art/` is baked into offscreen canvases once at level load (never `getImageData`, `filter` or `shadowBlur` during play).

| Folder | Contents | Made by |
| --- | --- | --- |
| `assets/plates/<season>/` | `far.png`, `town.png`, `near.png`, `town_lit.png`, `near_lit.png` (and `*_morning.png` in `dusk` and `lateautumn`) and `plates.json` (density, and each plate's y, w, h, mirror, lit) for 8 seasons | Figma AI images, processed by `tools/art/plates/process.py` |
| `assets/plates/skies/` | 15 skies, 1280x720 | the same script |
| `assets/sprites/` | A sheet + atlas each for Luke, raccoon, coyote, squirrel, crow; `luke_hands.png`; `props`, `gear`, `words` and `hearts` sheets with named rects; for Levels 10 to 12 (not loaded yet) `neighbor`, `inspector`, `family`, `luke_show`, `soundcheck`, `movienight`, `inspection`; `hawk`, a possible crow replacement | Figma AI images, processed by `tools/art/sprites/process.py` |
| `assets/textures/` | `wood.png`, `bark.png`, `leaves.png`, `textures.json` | the same script |
| `assets/fonts/` | `cabin-500.woff2`, `cabin-700.woff2` (Latin letters), `OFL.txt` | Cabin by Impallari Type, SIL Open Font License, from the `@fontsource/cabin` package. Loaded from the repo, never from a font service |

## Plates
The backdrop is a sky picture and three land plates, all at 2 image pixels per game pixel:

| Plate | Shows | Parallax across | Parallax up and down (`tunables.backdrop`) |
| --- | --- | --- | --- |
| sky | The whole frame | 0 | 0 |
| far | The valley from its ridge down | 0.1 | 0.02 |
| town | The skyline, on a bank of treetops | 0.3 | 0.12 |
| near | The street, or the back lots, with a ground strip below | 0.5 | 0.5 |

The valley and the town sink more slowly than the street, so climbing opens a view over the roofs.

**Seasons and hours.** A theme (`data/themes/*.json`) names a land set (`plates`) and a sky for each part of the day (`skies`: dawn, morning, day, evening, night; a missing one is the day's). `src/game/art/backdrop.js` blends the two parts of the day nearest to the clock's light. The land is one picture per season: `tint` multiplies it for dawn, evening and night, and `moonlit` lifts the valley and town a little at night. `moon` is where the night sky's moon sits, so the lighting can glow round it. Lit windows are a separate `_lit.png` that fades in after dark. Which level uses which season is in [DESIGN-DECISIONS.md](DESIGN-DECISIONS.md). `?theme=winter` shows any level in another season.

**Seams.** `far` and `near` are drawn next to their mirror image, so the seam always lines up. `town` ships at double width with its mirrored half baked in, because steeples and water towers are erased from that half (`LANDMARKS`).

**Mornings for sunset sets.** `dusk` and `lateautumn` are drawn at sunset, for levels that start in the late afternoon. Luke can sleep and wake there, so each has a `morning` sky and the same land relit by `morning.py` (`*_morning.png`; `"morning": true` in plates.json): it takes the colours of a noon set and puts daylight in the windows. The morning turns into the set's own light from noon to about 2:10 PM (`backdrop.morningUntil`, `dayFrom`). A test fails if a level starts late without one.

**First frost** has no raw pictures of its own: `frost.py` makes it from the late autumn land (less orange, white on roofs, lawns and upper edges) and the autumn sky.

**Night skies** are saved brighter than they look in play: the lighting overlay darkens the whole frame at night (`NIGHT_GAIN`).

To regenerate, put the raw Figma PNGs in a folder and run `PLATES_RAW=/path tools/build.sh --art`. The raw images are kept in the project files, not in the repo, to keep it small. To add a season: `far_`, `town_`, `near_` and `sky_<name>.png` raws, a row in `THEMES` (process.py), window boxes in `windows.py`, and a theme JSON.

## Sprites and textures
Sheets hold 2 image pixels per game pixel (`meta.density`), which matches the 1280x720 frame buffer; `hearts` (the heart meter, the heart container, acorns) holds 4, because the HUD draws at the display's own resolution. Game code keeps drawing in 640x360 game pixels. Lumber, decks, stairs, ground and trees are not sprites: they are painted at level load from the textures in the theme's colours, so any length or slope works. To regenerate, run `SPRITES_RAW=/path tools/build.sh --art`; the raw images are kept in the project files.

**Levels 10 to 12.** `tools/art/sprites/finale.py` makes these sheets ahead of the levels, one sheet of things a level, so a level can load only its own. The neighbor is the man in the hat from the fence (`neighbor1` and `neighbor2` in `props`), with a body. His seated poses put the pivot under the chair's seat, and `lawnchair` is the same chair empty. The inspector's `tub` clips are cut at the water line and stand on `hottubFull`. `film1` to `film4` fit the lit part of `tv`. The four oven stages share one scale.

**The hawk.** `hawk` has every clip `crow` has, under the same names, plus `glide`, `carry`, `scream` and `peck`. To try it, load `hawk` in the crow's place in `src/game/art/sprites.js`.

## Atlas JSON
```json
{ "meta": { "image": "luke.png", "density": 2, "frameSize": [172, 168], "pivot": [74, 165], "facing": "right" },
  "animations": { "idle": { "loop": true, "frames": [{ "x": 320, "y": 168, "head": [1.2, -73.5], "grip": [-0.5, -55.4], "ms": 620 }] } } }
```
`x`, `y`, `frameSize` and `pivot` are image pixels; the pivot is between the feet. Any other `[x, y]` key on a frame is an anchor in game pixels from the feet, facing the sheet's way: Luke has `head` (hat, overhead items), `grip` (lumber) and `hand` (what he works with), the coyote has `eye`. A key with six numbers is a patch: Luke's `hands` is `[x, y, w, h, dx, dy]`, where his hands are on `luke_hands.png` and their offset from the pivot, all in image pixels; the sheet repeats every `meta.handsStep` pixels for work gloves, rubber gloves and sore hands. `meta.facing` says which way the frames look; flip for the other. A frame may carry `"event": "step"` (or any name): the animator reports it when the frame starts, for footstep sounds.

## Fallbacks
Every image load has a coloured-box fallback (`engine/assets/fallback.js`), so a missing file never stops the game, and the game is fully playable in greybox before any art exists.
