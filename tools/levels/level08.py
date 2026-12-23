"""Level 8 (Storm Season, M17): the same map as Level 7, not a column wider or a row taller. For the
first time Luke encloses space instead of adding it: a cabin on the second storey. Reads
data/levels/level-07.json, so run level07.py first. Run from the repo root:
python3 tools/levels/level08.py. Writes data/levels/level-08.json and the l8-* additions.

9 AM to 5 PM: tarp the generator, wire a battery bank and a bigger breaker (Mike's power upgrade), frame the roof in Luke's order (posts, beam, rafters, roofing), close
it in with walls and the playhouse's old pink door. 5 PM to 8 PM: the storm (systems/weather.js,
systems/cabin.js): patch leaks, reset the breaker after the lightning strike, keep the raccoon off the
door and the squirrel off the wiring in the walls. Overnight it snows. Next morning: shovel the roof,
hang her lantern. Extras: gutters, a space heater."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from yard import built
from trees import post
L7 = json.load(open('data/levels/level-07.json'))
T, GY, PLATEAU, MAIN_Y = 32, 1344, 1312, 1088
FLOOR_Y, ROOF_Y, ROOF_ROW = 832, 704, 22           # the second storey's deck; the roof four tiles up
COLS, X0, X1 = (54, 60), 1728, 1920                # the cabin: 6 tiles of the storey, clear of the winch at 1940
LADDER_COL = 53                                    # up the west wall, off E2

keep = {'house', 'poplar', 'support', 'oak', 'playhouse', 'shed', 'generator', 'toolbox', 'saw', 'outlet', 'board', 'neighborFence', 'limb',
        'sycamore', 'backFence', 'alley', 'cart'}
objects = [o for o in L7['objects'] if o['type'] in keep]
def sock(id, x, y, w, accepts, cost, verb, note, requires=(), required=True, **k):
    return {"type": "socket", "id": id, "x": x, "y": y, "w": w, "accepts": accepts, "cost": cost, "addition": id, "requires": list(requires),
            "required": required, "verb": verb, **k, "note": note}
objects += [
    {"type": "lumberPile", "x": 968, "y": PLATEAU, "material": "beam", "count": 1, "w": 56, "curb": True},
    {"type": "lumberPile", "x": 904, "y": PLATEAU, "material": "plank", "count": 1, "w": 40, "curb": True},
    {"type": "lumberPile", "x": 1592, "y": MAIN_Y, "material": "beam", "count": 2, "w": 56, "note": "the cabin kit, on the main platform by the winch"},
    {"type": "lumberPile", "x": 1672, "y": MAIN_Y, "material": "plank", "count": 3, "w": 40},
    {"type": "lumberPile", "x": 1724, "y": MAIN_Y, "material": "panel", "count": 2, "w": 44, "note": "steel roofing: a sail in the wind"},
    {"type": "toolbox", "x": 1664, "y": FLOOR_Y},
    {"type": "pickup", "kind": "hat", "x": 610, "y": PLATEAU},
    {"type": "pickup", "kind": "bolt", "id": "bolt-8a", "x": 3350, "y": 832, "note": "up in the sycamore, out in the storm"},
    {"type": "pickup", "kind": "rubber", "x": 1850, "y": MAIN_Y},
    {"type": "pickup", "kind": "heart", "x": 1500, "y": 512, "note": "up in the crow's nest"},
    {"type": "item", "kind": "tarp", "x": 3024, "y": GY, "note": "by the shed"},
    {"type": "item", "kind": "battery", "x": 2950, "y": GY, "note": "the battery bank, in the shed's doorway"},
    {"type": "item", "kind": "gascan", "x": 2780, "y": GY},
    {"type": "item", "kind": "door", "x": 1830, "y": GY, "note": "the old pink door, against the playhouse: too heavy for a ladder"},
    {"type": "item", "kind": "gutter", "x": 1100, "y": GY - 40, "note": "lands on the slope below the house"},
    {"type": "item", "kind": "heater", "x": 880, "y": PLATEAU},
    {"type": "item", "kind": "shovel", "x": 796, "y": PLATEAU, "note": "the snow shovel, by the house door"},
    {"type": "item", "kind": "lantern", "x": 1636, "y": FLOOR_Y, "note": "hers"},
    {"type": "raccoonSpawn", "x": 1560, "y": FLOOR_Y, "patrol": [1548, 1716], "arrives": "storm", "gnaws": "l8-door", "gnawAt": 1748,
     "note": "comes in out of the rain: paws at the cabin door"},
    {"type": "squirrelSpawn", "x": 1890, "y": FLOOR_Y, "patrol": [1740, 1912], "home": 1900, "nest": "l8-walls",
     "note": "nests in the wall insulation when it storms, and chews the wiring in there"},
    sock("l8-tarp", 2806, GY, 48, "tarp", {"rope": 1}, "Tie tarp", "the generator, out of the rain: bare, it trips"),
    sock("l8-battery", 1912, MAIN_Y, 32, "battery", {"tape": 1}, "Wire battery", "the power upgrade (Mike): a battery bank and a bigger breaker: more load before it trips, and the lamp stays lit in an outage"),
    sock("l8-posts", 1740, FLOOR_Y, 48, "beam", {"nails": 2}, "Set posts", "the cabin's corner posts, and a ladder up the west side",
         ghost={"type": "deck", "y": ROOF_Y, "h": 8}),
    sock("l8-beam", 1800, FLOOR_Y, 48, "beam", {"nails": 2}, "Set beam", "the roof beam across the post tops", ["l8-posts"], ghost={"type": "deck", "y": ROOF_Y + 8, "h": 8}),
    sock("l8-rafters", X0, ROOF_Y, 64, "plank", {"nails": 2}, "Lay rafters", "one plank for the row of rafters: walkable, slowly", ["l8-beam"]),
    sock("l8-roofing", X0, ROOF_Y, X1 - X0, "panel", {"nails": 1}, "Screw down", "two sheets of steel roofing", ["l8-rafters"], count=2),
    sock("l8-walls", 1784, FLOOR_Y, 72, "plank", {"nails": 1}, "Board up", "the walls, insulated and wired from the breaker", ["l8-roofing"], count=2),
    sock("l8-door", X0, FLOOR_Y, 32, "door", {"nails": 1}, "Hang door", "the playhouse's pink door", ["l8-walls"]),
    sock("l8-lantern", 1684, FLOOR_Y, 32, "lantern", {}, "Hang lantern", "her lantern on the porch, once the storm and the snow are dealt with",
         ["l8-door", "weather:storm", "weather:clear"]),
    # extras
    sock("l8-gutters", 1890, FLOOR_Y, 40, "gutter", {"nails": 1}, "Hang gutter", "fewer leaks, and less ice on the stairs", ["l8-roofing"], False),
    sock("l8-heater", 1868, FLOOR_Y, 24, "heater", {}, "Plug in", "dries the cabin and melts some of the snow; hauling on the winch beside it overloads the breaker (the battery bank covers it for a while)", ["l8-walls"], False),
]
lvl = {"id": "level-08", "name": "Storm Season", "theme": "winter",
  "clock": {"start": 9 / 24, "rate": 0.75, "cloud": 0.2},
  "wind": {"seed": 8, "base": 0.2, "gusts": [{"at": 45, "strength": 0.6, "duration": 3}, {"at": 110, "strength": 0.7, "duration": 3}]},
  "weather": {"seed": 8, "at": 17, "strikeAt": 18.4, "coldAt": 19.2, "end": 20,
    "tarp": "l8-tarp", "gutters": "l8-gutters",
    "roof": {"id": "l8-roofing", "x0": X0, "x1": X1, "y": ROOF_Y, "drifts": 4},
    "cabin": {"floor": FLOOR_Y, "leaks": [1768, 1820, 1872], "closed": ["l8-roofing", "l8-walls", "l8-door"]}},
  "supplies": {"rope": True, "tape": True},
  "delivery": {"plank": 1, "beam": 1},
  "tileSize": T, "width": L7['width'], "height": L7['height'], "left": L7['left'], "spawn": L7['spawn'],
  "raise": L7['raise'],
  "inherits": L7['inherits'] + ["level-07"],
  "defaultInherited": {**L7['defaultInherited'], "level-07": built(L7)},
  "power": L7['power'], "mud": L7['mud'], "litter": [],
  "tileTypes": L7['tileTypes'], "typeFlags": {**L7['typeFlags'], "wall": 32}, "ramps": L7['ramps'],
  "layers": L7['layers'],
  "objects": objects, "objectives": {"main": "l8-main", "extras": ["l8-gutters", "l8-heater"]},
  "beat": "l8.beat.storm", "teaser": "l9.teaser.code",
  "notes": "M17. Level 7's map, no bigger. A cabin on the second storey: posts, beam, rafters, steel roofing, walls, the playhouse's pink door; a tarp on the generator, a battery bank on the breaker. Rain at 5 PM, a lightning strike at 6:24 (the street goes dark, the breaker trips), snow from 8 PM. Next morning: shovel the roof, hang the lantern. Extras: gutters, space heater."}
open('data/levels/level-08.json', 'w').write(json.dumps(lvl, indent=2) + '\n')

W = COLS[1] - COLS[0]
def tiles(x, y, w, h, type): return [{"layer": "geometry", "x": x, "y": y, "w": w, "h": h, "type": type}]
adds = [
    {"id": "l8-tarp", "name": "generator tarp", "load": 0, "requires": []},
    {"id": "l8-battery", "name": "battery bank", "load": 0, "requires": [], "spawns": [{"type": "battery", "x": 1928, "y": MAIN_Y}]},
    {"id": "l8-posts", "name": "cabin posts and ladder", "load": 1, "capacity": 30, "requires": [], "fallsWith": ["l5-storey"],
     "span": {"x": X0, "y": FLOOR_Y - 8, "w": X1 - X0, "h": 8},
     "spawns": [{"type": "ladder", "x": LADDER_COL, "y": ROOF_ROW, "h": (FLOOR_Y - ROOF_Y) // T}]},
    {"id": "l8-beam", "name": "cabin roof beam", "load": 1, "capacity": 24, "requires": ["l8-posts"],
     "span": {"x": X0, "y": ROOF_Y + 8, "w": X1 - X0, "h": 8}},
    {"id": "l8-rafters", "name": "cabin rafters", "load": 1, "capacity": 20, "requires": ["l8-beam"], "tiles": tiles(COLS[0], ROOF_ROW, W, 1, "frame"),
     "spawns": [post(X0 + 6, ROOF_Y, FLOOR_Y, owner="l8-posts"), post(X1 - 6, ROOF_Y, FLOOR_Y, owner="l8-posts")]},
    {"id": "l8-roofing", "name": "cabin roof", "load": 2, "capacity": 8, "requires": ["l8-rafters"], "metal": True, "tiles": tiles(COLS[0], ROOF_ROW, W, 1, "oneway")},
    {"id": "l8-walls", "name": "cabin walls", "load": 1, "capacity": 10, "requires": ["l8-posts"], "tiles": tiles(COLS[0] + 1, ROOF_ROW + 1, W - 1, 3, "wall"),
     "spawns": [post(X1 - 10, ROOF_Y + 36, FLOOR_Y, owner="l8-walls"),
                {"type": "cable", "run": "l8-wall-cable", "points": [[1904, MAIN_Y - 40], [1926, FLOOR_Y + 14], [1912, FLOOR_Y - 6], [1846, FLOOR_Y - 6]]}]},
    {"id": "l8-door", "name": "pink door", "load": 1, "capacity": 6, "requires": ["l8-posts"], "tiles": tiles(COLS[0], ROOF_ROW + 1, 1, 3, "wall"),
     "spawns": [post(X0 + 10, ROOF_Y + 36, FLOOR_Y, owner="l8-door")]},
    {"id": "l8-gutters", "name": "gutters", "load": 0, "requires": ["l8-rafters"]},
    {"id": "l8-heater", "name": "space heater", "load": 0, "requires": [], "spawns": [{"type": "heater", "x": 1880, "y": FLOOR_Y}]},
    {"id": "l8-lantern", "name": "her lantern", "load": 0, "requires": []},
]
for a in adds:
    a = {"level": 8, "tiles": [], "spawns": [], **a}
    open(f"data/additions/{a['id']}.json", 'w').write(json.dumps(a, indent=2) + '\n')
