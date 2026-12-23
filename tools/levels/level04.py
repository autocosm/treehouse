"""Level 4 greybox (Electrification): Level 3's yard and both oaks, now with a generator and a garden
shed by the neighbor's fence. Luke builds UP: a plank loft above the main platform (with a ladder
to it), then runs power from the generator to the second oak, up its trunk, across the bridge to a
breaker box on the main platform, and hangs a work lamp in the loft. Reads data/levels/level-03.json,
so run level03.py first. Run from the repo root: python3 tools/levels/level04.py. Writes
data/levels/level-04.json and the l4-* additions."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from yard import built, HOUSE, LEFT, SPAWN, at, beam_pile, plank_pile, house_front, stations
from trees import scaffold_decor, PERCH_SUPPORTS, post
L3 = json.load(open('data/levels/level-03.json'))
W, H, T, GY = L3['width'], L3['height'], 32, 640
rows = [list(r) for r in L3['layers'][0]['rows']]
LOFT_Y, MAIN_Y = 256, 384           # loft deck (row 8) above the main platform (row 12)
GEN_X, SHED_X = 2830, 2920
span = lambda x, y, w, h=8: {"x": x, "y": y, "w": w, "h": h}
cable = lambda sid, x, y, w, add, req, note: {"type": "socket", "id": sid, "x": x, "y": y, "w": w, "accepts": "cable", "cost": {"tape": 1},
  "addition": add, "requires": req, "required": True, "verb": "Lay cable", "note": note}
objects = [
  HOUSE,
  *scaffold_decor(), *PERCH_SUPPORTS,
  {"type": "oak", "x": 2010, "y": GY, "trunkW": 80, "canopyY": 300, "canopyW": 420, "canopyH": 260},
  {"type": "oak", "x": 2690, "y": GY, "trunkW": 90, "canopyY": 280, "canopyW": 460, "canopyH": 280},
  {"type": "playhouse", "x": 1860, "y": GY},
  {"type": "shed", "x": SHED_X, "y": GY, "w": 150, "h": 112},
  {"type": "generator", "x": GEN_X, "y": GY},
  beam_pile(1),
  plank_pile(4),
  *stations(),
  {"type": "toolbox", "x": 2160, "y": GY}, {"type": "toolbox", "x": 2884, "y": GY},
  {"type": "lumberPile", "x": 2930, "y": GY, "material": "gascan", "count": 2, "w": 30},
  {"type": "lumberPile", "x": 2990, "y": GY, "material": "cable", "count": 4, "w": 40},
  {"type": "item", "kind": "breaker", "x": 3064, "y": GY},
  {"type": "item", "kind": "lamp", "x": 3104, "y": GY},
  {"type": "item", "kind": "fridge", "x": 2290, "y": GY},
  {"type": "item", "kind": "bucket", "x": 1270, "y": GY},  # M12: fill it at the toolbox, hang it on the bucket rope
  {"type": "socket", "id": "l4-bucket-rope", "x": 1784, "y": MAIN_Y, "w": 32, "accepts": None, "cost": {"rope": 1}, "addition": "l4-bucket-rope",
   "required": False, "verb": "Tie bucket rope", "note": "a rope off the main platform's edge: haul nails up by hand"},  # away from the crate (2540) and the ladder (2384)
  *house_front(66, 116),
  # build up first: a plank loft over the main platform, then a plank ladder to it
  {"type": "socket", "id": "l4-loft", "x": 1824, "y": MAIN_Y, "w": 96, "accepts": "plank", "count": 2, "cost": {"nails": 1},
   "ghost": {"type": "deck", "y": LOFT_Y, "h": 10}, "addition": "l4-loft", "required": True, "verb": "Frame overhead",
   "note": "built from the main platform: Luke nails the loft deck in overhead"},
  {"type": "socket", "id": "l4-ladder", "x": 1760, "y": MAIN_Y, "w": 32, "accepts": "plank", "cost": {"nails": 1},
   "ghost": {"type": "ladder", "y": LOFT_Y}, "addition": "l4-loft-ladder", "requires": ["l4-loft"], "required": True},
  # power: fuel and start the generator, three cable runs to the main platform
  {"type": "socket", "id": "l4-fuel", "x": GEN_X - 8, "y": GY, "w": 64, "accepts": "gascan", "addition": "l4-generator-fuel", "required": True, "verb": "Fuel"},
  {"type": "socket", "id": "l4-start", "x": GEN_X - 8, "y": GY, "w": 64, "accepts": None, "addition": "l4-generator-start", "requires": ["l4-fuel"],
   "required": True, "verb": "Pull start", "time": 1.6},
  cable("l4-cable-1", 2744, GY, 64, "l4-cable-ground", [], "generator to the foot of the second oak"),
  cable("l4-cable-2", 2604, MAIN_Y, 64, "l4-cable-trunk", ["l4-cable-1"], "up the second oak's trunk to its deck"),
  cable("l4-cable-3", 2408, MAIN_Y, 40, "l4-cable-bridge", ["l4-cable-2"], "along the bridge to the main platform"),
  {"type": "socket", "id": "l4-breaker", "x": 1880, "y": MAIN_Y, "w": 48, "accepts": "breaker", "cost": {"nails": 2}, "addition": "l4-breaker",
   "requires": ["l4-cable-3"], "required": True, "verb": "Mount"},
  {"type": "socket", "id": "l4-lamp", "x": 1856, "y": LOFT_Y, "w": 48, "accepts": "lamp", "cost": {"nails": 1}, "addition": "l4-lamp",
   "requires": ["l4-ladder", "l4-breaker"], "required": True, "verb": "Hang", "ghost": {"type": "lamp", "y": LOFT_Y - 44}},
  {"type": "socket", "id": "l4-switch", "x": 1880, "y": MAIN_Y, "w": 48, "accepts": None, "addition": "l4-power-on",
   "requires": ["l4-lamp", "l4-start"], "required": True, "verb": "Switch on", "time": 0.6, "needsPower": True},
  # extra: a mini fridge on the second oak's deck (crate pulley only; its compressor surges)
  {"type": "socket", "id": "l4-fridge", "x": 2640, "y": MAIN_Y, "w": 48, "accepts": "fridge", "addition": "l4-fridge", "requires": ["l4-cable-2"],
   "required": False, "verb": "Plug in"},
  {"type": "limb", "id": "acorn-bough-1", "x0": 2726, "y0": 450, "x1": 2846, "y1": 408, "r": 5, "state": "dormant"},
  {"type": "acornSpot", "x": 2790, "y": 420, "w": 100, "note": "by the generator he feeds and starts"},
  {"type": "limb", "id": "acorn-bough-2", "x0": 2670, "y0": 236, "x1": 2544, "y1": 204, "r": 5, "state": "dormant"},
  {"type": "acornSpot", "x": 2590, "y": 214, "w": 80, "note": "over the second platform's cable"},
  {"type": "raccoonSpawn", "x": 1300, "y": GY, "patrol": [1150, 1500]},
  {"type": "raccoonSpawn", "x": 2300, "y": GY, "patrol": [2080, 2500], "gnaws": "l3-bridge-anchor"},
  {"type": "squirrelSpawn", "x": 2520, "y": MAIN_Y, "patrol": [2412, 2684], "home": 2670},
  {"type": "neighborFence", "x": 3140, "y": GY},
  {"type": "pickup", "kind": "hat", **at(HOUSE["x"] + 26)},
  {"type": "pickup", "kind": "gloves", "x": 2120, "y": GY},
  {"type": "pickup", "kind": "rubber", "x": 2975, "y": GY},
  {"type": "pickup", "kind": "bolt", "id": "bolt-4a", "x": 1880, "y": LOFT_Y},
  {"type": "pickup", "kind": "heart", "x": 2680, "y": MAIN_Y},
]
lvl = {"id": "level-04", "name": "Electrification", "theme": "dusk",
  "clock": {"start": 0.68, "rate": 0.4, "cloud": 0.1},
  "wind": {"seed": 11, "base": 0.2, "gusts": [{"at": 120, "strength": 0.7, "duration": 3}]},
  "supplies": {"rope": True, "tape": True},
  "delivery": {"gascan": 1, "cable": 1},  # 11 AM from day 2 (systems/workday.js)
  "tileSize": T, "width": W, "height": H, "left": LEFT, "spawn": SPAWN,
  "inherits": ["level-01", "level-02", "level-03"],
  "defaultInherited": {"level-01": L3['defaultInherited']['level-01'], "level-02": L3['defaultInherited']['level-02'],
                       "level-03": built(L3)},
  "power": {"route": ["l4-cable-ground", "l4-cable-trunk", "l4-cable-bridge"]},
  "tileTypes": L3['tileTypes'], "ramps": L3['ramps'],
  "layers": [{"name": "geometry", "rows": [''.join(r) for r in rows]}],
  "objects": objects, "objectives": {"main": "l4-main", "extras": ["l4-fridge", "l4-bucket-rope"]},
  "beat": "l4.beat.grounded", "teaser": "l5.teaser.upward",
  "notes": "Greybox. Level 3's yard (its saved additions are re-applied) with a generator and shed by the neighbor's fence. Build up: 2 planks frame a loft over the main platform, 1 plank makes its ladder. Then fuel and pull-start the generator, lay 3 cable runs (tape each) to the second oak, up its trunk and along the bridge, mount the breaker on the main platform, hang the work lamp in the loft and switch on. Frayed live cable shocks without rubber gloves; a squirrel on the second oak's deck chews cable and drops acorns; overload trips the breaker. Extra: the mini fridge goes up by the crate pulley; its compressor surges."}
open('data/levels/level-04.json', 'w').write(json.dumps(lvl, indent=2) + '\n')
cab = lambda run, pts: [{"type": "cable", "run": run, "points": pts}]
adds = [
  {"id": "l4-loft", "name": "loft", "load": 4, "capacity": 16, "requires": [],  # on its own posts (no wear on the old decks yet)
   "tiles": [{"layer": "geometry", "x": 56, "y": 8, "w": 4, "h": 1, "type": "oneway"}],
   "spawns": [post(1798, LOFT_Y, MAIN_Y, knees="right", owner="l4-loft"), post(1914, LOFT_Y, MAIN_Y, knees="left", owner="l4-loft")]},
  {"id": "l4-loft-ladder", "name": "loft ladder", "load": 1, "capacity": 6, "requires": ["l4-loft"], "span": span(1760, MAIN_Y, 32),
   "spawns": [{"type": "ladder", "x": 55, "y": 8, "h": 4}]},
  {"id": "l4-generator-fuel", "name": "generator fuel", "load": 0, "requires": [], "spawns": [{"type": "fuel"}]},
  {"id": "l4-generator-start", "name": "generator", "load": 0, "requires": [], "spawns": [{"type": "genStart"}]},
  {"id": "l4-cable-ground", "name": "cable: ground run", "load": 0, "requires": [], "spawns": cab("l4-cable-ground",
    [[GEN_X + 4, GY - 14], [2780, GY - 2], [2700, GY - 2], [2668, GY - 12]])},
  {"id": "l4-cable-trunk", "name": "cable: up the oak", "load": 0, "requires": [], "spawns": cab("l4-cable-trunk",
    [[2668, GY - 12], [2660, 420], [2648, MAIN_Y - 6], [2600, MAIN_Y - 6]])},
  {"id": "l4-cable-bridge", "name": "cable: along the bridge", "load": 0, "requires": [], "spawns": cab("l4-cable-bridge",
    [[2600, MAIN_Y - 6], [2408, MAIN_Y - 6], "bridge", [1952, MAIN_Y - 6], [1904, MAIN_Y - 14]])},
  {"id": "l4-breaker", "name": "breaker box", "load": 1, "capacity": 6, "requires": [], "span": span(1880, MAIN_Y, 48),
   "spawns": [{"type": "breaker", "x": 1904, "y": MAIN_Y}]},
  {"id": "l4-lamp", "name": "work lamp", "load": 1, "capacity": 6, "requires": ["l4-loft"],
   "spawns": [{"type": "lamp", "x": 1880, "y": LOFT_Y, "wire": [[1904, MAIN_Y - 30], [1912, LOFT_Y + 6], [1884, LOFT_Y - 36]]}]},
  {"id": "l4-power-on", "name": "power on", "load": 0, "requires": [], "spawns": [{"type": "switchOn"}]},
  {"id": "l4-bucket-rope", "name": "bucket rope", "load": 1, "capacity": 6, "requires": [], "tiles": [], "span": span(1784, MAIN_Y, 32),
   "spawns": [{"type": "bucketRope", "x": 1800, "y": MAIN_Y, "groundY": GY}]},
  {"id": "l4-fridge", "name": "mini fridge", "load": 3, "capacity": 10, "requires": ["l3-second-platform"], "span": span(2640, MAIN_Y, 48),
   "spawns": [{"type": "fridge", "x": 2664, "y": MAIN_Y}]},
]
for a in adds:
    a = {"level": 4, "tiles": [], **a}
    open(f"data/additions/{a['id']}.json", 'w').write(json.dumps(a, indent=2) + '\n')
print('\n'.join(''.join(r[48:]) for r in rows[6:21]))
