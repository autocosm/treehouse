# game/art/

The world's art. Characters, items and buildings are drawn sprite sheets (assets/sprites/); ground, wood structures and trees are painted into offscreen canvases at level load from material textures (assets/textures/) in the theme's colours. Everything holds 2 image pixels per game pixel (`VIEW.density`): code still thinks in 640x360 game pixels, and `blit` / `stand` / `drawFrame` do the conversion. Nothing is painted per pixel during play. Colours come from the theme's `art` palette in data/themes/*.json. The sky and distant plates are PNGs (assets/plates/); night is the lighting overlay.

Drawn sizes are looks only: collision boxes, walk lines and levels don't depend on them.

| File | Job | Status |
| --- | --- | --- |
| [`palette.js`](palette.js) | Colour helpers, hue-shifted `ramp()`, hash and value noise (optionally wrapping, for tiling textures), ordered dither, shared wood / steel ramps | done (M7) |
| [`pixelbuffer.js`](pixelbuffer.js) | Typed-array pixel buffer at 2 pixels per game pixel (rect, fill, disc, poly, line, limb, outline take game px, halves allowed; `canvas()` is the only DOM call) and the keyed bake cache; bake keys must include position and the palette (the cache outlives a level) | done (M7, art pass 2) |
| [`textures.js`](textures.js) | Wood, bark and leaf textures read once at load as light levels; the painters lay a theme's colour ramp over them | done (art pass 2) |
| [`sprites.js`](sprites.js) | `loadArt`: the creature atlases and the prop sheet cut into named canvases; `frameAt` (clip frame by time), `tinted`, `litWindows` | done (art pass 2) |
| [`bake-ground.js`](bake-ground.js) | Tiling soil and grass lip, terrain wedges under slopes, ladder / hazard / windbreak tile art, the tile renderer's paint hook, and `deckStrip`: decks drawn as framing (4 px flooring, square joist ends 13 px apart, a 7 px bolted beam; 17 px in all). `deckStrip({ floor: false })`, tile type `frame`, is a deck with only its joists up; a deck on braced limbs has no beam, because the limbs carry it | done (M7, art pass 2) |
| [`bake-props.js`](bake-props.js) | Everything made of lumber: textured boards, beams, planks, piles, stair flights (stringer with treads on top), bridge planks, posts and timbers, nails and bolts, the outlet | done (M7, art pass 2) |
| [`draw-power.js`](draw-power.js) | Level 4 draws, kit or greybox: shed, generator (shakes and puffs while running), cable runs (along the live bridge), breaker (lever, trip light), lamp and its cone, fridge, sparking frays, squirrels and acorns | done (Level 4) |
| [`draw-autumn.js`](draw-autumn.js) | M14 (Level 5): crows (perched, two flight frames, a loot glint), dropped loot with a sparkle, the block and tackle (block, doubled rope, hook, slung lumber), falling leaves in screen space | done |
| [`draw-night.js`](draw-night.js) | M15 (Level 6): the coyote (trot, stand, stalk, lunge; the glint sits on each frame's `eye` anchor after dark), the electric winch (motor, drum, sheave arm, hook and load), stair gates, the motion floodlight and its cone, the telescope and weather vane; drawn in greybox too | done |
| [`bake-trees.js`](bake-trees.js) | Trees from the bark and leaf textures: oaks, the stair tree (tulip poplar) as a repeating trunk strip with root flare and high canopy, live and dead limbs, bushes; support boards (`SUPPORT_TH`: posts and ledgers 10 px, braces 8, knee braces 7) and the cup hook | done (M9, art pass 2) |
| [`draw-trees.js`](draw-trees.js) | M9 draws: the poplar trunk tiled from the ground to above the view, limbs, canopy, supports along their line (posts with knee braces and concrete footings at the ground), string lights with their sag and hooks | done (M9, art pass 2) |
| [`kit.js`](kit.js) | `createArtKit(level, themeDef, art)`: bakes everything a level needs once, hands out the drawn sprites, and holds the lit-window overlays; null kit = greybox | done (M7, M9, art pass 2) |
| [`draw-world.js`](draw-world.js) | Sprite versions of the world draws (decor, stations, items, pickups, raccoons, neighbor, ramps, bridge, pulley, debris). M9: the stair tree and limbs draw first, supports and hung lights via draw-trees.js; M15: Level 6 items via draw-night.js | done (M7, M9)  |
| [`draw-lines.js`](draw-lines.js) | Ropes, cables and pulley wheels drawn in place with an ink edge | done (art pass 2) |
| [`luke.js`](luke.js) | Luke on his sheet: clip choice from player state, animator, lumber behind his shoulder at the frame's `grip`, hard hat and overhead items at its `head`, the board under his feet, the plank swing arc (Level 4), footstep events for sound | done (M7, Level 4, art pass 2) |
| [`backdrop.js`](backdrop.js) | `createBackdrop(theme)`: the sky and the valley, town and street plates, changing with the clock (skies blended, land tinted, windows lit after dark), slower up-and-down parallax in the distance, where the moon is. The debug overlay's `backdrop` line shows the phase and window level | done |
| [`themes.js`](themes.js) | Theme loader (data/themes + assets/plates/), `dayPhase` (which two parts of the day to blend, by light and time), the fallback gradient sky, plate parallax | done (M6, backdrops) |

Bake time and count show in the debug overlay (`baked`). If baking throws, the play scene logs a warning and draws the greybox instead.
