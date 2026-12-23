"""Level 2 (Ground Work): Breaking Ground's yard and the stairs Luke built there (inherited, M10), plus
the first platform toward the oak. Reads data/levels/level-01.json, so run level01.py first. Run from
the repo root: python3 tools/levels/level02.py. Writes data/levels/level-02.json and the l2-* additions."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from yard import HOUSE, LEFT, SPAWN, at, beam_pile, plank_pile, house_front, stations
from trees import scaffold_decor, PLATFORM_SUPPORTS
from haul import curb, board_lane
L1 = json.load(open('data/levels/level-01.json'))
W, H, T, GY = L1['width'], L1['height'], 32, 640
rows = [r for r in L1['layers'][0]['rows']]
L1_BUILD = [o['addition'] for o in L1['objects'] if o['type'] == 'socket']  # every Breaking Ground build, extras too
CURB = curb(planks=1)
LANE_SOCKET, LANE_ADD = board_lane(2, "a")
objects = [
    HOUSE,
    *scaffold_decor(),
    {"type": "oak", "x": 2010, "y": GY, "trunkW": 80, "canopyY": 300, "canopyW": 420, "canopyH": 260},
    {"type": "playhouse", "x": 1860, "y": GY},
    beam_pile(4),
    *CURB,  # M11: deliveries land at the curb; one plank waits there for the board lane
    *house_front(66, 102),
    *stations(),
]
for i in range(3):
    objects.append({"type": "socket", "id": f"l2-beam-{i+1}", "x": 1760 + 64 * i, "y": 384, "w": 64, "accepts": "beam",
                    "addition": f"l2-platform-{i+1}", "cost": {"nails": 2}, "ghost": {"type": "deck", "y": 384, "h": 10},
                    "requires": [f"l2-beam-{i}"] if i else [], "required": True})
objects += [
    LANE_SOCKET,
    {"type": "socket", "id": "l2-sign", "x": 1780, "y": GY, "w": 48, "accepts": "plank", "addition": "l2-keep-out-sign", "cost": {"nails": 1}, "required": False},
    {"type": "limb", "id": "acorn-bough-1", "x0": 1990, "y0": 238, "x1": 1822, "y1": 204, "r": 5, "state": "dormant"},
    {"type": "acornSpot", "x": 1870, "y": 214, "w": 90, "note": "over the platform he builds"},
    {"type": "raccoonSpawn", "x": 1500, "y": GY, "patrol": [1150, 1750]},
    {"type": "neighborFence", "x": 2180, "y": GY},
    {"type": "pickup", "kind": "hat", **at(HOUSE["x"] + 26)},
    {"type": "pickup", "kind": "gloves", "x": 1255, "y": GY},
    {"type": "pickup", "kind": "bolt", "id": "bolt-2a", "x": 1080, "y": 624},
    {"type": "pickup", "kind": "bolt", "id": "bolt-2b", "x": 1392, "y": 448},
    {"type": "pickup", "kind": "bolt", "id": "bolt-2c", "x": 1480, "y": GY},
]
lvl = {"id": "level-02", "name": "Ground Work", "theme": "dusk", "clock": {"start": 0.64, "rate": 0.5, "cloud": 0},
       "tileSize": T, "width": W, "height": H, "left": LEFT, "spawn": SPAWN,
       "inherits": ["level-01"], "defaultInherited": {"level-01": L1_BUILD},
       "tileTypes": L1['tileTypes'], "ramps": L1['ramps'], "layers": [{"name": "geometry", "rows": rows}],
       "objects": objects, "objectives": {"main": "l2-main", "extras": ["l2-sign", "l2-board-lane"]}, "beat": "l2.beat.nextTree",
       "notes": "Breaking Ground's yard and the scaffold Luke built there (landings, flights and their treads, the scaffold top, the handrail and string lights by default; a save re-applies what was really built). Three beam sockets extend the platform toward the oak, one after another; beams go up the stairs (too heavy for the ladder). Extra: a sign from a plank cut at the saw. M9: the platforms stand on a post, kick onto it and ledger into the oak."}
open('data/levels/level-02.json', 'w').write(json.dumps(lvl, indent=2) + '\n')
for i in range(3):
    a = {"id": f"l2-platform-{i+1}", "level": 2, "load": 4, "name": f"platform {i+1}", "capacity": [30, 20, 10][i], "requires": [f"l2-platform-{i}"] if i else [],
         "tiles": [{"layer": "geometry", "x": 55 + 2 * i, "y": 12, "w": 2, "h": 1, "type": "oneway"}], "spawns": PLATFORM_SUPPORTS[f"l2-platform-{i+1}"],
         "art": {"sprite": "platform_a", "x": 1760 + 64 * i, "y": 384}}
    open(f'data/additions/l2-platform-{i+1}.json', 'w').write(json.dumps(a, indent=2) + '\n')
open('data/additions/l2-keep-out-sign.json', 'w').write(json.dumps({"id": "l2-keep-out-sign", "level": 2, "load": 1, "requires": [], "tiles": [], "spawns": [{"type": "sign", "x": 1804, "y": GY, "text": "KEEP OUT RACCOONS"}], "art": {"sprite": "sign_keep_out"}}, indent=2) + '\n')
open('data/additions/l2-board-lane.json', 'w').write(json.dumps(LANE_ADD, indent=2) + '\n')
