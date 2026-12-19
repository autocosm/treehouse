"""Level 1 (Breaking Ground, M10): the yard every later level is built on, and the level where Luke
builds the scaffold stairs himself. Late morning, calm, early spring, and no enemies (Mike,
2026-12-19): it is the tutorial. Writes data/levels/level-01.json and the l1-* additions. Run from the
repo root: python3 tools/levels/level01.py, then level02.py, level03.py, level04.py (each reads the
one before).

Order the level forces (beams are too heavy for the ladder): frame landing 1 overhead from the
ground, lay flight A's stringer at its foot, nail its treads; frame landing 2 overhead from the
ground; carry a beam up flight A to lay flight B, then up A and B to lay flight C. Saw the 6th beam
into 2 planks, take them up the old ladder and deck the scaffold top. Q1.1 default: treads cost
nails only. Extras: a handrail on flight C (1 plank) and the string lights (tree to house gutter)."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from trees import scaffold_decor, LANDING_SUPPORTS, LIGHTS
W, H, T, GY = 70, 22, 32, 640
g = [['.'] * W for _ in range(H)]
def fill(x0, x1, y0, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): g[y][x] = c
t15 = math.tan(math.radians(15)); RUN1 = 32 / t15; RUN2 = 64 / t15; RUN3 = 96 / t15
fill(0, W - 1, 20, 21, '#'); fill(0, 0, 0, 19, '#'); fill(W - 1, W - 1, 0, 19, '#')
fill(17, 20, 19, 19, '#')   # hill between the house and the yard: plateau row 19 tiles 17-20 (x 544-672, y 608)
fill(26, 33, 20, 20, '.')   # dip: tiles 26-33 of row 20 removed, floor y 672
fill(48, 48, 12, 19, 'H')   # the old playhouse-era ladder, nailed up beside the stair tree (light items only)
fill(49, 49, 12, 12, '=')   # its top step (x 1568-1600, y 384): where the scaffold top gets decked from
r = lambda x0, y0, x1, y1, **k: dict(x0=round(x0, 1), y0=y0, x1=round(x1, 1), y1=y1, **k)
ramps = [
    r(544 - RUN1, GY, 544, 608, kind='terrain', note='hill up'),
    r(672 + RUN1, GY, 672, 608, kind='terrain', note='hill down'),
    r(832 + RUN1, 672, 832, GY, kind='terrain', note='dip down'),
    r(1088 - RUN1, 672, 1088, GY, kind='terrain', note='dip up'),
]
FLIGHTS = {  # built by additions (M10): id -> segment, foot first
    'a': r(1280, GY, 1280 + RUN3, 544, note='flight A: up and right to landing 1'),
    'b': r(1744, 544, 1744 - RUN3, 448, note='flight B: up and left to landing 2'),
    'c': r(1360, 448, 1360 + RUN2, 384, note='flight C: up and right to the scaffold top'),
}
FOOT = {'a': (1280, GY, 1280), 'b': (1712, 544, 1744), 'c': (1344, 448, 1360)}  # socket x, y; foot x
LAND_REQ = {'a': ['l1-landing-1'], 'b': ['l1-landing-1', 'l1-landing-2'], 'c': ['l1-landing-2']}
SOCK_REQ = {'a': ['l1-landing-1'], 'b': ['l1-treads-a', 'l1-landing-2'], 'c': ['l1-treads-b']}

objects = [
    {"type": "house", "x": 32, "y": GY, "w": 224, "h": 160},
    *scaffold_decor(),
    {"type": "oak", "x": 2010, "y": GY, "trunkW": 80, "canopyY": 300, "canopyW": 420, "canopyH": 260},
    {"type": "playhouse", "x": 1860, "y": GY},
    {"type": "lumberPile", "x": 340, "y": GY, "material": "beam", "count": 6, "w": 96},
    {"type": "lumberPile", "x": 1060, "y": GY, "material": "plank", "count": 1, "w": 40},
    {"type": "item", "kind": "lights", "x": 120, "y": GY},
    {"type": "outlet", "x": 160, "y": GY}, {"type": "board", "x": 196, "y": GY},  # M11: the board, from the start
    {"type": "saw", "x": 1130, "y": GY},
    {"type": "toolbox", "x": 1220, "y": GY},
    {"type": "socket", "id": "l1-landing-1", "x": 1632, "y": GY, "w": 128, "accepts": "beam", "cost": {"nails": 2}, "addition": "l1-landing-1",
     "ghost": {"type": "deck", "y": 544, "h": 10}, "required": True, "verb": "Frame overhead", "note": "ledger and posts, framed from the ground"},
    {"type": "socket", "id": "l1-landing-2", "x": 1344, "y": GY, "w": 96, "accepts": "beam", "cost": {"nails": 2}, "addition": "l1-landing-2",
     "ghost": {"type": "deck", "y": 448, "h": 10}, "requires": ["l1-treads-a"], "required": True, "verb": "Frame overhead",
     "note": "ledger into the stair tree and a post, framed from the ground"},
]
for k in 'abc':
    sx, sy, _ = FOOT[k]; f = FLIGHTS[k]
    objects.append({"type": "socket", "id": f"l1-flight-{k}", "x": sx, "y": sy, "w": 48, "accepts": "beam", "cost": {"nails": 1},
                    "addition": f"l1-flight-{k}", "requires": SOCK_REQ[k], "required": True, "verb": "Lay stringer",
                    "ghost": {"type": "flight", "x0": f["x0"], "y0": f["y0"], "x1": f["x1"], "y1": f["y1"]}})
    objects.append({"type": "socket", "id": f"l1-treads-{k}", "x": sx, "y": sy, "w": 48, "accepts": None, "cost": {"nails": 2},
                    "addition": f"l1-treads-{k}", "requires": [f"l1-flight-{k}"], "required": True, "verb": "Nail treads", "time": 1.2})
objects += [
    {"type": "socket", "id": "l1-top-deck", "x": 1568, "y": 384, "w": 192, "accepts": "plank", "count": 2, "cost": {"nails": 1},
     "addition": "l1-top-deck", "requires": ["l1-landing-1"], "required": True, "verb": "Deck", "ghost": {"type": "deck", "y": 384, "h": 10},
     "note": "planks go up the old ladder; Luke decks from its top step"},
    {"type": "socket", "id": "l1-handrail", "x": 1400, "y": 448, "w": 40, "accepts": "plank", "cost": {"nails": 1}, "addition": "l1-handrail",
     "requires": ["l1-treads-c"], "required": False, "verb": "Rail"},
    {"type": "socket", "id": "l1-lights", "x": 1600, "y": 384, "w": 96, "accepts": "lights", "addition": "l1-string-lights", "requires": ["l1-top-deck"],
     "required": False, "ghost": {"type": "lights", "y": 330}, "note": "a cup hook on the stair tree, strung down to the house gutter"},
    {"type": "neighborFence", "x": 2180, "y": GY},
    {"type": "pickup", "kind": "hat", "x": 280, "y": GY},
    {"type": "pickup", "kind": "token", "x": 608, "y": 608},
    {"type": "pickup", "kind": "token", "x": 1000, "y": 672},
]
lvl = {"id": "level-01", "name": "Breaking Ground", "theme": "afternoon", "clock": {"start": 0.45, "rate": 0.5, "cloud": 0},
       "tileSize": T, "width": W, "height": H, "spawn": {"x": 300, "y": GY},
       "tileTypes": {".": "empty", "#": "solid", "=": "oneway", "H": "ladder", "^": "hazard", "s": "shelter"},
       "ramps": ramps, "layers": [{"name": "geometry", "rows": [''.join(x) for x in g]}],
       "objects": objects, "objectives": {"main": "l1-main", "extras": ["l1-handrail", "l1-lights"]},
       "beat": "l1.beat.farOak", "teaser": "l2.teaser.groundWork",
       "notes": "M10. The yard (house, hill, dip, stair tree with the old ladder, oak, playhouse) with no scaffold yet and no enemies. Luke frames 2 landings overhead from the ground (1 beam each: ledger and posts), lays 3 stringers (1 beam each; rough until treaded) and nails their treads (nails only), and decks the scaffold top from the old ladder's top step (2 planks from the 6th beam at the saw). Extras: a handrail on flight C (the spare plank) and the string lights."}
open('data/levels/level-01.json', 'w').write(json.dumps(lvl, indent=2) + '\n')

adds = [
    {"id": "l1-landing-1", "name": "landing 1", "load": 3, "capacity": 24, "requires": [],
     "tiles": [{"layer": "geometry", "x": 51, "y": 17, "w": 4, "h": 1, "type": "oneway"}], "spawns": LANDING_SUPPORTS["l1-landing-1"]},
    {"id": "l1-landing-2", "name": "landing 2", "load": 3, "capacity": 24, "requires": [],
     "tiles": [{"layer": "geometry", "x": 42, "y": 14, "w": 3, "h": 1, "type": "oneway"}], "spawns": LANDING_SUPPORTS["l1-landing-2"]},
    {"id": "l1-top-deck", "name": "scaffold top", "load": 4, "capacity": 30, "requires": ["l1-landing-1"],
     "tiles": [{"layer": "geometry", "x": 50, "y": 12, "w": 5, "h": 1, "type": "oneway"}], "spawns": LANDING_SUPPORTS["l1-top-deck"]},
    {"id": "l1-handrail", "name": "handrail", "load": 1, "capacity": 6, "requires": ["l1-flight-c"],
     "spawns": [{"type": "rampRail", "ramp": "l1-flight-c"}]},
    {"id": "l1-string-lights", "name": "string lights", "load": 1, "requires": [], "spawns": [LIGHTS], "art": {"sprite": "string_lights"}},
]
for k in 'abc':
    adds.append({"id": f"l1-flight-{k}", "name": f"flight {k.upper()}", "load": 2, "capacity": 14, "requires": LAND_REQ[k],
                 "spawns": [{"type": "ramp", "id": f"l1-flight-{k}", "kind": "stair", "surface": "rough", **FLIGHTS[k]}]})
    adds.append({"id": f"l1-treads-{k}", "name": f"treads {k.upper()}", "load": 1, "capacity": 14, "requires": [f"l1-flight-{k}"],
                 "spawns": [{"type": "rampSurface", "ramp": f"l1-flight-{k}", "surface": "tread"}]})
for a in adds:
    a = {"level": 1, "tiles": [], **a}
    open(f"data/additions/{a['id']}.json", 'w').write(json.dumps(a, indent=2) + '\n')
print('\n'.join(''.join(x) for x in g[10:21]))
