# tools/levels/

Dev-time generators for the greybox levels. They write the JSON in `data/levels/` and `data/additions/`; the game never runs them. Run from the repo root with plain `python3` (no packages).

| File | Writes | Notes |
| --- | --- | --- |
| [`testroom.py`](testroom.py) | `data/levels/test-room.json` | Every movement case: switchbacks, hill, dip, ladders, one-ways, hazard |
| [`level01.py`](level01.py) | `data/levels/level-01.json`, `data/additions/l1-*.json` | Ground Work: yard with a hill and a dip, three 15° switchback flights, three beam sockets |
| [`level02.py`](level02.py) | `data/levels/level-02.json`, `data/additions/l2-*.json` | Expansion Phase: reads level-01.json (run level01.py first), widens it to a second oak; bridge, pulley, frame, hammock, board, outlet, wind; bridge deck takes 2 planks, `delivery` restock |

Edit the generator, re-run it, and commit the JSON with it. Hand edits to the JSON are lost on the next run.
