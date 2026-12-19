# game/entities/

Things that exist in the level. Feel values come from tunables only.

| File | Job | Status |
| --- | --- | --- |
| [`player.js`](player.js) | Luke: body, FSM, timers, carry / supplies / stamina / haste / health / armor fields, greybox draw, debug view | done (M2-M4) |
| [`player-states.js`](player-states.js) | Movement FSM: ground, air, fall, climb, ramp (stairs and terrain). Respects locked / canJump / canClimb | done (M2, M3) |
| [`material.js`](material.js) | Carryable items with weight; dropped items fall and stay put | done (M3) |
| [`socket.js`](socket.js) | Build sockets: accepts, count, cost, prerequisites, quality | done (M3) |
| [`stations.js`](stations.js) | Lumber pile, toolbox, saw, and greybox decor (house, oak, playhouse, sign, lights) | done (M3) |
| [`raccoon.js`](raccoon.js) | Raccoon FSM: patrol, approach, knock the item out of your hands, steal a nail, bite when bold (dark), retreat, flee from a swing, hide | done (M4) |
| [`neighbor.js`](neighbor.js) | Neighbor over the fence: pops up with a one-liner when anger peaks | done (M4) |
| [`pickups.js`](pickups.js) | Hard hat and gloves (L to wear), strength tokens (3 = a step), heart containers | done (M4) |
| [`bridge.js`](bridge.js) | Rope bridge | stub (M5) |
| [`pulley.js`](pulley.js) | Crate pulley | stub (M5) |
| [`board.js`](board.js) | The board | stub (M5) |
