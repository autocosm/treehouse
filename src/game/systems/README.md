# game/systems/

Systems run in the order play.js registers them: player, items, stamina, haste, carrying, checkpoints, objectives, texts, camera.

| File | Job | Status |
| --- | --- | --- |
| [`stamina.js`](stamina.js) | Drain from carrying, uphill, climbing, running; rest regen; exhausted state | done (M3) |
| [`haste.js`](haste.js) | Haste from running (more with a load); seeded stumbles drop the item | done (M3) |
| [`carrying.js`](carrying.js) | Take / drop / build (hold) / cut / restock; carry penalties; heavy items blocked from ladders; prompts | done (M3) |
| [`checkpoints.js`](checkpoints.js) | Checkpoint on socket fill; respawn returns the item to its pile and costs nails | done (M3) |
| [`objectives.js`](objectives.js) | Main goal (required sockets) and extras; level complete | done (M3) |
| [`damage.js`](damage.js) | Hearts, armor, knockback | stub (M4) |
| [`structure.js`](structure.js) | Structure engine glue: wear, weak spots, collapse | stub (M4) |
| [`repair.js`](repair.js) | Repair loop | stub (M4) |
| [`clock.js`](clock.js) | Day clock and light | stub (M4) |
| [`neighborAnger.js`](neighborAnger.js) | Night noise | stub (M4) |
| [`precarity.js`](precarity.js) | Height precarity | stub (M5) |
