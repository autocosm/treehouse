"""Level 5 (Going Up, M14): the first content level after the systems phases. Autumn, breezy, morning
into dusk. The world grows taller (Q2.2 default): 32 tiles instead of 22, so Level 4's yard and every
inherited addition sit 320 px lower (level JSON `raise`: {"5": 320}; src/game/raise.js lowers the
additions, this script lowers the base map and decor). Reads data/levels/level-04.json, so run
level04.py first. Run from the repo root: python3 tools/levels/level05.py. Writes
data/levels/level-05.json and the l5-* additions.

Luke builds a spiral stair round the stair tree, up from the main platform (y 704) in 4 flights that
switch back west and east of the trunk, each laying its own landing (1 beam stringer, then nails
for the treads): W1 (y 640), E1 (576), W2 (512) and E2 (448). A dead limb hangs over E1 where
flight 3 starts: prune it first (hold J at its root). W1 runs west past the stair's foot to a clear
drop over the yard, where Luke rigs the block and tackle (2 rope) to hoist beams and planks from
the ground alone. At the top, two of the oak's upper limbs reach west under E2's end: brace both
(1 plank each), then deck the second storey on them (2 planks; Mike, 2026-12-22: Level 5 ran too long). Crows in the canopies steal nails
and tape; falling leaves keep slicking the decks. Extra: a staging rack by the tackle (1 plank)."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from yard import built, BEAM_PILE_X, at
from trees import post, ledger, support
L4 = json.load(open('data/levels/level-04.json'))
DY, T = 320, 32
ROWS = DY // T
W, H = L4['width'], L4['height'] + ROWS          # 100 x 32
GY, MAIN_Y = 640 + DY, 384 + DY                  # ground 960, main platform 704
PX = {'y', 'y0', 'y1', 'ay', 'by', 'groundY', 'top', 'canopyY'}


def lower(o):
    """A copy of level-4 decor moved down DY px (the same keys src/game/raise.js moves, plus canopyY)."""
    if isinstance(o, list): return [lower(v) for v in o]
    if not isinstance(o, dict): return o
    return {k: (v + DY if k in PX and isinstance(v, (int, float)) else lower(v)) for k, v in o.items()}


rows = [list(r) for r in L4['layers'][0]['rows']]
sky = ['#' * (576 // T) + '.' * (W - 1 - 576 // T) + '#' for _ in range(ROWS)]  # the walled-off yard left of the house goes up too
g = [list(r) for r in sky] + rows
def fill(x0, x1, y, c):
    for x in range(x0, x1 + 1): g[y][x] = c

t15 = math.tan(math.radians(15)); RUN = 64 / t15      # a 64 px rise (2 rows) per flight at 15 degrees
WX, EX = 1402, 1606                                   # flight tops: 6 px onto the W / E landings
LANDINGS = {  # flight -> (landing tiles x0, x1, row), what it lands on
    1: (38, 45, 20), 2: (48, 53, 18), 3: (40, 45, 16), 4: (48, 53, 14)}
r = lambda x0, y0, x1, y1, **k: dict(x0=round(x0, 1), y0=y0, x1=round(x1, 1), y1=y1, **k)
FLIGHTS = {
    1: r(WX + RUN, MAIN_Y, WX, MAIN_Y - 64, note='flight 1: up and left from the main platform to W1'),
    2: r(EX - RUN, 640, EX, 576, note='flight 2: up and right from W1 to E1'),
    3: r(WX + RUN, 576, WX, 512, note='flight 3: up and left from E1 to W2'),
    4: r(EX - RUN, 512, EX, 448, note='flight 4: up and right from W2 to E2, the top'),
}
FOOT_X = {k: f['x0'] for k, f in FLIGHTS.items()}     # the foot is x0 (the low end)
TREE = 1508                                           # the stair tree's trunk: x 1484-1532
LAND_SUPPORTS = {
    1: [ledger(1468, 1500, 640), post(1222, 640, GY, knees="right")],
    2: [ledger(1540, 1520, 576), post(1722, 576, MAIN_Y, knees="left")],
    3: [ledger(1468, 1500, 512), post(1286, 512, 640, knees="right")],
    4: [ledger(1540, 1520, 448), post(1722, 448, 576, knees="left")],
}

# trees: the stair tree's canopy moves up out of the stair's way; the first oak's canopy now reaches the second storey
def limb(lid, tree, x0, y, x1, rise, rad, state, **k):
    """A limb whose walk line starts at y by the trunk and rises `rise` px to the tip at x1 (as in limbroom.py)."""
    return {"type": "limb", "id": lid, "tree": tree, "x0": x0, "y0": y + rad, "x1": x1, "y1": y - rise + max(1.5, rad * 0.35), "r": rad, "state": state, **k}
OAK_X = 2010
DEAD = limb("l5-dead-limb", "stair-tree", 1532, 556, 1700, 34, 7, "dead", prune=True,
            note="hangs over E1 where flight 3 starts: prune it (hold J at its root)")
OAK_LIMBS = [limb("l5-oak-limb-1", "oak", 1972, 454, 1736, 4, 8, "active", litter=0.3),
             limb("l5-oak-limb-2", "oak", 1972, 470, 1790, 4, 6, "active")]
def on_limb(l, x):
    """The y of a limb's centre line at x (for supports that rest on it)."""
    return round(l['y0'] + (x - l['x0']) / (l['x1'] - l['x0']) * (l['y1'] - l['y0']), 1)

keep = {'house', 'poplar', 'support', 'oak', 'playhouse', 'shed', 'generator', 'toolbox', 'saw', 'outlet', 'board', 'neighborFence'}
objects = []
for o in L4['objects']:
    if o['type'] not in keep: continue
    o = lower(o)
    if o['type'] == 'poplar': o.update(canopyY=40, note="M14: its canopy sits above the spiral stair")
    if o['type'] == 'oak' and o['x'] == OAK_X: o.update(canopyY=380, canopyH=520, canopyW=460)
    objects.append(o)
Y = lambda y: y + DY
objects += [
    DEAD, *OAK_LIMBS,
    {"type": "lumberPile", "x": BEAM_PILE_X, "y": Y(608), "material": "beam", "count": 4, "w": 56},
    {"type": "lumberPile", "x": 904, "y": Y(608), "material": "plank", "count": 5, "w": 40},
    {"type": "pickup", "kind": "hat", **{**at(584 + 26), "y": Y(608)}},
    {"type": "pickup", "kind": "bolt", "id": "bolt-5a", "x": 1320, "y": 512},
    {"type": "pickup", "kind": "heart", "x": 1900, "y": 448},
    {"type": "toolbox", "x": 1880, "y": MAIN_Y, "note": "Mike (2026-12-22, a shorter Level 5): nails up on the main platform, no trip down for every restock"},
    {"type": "acornSpot", "x": 1884, "y": 500, "w": 80, "note": "over the loft, under the new storey"},
    {"type": "limb", "id": "acorn-bough-1", "x0": 1970, "y0": 290, "x1": 1776, "y1": 252, "r": 5, "state": "dormant"},
    {"type": "acornSpot", "x": 1830, "y": 262, "w": 100, "note": "over the second storey he builds"},
    {"type": "limb", "id": "acorn-bough-2", "x0": 2660, "y0": 562, "x1": 2466, "y1": 524, "r": 5, "state": "dormant"},
    {"type": "acornSpot", "x": 2512, "y": 534, "w": 80, "note": "where the bridge lands"},
    {"type": "crowSpawn", "x": 2060, "y": 420, "yard": [1180, 2300]},
    {"type": "crowSpawn", "x": 2720, "y": 640, "yard": [1700, 3000]},
    {"type": "raccoonSpawn", "x": 2300, "y": GY, "patrol": [2100, 2500]},
]
for k in (1, 2, 3, 4):
    f = FLIGHTS[k]; fx = FOOT_X[k]; up = f['x1'] > f['x0']
    sx = round(fx - (8 if up else 40))                # the socket sits around the foot, on the floor below
    req = {1: [], 2: ['l5-treads-1'], 3: ['l5-treads-2', 'prune:l5-dead-limb'], 4: ['l5-treads-3']}[k]
    objects.append({"type": "socket", "id": f"l5-flight-{k}", "x": sx, "y": f['y0'], "w": 48, "accepts": "beam", "cost": {"nails": 1},
                    "addition": f"l5-flight-{k}", "requires": req, "required": True, "verb": "Lay stringer",
                    "ghost": {"type": "flight", "x0": f['x0'], "y0": f['y0'], "x1": f['x1'], "y1": f['y1']}})
    objects.append({"type": "socket", "id": f"l5-treads-{k}", "x": sx, "y": f['y0'], "w": 48, "accepts": None, "cost": {"nails": 2},
                    "addition": f"l5-treads-{k}", "requires": [f"l5-flight-{k}"], "required": True, "verb": "Nail treads", "time": 1.2})
TACKLE_X = 1240
objects += [
    {"type": "socket", "id": "l5-tackle", "x": 1232, "y": 640, "w": 48, "accepts": None, "cost": {"rope": 2}, "addition": "l5-tackle",
     "requires": ["l5-flight-1"], "required": True, "verb": "Rig tackle", "ghost": {"type": "ladder", "y": 600},
     "note": "a block and tackle off W1's west end: hoist beams from the ground alone"},
    {"type": "socket", "id": "l5-brace-1", "x": 1712, "y": 448, "w": 40, "accepts": "plank", "cost": {"nails": 2}, "addition": "l5-brace-1",
     "requires": ["l5-treads-4"], "required": True, "verb": "Brace limb", "note": "a knee brace under the oak's upper limb, from E2"},
    {"type": "socket", "id": "l5-brace-2", "x": 1712, "y": 448, "w": 40, "accepts": "plank", "cost": {"nails": 2}, "addition": "l5-brace-2",
     "requires": ["l5-brace-1"], "required": True, "verb": "Brace limb", "note": "and the one under the lower limb"},
    {"type": "socket", "id": "l5-storey", "x": 1728, "y": 448, "w": 256, "accepts": "plank", "count": 2, "cost": {"nails": 2}, "addition": "l5-storey",
     "requires": ["l5-brace-2"], "required": True, "verb": "Deck", "ghost": {"type": "deck", "y": 448, "h": 10},
     "note": "the second storey, decked on the two braced limbs out to the oak"},
    {"type": "socket", "id": "l5-rack", "x": 1280, "y": 640, "w": 64, "accepts": "plank", "cost": {"nails": 1}, "addition": "l5-staging-rack",
     "requires": ["l5-tackle"], "required": False, "verb": "Build rack", "note": "stage hoisted lumber on W1"},
]
ramps = lower(L4['ramps'])
lvl = {"id": "level-05", "name": "Going Up", "theme": "autumn",
  "clock": {"start": 0.34, "rate": 0.4, "cloud": 0.2},
  "wind": {"seed": 5, "base": 0.3, "gusts": [{"at": 70, "strength": 0.6, "duration": 3}, {"at": 220, "strength": 0.7, "duration": 3}]},
  "supplies": {"rope": True, "tape": True},
  "delivery": {"plank": 2, "beam": 1},  # 11 AM from day 2 (systems/workday.js)
  "tileSize": T, "width": W, "height": H, "left": L4['left'], "spawn": lower(L4['spawn']),
  "raise": {"5": DY},
  "inherits": ["level-01", "level-02", "level-03", "level-04"],
  "defaultInherited": {**L4['defaultInherited'], "level-04": built(L4)},
  "power": L4['power'],
  "leaves": {"rate": 0.004},
  "litter": [{"x0": 1568, "x1": 1952, "y": MAIN_Y, "amount": 0.2}, {"x0": 1216, "x1": 1472, "y": 640, "amount": 0, "max": 0.7},
             {"x0": 1536, "x1": 1728, "y": 576, "amount": 0, "max": 0.7}, {"x0": 1280, "x1": 1472, "y": 512, "amount": 0, "max": 0.7},
             {"x0": 1536, "x1": 1984, "y": 448, "amount": 0, "max": 0.8}, {"x0": 1150, "x1": 2400, "y": GY, "amount": 0.3, "max": 0.6}],
  "tileTypes": L4['tileTypes'], "ramps": ramps,
  "layers": [{"name": "geometry", "rows": [''.join(r) for r in g]}],
  "objects": objects, "objectives": {"main": "l5-main", "extras": ["l5-rack"]},
  "beat": "l5.beat.loft", "teaser": "l6.teaser.crowsNest",
  "notes": "M14. Level 4's yard, 320 px lower under 10 more rows of sky (raise). Autumn, breezy, morning into dusk. A spiral stair of 4 flights round the stair tree from the main platform (1 beam stringer + nails for treads each, each lays its landing), a dead limb pruned before flight 3, a block and tackle off W1 (2 rope) for hoisting lumber, 2 oak limbs braced (1 plank each) and the second storey decked on them (2 planks). Crows steal nails and tape; leaves keep falling on the decks (grip). Extra: a staging rack on W1."}
open('data/levels/level-05.json', 'w').write(json.dumps(lvl, indent=2) + '\n')

O1, O2 = OAK_LIMBS
adds = []
for k in (1, 2, 3, 4):
    x0, x1, row = LANDINGS[k]
    adds.append({"id": f"l5-flight-{k}", "name": f"spiral flight {k}", "load": 2, "capacity": 16, "requires": [],
                 "tiles": [{"layer": "geometry", "x": x0, "y": row, "w": x1 - x0 + 1, "h": 1, "type": "oneway"}],
                 "spawns": [{"type": "ramp", "id": f"l5-flight-{k}", "kind": "stair", "surface": "rough", **FLIGHTS[k]},
                            *[{**s, "owner": f"l5-flight-{k}"} for s in LAND_SUPPORTS[k]]]})
    adds.append({"id": f"l5-treads-{k}", "name": f"treads {k}", "load": 1, "capacity": 14, "requires": [f"l5-flight-{k}"],
                 "spawns": [{"type": "rampSurface", "ramp": f"l5-flight-{k}", "surface": "tread"}]})
adds += [
    {"id": "l5-tackle", "name": "block and tackle", "load": 1, "capacity": 12, "requires": ["l5-flight-1"],
     "span": {"x": 1216, "y": 640, "w": 48, "h": 8}, "spawns": [{"type": "tackle", "x": TACKLE_X, "y": 640, "groundY": GY}]},
    {"id": "l5-brace-1", "name": "limb brace (upper)", "load": 1, "capacity": 8, "requires": ["l5-flight-4"],
     "spawns": [{"type": "limbBrace", "limb": O1['id']}, support("brace", 1850, on_limb(O1, 1850), 1972, 560, owner="l5-brace-1")]},
    {"id": "l5-brace-2", "name": "limb brace (lower)", "load": 1, "capacity": 8, "requires": ["l5-flight-4"],
     "spawns": [{"type": "limbBrace", "limb": O2['id']}, support("brace", 1880, on_limb(O2, 1880), 1972, 600, owner="l5-brace-2")]},
    {"id": "l5-storey", "name": "second storey", "load": 5, "capacity": 30, "requires": ["l5-flight-4"],
     "tiles": [{"layer": "geometry", "x": 54, "y": 14, "w": 8, "h": 1, "type": "oneway"}],
     "spawns": [ledger(1960, 2000, 448, owner="l5-storey"), ledger(1734, 1700, 448, owner="l5-storey")]},  # the braced limbs carry it as art; ledgers anchor it
    {"id": "l5-staging-rack", "name": "staging rack", "load": 1, "capacity": 10, "requires": ["l5-flight-1"],
     "span": {"x": 1280, "y": 640, "w": 64, "h": 8}, "spawns": [{"type": "rack", "x": 1292, "y": 640, "w": 40, "node": "l5-flight-1"}]},
]
for a in adds:
    a = {"level": 5, "tiles": [], **a}
    open(f"data/additions/{a['id']}.json", 'w').write(json.dumps(a, indent=2) + '\n')
for k in range(12, 31): g[k] = g[k]
print('\n'.join(''.join(x[34:64]) for x in g[10:31]))
