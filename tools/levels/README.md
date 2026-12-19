# tools/levels/

Dev-time generators for the greybox levels. They write the JSON in `data/levels/` and `data/additions/`; the game never runs them. Run from the repo root with plain `python3` (no packages).

| File | Writes | Notes |
| --- | --- | --- |
| [`trees.py`](trees.py) | (imported) | M9: the stair tree (tulip poplar), its dormant limbs, and the posts, ledgers, braces and knee braces for the scaffold, the platforms, the perch and the loft; the string lights' hook-to-gutter line |
| [`testroom.py`](testroom.py) | `data/levels/test-room.json` | Every movement case: switchbacks, hill, dip, ladders, one-ways, hazard |
| [`level02.py`](level02.py) | `data/levels/level-02.json`, `data/additions/l1-*.json` | Ground Work: yard with a hill and a dip, three 15° switchback flights, three beam sockets |
| [`level03.py`](level03.py) | `data/levels/level-03.json`, `data/additions/l2-*.json` | Expansion Phase: reads level-02.json (run level02.py first), widens it to a second oak; bridge, pulley, frame, hammock, board, outlet, wind; bridge deck takes 2 planks, `delivery` restock |
| [`level04.py`](level04.py) | `data/levels/level-04.json`, `data/additions/l3-*.json` | Electrification: reads level-03.json (run level03.py first); builds up (plank loft and ladder over the main platform), generator and shed by the fence, 3 cable runs, breaker, work lamp, switch, mini fridge extra, a squirrel on the second oak's deck |

Edit the generator, re-run it, and commit the JSON with it. Hand edits to the JSON are lost on the next run.
