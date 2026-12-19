# game/systems/

Systems run in the order game/sim.js registers them: player, items, raccoons, squirrels, clock, workday, wind, values, bridge, stamina, haste, carrying, precarity, board, pulley, power, repair, pickups, damage, structure, checkpoints, objectives, neighbor, texts, camera.

| File | Job | Status |
| --- | --- | --- |
| [`stamina.js`](stamina.js) | Drain from carrying, uphill, climbing, running; rest regen; exhausted state | done (M3) |
| [`haste.js`](haste.js) | Haste from running (more with a load); seeded stumbles drop the item | done (M3) |
| [`carrying.js`](carrying.js) | Take / drop / build (hold) / cut / restock; carry penalties; heavy items blocked from ladders; prompts. M5: rope-only sockets built empty-handed, rope at the toolbox, pulley crate and board hooks. Level 4: tape at the toolbox, socket verbs and hold times, the power switch waits for power, generator and breaker interactions | done (M3, M5, Level 4) |
| [`checkpoints.js`](checkpoints.js) | Checkpoint on socket fill; respawn returns the item to its pile and costs nails (unless an objective failed) | done (M3, M4) |
| [`objectives.js`](objectives.js) | Main goal (required sockets) and extras; level complete; objective failure when a required material is lost with no spare | done (M3, M4) |
| [`damage.js`](damage.js) | Hearts in quarters, hard hat / gloves, knockback, i-frames, fall and hazard damage, lives, game over | done (M4) |
| [`structure.js`](structure.js) | Additions become structure nodes; Luke's weight, rushed-build wear; weak-spot markers; collapse removes tiles, drops debris, cascades, reopens sockets. M5: tile-less additions (the bridge) use a px `span` | done (M4, M5) |
| [`repair.js`](repair.js) | Tool key: hold at a weak spot to repair (uses nails), hold at a live fray to tape it (Level 4), tap to swing, hold and release for a big swing; with a plank in hand, tap swings the plank (thwack) | done (M4, Level 4) |
| [`power.js`](power.js) | Level 4: generator (fuel drains with load, noisy at night, refuel with a gas can, L pull-starts a stalled one), cable runs along the level's `power.route`, breaker, devices (lamp, string lights, fridge with compressor surges), load against capacity (overload or a dead short trips; L resets at the box), frays (rushed runs, squirrels) that spark, add load and shock without rubber gloves; HUD power panel, debug view | done (Level 4) |
| [`clock.js`](clock.js) | Day clock, light from sun and cloud cover, clock label | done (M4) |
| [`workday.js`](workday.js) | Lights out at 11 PM (hard stop): Luke drops his load and sleeps, the world freezes, he wakes at 7 AM next day at the checkpoint, rested. From day 2, lumber is delivered to the piles at 11 AM (level `delivery`). HUD shows the day, amber near lights out; debug shows day, hours left, delivery. Levels opt out with `"workday": false` | done (tuning) |
| [`neighborAnger.js`](neighborAnger.js) | Night noise raises anger; the neighbor appears at the threshold | done (M4) |
| [`precarity.js`](precarity.js) | Precarity 0..1 from height above solid ground: less acceleration, more wind exposure, camera sway. Never on the HUD | done (M5) |
| [`wind.js`](wind.js) | Level wind (seeded, scripted gusts) -> values.wind and Luke's push by exposure (ground, height, bridge; shelter tiles block it); HUD wind panel above breezy | done (M5) |
| [`sound.js`](sound.js) | Render-side only: plays sfx presets for sim events (hurt, build, swing, collapse, complete, neighbor) and for what Luke does (jump, land, pickup, drop, saw, footsteps from animation events, creaks when an addition is weak) | done (M7) |
| [`effects.js`](effects.js) | Render-side only (own rng, never touches the sim): particles for sawing, builds, collapse dust, landings, hurt, board, wind leaves; night lights from decor (M9: along the lights' sag, on screen only); foreground leaf clusters that fade when Luke is behind (baked clusters from the art kit in M7; the stair tree's high canopy too in M9) | done (M6, M7, M9) |
| [`supports.js`](supports.js) | M9: what holds each piece up. Builds the anchor graph (roots: ground, trunks, the house; pieces: landings, built decks, stair flights, the bridge, the string lights, posts; links: `support` decor and the ends of flights, bridge and lights) for the engine solver; `lightsPath` for hung lights; debug view (key 5) outlines every support and flags FLOATING pieces; overlay readout. Art only: play is unchanged | done (M9) |
