# game/entities/

Things that exist in the level. Feel values come from tunables only.

| File | Job | Status |
| --- | --- | --- |
| [`player.js`](player.js) | Luke: body, FSM, timers, carry / supplies / stamina / haste / health / armor fields, greybox draw, debug view | done (M2-M4) |
| [`player-states.js`](player-states.js) | Movement FSM: ground, air, fall, climb, ramp (stairs, terrain, the bridge). Respects locked / canJump / canClimb; wind push; bracing. S on the bridge end over a ladder grabs the ladder (the second oak's ladder sits under the bridge end) | done (M2, M3, M5) |
| [`material.js`](material.js) | Carryable items with weight; dropped items fall and stay put | done (M3) |
| [`socket.js`](socket.js) | Build sockets: accepts, count, cost, prerequisites, quality | done (M3) |
| [`stations.js`](stations.js) | Lumber pile, toolbox, saw, and greybox decor (house, oak, playhouse, sign, lights, outlet, hammock) | done (M3, M5) |
| [`raccoon.js`](raccoon.js) | Raccoon FSM: patrol, approach, knock the item out of your hands, steal a nail, bite when bold (dark), retreat, flee from a swing, hide; gnaw a stake (M5) | done (M4, M5) |
| [`neighbor.js`](neighbor.js) | Neighbor over the fence: pops up with a one-liner when anger peaks | done (M4) |
| [`pickups.js`](pickups.js) | Hard hat and gloves (L to wear), strength tokens (3 = a step), heart containers | done (M4) |
| [`bridge.js`](bridge.js) | Rope bridge from three sockets (anchor ropes, 3 planks, railing): verlet deck pushed into the level's ramps as a walkable surface; wind lift, Luke's weight, sway (wear + stumbles), brace on the railing with S (rope burn without gloves), ground stake for gnawing; debug view | done (M5) |
| [`pulley.js`](pulley.js) | Crate pulley: load at the ground, hold L at the top to hoist (strength, stamina), take it out; empty crate lowers; debug view | done (M5) |
| [`board.js`](board.js) | The board: an item (L ride, S+L carry, too heavy for ladders); ride state with momentum, hop, balance (hard landings, rough hills, reversals), bail, charge with pushback, charging at the outlet; one-wheel turning (brake, pivot when slow), slope pull, jump off (K in the air or W + K) with the board rolling on; HUD bars, debug view | done (M5, QA fixes) |
