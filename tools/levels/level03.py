"""Level 3 greybox (Expansion Phase): Level 2's yard widened to 100 tiles, plus a second oak.
Reads data/levels/level-02.json for the shared geometry, so run level02.py first. Run from the repo
root: python3 tools/levels/level03.py. Writes data/levels/level-03.json and the l3-* additions."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from yard import built, heart_at, HOUSE, LEFT, SPAWN, at, beam_pile, plank_pile, house_front, stations
from trees import scaffold_decor, PERCH_SUPPORTS, ledger
L2 = json.load(open('data/levels/level-02.json'))
W, H, T, GY = 100, 22, 32, 640
rows = [list(r) for r in L2['layers'][0]['rows']]
w1 = len(rows[0])
for y, r in enumerate(rows):
    if y < 20: r[w1 - 1] = '.'                      # drop Level 2's right wall
    r.extend(['#' if y >= 20 else '.'] * (W - w1))  # ground continues
    if y < 20: r[W - 1] = '#'
def fill(x0, x1, y0, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): rows[y][x] = c
fill(75, 79, 12, 12, '=')   # perch in the second oak (x 2400-2560, y 384)
fill(74, 74, 12, 19, 'H')   # ladder up to the perch (light items only)
fill(84, 86, 14, 19, 's')   # under the second oak's canopy: sheltered from wind
from haul import curb, board_lane
LANE_SOCKET, LANE_ADD = board_lane(3, "b")
span = lambda x, y, w, h=8: {"x": x, "y": y, "w": w, "h": h}
objects = [
  HOUSE,
  *scaffold_decor(), *PERCH_SUPPORTS,
  {"type": "oak", "x": 2010, "y": GY, "trunkW": 80, "canopyY": 300, "canopyW": 420, "canopyH": 260},
  {"type": "oak", "x": 2690, "y": GY, "trunkW": 90, "canopyY": 280, "canopyW": 460, "canopyH": 280},
  {"type": "playhouse", "x": 1860, "y": GY},
  beam_pile(2),
  plank_pile(3),
  *stations(),
  {"type": "toolbox", "x": 2160, "y": GY},
  {"type": "lumberPile", "x": 2236, "y": GY, "material": "beam", "count": 3, "w": 96},
  *house_front(66, 116),
  {"type": "item", "kind": "hammock", **at(HOUSE["x"] + 36)},
  *curb(), LANE_SOCKET,  # M11: deliveries land at the curb; a board lane for flight B
  {"type": "socket", "id": "l3-anchor", "x": 1888, "y": 384, "w": 64, "accepts": None, "cost": {"rope": 2}, "addition": "l3-bridge-anchor", "required": True},
  {"type": "socket", "id": "l3-planks", "x": 1888, "y": 384, "w": 64, "accepts": "plank", "count": 2, "cost": {"nails": 1}, "addition": "l3-bridge-planks", "requires": ["l3-anchor"], "required": True},
  {"type": "socket", "id": "l3-railing", "x": 2400, "y": 384, "w": 48, "accepts": None, "cost": {"rope": 1}, "addition": "l3-bridge-railing", "requires": ["l3-planks"], "required": True},
  {"type": "socket", "id": "l3-pulley", "x": 2496, "y": 384, "w": 48, "accepts": None, "cost": {"rope": 2}, "addition": "l3-pulley", "required": True},
  {"type": "socket", "id": "l3-frame", "x": 2560, "y": 384, "w": 128, "accepts": "beam", "count": 2, "cost": {"nails": 2}, "ghost": {"type": "deck", "y": 384, "h": 10}, "addition": "l3-second-platform", "requires": ["l3-pulley"], "required": True},
  {"type": "socket", "id": "l3-hammock", "x": 2600, "y": 384, "w": 64, "accepts": "hammock", "addition": "l3-hammock", "requires": ["l3-frame"], "required": False},
  # M12 extras: a lumber rack on the second platform (1 beam) and a workbench on the perch for the toolbox
  {"type": "socket", "id": "l3-rack", "x": 2604, "y": 384, "w": 28, "accepts": "beam", "cost": {"nails": 1}, "addition": "l3-lumber-rack", "requires": ["l3-frame"], "required": False, "verb": "Build rack"},
  {"type": "socket", "id": "l3-bench", "x": 2456, "y": 384, "w": 40, "accepts": "toolbox", "cost": {}, "addition": "l3-workbench", "required": False, "verb": "Set up bench",
   "note": "the toolbox goes up in the crate (too heavy for ladders) and becomes the restock point up here"},
  {"type": "limb", "id": "acorn-bough-1", "x0": 1990, "y0": 238, "x1": 1840, "y1": 204, "r": 5, "state": "dormant"},
  {"type": "acornSpot", "x": 1884, "y": 214, "w": 80, "note": "over the bridge anchor"},
  {"type": "limb", "id": "acorn-bough-2", "x0": 2660, "y0": 242, "x1": 2466, "y1": 204, "r": 5, "state": "dormant"},
  {"type": "acornSpot", "x": 2512, "y": 214, "w": 80, "note": "where the bridge lands, by the pulley"},
  {"type": "limb", "id": "acorn-bough-3", "x0": 2726, "y0": 450, "x1": 2842, "y1": 408, "r": 5, "state": "dormant"},
  {"type": "acornSpot", "x": 2790, "y": 420, "w": 90, "note": "the yard behind the second oak"},
  {"type": "raccoonSpawn", "x": 2300, "y": GY, "patrol": [2080, 2500], "gnaws": "l3-bridge-anchor"},
  {"type": "neighborFence", "x": 3100, "y": GY},
  {"type": "pickup", "kind": "hat", **at(HOUSE["x"] + 26)},
  {"type": "pickup", "kind": "gloves", "x": 2120, "y": GY},
  {"type": "pickup", "kind": "bolt", "id": "bolt-3a", "x": 2470, "y": 384},
  heart_at("bridge", 384),
]
lvl = {"id": "level-03", "name": "Expansion Phase", "theme": "overcast",
  "clock": {"start": 0.45, "rate": 1, "cloud": 0.4},
  "wind": {"seed": 7, "base": 0.35, "gusts": [{"at": 40, "strength": 0.9, "duration": 3}, {"at": 95, "strength": 1.0, "duration": 4}]},
  "supplies": {"rope": True},
  "delivery": {"plank": 2, "beam": 1},  # restocked at 11 AM from day 2 (systems/workday.js)
  "tileSize": T, "width": W, "height": H, "left": LEFT, "spawn": SPAWN,
  "inherits": ["level-01", "level-02"],
  "defaultInherited": {"level-01": L2['defaultInherited']['level-01'], "level-02": built(L2)},
  "tileTypes": L2['tileTypes'], "ramps": L2['ramps'],
  "layers": [{"name": "geometry", "rows": [''.join(r) for r in rows]}],
  "objects": objects, "objectives": {"main": "l3-main", "extras": ["l3-hammock", "l3-board-lane", "l3-rack", "l3-bench"]},
  "beat": "l3.beat.permit", "teaser": "l4.teaser.extensionCord",
  "notes": "Greybox. Level 2's yard and treehouse (its saved additions are re-applied), widened to a second oak. Rope from the toolboxes builds the bridge anchor, railing and pulley; 2 planks make the bridge deck (the pile holds 3, so one spare); beams go up by the crate pulley (too heavy for the ladder) to frame the second platform. A raccoon gnaws the anchor stake; the wind gusts. Lights out at 11 PM; from day 2 lumber arrives at 11 AM."}
open('data/levels/level-03.json', 'w').write(json.dumps(lvl, indent=2) + '\n')
adds = [
  {"id": "l3-bridge-anchor", "name": "bridge anchor ropes", "load": 2, "capacity": 30, "requires": [], "span": span(2408, GY, 24),
   "spawns": [{"type": "bridgeAnchor", "ax": 1952, "ay": 384, "bx": 2400, "by": 384, "stake": {"x": 2420, "y": GY}}]},
  {"id": "l3-bridge-planks", "name": "bridge deck", "load": 6, "capacity": 20, "requires": ["l3-bridge-anchor"], "span": span(1952, 384, 448),
   "spawns": [{"type": "bridge", "segments": 12}]},
  {"id": "l3-bridge-railing", "name": "bridge railing", "load": 1, "capacity": 6, "requires": ["l3-bridge-planks"], "span": span(2140, 384, 64),
   "spawns": [{"type": "bridgeRailing"}]},
  {"id": "l3-pulley", "name": "crate pulley", "load": 3, "capacity": 12, "requires": [], "span": span(2516, 384, 48),
   "spawns": [{"type": "pulley", "x": 2540, "y": 384, "groundY": GY}]},
  {"id": "l3-second-platform", "name": "second platform", "load": 8, "capacity": 30, "requires": [],
   "tiles": [{"layer": "geometry", "x": 80, "y": 12, "w": 4, "h": 1, "type": "oneway"}], "spawns": [ledger(2630, 2662, 384, owner="l3-second-platform")]},
  {"id": "l3-lumber-rack", "name": "lumber rack", "load": 1, "capacity": 12, "requires": ["l3-second-platform"], "tiles": [],
   "spawns": [{"type": "rack", "x": 2604, "y": 384, "w": 28, "node": "l3-second-platform"}]},
  {"id": "l3-workbench", "name": "workbench", "load": 1, "capacity": 8, "requires": [], "tiles": [], "span": span(2456, 384, 40),
   "spawns": [{"type": "bench", "x": 2454, "y": 384, "w": 44}, {"type": "toolbox", "x": 2462, "y": 365}]},
  {"id": "l3-hammock", "name": "hammock", "load": 2, "capacity": 8, "requires": ["l3-second-platform"],
   "spawns": [{"type": "hammock", "x": 2600, "y": 384, "w": 64}]},
]
for a in adds:
    a = {"level": 3, "tiles": [], **a}
    open(f"data/additions/{a['id']}.json", 'w').write(json.dumps(a, indent=2) + '\n')
print('\n'.join(''.join(r) for r in rows))
open('data/additions/l3-board-lane.json', 'w').write(json.dumps(LANE_ADD, indent=2) + '\n')
