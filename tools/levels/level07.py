"""Level 7 (Express Lane, M16): the yard gets a little longer. Same height as Level 6 (44 tiles, the
same `raise`), and only 16 columns wider (Mike: the treehouse is dense, not sprawling): past the shed
and the neighbor's fence is a soggy back lot with a big sycamore standing in it, then the back fence
and the alley where the lumber truck parks. Reads
data/levels/level-06.json, so run level06.py first. Run from the repo root:
python3 tools/levels/level07.py. Writes data/levels/level-07.json and the l7-* additions.

The happy path is a board run (Mike: varied tasks, the one-wheel for speed, but a dense yard). The
truck waits at the far curb only until 7:45 AM, and the driver loads only into the lumber cart, so
Luke hitches the cart at the house and tows it out on the board (on foot the cart is too slow to
make it). On the way back he lays the board track over the back lot's mud (2 boardwalk berms), frames
the sycamore tower in Luke's order (posts, beam, joists, flooring: deck-building-ideas.md), wires
an outlet at the shed off the generator (a loaded cart drains the board fast), strings a zip line from
the sycamore down to the second platform, and rides it with a plank to build the landing's brake
board. Extra: a kicker ramp that jumps the mud. All the pests are out: raccoon, squirrel, crow, hawk,
coyote."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from yard import built, heart_at
from trees import post
L6 = json.load(open('data/levels/level-06.json'))
T, MORE = 32, 16
W, H = L6['width'] + MORE, L6['height']           # 116 x 44
GY, MAIN_Y, DECK_Y, DECK_ROW, NEST_Y = 1344, 1088, 832, 26, 512
MUD = (3216, 3424)
SYC_X, SYC_W = 3300, 56                            # the sycamore stands in the mud
DECK_X, DECK_X1 = 3200, 3392                       # the tower deck: a top step at col 100, joists over cols 101-105
STEP_COL, DECK_COLS = 100, (101, 106)
LADDER_COL = 99                                    # on the west post, out of the mud
TRUCK_X, FENCE_X = 3560, 3448
TOP2_END = 2690                                    # the second platform's east end (oak 2 at 2690)

rows = []
for i, r in enumerate(L6['layers'][0]['rows']):
    r = r[:99]
    rows.append(r + ('#' * (MORE + 1) if i >= 42 else '.' * MORE + '#'))   # the old east wall goes; a new one at col 115

keep = {'house', 'poplar', 'support', 'oak', 'playhouse', 'shed', 'generator', 'toolbox', 'saw', 'outlet', 'board', 'neighborFence', 'limb', 'telescope', 'vane'}
objects = [o for o in L6['objects'] if o['type'] in keep]
objects += [
    {"type": "sycamore", "id": "sycamore", "species": "American sycamore", "x": SYC_X, "y": GY, "trunkW": SYC_W, "canopyY": 600, "canopyW": 260, "canopyH": 200,
     "note": "M16: the big tree in the back lot; the tower frames round it"},
    {"type": "backFence", "x": FENCE_X, "y": GY, "w": 120, "gate": [FENCE_X - 20, FENCE_X + 40], "note": "the back fence, its gate onto the alley"},
    {"type": "alley", "x": FENCE_X + 40, "y": GY, "note": "the far curb: gravel alley where the truck parks"},
    {"type": "lumberPile", "x": 968, "y": 1312, "material": "beam", "count": 1, "w": 56},
    {"type": "lumberPile", "x": 904, "y": 1312, "material": "plank", "count": 2, "w": 40},
    {"type": "pickup", "kind": "hat", "x": 610, "y": 1312},
    {"type": "pickup", "kind": "bolt", "id": "bolt-7a", "x": 1544, "y": 512, "note": "up in the crow's nest"},
    {"type": "pickup", "kind": "horn", "x": 2240, "y": GY},
    heart_at("bridge", MAIN_Y), heart_at("nest", NEST_Y), heart_at("sycamore", DECK_Y),
    {"type": "cart", "x": 840, "y": 1312, "note": "the lumber cart, by the house: S + L hitches it"},
    {"type": "truck", "x": TRUCK_X, "y": GY, "load": ["beam", "beam", "trolley", "plank", "plank", "plank", "plank", "plank", "plank"],
     "leave": 7.75, "note": "the lumber truck at the far curb: it loads the cart only, and leaves at 7:45 AM"},
    {"type": "item", "kind": "cable", "x": 3000, "y": GY},
    {"type": "item", "kind": "cooler", "x": 1200, "y": GY},
    {"type": "coyoteSpawn", "x": 3060, "y": GY, "den": 3060, "range": [1100, 3420], "brave": 0.5, "note": "hungry enough to hunt by day"},
    {"type": "limb", "id": "acorn-bough-3", "x0": 2664, "y0": 944, "x1": 2514, "y1": 908, "r": 5, "state": "dormant"},
    {"type": "acornSpot", "x": 2560, "y": 918, "w": 80, "note": "over the zip's landing"},
    {"type": "limb", "id": "acorn-bough-4", "x0": 2726, "y0": 1156, "x1": 2850, "y1": 1112, "r": 5, "state": "dormant"},
    {"type": "acornSpot", "x": 2790, "y": 1124, "w": 110, "note": "the haul between the gate and the generator"},
    {"type": "hawkSpawn", "x": 2060, "y": 804},
    {"type": "crowSpawn", "x": 2720, "y": 1024, "yard": [1700, 3000]},
    {"type": "raccoonSpawn", "x": 2300, "y": GY, "patrol": [2100, 2500]},
    {"type": "squirrelSpawn", "x": 2520, "y": MAIN_Y, "patrol": [2412, 2660], "home": 2670, "note": "back on the second platform, where the zip lands"},
    # required: the track (2 berms), the shed outlet, the tower (posts, beam, joists, flooring), the zip, the landing
    {"type": "socket", "id": "l7-track-1", "x": 3216, "y": GY, "w": 120, "accepts": "plank", "cost": {"nails": 2}, "addition": "l7-track-1",
     "requires": [], "required": True, "verb": "Lay track", "ghost": {"type": "deck", "y": GY - 16, "h": 8}, "note": "berm 1: a boardwalk over the mud"},
    {"type": "socket", "id": "l7-track-2", "x": 3336, "y": GY, "w": 88, "accepts": "plank", "cost": {"nails": 2}, "addition": "l7-track-2",
     "requires": [], "required": True, "verb": "Lay track", "ghost": {"type": "deck", "y": GY - 16, "h": 8}, "note": "berm 2, down to the back gate"},
    {"type": "socket", "id": "l7-outlet", "x": 2960, "y": GY, "w": 32, "accepts": "cable", "cost": {"tape": 1}, "addition": "l7-outlet",
     "requires": [], "required": True, "verb": "Wire outlet", "note": "an outlet on the shed, off the generator: the board charges here"},
    {"type": "socket", "id": "l7-syc-posts", "x": 3168, "y": GY, "w": 40, "accepts": "beam", "cost": {"nails": 2}, "addition": "l7-syc-posts",
     "requires": [], "required": True, "verb": "Set post", "note": "the posts, and a ladder nailed to the west one"},
    {"type": "socket", "id": "l7-syc-beam", "x": 3168, "y": GY, "w": 40, "accepts": "beam", "cost": {"nails": 2}, "addition": "l7-syc-beam",
     "requires": ["l7-syc-posts"], "required": True, "verb": "Set beam", "note": "a beam across the post tops"},
    {"type": "socket", "id": "l7-syc-joists", "x": 3232, "y": DECK_Y, "w": 64, "accepts": "plank", "cost": {"nails": 2}, "addition": "l7-syc-joists",
     "requires": ["l7-syc-beam"], "required": True, "verb": "Lay joists", "note": "one plank for the whole row of joists, across the beam: walkable, slowly (tile type frame)"},
    {"type": "socket", "id": "l7-syc-floor", "x": DECK_X, "y": DECK_Y, "w": 192, "accepts": "plank", "cost": {"nails": 2}, "addition": "l7-syc-floor",
     "count": 2, "requires": ["l7-syc-joists"], "required": True, "verb": "Lay flooring", "ghost": {"type": "deck", "y": DECK_Y, "h": 10}, "note": "the deck boards"},
    {"type": "socket", "id": "l7-zip", "x": DECK_X, "y": DECK_Y, "w": 40, "accepts": "trolley", "cost": {"rope": 2}, "addition": "l7-zip",
     "requires": ["l7-syc-floor"], "required": True, "verb": "String zip", "note": "rope from the sycamore down to the second platform, the trolley on it"},
    {"type": "socket", "id": "l7-landing", "x": TOP2_END - 96, "y": MAIN_Y, "w": 72, "accepts": "plank", "cost": {"nails": 1}, "addition": "l7-landing",
     "requires": ["l7-zip"], "required": True, "verb": "Brake board", "note": "a padded board at the zip's end on the second platform"},
    # extra
    {"type": "socket", "id": "l7-kicker", "x": 3064, "y": GY, "w": 56, "accepts": "beam", "cost": {"nails": 1}, "addition": "l7-kicker",
     "requires": [], "required": False, "verb": "Build kicker", "note": "a kicker ramp: the board jumps the mud"},
]
lvl = {"id": "level-07", "name": "Express Lane", "theme": "frost",
  "clock": {"start": 7 / 24, "rate": 0.4, "cloud": 0.1},
  "wind": {"seed": 7, "base": 0.2, "gusts": [{"at": 120, "strength": 0.6, "duration": 3}, {"at": 260, "strength": 0.6, "duration": 3}]},
  "supplies": {"rope": True, "tape": True},
  "delivery": {"plank": 2, "beam": 1},
  "tileSize": T, "width": W, "height": H, "left": L6['left'], "spawn": L6['spawn'],
  "raise": L6['raise'],
  "inherits": ["level-01", "level-02", "level-03", "level-04", "level-05", "level-06"],
  "defaultInherited": {**L6['defaultInherited'], "level-06": built(L6)},
  "power": L6['power'],
  "mud": [{"x0": MUD[0], "x1": MUD[1], "y": GY}],
  "leaves": {"rate": 0.002},
  "litter": L6['litter'],
  "tileTypes": L6['tileTypes'], "typeFlags": {"frame": 2}, "ramps": L6['ramps'],
  "layers": [{"name": "geometry", "rows": rows}],
  "objects": objects, "objectives": {"main": "l7-main", "extras": ["l7-kicker"]},
  "beat": "l7.beat.express", "teaser": "l8.teaser.storm",
  "notes": "M16. Level 6's yard 16 columns longer: the back lot (mud) with the sycamore in it, the back fence, the alley. The truck leaves at 7:45 AM and loads the cart only: the board tows it out and back. Board track over the mud, shed outlet, sycamore tower (posts, beam, joists, flooring), zip line to the second platform and its brake board. Extra: a kicker that jumps the mud."}
open('data/levels/level-07.json', 'w').write(json.dumps(lvl, indent=2) + '\n')

BERM = GY - 16
def ramp(x0, y0, x1, y1, owner):
    return {"type": "ramp", "kind": "terrain", "surface": "smooth", "art": "boardwalk", "id": owner + f"@{x0}", "x0": x0, "y0": y0, "x1": x1, "y1": y1}

adds = [
    {"id": "l7-track-1", "name": "board track, berm 1", "load": 1, "capacity": 12, "requires": [],
     "spawns": [ramp(3216, GY, 3264, BERM, "l7-track-1"), ramp(3264, BERM, 3344, BERM, "l7-track-1"), {"type": "track", "x0": 3216, "x1": 3344}]},
    {"id": "l7-track-2", "name": "board track, berm 2", "load": 1, "capacity": 12, "requires": [],
     "spawns": [ramp(3344, BERM, 3376, BERM, "l7-track-2"), ramp(3376, BERM, 3424, GY, "l7-track-2"), {"type": "track", "x0": 3344, "x1": 3424}]},
    {"id": "l7-kicker", "name": "kicker ramp", "load": 1, "capacity": 10, "requires": [],
     "spawns": [{**ramp(3040, GY, 3142, GY - 28, "l7-kicker"), "lip": True}]},
    {"id": "l7-outlet", "name": "shed outlet", "load": 0, "requires": [],
     "spawns": [{"type": "cable", "run": "l7-shed-cable", "points": [[2850, GY - 20], [2900, GY - 6], [2970, GY - 24]]},
                {"type": "shedOutlet", "x": 2976, "y": GY}]},
    {"id": "l7-syc-posts", "name": "sycamore posts and ladder", "load": 1, "capacity": 12, "requires": [],
     "span": {"x": DECK_X, "y": DECK_Y + 16, "w": 192, "h": 8},
     "tiles": [{"layer": "geometry", "x": STEP_COL, "y": DECK_ROW, "w": 1, "h": 1, "type": "oneway"}],
     "spawns": [{"type": "ladder", "x": LADDER_COL, "y": DECK_ROW, "h": (GY - DECK_Y) // T},
                post(DECK_X + 10, DECK_Y + 8, GY, owner="l7-syc-posts"), post(DECK_X1 - 4, DECK_Y + 8, GY, owner="l7-syc-posts"),
                {"type": "framing", "stage": "posts", "x0": DECK_X, "x1": DECK_X1 + 6, "y": DECK_Y}]},
    {"id": "l7-syc-beam", "name": "sycamore beam", "load": 1, "capacity": 14, "requires": ["l7-syc-posts"],
     "span": {"x": DECK_X, "y": DECK_Y + 8, "w": 192, "h": 8},
     "spawns": [{"type": "framing", "stage": "beam", "x0": DECK_X, "x1": DECK_X1 + 6, "y": DECK_Y}]},
    {"id": "l7-syc-joists", "name": "sycamore joists", "load": 1, "capacity": 12, "requires": ["l7-syc-beam"],
     "tiles": [{"layer": "geometry", "x": DECK_COLS[0], "y": DECK_ROW, "w": DECK_COLS[1] - DECK_COLS[0], "h": 1, "type": "frame"}],
     "spawns": [{"type": "framing", "stage": "joists", "x0": DECK_X, "x1": DECK_X1 + 6, "y": DECK_Y}]},
    {"id": "l7-syc-floor", "name": "sycamore deck", "load": 2, "capacity": 14, "requires": ["l7-syc-joists"],
     "tiles": [{"layer": "geometry", "x": DECK_COLS[0], "y": DECK_ROW, "w": DECK_COLS[1] - DECK_COLS[0], "h": 1, "type": "oneway"}],
     "spawns": [{"type": "framing", "stage": "floor", "x0": DECK_X, "x1": DECK_X1 + 6, "y": DECK_Y}]},
    {"id": "l7-zip", "name": "zip line", "load": 1, "capacity": 10, "requires": ["l7-syc-floor"],
     "span": {"x": DECK_X, "y": DECK_Y, "w": 40, "h": 8},
     "spawns": [{"type": "zipline", "x0": DECK_X + 18, "y0": DECK_Y - 70, "x1": TOP2_END - 40, "y1": MAIN_Y - 70, "sag": 24,
                 "top": DECK_Y, "bottom": MAIN_Y, "brake": "l7-landing"}]},
    {"id": "l7-landing", "name": "zip landing brake board", "load": 0, "requires": ["l7-zip"],
     "span": {"x": TOP2_END - 96, "y": MAIN_Y, "w": 72, "h": 8},
     "spawns": [{"type": "zipBrake", "x": TOP2_END - 30, "y": MAIN_Y}]},
]
for a in adds:
    a = {"level": 7, "tiles": [], **a}
    open(f"data/additions/{a['id']}.json", 'w').write(json.dumps(a, indent=2) + '\n')
print('\n'.join(r[94:116] for r in rows[20:44]))
