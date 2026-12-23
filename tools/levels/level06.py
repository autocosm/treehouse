"""Level 6 (Crow's Nest, M15): the height peak and the coyote. Late autumn, high wind, late afternoon
into a night shift. The world grows again (Q2.2 default): 44 tiles instead of 32, so Level 5's yard
and every inherited addition sit 384 px lower (level JSON `raise`: {"5": 320, "6": 384}; src/game/
raise.js lowers the additions, this script lowers the base map and decor). Reads
data/levels/level-05.json, so run level05.py first. Run from the repo root:
python3 tools/levels/level06.py. Writes data/levels/level-06.json and the l6-* additions.

Luke runs a cable from the breaker along the main platform (y 1088) to an electric winch at its east
end, which hauls loads up to the second storey (y 832) off the breaker (a load spike while it runs;
hold L at either end). Then the tower frame on the stair tree, 3 beams: a brace from E2 into the
trunk, a brace from W2, and a post that stands a ladder and a top step. From the step he decks the
crow's nest round the trunk above the poplar's crown (y 512, 2 planks) and mounts a telescope (the
gag). Extras: a weather vane (the wind panel warns of gusts), a stair gate at flight A's foot (the
coyote takes stairs, not ladders), a motion floodlight over the stairs' foot. The coyote comes out
of its den by the back fence at dusk; an air horn waits on the main platform and the lunch cooler
by the stairs' foot."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from yard import built, heart_at, BEAM_PILE_X, PLANK_PILE_X
from trees import ledger, post, support
L5 = json.load(open('data/levels/level-05.json'))
DY, T = 384, 32
ROWS = DY // T
W, H = L5['width'], L5['height'] + ROWS            # 100 x 44
GY, MAIN_Y, E2_Y, W2_Y = 960 + DY, 704 + DY, 448 + DY, 512 + DY   # ground 1344, main 1088, E2 832, W2 896
NEST_Y, NEST_ROW = 512, 16
PLATEAU_Y = 928 + DY                               # the house's hill (1312)
PX = {'y', 'y0', 'y1', 'ay', 'by', 'groundY', 'top', 'canopyY'}


def lower(o):
    """A copy of level-5 decor moved down DY px (the keys src/game/raise.js moves, plus canopyY)."""
    if isinstance(o, list): return [lower(v) for v in o]
    if not isinstance(o, dict): return o
    return {k: (v + DY if k in PX and isinstance(v, (int, float)) else lower(v)) for k, v in o.items()}


rows = [list(r) for r in L5['layers'][0]['rows']]
g = [list(rows[0]) for _ in range(ROWS)] + rows    # more of the same sky (the walled-off yard goes up too)

keep = {'house', 'poplar', 'support', 'oak', 'playhouse', 'shed', 'generator', 'toolbox', 'saw', 'outlet', 'board', 'neighborFence'}
objects = []
for o in L5['objects']:
    if o['type'] == 'limb' and o['id'].startswith('l5-oak-limb'): objects.append(lower(o)); continue  # braced in Level 5
    if o['type'] not in keep: continue
    o = lower(o)
    if o['type'] == 'poplar': o.update(canopyY=700, note="M15: its crown sits between the spiral stair's top and the crow's nest, a mast above it")
    objects.append(o)

TACKLE_X, WINCH_X, BREAKER_X = 1240, 1940, 1904
COOLER_X, HORN_X, DEN_X = 1200, 1740, 3060
objects += [
    {"type": "lumberPile", "x": BEAM_PILE_X, "y": PLATEAU_Y, "material": "beam", "count": 1, "w": 56},
    {"type": "lumberPile", "x": PLANK_PILE_X, "y": PLATEAU_Y, "material": "plank", "count": 2, "w": 40},
    {"type": "lumberPile", "x": 1592, "y": MAIN_Y, "material": "beam", "count": 3, "w": 56,
     "note": "the tower kit, sent up the crate pulley before the light went: straight onto the winch"},
    {"type": "lumberPile", "x": 1676, "y": MAIN_Y, "material": "plank", "count": 2, "w": 40},
    {"type": "pickup", "kind": "hat", "x": 610, "y": PLATEAU_Y},
    {"type": "pickup", "kind": "bolt", "id": "bolt-6a", "x": 1960, "y": 832, "note": "the far end of the second storey"},
    {"type": "pickup", "kind": "horn", "x": HORN_X, "y": MAIN_Y, "note": "the air horn: J blasts it at a coyote in range (it bolts; the neighbor hears it)"},
    heart_at("bridge", MAIN_Y), heart_at("nest", NEST_Y),
    {"type": "item", "kind": "cable", "x": 1800, "y": MAIN_Y},
    {"type": "item", "kind": "winch", "x": 1860, "y": MAIN_Y},
    {"type": "item", "kind": "cooler", "x": COOLER_X, "y": GY, "note": "Luke's lunch: walk into it for a lunch break (once a day); the coyote drags it off"},
    {"type": "coyoteSpawn", "x": DEN_X, "y": GY, "den": DEN_X, "range": [1100, 3120], "note": "the den by the back fence; out at dusk"},
    {"type": "acornSpot", "x": 1884, "y": 884, "w": 80, "note": "over the loft, under the second storey"},
    {"type": "limb", "id": "acorn-bough-1", "x0": 1970, "y0": 674, "x1": 1776, "y1": 636, "r": 5, "state": "dormant"},
    {"type": "acornSpot", "x": 1830, "y": 646, "w": 100, "note": "over the second storey, on the way to the tower"},
    {"type": "limb", "id": "acorn-bough-2", "x0": 2664, "y0": 1216, "x1": 2540, "y1": 1180, "r": 5, "state": "dormant"},
    {"type": "acornSpot", "x": 2600, "y": 1190, "w": 110, "note": "the yard under the second oak, coyote country"},
    {"type": "hawkSpawn", "x": 2060, "y": 420 + DY},
    {"type": "crowSpawn", "x": 2720, "y": 640 + DY, "yard": [1700, 3000]},
    {"type": "raccoonSpawn", "x": 2300, "y": GY, "patrol": [2100, 2500]},
    # required: cable, winch, the tower frame (3 beams), the nest deck (2 planks), the telescope
    {"type": "socket", "id": "l6-cable", "x": 1848, "y": MAIN_Y, "w": 40, "accepts": "cable", "cost": {"tape": 1}, "addition": "l6-cable",
     "requires": [], "required": True, "verb": "Run cable", "note": "from the breaker along the main platform to the winch's spot"},
    {"type": "socket", "id": "l6-winch", "x": 1916, "y": MAIN_Y, "w": 40, "accepts": "winch", "cost": {"nails": 2}, "addition": "l6-winch",
     "requires": ["l6-cable"], "required": True, "verb": "Mount winch", "note": "an electric winch at the main platform's east end, its sheave on the second storey's edge"},
    {"type": "socket", "id": "l6-tower-1", "x": 1626, "y": E2_Y, "w": 48, "accepts": "beam", "cost": {"nails": 1}, "addition": "l6-tower-1",
     "requires": [], "required": True, "verb": "Brace tower", "note": "the tower frame, 1: a brace from E2 into the stair tree"},
    {"type": "socket", "id": "l6-tower-2", "x": 1352, "y": W2_Y, "w": 48, "accepts": "beam", "cost": {"nails": 1}, "addition": "l6-tower-2",
     "requires": ["l6-tower-1"], "required": True, "verb": "Brace tower", "note": "2: a brace from W2 into the trunk"},
    {"type": "socket", "id": "l6-tower-3", "x": 1556, "y": E2_Y, "w": 40, "accepts": "beam", "cost": {"nails": 2}, "addition": "l6-tower-3",
     "requires": ["l6-tower-2"], "required": True, "verb": "Raise post", "ghost": {"type": "ladder", "y": NEST_Y},
     "note": "3: a post on E2 that carries a ladder and a top step at the nest's height"},
    {"type": "socket", "id": "l6-nest", "x": 1408, "y": NEST_Y, "w": 160, "accepts": "plank", "count": 2, "cost": {"nails": 2}, "addition": "l6-nest",
     "requires": ["l6-tower-3"], "required": True, "verb": "Deck", "ghost": {"type": "deck", "y": NEST_Y, "h": 10},
     "note": "the crow's nest, decked round the trunk from the top step"},
    {"type": "socket", "id": "l6-telescope", "x": 1416, "y": NEST_Y, "w": 40, "accepts": None, "cost": {"nails": 1}, "addition": "l6-telescope",
     "requires": ["l6-nest"], "required": True, "verb": "Mount scope", "note": "the gag: the whole neighborhood in view"},
    # extras
    {"type": "socket", "id": "l6-vane", "x": 1460, "y": NEST_Y, "w": 32, "accepts": None, "cost": {"nails": 1}, "addition": "l6-vane",
     "requires": ["l6-nest"], "required": False, "verb": "Mount vane", "note": "a weather vane on the mast: the wind panel warns of gusts"},
    {"type": "socket", "id": "l6-gate", "x": 1300, "y": GY, "w": 40, "accepts": "plank", "cost": {"nails": 1}, "addition": "l6-gate",
     "requires": [], "required": False, "verb": "Hang gate", "note": "a stair gate at flight A's foot: the coyote can't come up"},
    {"type": "socket", "id": "l6-flood", "x": 1536, "y": MAIN_Y, "w": 32, "accepts": None, "cost": {"nails": 1}, "addition": "l6-floodlight",
     "requires": [], "required": False, "verb": "Mount light", "note": "a motion floodlight on the stair tree over the stairs' foot (breaker load while lit)"},
]
lvl = {"id": "level-06", "name": "Crow's Nest", "theme": "lateautumn",
  "clock": {"start": 0.72, "rate": 0.5, "cloud": 0.3},  # rate 0.4 -> 0.5 (2026-12-23): the build runs into a second day
  "wind": {"seed": 6, "base": 0.4, "gusts": [{"at": 60, "strength": 0.75, "duration": 3}, {"at": 150, "strength": 0.8, "duration": 3},
                                               {"at": 240, "strength": 0.8, "duration": 3}]},
  "supplies": {"rope": True, "tape": True},
  "delivery": {"plank": 2, "beam": 1},
  "tileSize": T, "width": W, "height": H, "left": L5['left'], "spawn": lower(L5['spawn']),
  "raise": {"5": 320, "6": DY},
  "inherits": ["level-01", "level-02", "level-03", "level-04", "level-05"],
  "defaultInherited": {**L5['defaultInherited'], "level-05": built(L5)},
  "power": L5['power'],
  "leaves": {"rate": 0.005},
  "litter": [{**lower(s)} for s in L5['litter']] + [{"x0": 1408, "x1": 1568, "y": NEST_Y, "amount": 0, "max": 0.8}],
  "tileTypes": L5['tileTypes'], "ramps": lower(L5['ramps']),
  "layers": [{"name": "geometry", "rows": [''.join(r) for r in g]}],
  "objects": objects, "objectives": {"main": "l6-main", "extras": ["l6-vane", "l6-gate", "l6-flood"]},
  "beat": "l6.beat.nest", "teaser": "l7.teaser.express",
  "notes": "M15. Level 5's yard, 384 px lower under 12 more rows of sky (raise). Late autumn, high wind, 5 PM into the night. Cable and an electric winch (main platform to the second storey, off the breaker), a 3-beam tower frame on the stair tree, the crow's nest decked above the poplar's crown (2 planks), a telescope. The coyote: out of its den at dusk. Extras: weather vane, stair gate, motion floodlight."}
open('data/levels/level-06.json', 'w').write(json.dumps(lvl, indent=2) + '\n')

LADDER_COL, STEP_COL, NEST_COLS = 49, 48, (44, 47)
adds = [
    {"id": "l6-cable", "name": "cable: breaker to the winch", "load": 0, "requires": [],
     "spawns": [{"type": "cable", "run": "l6-cable", "points": [[BREAKER_X, MAIN_Y - 12], [1924, MAIN_Y - 6], [WINCH_X, MAIN_Y - 6]]}]},
    {"id": "l6-winch", "name": "electric winch", "load": 1, "capacity": 10, "requires": ["l6-cable"],
     "span": {"x": WINCH_X - 16, "y": MAIN_Y, "w": 32, "h": 8},
     "spawns": [{"type": "winch", "x": WINCH_X, "y": E2_Y, "groundY": MAIN_Y}]},
    {"id": "l6-tower-1", "name": "tower brace (E2)", "load": 1, "capacity": 10, "requires": [],
     "span": {"x": 1600, "y": E2_Y, "w": 64, "h": 8},
     "spawns": [support("brace", 1650, E2_Y + 9, 1532, 640, owner="l6-tower-1", note="E2 into the stair tree")]},
    {"id": "l6-tower-2", "name": "tower brace (W2)", "load": 1, "capacity": 10, "requires": ["l6-tower-1"],
     "span": {"x": 1344, "y": W2_Y, "w": 64, "h": 8},
     "spawns": [support("brace", 1376, W2_Y + 9, 1484, 650, owner="l6-tower-2", note="W2 into the trunk")]},
    {"id": "l6-tower-3", "name": "tower post, ladder and top step", "load": 1, "capacity": 10, "requires": ["l6-tower-2"],
     "tiles": [{"layer": "geometry", "x": STEP_COL, "y": NEST_ROW, "w": 1, "h": 1, "type": "oneway"}],
     "spawns": [{"type": "ladder", "x": LADDER_COL, "y": NEST_ROW, "h": (E2_Y - NEST_Y) // T},
                post(1562, NEST_Y, E2_Y, owner="l6-tower-3"), ledger(1540, 1520, NEST_Y, owner="l6-tower-3")]},
    {"id": "l6-nest", "name": "crow's nest", "load": 2, "capacity": 12, "requires": ["l6-tower-3"],
     "tiles": [{"layer": "geometry", "x": NEST_COLS[0], "y": NEST_ROW, "w": NEST_COLS[1] - NEST_COLS[0] + 1, "h": 1, "type": "oneway"}],
     "spawns": [ledger(1470, 1490, NEST_Y, owner="l6-nest"), support("brace", 1420, NEST_Y + 9, 1484, 600, owner="l6-nest")]},
    {"id": "l6-telescope", "name": "telescope", "load": 0, "requires": ["l6-nest"],
     "span": {"x": 1416, "y": NEST_Y, "w": 24, "h": 8}, "spawns": [{"type": "telescope", "x": 1428, "y": NEST_Y}]},
    {"id": "l6-vane", "name": "weather vane", "load": 0, "requires": ["l6-nest"],
     "span": {"x": 1496, "y": NEST_Y, "w": 24, "h": 8}, "spawns": [{"type": "vane", "x": 1508, "y": NEST_Y - 90}]},
    {"id": "l6-gate", "name": "stair gate", "load": 0, "requires": [],
     "spawns": [{"type": "stairGate", "ramp": "l1-flight-a", "x": 1296, "y": GY}]},
    {"id": "l6-floodlight", "name": "motion floodlight", "load": 0, "requires": [],
     "spawns": [{"type": "floodlight", "x": 1534, "y": MAIN_Y - 30, "x0": 1100, "x1": 1560, "groundY": GY}]},
]
for a in adds:
    a = {"level": 6, "tiles": [], **a}
    open(f"data/additions/{a['id']}.json", 'w').write(json.dumps(a, indent=2) + '\n')
print('\n'.join(''.join(x[36:64]) for x in g[12:44]))
