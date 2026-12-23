"""Level 12 (Final Inspection, M21): Level 11's map, not a column wider or a row taller. Reads
data/levels/level-11.json, so run level11.py first. Run from the repo root:
python3 tools/levels/level12.py. Writes data/levels/level-12.json and the l12-* additions.

Autumn, one long day. The county inspector is due at 1 PM, and that is the morning Luke puts a hot tub on the
cabin roof. The tub rides in on the cart, the winch gets re-rigged from the ground to the roof, and posts go in
under the roof and under the second storey, because the tub gets heavy as it fills (entities/hottub.js). A notice
on the door lists three more jobs: a ground rod for the generator, a rail on the second platform, a house number.
Then the inspector walks a route with a stop for each stage of the build (systems/inspection.js) while things
break ahead of them, signs the permit from the tub, and Luke bolts it to the stair tree."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from yard import built, heart_at
from trees import support
L11 = json.load(open('data/levels/level-11.json'))
T, GY, PLATEAU, MAIN_Y = 32, 1344, 1312, 1088
LAND1_Y, LAND2_Y, LOFT_Y, STOREY_Y, W2_Y, NEST_Y, ROOF_Y, DRUM_Y, SYC_Y = 1248, 1152, 960, 832, 896, 512, 704, 1216, 832
WINCH_X, TUB_X, SEAT_X, TREE_X = 1940, 1824, 1748, 1508
NOTICE = {"x": 753, "y": PLATEAU}       # the house door

keep = {'house', 'poplar', 'support', 'oak', 'playhouse', 'shed', 'generator', 'toolbox', 'saw', 'outlet', 'board', 'neighborFence', 'limb',
        'sycamore', 'backFence', 'alley', 'neighborChair', 'hawkSpawn', 'crowSpawn'}
objects = [o for o in L11['objects'] if o['type'] in keep]
def sock(id, x, y, w, accepts, cost, verb, note, requires=(), required=True, **k):
    return {"type": "socket", "id": id, "x": x, "y": y, "w": w, "accepts": accepts, "cost": cost, "addition": id, "requires": list(requires),
            "required": required, "verb": verb, **k, "note": note}
def item(kind, x, y, note): return {"type": "item", "kind": kind, "x": x, "y": y, "note": note}
objects += [
    {"type": "cart", "x": 860, "y": PLATEAU, "load": ["hottub", "hose", "plaque"], "note": "the hot tub, with the hose and the house number thrown in"},
    {"type": "lumberPile", "x": 2084, "y": GY, "material": "beam", "count": 2, "w": 56},
    {"type": "lumberPile", "x": 2230, "y": GY, "material": "plank", "count": 2, "w": 40},
    item("rake", 1168, GY, "at the foot of the hill, on the way to the stairs"),
    item("groundrod", 2944, GY, "by the shed"),
    item("chair", 2990, GY, "one more folding chair, by the shed"),
    item("gascan", 2706, GY, "spare gas, behind the wind break"),
    {"type": "pickup", "kind": "hat", "x": 1200, "y": GY, "note": "at the foot of the hill: a hard hat, today of all days"},
    {"type": "pickup", "kind": "rubber", "x": 2340, "y": GY},
    {"type": "pickup", "kind": "bolt", "id": "bolt-12a", "x": 1772, "y": LOFT_Y, "note": "on the bunk room floor, right where it is needed"},
    heart_at("bridge", MAIN_Y), heart_at("nest", NEST_Y), heart_at("sycamore", SYC_Y),
    {"type": "acornSpot", "x": 2490, "y": 918, "w": 56, "note": "over the second platform, between the ladder and the bench"},
    {"type": "coyoteSpawn", "x": 3060, "y": GY, "den": 3060, "range": [2700, 3420], "note": "keeps to the back lot"},
    {"type": "raccoonSpawn", "x": 2280, "y": GY, "patrol": [2220, 2360]},
    {"type": "squirrelSpawn", "x": 2520, "y": DRUM_Y, "patrol": [2416, 2610], "home": 2640, "after": "l10-cable", "note": "lives in the drum loft"},
    # the hot tub
    sock("l12-rig", 1868, ROOF_Y, 30, None, {"rope": 2}, "Re-rig winch", "the winch's sheave moves up from the second storey to the roof, its hook down to the ground"),
    sock("l12-cabin", 1808, STOREY_Y, 48, "beam", {"nails": 2}, "Set posts", "posts through the cabin: the roof's load goes down to the second storey"),
    sock("l12-bunk", 1836, LOFT_Y, 40, "beam", {"nails": 2}, "Set posts", "and through the bunk room, down to the old double posts"),
    sock("l12-tub", 1800, ROOF_Y, 48, "hottub", {}, "Set hot tub", "four storeys up", ["l12-rig"], time=2),
    sock("l12-hose", 1764, ROOF_Y, 24, "hose", {}, "Run hose", "up from the house", ["l12-tub"]),
    sock("l12-fill", 1800, ROOF_Y, 48, None, {}, "Fill hot tub", "the water is heavy: too soon, and the tub comes down a storey (entities/hottub.js)", ["l12-hose"], play="tub"),
    # the notice on the door
    sock("l12-number", TREE_X - 18, GY, 36, "plaque", {"nails": 1}, "Hang number", "the house number, on the stair tree"),
    sock("l12-ground", 2782, GY, 28, "groundrod", {}, "Drive rod", "the generator, grounded at last"),
    sock("l12-rail", 2452, MAIN_Y, 56, "plank", {"nails": 1}, "Build rail", "along the second platform's open edge", count=2),
    # the end of the job
    sock("l12-permit", TREE_X - 18, GY, 36, "permit", {}, "Bolt permit", "one last lag bolt, handed over by the inspector", ["inspection:signed"], time=1.6),
    # extras
    sock("l12-leaves", 1660, LAND1_Y, 60, None, {}, "Rake leaves", "three landings: a rake in hand and J (systems/grip.js)", (), False, play="leaves"),
    sock("l12-seat", SEAT_X - 14, ROOF_Y, 28, "chair", {}, "Set chair", "the neighbor's, beside the tub", (), False, time=0.6),
]
# the inspector's round: every stop with what it looks at; `pulse` is the way its load goes down to the ground
def stop(id, x, y, pieces, pulse, cables=(), job=None, **k): return {"id": id, "x": x, "y": y, "pieces": pieces, "cables": list(cables), "job": job, "pulse": pulse, **k}
L = {n: json.load(open(f'data/levels/level-{n:02d}.json')) for n in range(1, 12)}
adds_of = lambda n: built(L[n])
stops = [
    stop("stairs", 1250, GY, adds_of(1), [[1364, LAND2_Y], [1742, LAND1_Y], [1742, GY]], job="l12-number"),
    stop("platform", 1700, MAIN_Y, adds_of(2) + ["l9-posts"], [[1700, MAIN_Y], [1830, MAIN_Y], [1830, GY]], ["l4-cable-bridge", "l6-cable"], power=True),
    stop("second", 2540, MAIN_Y, adds_of(3) + ["l11-frame", "l11-bracket", "l11-tv", "l11-bench"], [[2540, MAIN_Y], [2406, MAIN_Y], [2406, GY]], ["l11-cable"], "l12-rail"),
    stop("generator", 2760, GY, adds_of(10), [[2540, DRUM_Y], [2640, DRUM_Y], [2640, GY]], ["l10-cable", "l4-cable-ground", "l4-cable-trunk"], "l12-ground"),
    stop("sycamore", 3262, SYC_Y, adds_of(7) + ["l11-brace", "l11-hearth", "l11-dome", "l11-chimney"], [[3354, SYC_Y - 40], [3354, SYC_Y], [3382, SYC_Y], [3382, GY]]),
    stop("cabin", 1780, STOREY_Y, adds_of(5) + adds_of(8) + ["l4-loft", "l4-loft-ladder", "l9-walls", "l9-bunks", "l9-knees"], [[1734, ROOF_Y], [1734, STOREY_Y], [1800, STOREY_Y], [1800, LOFT_Y], [1830, MAIN_Y], [1830, GY]], ["l8-wall-cable"]),
    stop("nest", 1500, NEST_Y, adds_of(6) + ["l9-guard-nest", "l9-rails", "l9-car"], [[1500, NEST_Y], [1532, 640], [1650, STOREY_Y], [1532, 1000], [1508, GY]], look=True),
    stop("tub", 1776, ROOF_Y, ["l8-roofing", "l8-rafters", "l8-beam", "l8-posts", "l5-storey", "l5-flight-4", "l4-loft", "l2-platform-1"],
         [[TUB_X, ROOF_Y - 40], [TUB_X, ROOF_Y], [1776, ROOF_Y], [1776, STOREY_Y], [1800, STOREY_Y], [1800, LOFT_Y], [1830, MAIN_Y], [1830, GY]], tub=True),
]
def to(x, y, by=None, stop=None): return {"x": x, "y": y, **({"by": by} if by else {}), **({"stop": stop} if stop else {})}
route = [to(NOTICE["x"], PLATEAU), to(1024, PLATEAU), to(1143, GY), to(1250, GY, stop="stairs"), to(1280, GY), to(1638, LAND1_Y), to(1744, LAND1_Y), to(1386, LAND2_Y),
    to(1360, LAND2_Y), to(1599, MAIN_Y), to(1700, MAIN_Y, stop="platform"), to(2540, MAIN_Y, stop="second"), to(2384, MAIN_Y), to(2384, GY, "ladder"), to(2760, GY, stop="generator"),
    to(3184, GY), to(3184, SYC_Y, "ladder"), to(3262, SYC_Y, stop="sycamore"), to(3184, SYC_Y), to(3184, GY, "ladder"), to(1344, GY), to(1344, W2_Y, "lift"), to(1367, W2_Y),
    to(1606, STOREY_Y), to(1780, STOREY_Y, stop="cabin"), to(1584, STOREY_Y), to(1584, NEST_Y, "ladder"), to(1500, NEST_Y, stop="nest"), to(1584, NEST_Y), to(1584, STOREY_Y, "ladder"),
    to(1712, STOREY_Y), to(1712, ROOF_Y, "ladder"), to(1776, ROOF_Y, stop="tub")]
# the neighbor's way up to the seat, from their chair by the back fence
climb = [to(1552, GY), to(1552, MAIN_Y, "ladder"), to(1637, MAIN_Y), to(1402, 1024), to(1367, 1024), to(1606, LOFT_Y), to(1641, LOFT_Y), to(1402, W2_Y), to(1367, W2_Y), to(1606, STOREY_Y),
    to(1712, STOREY_Y), to(1712, ROOF_Y, "ladder"), to(SEAT_X, ROOF_Y)]
lvl = {"id": "level-12", "name": "Final Inspection", "theme": "autumn",
  "clock": {"start": 7 / 24, "rate": 0.45, "cloud": 0.05},
  "wind": {"seed": 12, "base": 0.15, "gusts": [{"at": 80, "strength": 0.6, "duration": 3}, {"at": 210, "strength": 0.6, "duration": 3}]},
  "weather": L11['weather'], "frame": {"tired": {"l5-flight-4": 22, "l8-roofing": 10}, "line": "l12.line.boards", "worn": {"l3-bridge-planks": 0.5, "l6-nest": 0.5}},
  "supplies": {"rope": True, "tape": True},
  "delivery": {"plank": 1, "beam": 1},
  "inspection": {"at": 13, "leave": 17, "notice": NOTICE, "stops": stops, "route": route,
                 # what breaks while they walk (after: the stop they just left; a bolted piece can't)
                 "problems": [{"after": "stairs", "kind": "cable", "run": "l11-cable"}, {"after": "platform", "kind": "boards", "piece": "l10-floor"},
                              {"after": "second", "kind": "boards", "piece": "l7-syc-floor"}, {"after": "generator", "kind": "breaker"}, {"after": "sycamore", "kind": "boards", "piece": "l5-storey"}]},
  "tileSize": T, "width": L11['width'], "height": L11['height'], "left": L11['left'], "spawn": L11['spawn'],
  "raise": L11['raise'],
  "inherits": L11['inherits'] + ["level-11"],
  "defaultInherited": {**L11['defaultInherited'], "level-11": built(L11)},
  "power": L11['power'], "mud": L11['mud'],
  "litter": [{"x0": 1640, "x1": 1744, "y": LAND1_Y, "amount": 0.9}, {"x0": 1348, "x1": 1440, "y": LAND2_Y, "amount": 0.9}, {"x0": 1376, "x1": 1472, "y": W2_Y, "amount": 0.9}],
  "tileTypes": L11['tileTypes'], "typeFlags": L11['typeFlags'], "ramps": L11['ramps'],
  "layers": L11['layers'],
  "objects": objects, "objectives": {"main": "l12-main", "extras": ["l12-leaves", "l12-seat"]},
  "beat": "l12.beat.next",
  "notes": "M21, the finale. Level 11's map, no bigger. A hot tub on the cabin roof, posts under it all the way down, the three jobs on the notice, then the inspector's round at 1 PM with things breaking ahead of them, and the permit on the stair tree. Extras: the leaves on the stairs, a seat for the neighbor."}
open('data/levels/level-12.json', 'w').write(json.dumps(lvl, indent=2) + '\n')

def span(x, y, w): return {"x": x - w // 2, "y": y, "w": w, "h": 8}
def posts(id, xs, y0, y1): return [support("post", x, y0, x, y1, owner=id) for x in xs]
adds = [
    {"id": "l12-rig", "name": "roof winch", "load": 1, "capacity": 12, "requires": ["l8-roofing"], "span": span(1900, ROOF_Y, 40),
     "spawns": [{"type": "winch", "x": WINCH_X, "y": ROOF_Y, "groundY": GY, "stops": [MAIN_Y, LOFT_Y, STOREY_Y]}]},
    {"id": "l12-cabin", "name": "cabin posts", "load": 1, "capacity": 40, "requires": ["l5-storey"], "span": span(1832, STOREY_Y, 100),
     "spawns": posts("l12-cabin", (1766, 1838), ROOF_Y + 9, STOREY_Y) + [{"type": "crossBrace", "x": 1802, "y": STOREY_Y, "w": 72, "h": 111}, {"type": "reinforce", "pieces": {"l8-roofing": 24, "l8-rafters": 14, "l8-beam": 14, "l8-posts": 14}}]},
    {"id": "l12-bunk", "name": "bunk room posts", "load": 1, "capacity": 40, "requires": ["l4-loft"], "span": span(1822, LOFT_Y, 80),
     "spawns": posts("l12-bunk", (1797, 1837), STOREY_Y + 9, LOFT_Y) + [{"type": "crossBrace", "x": 1817, "y": LOFT_Y, "w": 40, "h": 111}, {"type": "reinforce", "pieces": {"l5-storey": 20, "l5-flight-4": 34, "l4-loft": 26}}]},
    {"id": "l12-tub", "name": "hot tub", "load": 3, "capacity": 90, "requires": ["l8-roofing", "l5-storey", "l4-loft", "l2-platform-1"], "span": span(TUB_X, ROOF_Y, 90), "spawns": [{"type": "hottub", "x": TUB_X, "y": ROOF_Y, "storey": STOREY_Y}]},
    {"id": "l12-hose", "name": "garden hose", "load": 0, "requires": [],
     "spawns": [{"type": "hose", "points": [[800, 1296], [1024, 1310], [1143, 1342], [1300, 1342], [1308, 1200], [1308, 906], [1340, 902], [1470, 900], [1600, 840], [1700, 838], [1722, 826], [1722, 712], [1760, 700], [1782, 640]]}]},
    {"id": "l12-fill", "name": "a full hot tub", "load": 0, "requires": []},
    {"id": "l12-number", "name": "house number", "load": 0, "requires": [], "spawns": [{"type": "plaque", "x": TREE_X, "y": 1220}]},
    {"id": "l12-ground", "name": "ground rod", "load": 0, "requires": [], "spawns": [{"type": "groundRod", "x": 2796, "y": GY}]},
    {"id": "l12-rail", "name": "platform rail", "load": 1, "capacity": 6, "requires": ["l3-second-platform"], "span": span(2480, MAIN_Y, 56),
     "spawns": [{"type": "guardrail", "x": 2688, "y": MAIN_Y, "side": 1, "x0": 2440, "x1": 2560}]},
    {"id": "l12-permit", "name": "the permit", "load": 0, "requires": [], "spawns": [{"type": "permit", "x": TREE_X, "y": 1252}]},
    {"id": "l12-leaves", "name": "clean stairs", "load": 0, "requires": []},
    {"id": "l12-seat", "name": "a seat for the neighbor", "load": 0, "requires": [], "spawns": [{"type": "guestChair", "x": SEAT_X, "y": ROOF_Y, "at": 14.5, "route": climb}]},
]
for a in adds:
    a = {"level": 12, "tiles": [], "spawns": [], **a}
    open(f"data/additions/{a['id']}.json", 'w').write(json.dumps(a, indent=2) + '\n')
