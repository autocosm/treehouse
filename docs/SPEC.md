# Luke’s Treehouse — project instructions (MVP)

> **Level numbering (M10, 2026-12-19):** Breaking Ground became the new Level 1, so the old Levels 1, 2 and 3 are now Levels 2, 3 and 4 (data ids `level-0N` and `lN-*` shifted one up). Text written before M10 uses the old numbers.

Dec 18, 2026 · @Michael Crowe · updated Dec 18, 2026 with design decisions from question tracks 1–7 (see “Value model and systems”)

## Purpose and constraints

Luke’s Treehouse is a 2D pixel-art platformer played in the browser, built entirely on our own engines. It caricatures a real treehouse that keeps growing long after its original purpose (a playhouse for Luke’s daughter) has passed. Luke is in on the joke. The MVP is a two-level sandbox that proves the feel, the engines and the idea that each level’s addition persists into the next.

**Hard constraints**

- Plain HTML, CSS and JavaScript ES modules. No framework, no bundler, no transpiler, no package manager, no third-party code at build or run time.
- Runs by serving the folder from any static server (modules don’t load from `file://`). Deployable to GitHub Pages or similar as-is.
- Canvas 2D for rendering. WebGL is out of scope for the MVP.
- Desktop keyboard first. Input is mapped to actions so gamepad and touch can be added later without touching game logic.
- No AI generation at runtime. Pre-made assets (AI-generated background plates, hand-made pixel sprites) ship as static files.

**Principles**

- Greybox first: the game is fully playable with coloured rectangles before any art is loaded.
- Every feel value lives in one tunables file and can be changed live from a debug panel.
- Deterministic fixed-step simulation, so the same inputs give the same result.
- Levels and additions are data (JSON), not code.
- Small modules with one job each; no module reaches into another’s internals.

## MVP scope: Level 1–2 sandbox

The MVP is two short linear levels in one front yard, about 3–5 minutes each, plus a title screen and a level-complete screen. Level 2 is built on top of the treehouse the player finished in Level 1.

**In scope**

- Player movement: walk, run (Shift or double-tap), jump, ladders, one-way platforms, 15° stairs in switchback flights (Castlevania-style: up at the foot, down at the top), terrain hills and dips (always followed), carrying one item at a time.
- Fixed build sockets that turn delivered materials into new level geometry.
- Repair loop: weak spots, consumable supplies (nails, rope, tape), toolbox restock, saw station.
- Day clock driving sunlight; haste (rushing causes drops, worse builds, more wear); neighbor anger from night noise.
- The board (one-wheel style): momentum, balance, charge, ground outlet.
- Buildable crate pulley (Level 2) for loads too heavy for ladders.
- Collapse with physics when an addition’s integrity hits 0; the socket reopens for a rebuild.
- Functional rewards (heart containers, defense, battery) and lag bolts; no score.
- Structural integrity meter (simple load budget).
- Rope bridge with verlet physics and a sway meter (Level 2).
- Wind as a force on the player and on loose objects (Level 2).
- One enemy type: the raccoon. (Level 3 adds the squirrel.)
- Health (hearts), lives, checkpoints, objective failure.
- Parallax layers, a tilemap, particles, a basic lighting overlay, HUD.
- Debug overlay and live tunables panel.
- Save progress and the persistent treehouse state to localStorage.
- Procedural sound effects through Web Audio.

**Out of scope for the MVP**

- Power and electrical system (planned for Level 3).
- HOA inspector stealth, neighbor dialogue trees, storm level.
- Free placement building, hub or Metroidvania structure (free roam back to earlier areas within a level is in).
- Long time scale: deliveries, seasons, weather (planned after the MVP).
- Gamepad and touch input (the input layer is ready for them).
- A level editor, WebGL. (Music was here too until Mike asked for it, 2026-12-23: see docs/MILESTONES.md.)

## Controls

Keys map to named actions in `input/bindings.js`. Game code only ever asks about actions, never keys. Left hand moves, right hand acts (J / K / L). All keys remappable in settings.

| Action | Primary key | Alternate | Notes |
| --- | --- | --- | --- |
| Move left / right | A / D | ← / → | Analog-ready: value is -1 to 1 |
| Run | Shift (hold) | Double-tap a direction | Faster, drains stamina, raises haste |
| Up: ramp / climb | W | ↑ | Hold at a ramp’s foot to take it (otherwise you walk past on level ground); climbs ladders |
| Down | S | ↓ | Climb down; S + jump drops through one-way platforms; S + interact carries the board; S + tool (hold) drives in a lag bolt |
| Jump | K | Space, Z | Buffered 100 ms; coyote time 80 ms; hold for higher jump |
| Interact | L | X | One verb per context: take, drop, build (hold), load, hoist (hold), ride, restock, wear |
| Use tool | J | C | Tap = quick swing; hold and release = big swing (costs stamina); hold at a weak spot = repair; hold at the saw = cut |
| Pause | Esc | P | Pauses the simulation, opens menu |
| Debug overlay | \` (backtick) | F1 | Collision boxes, triggers, FPS, load readout |
| Tunables panel | F2 |  | Live sliders for every value in tunables.js |
| Step one frame | F3 |  | Only while paused |
| Slow motion | F4 |  | Cycles 1x, 0.5x, 0.25x |

Debug keys are compiled in but disabled unless the URL has `?debug`.

## Physics and movement model

Movement is a kinematic platformer model, not a rigid-body sim: tight and readable by default, with modifiers that make it heavier, floatier or shakier depending on the player’s state. Units are pixels at the 640×360 internal resolution, 32 px tiles, seconds for time. Luke’s body is about 60 px tall (just under 2 tiles) and he is drawn about 74 px tall.

**Simulation rules**

- Fixed step of 1/60 s with an accumulator; rendering interpolates between the last two states.
- Collision against the tilemap resolves X then Y separately, using boxes (AABB).
- Velocities are capped so nothing moves more than half a tile per step (no tunnelling).
- Moving platforms and swinging bridge planks carry whatever stands on them.

**State modifiers** stack on the base values. Each is a multiplier set in `tunables.js`.

- **Carrying:** slower run, lower jump, slower ladder climb, longer acceleration; heavier items (by weight value) scale the penalty. Ladders allowed for light items only.
- **Height (precarity):** above a set height, horizontal acceleration drops slightly, wind force rises and the camera adds a gentle sway. Climbing high should feel exposed.
- **Wind:** a force vector with gusts from a noise curve. Stronger on bridges and high platforms, blocked by walls marked as shelter.
- **Rope bridge:** standing on it feeds its verlet chain; plank angle tilts the player’s footing and fills the sway meter.
- **Hurt:** brief knockback and 1 s of invulnerability.

**Starting tunables** (all live-editable)

| Value | Start | Unit |
| --- | --- | --- |
| gravity | 2800 | px/s² |
| maxFallSpeed | 840 | px/s |
| runSpeed | 220 | px/s |
| groundAccel / groundDecel | 1800 / 2400 | px/s² |
| airControl | 0.65 | multiplier |
| jumpVelocity (about 3.2 tiles high) | 760 | px/s |
| jumpCutMultiplier (on early release) | 0.45 | multiplier |
| coyoteTime / jumpBuffer | 0.08 / 0.10 | s |
| climbSpeed | 120 | px/s |
| carry.speedMult / carry.jumpMult | 0.7 / 0.75 | per unit of weight |
| height.precarityStart | 320 | px above ground |
| wind.baseForce / wind.gustMax | 80 / 280 | px/s² |
| bridge.segments / bridge.stiffness / bridge.damping | 12 / 0.9 / 0.985 | count / ratio / ratio |
| hurt.knockback / hurt.iFrames | 320 / 1.0 | px/s / s |
| sprint.mult / sprint.doubleTap | 1.45 / 0.25 | multiplier / s |
| slope.rampGrade / upMult / downMult | 15 / 0.94 / 1.04 | degrees / multiplier |
| stamina.carryDrain / uphillDrain / regen / recoverAt | 0.10 / 0.40 / 0.30 / 0.35 | per s / per s / per s / value |
| haste.stumbleAt / buildQualityLoss / rushedWear | 0.40 / 0.55 / 0.25 | value / fraction / per s |
| clock.dayLengthSec | 480 | s per in-game day |
| board.maxSpeed / chargeDrain / pushback | 440 / 0.035 / 0.15 | px/s / per s / charge |
| pulley.hoistSpeed / rope | 60 / 2 | px/s / rope per build |

Distances and speeds are double the first draft’s values because tiles and Luke both doubled in pixel size; movement feels the same relative to the world. Store them in `tunables.js` as tile units multiplied by `TILE` (32), so a later resolution change touches one constant.

The tunables panel can save a preset to localStorage and copy the full tunables object as JSON, so good settings get pasted back into source.

## Value model and systems (decided Dec 18, 2026)

Every state is a number, usually 0 to 1, with named bands derived from it for HUD labels, audio and simple rules (for example wind: calm, breezy, gusty, gale). Values couple: one feeds another, and the debug panel shows each chain live.

| Value | Range | Driven by | Effects |
| --- | --- | --- | --- |
| Health | Hearts in quarter steps | Damage in ¼–1 heart steps; armor and defense subtract quarters | 0 hearts: −1 life, checkpoint, small cost |
| Heart containers | Count | Functional rewards | Max hearts, kept for every later level; three in the game, 3 to 6 hearts |
| Stamina | 0–1 | Carrying, uphill, climbing, running, big swings, hoisting; rests on solid ground | At 0: no jump or climb, half speed until 0.35 |
| Lag bolts | Count, kept across levels | Found once each, at least one a level | Hold S + J on a built piece: it never wears again, in any level |
| Haste | 0–1 | Running, running with a load, racing the sunset | Stumbles drop the item where it falls; rushed builds are faster but start weaker and wear fast |
| Precarity | 0–1 | Height above ground | Less control, more wind, camera sway (never on the HUD) |
| Wind | 0–1 | Noise + scripted gusts | Pushes Luke (more when exposed), sways the bridge, wears structures; brace on the bridge (rope burn without gloves) |
| Light | 0–1 | Day clock × cloud cover | Lighting overlay; raccoon boldness = 1 − light |
| Neighbor anger | 0–1 | Hammering, building and sawing after dark | Pops up over the fence with a one-liner; HOA later |
| Integrity | 0–1 per structure | Load over capacity, wind, rain, sway, gnawing, pulled bolts, rushed builds | Weak spot below 0.7; at 0 the addition collapses and must be rebuilt |
| Sway | 0–1 | Bridge verlet motion, footing tilt, gusts | Wears the bridge above 0.55 |
| Board balance / charge | 0–1 each | Landings, rough planks, slope changes / riding | Balance 0 = bail; low charge = pushback; charge at a ground outlet |

**Repair loop.** Luke builds and also reinforces and patches. Weak spots show a world marker with what they need; off-screen weak spots show an arrow at the screen edge. Supplies (nails, rope, tape) are consumables restocked at the toolbox; the right one is used automatically with one control (hold the tool key), no menus. Older additions wear as new ones load them, which pulls Luke back to earlier areas.

**Free roam.** Luke can walk back to earlier parts of a level whenever he likes: the toolbox, the saw (one beam becomes two planks), the lumber pile.

**Time.** A day clock moves the sun. Night makes raccoons bolder and the neighbor angrier. Later levels add a longer time scale (ordering deliveries, seasons, weather).

**Rewards.** No score. Hard achievements give functional upgrades: a heart container (three in the whole game), defense, longer board battery. Lag bolts are optional pickups, scarce on purpose: each makes one built piece permanent, so the choice is which piece deserves it.

**Failure.** Hearts at 0: −1 life, back to the last checkpoint, carried item returns to its pile, −2 nails. Lives at 0: game over, the level restarts, earlier levels’ additions are kept. An addition whose integrity hits 0 collapses with physics and its socket reopens.

**UI rules.** Keep the concept-art layout (objective top-left with the clock beside it, integrity top-right, portrait and hearts bottom-left, context panels bottom-centre only when relevant: carrying, sway, wind above breezy, board). Prompts are a key glyph plus one verb and fade after a few uses. Values are felt when slight (sweat, panting, camera sway) and shown only near critical (a stamina ring beside Luke under 0.4, “!!” at high haste). Supplies show only near a toolbox, weak spot or socket.

**Story and tone.** Quirky at first, escalating in absurdity. Short one-liners only, no dialogue trees. A cinematic intermission between levels (the daughter growing up while the treehouse keeps growing). The neighbor is comic relief; the HOA arrives later.

## Engines to build from scratch

Fourteen engines, each a folder with a small public API. Build them in the order listed: each one only depends on engines above it.

| # | Engine | Responsibility | MVP depth |
| --- | --- | --- | --- |
| 1 | Core loop | Fixed-step update, render interpolation, pause, slow motion, frame step | Full |
| 2 | Input | Keyboard to actions, pressed / held / released, jump buffer | Keyboard only; gamepad stub |
| 3 | Assets | Load images, JSON and fonts with progress; missing art falls back to coloured boxes | Full |
| 4 | Tilemap | Load level JSON, tile layers, solid / one-way / ladder / hazard flags, queries | Full |
| 5 | Collision | AABB vs tiles, AABB vs AABB, triggers, one-way logic, sweep and resolve | Full; 15° slopes (opt-in ramps) |
| 6 | Physics | Body integration, state modifiers, moving-platform riding, wind field | Full |
| 7 | Verlet | Point-and-stick chains for rope bridge, crane rope, cables | Bridge only |
| 8 | Entities | Entity registry, components as plain objects, systems, spawn / despawn, tags | Full |
| 9 | State machines | Reusable FSM for player and AI | Player + raccoon |
| 10 | Structure | Socket graph, load per addition, per-structure integrity, wear, weak spots, repair, collapse | Load + wear + repair + collapse |
| 11 | Renderer | Layer stack, parallax, camera, sprites and animation, tile drawing | Full |
| 12 | Lighting and particles | Darkness overlay with light cut-outs, flashes, pooled particles | Basic |
| 13 | Audio | Web Audio mixer, procedural sound effects from parameter presets | Sound effects only (music came after the MVP) |
| 14 | UI and debug | HUD meters, objective panel, speech bubbles, menus, debug overlay, tunables panel | Full |

Persistence (save / load to localStorage) and the level and progression manager sit in the game layer, not as engines.

## Source code architecture

The code splits into three layers: `engine/` knows nothing about treehouses, `game/` holds everything specific to Luke’s Treehouse, and `data/` holds levels, additions and tunables as JSON or plain objects.

```
lukes-treehouse/
  index.html            # canvas, HUD root, <script type="module" src="src/main.js">
  styles.css            # page frame, pixel scaling, fonts
  src/
    main.js             # boot: load assets, build engines, start the loop
    engine/
      core/             # loop.js, time.js, events.js (pub/sub), rng.js
      input/            # input.js, bindings.js, keyboard.js, gamepad.js (stub)
      assets/           # loader.js, atlas.js
      world/            # tilemap.js, collision.js, physics.js, verlet.js, wind.js
      ecs/              # entities.js, components.js, fsm.js
      render/           # renderer.js, layers.js, camera.js, sprite.js, animation.js, lighting.js, particles.js, textfont.js
      audio/            # mixer.js, sfx.js
      ui/               # hud.js, widgets.js, bubbles.js, menu.js
      debug/            # overlay.js, tunables-panel.js, profiler.js
    game/
      tunables.js       # every feel value, one object, exported
      scenes/           # title.js, play.js, levelComplete.js, gameOver.js
      entities/         # player.js, raccoon.js, material.js, socket.js, bridge.js
      systems/          # carrying.js, structure.js, objectives.js, damage.js, checkpoints.js
      progression.js    # level order, unlocks, applying persistent additions
      save.js           # localStorage read / write with a version number
  data/
    levels/             # level-01.json, level-02.json
    additions/          # one JSON per treehouse addition (geometry patch + load)
    sfx/                # sound presets as JSON
  assets/
    plates/             # pre-made background layers, PNG
    sprites/            # sprite sheets + atlas JSON
    tiles/              # tilesets
    fonts/              # Cabin woff2 files + license
  tools/
    serve.md            # how to run a static server; no tooling installed
```

**Rules**

- `engine/` never imports from `game/`. Engines talk to the game through events and plain data.
- One default export or a small set of named exports per file; files stay under about 300 lines.
- No globals except one `debug` handle exposed on `window` when `?debug` is set.
- Plain objects for components; classes only where they help (loop, renderer, mixer).
- JSDoc types on public functions instead of TypeScript, so editors still help without a compiler.

## Levels and objectives

Objectives are loose for now; each level has one main goal, a few smaller objectives listed under it and one comedic beat. All of them must be done to finish the level (Mike, Dec 23, 2026).

**Level 1: Ground Work** (late afternoon, calm)

- Setting: the front yard and one oak. At the base sits the daughter’s small pink-door playhouse, the original project.
- Main objective: deliver 3 beams from the lumber pile to the build sockets in the tree, building the first real platform.
- Teaches: walk, run, jump, the 15° ramps between mezzanine landings, ladders, one-way platforms, an intermediate scaffold platform as an alternate way up, picking up and placing, carrying penalties, repair, the saw.
- Threat: raccoons that knock items out of your hands or steal a bolt; a hammer swing scares them off, or knocks one back when it lands up close.
- Also on the list: string lights and a “Keep Out Raccoons” sign. Each adds score and a little load.
- Comedic beat: the moment the platform finishes, Luke looks at the next tree.

**Level 2: Expansion Phase** (breezy, overcast)

- Setting: the Level 1 treehouse, now persistent, plus a second oak across the yard.
- Main objective: build the rope bridge to the second tree (sockets for anchor, planks, railing), then deliver 2 beams across it to frame the new platform.
- Teaches: verlet bridge, sway meter, wind gusts, carrying across a moving surface, height precarity.
- Threat: more raccoons, one chewing a bridge rope (timer pressure); gusts that push you off the bridge.
- Luke builds a crate pulley at the second platform’s edge (2 rope), then loads beams into the crate at ground level and hoists them: the way heavy items go up without a ramp.
- Also on the list: a hammock. Adds load.
- Comedic beat: a neighbor appears over the fence and asks if he’s getting a permit.

Level 3 (Electrification) is the first post-MVP level: generator, wiring and the power load meter. It is teased on the Level 2 complete screen (an extension cord snaking up the tree). The board’s ground outlet is the first hint of power.

**Level 3: Electrification** (dusk into night; built Dec 19, 2026)

- Setting: the Level 1 and 2 treehouse, plus a garden shed and a generator by the neighbor's fence. Levels build upward from here on (Mike, Dec 19): Level 3 adds a loft above the main platform.
- Main objective: frame the loft (2 planks, nailed overhead from the main platform) and its plank ladder; fuel the generator (gas can) and pull-start it; lay 3 cable runs (1 tape each): along the ground to the second oak, up its trunk, along the bridge; mount the breaker box on the main platform; hang the work lamp in the loft; switch on. Power on lights the lamp and the string lights.
- Values: generator fuel (drains faster under load), load against capacity (over it for a moment trips the breaker; L at the box resets it), fray per cable run.
- Hazards: frayed live cable sparks, adds load and shocks Luke (rubber gloves stop it; the hard hat does not); rushed cable runs start frayed; a run frayed through is a dead short that trips the breaker. The generator is loud at night (neighbor anger).
- New enemy: the squirrel. It lives on the second oak's deck, chews cable runs, throws acorns at Luke (the hard hat takes half off those that land on his head) and gets zapped when it chews through a live cable.
- New moves and gear: J with a plank in hand swings the plank (a thwack knocks a raccoon or squirrel flying; it hides longer); rubber gloves; electrical tape (toolbox) lays cable and patches frays.
- Also on the list: a mini fridge on the second oak's deck. Too heavy for ladders (crate pulley), and its compressor surges add load.
- Comedic beat: the neighbor asks if it's even grounded. Teaser: Next: Going Up.

## Success, failure and progression

A level is won when every objective on its list is done (all sockets filled, the ones outside the main goal too) and integrity is above zero. Losing health and failing an objective are separate failures with separate costs.

| Event | Trigger | Result |
| --- | --- | --- |
| Level complete | Every listed objective done, integrity > 0 | Level-complete screen, additions saved, next level unlocks |
| Lose health | A pest's attack (¼ heart for a scratch, ½ for an acorn or a peck, 1 for the coyote's bite), hazard tile, fall over a set distance | Knockback, i-frames; at 0 hearts lose a life |
| Lose a life | Hearts reach 0, a fall of a whole screen's height (however many hearts), or off the map | Respawn at last checkpoint with full hearts; carried item returns to its pile; −2 nails |
| Game over | Lives reach 0 | Restart the level from the start; previous levels’ additions are kept |
| Addition collapses | An addition’s integrity hits 0 | The pieces fall with physics, its geometry is removed and its socket reopens; rebuild it. Costs no life |
| Objective failed | A material is lost off-map with no spare, or an in-world timer runs out (e.g. bridge rope chewed through) | Restart from last checkpoint; costs no life |

**Checkpoints** are set when a socket is filled, so finished work is never lost within a level.

**Persistent additions.** Every socket, when filled, applies an addition: a JSON file that patches the tilemap (new solid or one-way tiles, ladders), spawns entities (bridge, lights) and adds load to the structure. Finishing a level writes the list of applied additions to the save. When the next level loads, `progression.js` re-applies them, in order, on top of that level’s base map, so the treehouse grows across levels.

```json
{
  "id": "l1-first-platform",
  "level": 1,
  "load": 12,
  "requires": [],
  "tiles": [{ "layer": "geometry", "x": 18, "y": 9, "w": 6, "h": 1, "type": "oneway" }],
  "spawns": [{ "type": "ladder", "x": 18, "y": 9, "h": 4 }],
  "art": { "sprite": "platform_a", "x": 576, "y": 288 }
}
```

Each level’s base map is authored with the earlier additions in place or reserved, so a re-applied addition never overlaps new geometry. This same format later supports free placement: a placed piece is just an addition with player-chosen coordinates.

## Graphics layering and rendering strategy

The game draws a 640×360 view into an offscreen canvas that holds 2 image pixels per game pixel (1280×720 since art pass 2), then scales it to the window by the largest whole number of game pixels that fits (2× at 1280×720, 3× at 1080p, 4× at 1440p, 6× at 4K), letterboxed. Smoothing is off when that number is even and on when it is odd (3× at 1080p is 1.5 screen pixels per image pixel). At this size Luke is about a fifth of the screen height, close to the concept art, and the view shows 20×11 tiles. All world positions are rounded to whole pixels at draw time to avoid shimmer.

| Order | Layer | Parallax | Source | Notes |
| --- | --- | --- | --- | --- |
| 1 | Sky | 0 | Plate | A picture per season and part of the day, blended by the clock; a code gradient is the fallback |
| 2 | Valley | 0.1 (0.02 up and down) | Plate | Fields and hills from the ridge down |
| 3 | Town | 0.3 (0.12 up and down) | Plate | Skyline, steeples, water tower, lit windows |
| 4 | Neighborhood | 0.5 | Plate | Houses, poles, yards, lit windows |
| 5 | Tree trunks and canopy behind | 0.85 | Plate or tiles | The oaks the treehouse hangs from |
| 6 | Tilemap geometry | 1 | Tiles | Collision layer and its art |
| 7 | Additions and dynamic structures | 1 | Sprites + verlet | Built platforms, rope bridge, moving parts |
| 8 | Entities | 1 | Sprites | Player, raccoons, materials, sockets, NPCs |
| 9 | Particles | 1 | Code | Sawdust, leaves, debris, rain |
| 10 | Foreground | 1.2 | Plate or sprites | Leaves and cables close to camera; fade when the player is behind them |
| 11 | Lighting overlay | 1 | Code | Darkness layer with light cut-outs; off in daylight levels |
| 12 | HUD and UI | 0 | Code + bundled sans-serif | Drawn in screen space |
| 13 | Debug overlay | 0 | Code | Boxes, triggers, labels, readouts |

**How it works**

- Each layer is an object with `parallax`, `draw(ctx, camera)` and an optional `update(dt)`. The renderer sorts by order once and draws in sequence.
- Background plates are pre-cut PNG strips wide enough to scroll; static ones are drawn once into cached canvases.
- Entities within layer 8 sort by a `z` value so the player can pass in front of or behind objects.
- Lighting: a separate half-resolution canvas (320×180) filled with the ambient darkness colour; each light erases a radial gradient from it; the result is scaled up with smoothing on (soft light is fine blurry) and drawn over the world with multiply. Lightning is a one-frame flash of that canvas.
- Camera: follows the player with a deadzone and look-ahead in the facing direction, clamps to level bounds, and supports shake and the precarity sway.
- HUD and menus use a bundled smooth sans-serif (Cabin), drawn at the display's resolution over the pixel art. DOM is used only for menus that need accessible text later.

## Performance budget

The frame is 1280×720 image pixels (921,600, four times the first version’s 640×360), still a normal size for Canvas 2D, and the expensive step (scaling to the screen) is one GPU-backed image copy whatever the window size. The target is a steady 60 fps on a 2020-era laptop with integrated graphics, with half the 16.7 ms frame left as headroom.

| Area | Budget per frame | How we stay inside it |
| --- | --- | --- |
| Simulation update | ≤ 3 ms | Fixed 60 Hz step; the rope bridge is 12 points × 8 solver passes; under 50 live entities |
| Rendering | ≤ 6 ms | About 8–10 full-screen layers of fill (≈ 9 M pixels) at internal resolution, then one scaled copy |
| Draw calls | ≤ 1,500 drawImage | Static tile layers pre-drawn into 512 px chunk canvases (4–6 draws instead of \~720 tiles); sprites from one atlas |
| Particles | ≤ 400 live | Fixed pool, no allocation per frame; rain switches to a scrolling texture past the cap |
| Lighting | ≤ 1 ms | Built at half resolution (320×180), at most 24 lights on screen |
| Image memory | ≤ 96 MB decoded (was 64 at 1× density) | Baked canvases: 36 MB in Level 1, 50 MB in Level 4, 76 MB in Level 6 (44 tiles tall), 91 MB in Level 7 (16 columns wider), which from sunset on is 97 MB, about 1 over; 84 MB in Level 8 with the whole cabin up (measured in the storm); 83 MB in Levels 9 and 10 with everything built, by day; tinted backdrop copies add up to 13 MB from sunset on (two parts of the day are kept at most); sprite sheets, textures and the backdrop pictures (about 23 MB decoded; 28 to 32 MB in Levels 2, 4 and 6, which also hold the mornings; sprite sheets and textures are 19 MB) are on top. Tile chunks are cut to the tiles they hold and empty ones are skipped |
| Load time | ≤ 2 s | Under 8 MB of PNG per level; plates load per level, not up front |

**Rules that keep it there**

- Never call `getImageData`, `ctx.filter` or `shadowBlur` during play; they are slow, especially in Safari. Bake glows into sprites or the lighting canvas.
- Round every draw position to a whole pixel and keep `imageSmoothingEnabled` off except for the lighting pass.
- Pick the integer scale from the window size times `devicePixelRatio`, so high-DPI screens stay sharp without drawing more game pixels.
- On displays above 60 Hz, keep the update at 60 Hz and only interpolate rendering.
- The debug overlay shows update ms, render ms, draw calls, live particles and decoded image memory, so a regression shows up the day it happens.

## Art pipeline

Background plates are AI-generated in advance; everything the player touches or watches move is hand-made pixel art. Nothing is generated at runtime.

- **Plates (AI, pre-made):** generated per layer at a size that downscales cleanly to 360 px tall, then reduced to the shared palette and cleaned by hand. Layers 2–5 and 10.
- **Sprites (pixel art):** Luke, raccoons, materials, sockets, bridge planks, additions. Sprite sheets with an atlas JSON (frame name, rect, duration, pivot). Luke’s frames are 64×64 px with Luke about 60 px tall; the v2 sheet has 44 frames in 13 states, drawn by \`luke64.py\` and shown in the Figma board “Luke — sprite sheet v2”. Other characters follow the same frame size.
- **Tiles:** 32 px tileset matching the plate palette.
- **Palette:** one shared palette of about 48 colours, so AI plates and hand pixels sit together. Night and dusk shifts come from the lighting layer, not repainted art.
- **Fallbacks:** every asset has a coloured-box fallback so a missing file never stops the game.
- **Concept art:** three stills in the Figma file “Luke’s Treehouse — concept art” (Level 1, Level 2, title screen) set the mood; they are reference, not shippable assets.

## Milestones and definition of done

Eight milestones, each ending in something playable in the browser. Don’t start the next until the current one passes its check.

1. **Skeleton:** index.html, loop, input, pixel-perfect scaled canvas, debug overlay with FPS. Done when a box moves with the keys at a steady 60 updates per second.
2. **Greybox movement:** tilemap from JSON, collision, run, jump, ladders, one-way platforms, tunables panel. Done when movement feels right in a test room with every value live-tunable.
3. **Carrying and sockets:** materials, pick up, drop, place into sockets, additions patch the map, checkpoints. Done when Level 1’s goal is completable in greybox.
4. **Raccoon, health, failure:** raccoon FSM, hearts, lives, game over, objective failure, structure load and collapse. Done when every row of the failure table can be triggered.
5. **Level 2 systems:** verlet rope bridge, sway meter, wind, height precarity, persistent additions loaded from Level 1. Done when Level 2 is completable in greybox on top of a saved Level 1.
6. **Rendering pass:** layer stack, parallax, camera polish, particles, lighting overlay, HUD. Done when greybox levels read clearly with placeholder plates.
7. **Art and audio:** plates, sprites, tiles, animations, procedural sound effects. Done when both levels are fully dressed.
8. **MVP wrap:** title screen, level-complete screen, save and load, settings for volume and key remapping. Done when a friend can play both levels from a fresh browser without help.

**MVP definition of done:** both levels completable start to finish; no build step; loads in under 2 s on a typical laptop; steady 60 fps at 640×360 in Chrome, Firefox and Safari, inside every line of the performance budget; every feel value in `tunables.js`.

## Working rules for Claude

- Work one milestone at a time; propose the file list before writing code for a new milestone.
- Never add a dependency, CDN script, bundler or package.json. If something seems to need one, write the small version ourselves or ask.
- Put every new feel value in `tunables.js` and expose it in the tunables panel; never hard-code a magic number in game code.
- Keep `engine/` game-agnostic. If engine code mentions treehouses, raccoons or Luke, it belongs in `game/`.
- Every new system gets a debug view (boxes, values or a graph) in the same change.
- After each change, run it in a browser and check the console is clean before calling it done.
- When changing feel, state the old and new values and why.

## Open questions

- [x] Exact Level 1 and 2 layouts: author directly as JSON for now.
- [ ] Level editor: maybe our own in-browser editor later (Tiled ruled out to keep zero dependencies).
- [x] Structure collapse: the actual addition falls apart with physics, then must be rebuilt.
- [ ] How much does height precarity affect control before it feels unfair? (Tune in the sandbox.)
- [x] Score: none. Hard achievements give functional upgrades.
- [x] Lives: 3 lives; hearts at 0 cost a life plus a small checkpoint cost; game over restarts the level.
- [x] The daughter: cinematic intermissions between levels, light-touch in the MVP.
- [ ] Board name (avoid the “Onewheel” brand name).
- [ ] Other real people (Luke’s family) in the game: later, with Luke’s okay.
