"""Level 2 greybox (Expansion Phase): Level 1's yard widened to 100 tiles, plus a second oak.
Reads data/levels/level-01.json for the shared geometry, so run level01.py first. Run from the repo
root: python3 tools/levels/level02.py. Writes data/levels/level-02.json and the l2-* additions."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from trees import scaffold_decor, PERCH_SUPPORTS, ledger
L1 = json.load(open('data/levels/level-01.json'))
W, H, T, GY = 100, 22, 32, 640
rows = [list(r) for r in L1['layers'][0]['rows']]
w1 = len(rows[0])
for y, r in enumerate(rows):
    if y < 20: r[w1 - 1] = '.'                      # drop Level 1's right wall
    r.extend(['#' if y >= 20 else '.'] * (W - w1))  # ground continues
    if y < 20: r[W - 1] = '#'
def fill(x0, x1, y0, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): rows[y][x] = c
fill(75, 79, 12, 12, '=')   # perch in the second oak (x 2400-2560, y 384)
fill(74, 74, 12, 19, 'H')   # ladder up to the perch (light items only)
fill(84, 86, 14, 19, 's')   # under the second oak's canopy: sheltered from wind
span = lambda x, y, w, h=8: {"x": x, "y": y, "w": w, "h": h}
objects = [
  {"type": "house", "x": 32, "y": GY, "w": 224, "h": 160},
  *scaffold_decor(), *PERCH_SUPPORTS,
  {"type": "oak", "x": 2010, "y": GY, "trunkW": 80, "canopyY": 300, "canopyW": 420, "canopyH": 260},
  {"type": "oak", "x": 2690, "y": GY, "trunkW": 90, "canopyY": 280, "canopyW": 460, "canopyH": 280},
  {"type": "playhouse", "x": 1860, "y": GY},
  {"type": "lumberPile", "x": 340, "y": GY, "material": "beam", "count": 2, "w": 96},
  {"type": "lumberPile", "x": 1060, "y": GY, "material": "plank", "count": 3, "w": 40},
  {"type": "saw", "x": 1130, "y": GY}, {"type": "toolbox", "x": 1220, "y": GY},
  {"type": "toolbox", "x": 2160, "y": GY},
  {"type": "lumberPile", "x": 2236, "y": GY, "material": "beam", "count": 3, "w": 96},
  {"type": "outlet", "x": 200, "y": GY}, {"type": "board", "x": 250, "y": GY},
  {"type": "item", "kind": "hammock", "x": 150, "y": GY},
  {"type": "socket", "id": "l2-anchor", "x": 1888, "y": 384, "w": 64, "accepts": None, "cost": {"rope": 2}, "addition": "l2-bridge-anchor", "required": True},
  {"type": "socket", "id": "l2-planks", "x": 1888, "y": 384, "w": 64, "accepts": "plank", "count": 2, "cost": {"nails": 1}, "addition": "l2-bridge-planks", "requires": ["l2-anchor"], "required": True},
  {"type": "socket", "id": "l2-railing", "x": 2400, "y": 384, "w": 48, "accepts": None, "cost": {"rope": 1}, "addition": "l2-bridge-railing", "requires": ["l2-planks"], "required": True},
  {"type": "socket", "id": "l2-pulley", "x": 2496, "y": 384, "w": 48, "accepts": None, "cost": {"rope": 2}, "addition": "l2-pulley", "required": True},
  {"type": "socket", "id": "l2-frame", "x": 2560, "y": 384, "w": 128, "accepts": "beam", "count": 2, "cost": {"nails": 2}, "ghost": {"type": "deck", "y": 384, "h": 10}, "addition": "l2-second-platform", "requires": ["l2-pulley"], "required": True},
  {"type": "socket", "id": "l2-hammock", "x": 2600, "y": 384, "w": 64, "accepts": "hammock", "addition": "l2-hammock", "requires": ["l2-frame"], "required": False},
  {"type": "raccoonSpawn", "x": 2300, "y": GY, "patrol": [2080, 2500], "gnaws": "l2-bridge-anchor"},
  {"type": "neighborFence", "x": 3100, "y": GY},
  {"type": "pickup", "kind": "hat", "x": 280, "y": GY},
  {"type": "pickup", "kind": "gloves", "x": 2120, "y": GY},
  {"type": "pickup", "kind": "token", "x": 2470, "y": 384},
]
lvl = {"id": "level-02", "name": "Expansion Phase", "theme": "overcast",
  "clock": {"start": 0.45, "rate": 1, "cloud": 0.4},
  "wind": {"seed": 7, "base": 0.35, "gusts": [{"at": 40, "strength": 0.9, "duration": 3}, {"at": 95, "strength": 1.0, "duration": 4}]},
  "supplies": {"rope": True},
  "delivery": {"plank": 2, "beam": 1},  # restocked at 11 AM from day 2 (systems/workday.js)
  "tileSize": T, "width": W, "height": H, "spawn": {"x": 300, "y": GY},
  "inherits": ["level-01"],
  "defaultInherited": {"level-01": ["l1-platform-1", "l1-platform-2", "l1-platform-3"]},
  "tileTypes": L1['tileTypes'], "ramps": L1['ramps'],
  "layers": [{"name": "geometry", "rows": [''.join(r) for r in rows]}],
  "objects": objects, "objectives": {"main": "l2-main", "extras": ["l2-hammock"]},
  "beat": "l2.beat.permit", "teaser": "l3.teaser.extensionCord",
  "notes": "Greybox. Level 1's yard and treehouse (its saved additions are re-applied), widened to a second oak. Rope from the toolboxes builds the bridge anchor, railing and pulley; 2 planks make the bridge deck (the pile holds 3, so one spare); beams go up by the crate pulley (too heavy for the ladder) to frame the second platform. A raccoon gnaws the anchor stake; the wind gusts. Lights out at 11 PM; from day 2 lumber arrives at 11 AM."}
open('data/levels/level-02.json', 'w').write(json.dumps(lvl, indent=2) + '\n')
adds = [
  {"id": "l2-bridge-anchor", "name": "bridge anchor ropes", "load": 2, "capacity": 30, "requires": [], "span": span(2408, GY, 24),
   "spawns": [{"type": "bridgeAnchor", "ax": 1952, "ay": 384, "bx": 2400, "by": 384, "stake": {"x": 2420, "y": GY}}]},
  {"id": "l2-bridge-planks", "name": "bridge deck", "load": 6, "capacity": 20, "requires": ["l2-bridge-anchor"], "span": span(1952, 384, 448),
   "spawns": [{"type": "bridge", "segments": 12}]},
  {"id": "l2-bridge-railing", "name": "bridge railing", "load": 1, "capacity": 6, "requires": ["l2-bridge-planks"], "span": span(2140, 384, 64),
   "spawns": [{"type": "bridgeRailing"}]},
  {"id": "l2-pulley", "name": "crate pulley", "load": 3, "capacity": 12, "requires": [], "span": span(2516, 384, 48),
   "spawns": [{"type": "pulley", "x": 2540, "y": 384, "groundY": GY}]},
  {"id": "l2-second-platform", "name": "second platform", "load": 8, "capacity": 30, "requires": [],
   "tiles": [{"layer": "geometry", "x": 80, "y": 12, "w": 4, "h": 1, "type": "oneway"}], "spawns": [ledger(2630, 2662, 384, owner="l2-second-platform")]},
  {"id": "l2-hammock", "name": "hammock", "load": 2, "capacity": 8, "requires": ["l2-second-platform"],
   "spawns": [{"type": "hammock", "x": 2600, "y": 384, "w": 64}]},
]
for a in adds:
    a = {"level": 2, "tiles": [], **a}
    open(f"data/additions/{a['id']}.json", 'w').write(json.dumps(a, indent=2) + '\n')
print('\n'.join(''.join(r) for r in rows))
