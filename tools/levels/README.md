# tools/levels/

Dev-time generators for the greybox levels. They write the JSON in `data/levels/` and `data/additions/`; the game never runs them. Run from the repo root with plain `python3` (no packages).

| File | Writes | Notes |
| --- | --- | --- |
| [`yard.py`](yard.py) | (imported) | The shared front yard: the house on its hill, the walled-off yard left of it (`left`), the lumber piles, curb, outlet and board beside the house, the saw and toolbox at the foot of the hill (Mike, 2026-12-19: the walk to the stairs is a third of what it was); `heart_at`: the game's three heart containers |
| [`haul.py`](haul.py) | (imported) | M11: curb piles (deliveries land there) and the board-lane socket and addition for a Breaking Ground flight |
| [`trees.py`](trees.py) | (imported) | M9: the stair tree (tulip poplar), its dormant limbs, and the posts, ledgers, braces and knee braces for the scaffold, the platforms, the perch and the loft; the string lights' hook-to-gutter line |
| [`limbroom.py`](limbroom.py) | `data/levels/limb-room.json`, `data/additions/lr-limb-brace.json` | M13: 44 tiles tall; a poplar with ladders up to an active limb with litter, a thin limb you can brace with a plank, a dead limb to prune, a lookout deck |
| [`testroom.py`](testroom.py) | `data/levels/test-room.json` | Every movement case: switchbacks, hill, dip, ladders, one-ways, hazard |
| [`level01.py`](level01.py) | `data/levels/level-01.json`, `data/additions/l1-*.json` | Breaking Ground (M10): the shared yard (house, hill, dip, stair tree and its old ladder, oak); Luke frames 2 landings, lays 3 stringers, nails their treads and decks the scaffold top; handrail and string lights extras; no enemies |
| [`level02.py`](level02.py) | `data/levels/level-02.json`, `data/additions/l2-*.json` | Ground Work: reads level-01.json (run level01.py first) and inherits its stairs; three beam sockets toward the oak, the sign extra |
| [`level03.py`](level03.py) | `data/levels/level-03.json`, `data/additions/l3-*.json` | Expansion Phase: reads level-02.json (run level02.py first), widens it to a second oak; bridge, pulley, frame, hammock, board, outlet, wind; bridge deck takes 2 planks, `delivery` restock; M12: lumber rack and workbench extras |
| [`level04.py`](level04.py) | `data/levels/level-04.json`, `data/additions/l4-*.json` M12: the bucket rope extra and the bucket item. | Electrification: reads level-03.json (run level03.py first); builds up (plank loft and ladder over the main platform), generator and shed by the fence, 3 cable runs, breaker, work lamp, switch, mini fridge extra, a squirrel on the second oak's deck |
| [`level05.py`](level05.py) | `data/levels/level-05.json`, `data/additions/l5-*.json` | M14: Going Up. Reads level-04.json and writes it 10 rows lower under more sky (`raise`); spiral stair, dead limb, tackle, oak limbs and braces, second storey, crows, leaves | done |
| [`level06.py`](level06.py) | `data/levels/level-06.json`, `data/additions/l6-*.json` | M15: Crow's Nest. Reads level-05.json and writes it 12 rows lower (`raise` {"5": 320, "6": 384}); cable, winch, tower frame, crow's nest, telescope; vane, stair gate and floodlight extras; the coyote's den, the horn, the cooler, the tower kit on the main platform | done |
| [`level07.py`](level07.py) | `data/levels/level-07.json`, `data/additions/l7-*.json` | M16: Express Lane. Reads level-06.json and widens it only 16 columns (the old east wall goes); the back lot's mud with the sycamore standing in it, the back fence and alley, the cart and the truck (load, leave hour); sockets for the 2 track berms, the shed outlet, the tower (posts, beam, joists, flooring; `typeFlags` frame = one-way), the zip line, the brake board, the kicker extra |
| [`level08.py`](level08.py) | `data/levels/level-08.json`, `data/additions/l8-*.json` | M17: Storm Season. Reads level-07.json and keeps its map as it is; the `weather` block, the cabin's sockets, the battery bank, the tarp, gutters and heater extras, the storm's raccoon and squirrel |

Edit the generator, re-run it, and commit the JSON with it. Hand edits to the JSON are lost on the next run.
