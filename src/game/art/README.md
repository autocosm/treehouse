# game/art/

Procedural art baked into offscreen canvases at level load, ported from Sandbox v4 (art_core / art_env / art_props). Nothing is painted per pixel during play: the per-frame code only calls drawImage and a few fillRects. Colours come from the theme's `art` palette in data/themes/*.json. The sky and distant plates are PNGs (assets/plates/); night is the lighting overlay.

| File | Job | Status |
| --- | --- | --- |
| [`palette.js`](palette.js) | Colour helpers, hue-shifted `ramp()`, hash and value noise (optionally wrapping, for tiling textures), ordered dither, shared wood / steel ramps | done (M7) |
| [`pixelbuffer.js`](pixelbuffer.js) | Typed-array pixel buffer (rect, fill, disc, poly, line, limb, outline; `canvas()` is the only DOM call) and the keyed bake cache; bake keys must include position (the cache outlives a level) | done (M7)  |
| [`bake-ground.js`](bake-ground.js) | Tiling soil and grass lip, terrain wedges under slopes, deck / ladder / hazard / windbreak tile art, and the tile renderer's paint hook | done (M7) |
| [`bake-env.js`](bake-env.js) | Oaks (limbs, flared trunk, layered lit canopy) sized from level decor, Luke's house (M9: with a gutter and downspout for the lights), foreground leaf clusters | done (M7, M9) |
| [`bake-props.js`](bake-props.js) | Wood boards with grain, beams, planks, lumber piles, stair ramps, bridge planks, playhouse, fence, toolbox, saw and sawhorse, crate, board, outlet, hat, gloves, token, heart, sign, scaffold | done (M7) |
| [`bake-creatures.js`](bake-creatures.js) | Raccoon frames (walk, gnaw, idle) and the neighbor's head by mood, and hands | done (M7) |
| [`bake-power.js`](bake-power.js) | Level 4: garden shed, generator, gas can, cable reel, breaker box, work lamp, mini fridge, rubber gloves, squirrel frames (walk, chew, idle, zapped) | done (Level 4) |
| [`draw-power.js`](draw-power.js) | Level 4 draws, kit or greybox: shed, generator (shakes and puffs while running), cable runs (along the live bridge), breaker (lever, trip light), lamp and its cone, fridge, sparking frays, squirrels and acorns | done (Level 4) |
| [`draw-autumn.js`](draw-autumn.js) | M14 (Level 5): crows (perched, two flight frames, a loot glint), dropped loot with a sparkle, the block and tackle (block, doubled rope, hook, slung lumber), falling leaves in screen space | done |
| [`draw-night.js`](draw-night.js) | M15 (Level 6): the coyote (trot, crouch, eyes after dark), the electric winch (motor, drum, sheave arm, hook and load), stair gates, the motion floodlight and its cone, the telescope and weather vane, the winch crate and lunch cooler items, the air horn pickup; drawn in greybox too | done |
| [`draw-express.js`](draw-express.js) | M16 (Level 7): the sycamore, the back fence and alley, the lumber truck, the back lot's mud, the board track's boardwalk berms and the kicker, the tower's framing stages, the shed outlet, the zip line, trolley and brake board, and the lumber cart with its tipping load. Fills and paths only | done (M16) |
| [`bake-trees.js`](bake-trees.js) | M9: the stair tree (tulip poplar) as a repeating trunk strip, root flare and high canopy; dormant limbs with leaf tufts; wood boards for supports; the cup hook | done (M9) |
| [`draw-trees.js`](draw-trees.js) | M9 draws: the poplar trunk tiled from the ground to above the view, limbs, canopy, supports along their line (posts with knee braces), string lights with their sag and hooks | done (M9) |
| [`kit.js`](kit.js) | `createArtKit(level, themeDef, luke)`: bakes everything a level needs once and hands out canvases; null kit = greybox. M9: poplar, limbs, boards, hook; stair posts reach the flight, deck or ground below | done (M7, M9) |
| [`draw-world.js`](draw-world.js) | Sprite versions of the world draws (decor, stations, items, pickups, raccoons, neighbor, ramps, bridge, pulley, debris). M9: the stair tree and limbs draw first, supports and hung lights via draw-trees.js; M15: Level 6 items via draw-night.js | done (M7, M9)  |
| [`luke.js`](luke.js) | Luke on his sheet: clip choice from player state, animator, hat / held item / board on top, the plank swing arc (Level 4), footstep events for sound | done (M7, Level 4) |
| [`themes.js`](themes.js) | Theme loader (data/themes + assets/plates/<theme>/), sky blended toward night by light, plate alpha by light, plate parallax | done (M6) |

Bake time and count show in the debug overlay (`baked`). If baking throws, the play scene logs a warning and draws the greybox instead.
