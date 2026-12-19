# game/systems/

Systems run in the order game/sim.js registers them: player, items, raccoons, clock, values, stamina, haste, carrying, repair, pickups, damage, structure, checkpoints, objectives, neighbor, texts, camera.

| File | Job | Status |
| --- | --- | --- |
| [`stamina.js`](stamina.js) | Drain from carrying, uphill, climbing, running; rest regen; exhausted state | done (M3) |
| [`haste.js`](haste.js) | Haste from running (more with a load); seeded stumbles drop the item | done (M3) |
| [`carrying.js`](carrying.js) | Take / drop / build (hold) / cut / restock; carry penalties; heavy items blocked from ladders; prompts | done (M3) |
| [`checkpoints.js`](checkpoints.js) | Checkpoint on socket fill; respawn returns the item to its pile and costs nails (unless an objective failed) | done (M3, M4) |
| [`objectives.js`](objectives.js) | Main goal (required sockets) and extras; level complete; objective failure when a required material is lost with no spare | done (M3, M4) |
| [`damage.js`](damage.js) | Hearts in quarters, hard hat / gloves, knockback, i-frames, fall and hazard damage, lives, game over | done (M4) |
| [`structure.js`](structure.js) | Additions become structure nodes; Luke's weight, rushed-build wear; weak-spot markers; collapse removes tiles, drops debris, cascades, reopens sockets | done (M4) |
| [`repair.js`](repair.js) | Tool key: hold at a weak spot to repair (uses nails), tap to swing, hold and release for a big swing | done (M4) |
| [`clock.js`](clock.js) | Day clock, light from sun and cloud cover, clock label | done (M4) |
| [`neighborAnger.js`](neighborAnger.js) | Night noise raises anger; the neighbor appears at the threshold | done (M4) |
| [`precarity.js`](precarity.js) | Height precarity | stub (M5) |
