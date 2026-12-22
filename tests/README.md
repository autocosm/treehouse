# tests/

Zero-dependency tests that run in Node (`node tests/run.js`, also part of `tools/check.mjs`) and in the browser (open `/tests/`). Add a test file by importing it in [`index.html`](index.html); `run.js` reads that list.

| File | Covers |
| --- | --- |
| [`harness.js`](harness.js) | `test`, `eq`, `ok`, `near`, `run` |
| [`engine/core.test.js`](engine/core.test.js) | rng, events, bands, slow motion, fixed steps |
| [`engine/input.test.js`](engine/input.test.js) | pressed / held / released, jump buffer, double tap, debug gating |
| [`engine/world.test.js`](engine/world.test.js) | tiles, landing, one-way, drop-through, walls, ladder tops, hazards, 15° ramp maths, modifiers, FSM |
| [`game/player.test.js`](game/player.test.js) | jump height and cut, run, stairs and switchbacks, terrain hills and dips, ladders, drop-through, coyote, determinism |
| [`game/helpers.js`](game/helpers.js) | Load a level's JSON, build a sim, drive it with scripted input |
| [`game/m4.test.js`](game/m4.test.js) | hearts, armor, lives, game over, fall damage, raccoon knock and scare, structure load, collapse cascade, repair, objective failure, light, neighbor |
| [`engine/m5-engine.test.js`](engine/m5-engine.test.js) | verlet sag, load, determinism; wind determinism and gusts |
| [`game/m5.test.js`](game/m5.test.js) | Level 3 inherits Level 2, rope sockets, bridge walk, sway stumble and brace, rope burn and gloves, wind exposure and shelter, gnawing and collapse, pulley, board ride / bail / carry / outlet, precarity, save, Level 3 completion |
| [`engine/m6-render.test.js`](engine/m6-render.test.js) | particle pool, wind, determinism; pixel font measure; HUD slot easing; bubbles; sky blending |
| [`game/m6.test.js`](game/m6.test.js) | effects: sawdust, the sim is untouched by effects, night lights and ambient, build puff, landing dust |
| [`engine/m7-assets-audio.test.js`](engine/m7-assets-audio.test.js) | atlas parsing and fallbacks, animator loop / hold / events / speed, luke.json clips on the grid, sfx presets resolve, audio is a silent no-op without Web Audio |
| [`game/m7.test.js`](game/m7.test.js) | palette ramps, packing, wrapping noise, dither; pixel buffer drawing without a DOM; Luke's clip choice; sound plays on jumps, landings and events and never changes the sim |
| [`game/workday.test.js`](game/workday.test.js) | Level 3 lumber count and spare, lights out and wake on day 2, nothing wears asleep, 11 AM delivery from day 2 only, an untended raccoon can't drop the bridge in one day |
| [`game/demo.test.js`](game/demo.test.js) | demo floors and routes (the Level 1 demo run is in level01.test.js); the autopilot finishes Level 2 (extras, stairs and ladder) and Level 3 (bridge, crate pulley, day 1); started at 10:30 PM it sleeps and finishes on day 2; Level 4 (loft, plank thwack, power on), and Level 4 started at 9 PM; the ladder under the bridge end can be climbed down; exit keys |
| [`game/level04.test.js`](game/level04.test.js) | Level 4 follows Level 3 and inherits both builds; plank thwack (knock back, longer hide, keeps the plank); the loft and its ladder (building up); the switch needs power, power on completes; overload trips and L resets; live fray shocks without rubber gloves, tape patches it; rushed runs start frayed; squirrel shorts a live cable and gets zapped; acorns and the hard hat; shooing the squirrel; out of gas, refuel, pull start |
| [`game/level05.test.js`](game/level05.test.js) | M14: `raise` lowers inherited additions; Level 5 inherits Levels 1-4 320 px lower; the dead limb holds flight 3 shut until pruned; the tackle takes two beams at half speed; crows steal, drop and give back loot, get shooed, roost at night; leaves re-litter decks faster in wind; the Level 5 demo finishes with nothing skipped |
| [`game/supports.test.js`](game/supports.test.js) | M9: the anchor solver; Levels 1-3 have no floating piece at the start or after any build step; the stair tree and its dormant limbs; the lights' sag and clearance; a collapsed platform takes its supports |
| [`game/board-haul.test.js`](game/board-haul.test.js) | M11: the board in Levels 1-2; a plank rides along, a beam doesn't; W rides up a flight with faster charge drain; a stall puts Luke on foot with the board at the foot; rattle rough > tread > smooth; board lanes; a bail drops the plank; the autopilot rides a plank from the curb to the top |
| [`game/hud.test.js`](game/hud.test.js) | Mike's 2026-12-22 asks: bubbles over loose items and wearables (gone once worn), plain HUD names, Level 1 nails never run out (restock fills to 10) |
| [`game/ladder.test.js`](game/ladder.test.js) | Mike's Electrification demo bug: spent on a ladder he hangs on, recovers and climbs on (S climbs down); a bail off the old ladder lands on flight A (a plain fall still passes through); lights out mid-ladder sets the plank down at the checkpoint next morning |
| [`game/limbs.test.js`](game/limbs.test.js) | M13: flex dip and break; limbs spawn as surfaces; standing dips a limb (more with a plank); overload creaks then cracks and drops Luke; a dead limb cracks under him at the tip; the brace; pruning and a branch that hurts once; grip from litter and sweeping; a beam slip; altitude and the camera's look up / down |
| [`game/loads.test.js`](game/loads.test.js) | M12: load weights; the crate stacks 3 planks and refuses a 4th, S + L unloads; heavier hoists slower and wears the rope, one beam as in M5; rushed loads spill; wind sways the crate; the rack holds 6, loads its platform, raccoons knock items off at night; done when: 3 planks up in one trip, racked, the toolbox up in the crate onto the workbench, restock at height; toolbox back on its spot; the tool bucket |
| [`game/level01.test.js`](game/level01.test.js) | M10: Breaking Ground is Level 1 with no enemies; rough stringers vs treads (speed, stamina); build order; a rushed flight wears under a beam (Q1.2); a collapsed flight goes and reopens its sockets; completion and the handrail; the Level 1 demo |
| [`game/level02.test.js`](game/level02.test.js) | take, ladder weight limit, build, interrupt, saw, respawn, Level 2 completion, carrying a beam up all three flights |
