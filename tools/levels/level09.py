"""Level 9 (Full House, M18): the same map as Levels 7 and 8, not a column wider or a row taller (Mike,
2026-12-23: keep building, denser, inside the framework that is there; no inspection). Reads
data/levels/level-08.json, so run level08.py first. Run from the repo root:
python3 tools/levels/level09.py. Writes data/levels/level-09.json and the l9-* additions.

Spring. Winter left worn boards and tired decks (`frame`, systems/frame.js). Luke doubles the posts
under the main platform and sets knee braces under the second storey, builds an elevator up the front
of the stair tree (guide rails, car, motor), closes in the loft as a bunk room (walls, window, bunks) and
rails off the second storey, the cabin roof and the crow's nest. Extras: a fire pole down from the
second storey, flower boxes. Filling in the loft before the frame is stronger wears the old loft until
the new room comes down."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from yard import built, heart_at
from trees import post
L8 = json.load(open('data/levels/level-08.json'))
T, GY, PLATEAU, MAIN_Y = 32, 1344, 1312, 1088
FLOOR_Y, LOFT_Y, ROOF_Y, NEST_Y, W2_Y, LAND1_Y = 832, 960, 704, 512, 896, 1248
SHAFT_X, SHAFT_COLS = 1344, (41, 44)               # the shaft's middle; its top landing meets the nest at x 1408
LOFT = (1792, 1920)                                # the loft between its two posts, right under the cabin
POLE_X = 1994                                      # just off the second storey's east edge (1984), down the front of the oak

keep = {'house', 'poplar', 'support', 'oak', 'playhouse', 'shed', 'generator', 'toolbox', 'saw', 'outlet', 'board', 'neighborFence', 'limb',
        'sycamore', 'backFence', 'alley'}
objects = [o for o in L8['objects'] if o['type'] in keep]
def sock(id, x, y, w, accepts, cost, verb, note, requires=(), required=True, **k):
    return {"type": "socket", "id": id, "x": x, "y": y, "w": w, "accepts": accepts, "cost": cost, "addition": id, "requires": list(requires),
            "required": required, "verb": verb, **k, "note": note}
objects += [
    {"type": "cart", "x": 840, "y": PLATEAU, "load": ["motor", "beam", "beam"], "note": "the elevator kit, on the lumber cart by the house: tow it down the hill behind the board"},
    {"type": "lumberPile", "x": 968, "y": PLATEAU, "material": "beam", "count": 1, "w": 56, "curb": True},
    {"type": "lumberPile", "x": 904, "y": PLATEAU, "material": "plank", "count": 1, "w": 40, "curb": True},
    {"type": "lumberPile", "x": 1680, "y": GY, "material": "beam", "count": 2, "w": 56, "note": "posts, stacked under the platform they double up"},
    {"type": "lumberPile", "x": 1440, "y": GY, "material": "plank", "count": 4, "w": 40, "note": "the car and the guard rails: a ride up in the elevator"},
    {"type": "lumberPile", "x": 1592, "y": MAIN_Y, "material": "plank", "count": 4, "w": 40, "note": "the braces and the bunk room, up the loft ladder"},
    {"type": "pickup", "kind": "hat", "x": 610, "y": PLATEAU},
    {"type": "pickup", "kind": "horn", "x": 2240, "y": GY},
    {"type": "pickup", "kind": "rubber", "x": 1850, "y": MAIN_Y},
    {"type": "pickup", "kind": "bolt", "id": "bolt-9a", "x": 1600, "y": LOFT_Y, "note": "on the landing between the flights, where the elevator passes it by"},
    heart_at("bridge", MAIN_Y), heart_at("nest", NEST_Y), heart_at("sycamore", 832),
    {"type": "item", "kind": "window", "x": 2560, "y": MAIN_Y, "note": "an old sash on the second platform, across the bridge"},
    {"type": "item", "kind": "pole", "x": 2960, "y": GY, "note": "a brass pole, by the shed"},
    {"type": "item", "kind": "gascan", "x": 2780, "y": GY},
    {"type": "item", "kind": "flowers", "x": 740, "y": PLATEAU, "note": "potted up by the house door: they ride along on the board"},
    {"type": "acornSpot", "x": 1830, "y": 646, "w": 100, "note": "over the cabin roof"},
    {"type": "acornSpot", "x": 2560, "y": 918, "w": 80, "note": "over the second platform"},
    {"type": "coyoteSpawn", "x": 3060, "y": GY, "den": 3060, "range": [1100, 3420], "brave": 0.5, "note": "spring, and hungry"},
    {"type": "hawkSpawn", "x": 2060, "y": 804},
    {"type": "crowSpawn", "x": 2720, "y": 1024, "yard": [1700, 3000]},
    {"type": "raccoonSpawn", "x": 2300, "y": GY, "patrol": [2100, 2500]},
    {"type": "squirrelSpawn", "x": 2520, "y": MAIN_Y, "patrol": [2412, 2660], "home": 2670, "note": "on the second platform, by the window"},
    # the frame
    sock("l9-posts", 1788, GY, 48, "beam", {"nails": 1}, "Double post", "a second post beside each old one: the main platform carries more", count=2),
    sock("l9-knees", 1800, LOFT_Y, 40, "plank", {"nails": 2}, "Set braces", "knee braces off the loft posts: the second storey and the loft carry more", ghost={"type": "deck", "y": FLOOR_Y + 9, "h": 8}),
    # the elevator
    sock("l9-rails", SHAFT_X - 28, GY, 56, "beam", {"nails": 2}, "Set rails", "two guide rails up the front of the stair tree, and a landing at the nest", count=2),
    sock("l9-car", SHAFT_X - 28, GY, 56, "plank", {"nails": 2}, "Build car", "the car between the rails", ["l9-rails"]),
    sock("l9-motor", 1388, GY, 32, "motor", {"tape": 1}, "Wire motor", "wired to the breaker: it runs while the power is live", ["l9-car"], needsPower=True),
    # the bunk room
    sock("l9-walls", 1812, LOFT_Y, 60, "plank", {"nails": 1}, "Board up", "walls round the loft, open to the ladder: heavy on the old loft", count=2, ghost={"type": "deck", "y": FLOOR_Y + 20, "h": 100}),
    sock("l9-window", 1836, LOFT_Y, 32, "window", {"nails": 1}, "Fit window", "looking out over the yard", ["l9-walls"]),
    sock("l9-bunks", 1880, LOFT_Y, 32, "plank", {"nails": 2}, "Build bunks", "two bunks on the east wall", ["l9-walls"]),
    # the guard rails
    sock("l9-guard-storey", 1540, FLOOR_Y, 32, "plank", {"nails": 1}, "Add rail", "both ends of the second storey"),
    sock("l9-guard-roof", 1880, ROOF_Y, 36, "plank", {"nails": 1}, "Add rail", "the cabin roof becomes a deck"),
    sock("l9-guard-nest", 1384, NEST_Y, 24, "plank", {"nails": 1}, "Add rail", "round the crow's nest and the elevator's landing", ["l9-rails"]),
    # extras
    sock("l9-pole", 1978, GY, 32, "pole", {"nails": 2}, "Set pole", "the elevator up, the fire pole down", (), False),
    sock("l9-flowers", 1836, LOFT_Y, 32, "flowers", {"nails": 1}, "Hang boxes", "flower boxes under the bunk room's window", ["l9-window"], False),
]
lvl = {"id": "level-09", "name": "Full House", "theme": "spring",
  "clock": {"start": 8 / 24, "rate": 0.55, "cloud": 0.1},
  "wind": {"seed": 9, "base": 0.2, "gusts": [{"at": 90, "strength": 0.6, "duration": 3}, {"at": 200, "strength": 0.7, "duration": 3}]},
  "weather": {**L8['weather'], "calm": True},
  "frame": {"tired": {"l2-platform-1": 18, "l4-loft": 13, "l5-storey": 12}, "worn": {"l1-top-deck": 0.5, "l5-storey": 0.5, "l6-nest": 0.4}},
  "supplies": {"rope": True, "tape": True},
  "delivery": {"plank": 1, "beam": 1},
  "tileSize": T, "width": L8['width'], "height": L8['height'], "left": L8['left'], "spawn": L8['spawn'],
  "raise": L8['raise'],
  "inherits": L8['inherits'] + ["level-08"],
  "defaultInherited": {**L8['defaultInherited'], "level-08": built(L8)},
  "power": L8['power'], "mud": L8['mud'], "litter": [],
  "tileTypes": L8['tileTypes'], "typeFlags": L8['typeFlags'], "ramps": L8['ramps'],
  "layers": L8['layers'],
  "objects": objects, "objectives": {"main": "l9-main", "extras": ["l9-pole", "l9-flowers"]},
  "beat": "l9.beat.house", "teaser": "l10.teaser.house",
  "notes": "M18. Level 8's map, no bigger. Winter left worn boards (fix them all) and tired decks. Double posts and knee braces for the frame, an elevator (rails, car, motor; stops at the ground, W2 and the crow's nest), a bunk room in the loft, guard rails on the second storey, the cabin roof and the nest. Extras: fire pole, flower boxes."}
open('data/levels/level-09.json', 'w').write(json.dumps(lvl, indent=2) + '\n')

def tiles(x, y, w, h, type): return [{"layer": "geometry", "x": x, "y": y, "w": w, "h": h, "type": type}]
def rail(x, y, side, x0, x1): return {"type": "guardrail", "x": x, "y": y, "side": side, "x0": x0, "x1": x1}
adds = [
    {"id": "l9-posts", "name": "double posts", "load": 1, "capacity": 40, "requires": [], "span": {"x": 1736, "y": GY - 8, "w": 100, "h": 8},
     "spawns": [{"type": "reinforce", "pieces": {"l2-platform-1": 30, "l2-platform-2": 10, "l2-platform-3": 6}},
                post(1830, MAIN_Y, GY, owner="l9-posts"), post(1742, MAIN_Y, LAND1_Y, owner="l9-posts")]},
    {"id": "l9-knees", "name": "knee braces", "load": 1, "capacity": 40, "requires": [], "span": {"x": LOFT[0], "y": LOFT_Y - 8, "w": LOFT[1] - LOFT[0], "h": 8},
     "spawns": [{"type": "reinforce", "pieces": {"l4-loft": 14, "l5-storey": 20}},
                post(1800, FLOOR_Y, LOFT_Y, owner="l9-knees", knees="right"), post(1912, FLOOR_Y, LOFT_Y, owner="l9-knees", knees="left")]},
    {"id": "l9-rails", "name": "elevator rails", "load": 2, "capacity": 30, "requires": [], "tiles": tiles(SHAFT_COLS[0], NEST_Y // T, SHAFT_COLS[1] - SHAFT_COLS[0], 1, "oneway"),
     "spawns": [post(SHAFT_X - 28, NEST_Y, GY, owner="l9-rails"), post(SHAFT_X + 28, NEST_Y, GY, owner="l9-rails"),
                {"type": "elevatorRails", "x": SHAFT_X, "stops": [GY, W2_Y, NEST_Y]}]},
    {"id": "l9-car", "name": "elevator car", "load": 1, "capacity": 12, "requires": ["l9-rails"], "spawns": [{"type": "elevatorCar"}]},
    {"id": "l9-motor", "name": "elevator motor", "load": 1, "capacity": 12, "requires": ["l9-car"],
     "spawns": [{"type": "elevatorMotor", "x": 1404, "y": GY}, {"type": "cable", "run": "l9-motor-cable", "points": [[1904, MAIN_Y - 40], [1824, MAIN_Y + 12], [1824, GY - 8], [1416, GY - 8]]}]},
    {"id": "l9-walls", "name": "bunk room walls", "load": 5, "capacity": 14, "requires": ["l4-loft", "l2-platform-1"], "tiles": tiles(LOFT[0] // T, FLOOR_Y // T + 1, (LOFT[1] - LOFT[0]) // T, 3, "wall"),
     "spawns": [post(LOFT[1] - 8, FLOOR_Y + 36, LOFT_Y, owner="l9-walls")]},
    {"id": "l9-window", "name": "bunk room window", "load": 1, "capacity": 6, "requires": ["l9-walls"]},
    {"id": "l9-bunks", "name": "bunks", "load": 4, "capacity": 16, "requires": ["l4-loft", "l2-platform-1", "l9-walls"]},
    {"id": "l9-guard-storey", "name": "second storey rail", "load": 1, "capacity": 6, "requires": ["l5-storey"],
     "spawns": [rail(1536, FLOOR_Y, -1, 1536, 1584), rail(1984, FLOOR_Y, 1, 1956, 1984)]},
    {"id": "l9-guard-roof", "name": "roof rail", "load": 1, "capacity": 6, "requires": ["l8-roofing"], "spawns": [rail(1920, ROOF_Y, 1, 1732, 1920)]},
    {"id": "l9-guard-nest", "name": "crow's nest rail", "load": 1, "capacity": 6, "requires": ["l6-nest"], "spawns": [rail(1312, NEST_Y, -1, 1312, 1316)]},
    {"id": "l9-pole", "name": "fire pole", "load": 1, "capacity": 10, "requires": ["l5-storey"], "spawns": [{"type": "firepole", "x": POLE_X, "y": FLOOR_Y, "groundY": GY}]},
    {"id": "l9-flowers", "name": "flower boxes", "load": 0, "requires": []},
]
for a in adds:
    a = {"level": 9, "tiles": [], "spawns": [], **a}
    open(f"data/additions/{a['id']}.json", 'w').write(json.dumps(a, indent=2) + '\n')
