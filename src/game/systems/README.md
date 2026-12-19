# game/systems/

Systems run in the order game/sim.js registers them: player, items, raccoons, clock, workday, wind, values, bridge, stamina, haste, carrying, precarity, board, pulley, repair, pickups, damage, structure, checkpoints, objectives, neighbor, texts, camera.

| File | Job | Status |
| --- | --- | --- |
| [`stamina.js`](stamina.js) | Drain from carrying, uphill, climbing, running; rest regen; exhausted state | done (M3) |
| [`haste.js`](haste.js) | Haste from running (more with a load); seeded stumbles drop the item | done (M3) |
| [`carrying.js`](carrying.js) | Take / drop / build (hold) / cut / restock; carry penalties; heavy items blocked from ladders; prompts. M5: rope-only sockets built empty-handed, rope at the toolbox, pulley crate and board hooks | done (M3, M5) |
| [`checkpoints.js`](checkpoints.js) | Checkpoint on socket fill; respawn returns the item to its pile and costs nails (unless an objective failed) | done (M3, M4) |
| [`objectives.js`](objectives.js) | Main goal (required sockets) and extras; level complete; objective failure when a required material is lost with no spare | done (M3, M4) |
| [`damage.js`](damage.js) | Hearts in quarters, hard hat / gloves, knockback, i-frames, fall and hazard damage, lives, game over | done (M4) |
| [`structure.js`](structure.js) | Additions become structure nodes; Luke's weight, rushed-build wear; weak-spot markers; collapse removes tiles, drops debris, cascades, reopens sockets. M5: tile-less additions (the bridge) use a px `span` | done (M4, M5) |
| [`repair.js`](repair.js) | Tool key: hold at a weak spot to repair (uses nails), tap to swing, hold and release for a big swing | done (M4) |
| [`clock.js`](clock.js) | Day clock, light from sun and cloud cover, clock label | done (M4) |
| [`workday.js`](workday.js) | Lights out at 11 PM (hard stop): Luke drops his load and sleeps, the world freezes, he wakes at 7 AM next day at the checkpoint, rested. From day 2, lumber is delivered to the piles at 11 AM (level `delivery`). HUD shows the day, amber near lights out; debug shows day, hours left, delivery. Levels opt out with `"workday": false` | done (tuning) |
| [`neighborAnger.js`](neighborAnger.js) | Night noise raises anger; the neighbor appears at the threshold | done (M4) |
| [`precarity.js`](precarity.js) | Precarity 0..1 from height above solid ground: less acceleration, more wind exposure, camera sway. Never on the HUD | done (M5) |
| [`wind.js`](wind.js) | Level wind (seeded, scripted gusts) -> values.wind and Luke's push by exposure (ground, height, bridge; shelter tiles block it); HUD wind panel above breezy | done (M5) |
| [`sound.js`](sound.js) | Render-side only: plays sfx presets for sim events (hurt, build, swing, collapse, complete, neighbor) and for what Luke does (jump, land, pickup, drop, saw, footsteps from animation events, creaks when an addition is weak) | done (M7) |
| [`effects.js`](effects.js) | Render-side only (own rng, never touches the sim): particles for sawing, builds, collapse dust, landings, hurt, board, wind leaves; night lights from decor; foreground leaf clusters that fade when Luke is behind (baked clusters from the art kit in M7) | done (M6, M7) |
