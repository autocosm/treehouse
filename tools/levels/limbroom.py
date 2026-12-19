"""Limb room (M13): a 44-tile-tall debug level for live limbs, grip and the vertical camera. A tulip
poplar with a staircase of short ladders up its right side; each ladder tops out on a small landing
nailed to the trunk where a limb starts:
  limb-a (y 1152): active, thick, with leaf litter on it (low grip);
  limb-b (y 832):  active, thin; a plank brace from its landing stiffens it (the lr-limb-brace extra);
  limb-c (y 512):  dead and marked for pruning (hold J at its root with empty hands);
and a lookout deck at the top (y 192). Litter on the ground under the tree. Run from the repo root:
python3 tools/levels/limbroom.py. Writes data/levels/limb-room.json and data/additions/lr-limb-brace.json."""
import json
W, H, T = 60, 44, 32
GY = 42 * T  # 1344
g = [['.'] * W for _ in range(H)]
def fill(x0, x1, y0, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): g[y][x] = c
fill(0, W - 1, 42, 43, '#'); fill(0, 0, 0, 41, '#'); fill(W - 1, W - 1, 0, 41, '#')
TIERS = [(31, 36, 41), (33, 26, 35), (35, 16, 25), (37, 6, 15)]  # ladder column, top row, bottom row
for col, top, bot in TIERS:
    fill(col, col, top, bot, 'H')
    fill(col + 1, col + 2 if top > 6 else col + 8, top, top, '=')  # the landing it tops out on (the last is the lookout)
TRUNK_X, TRUNK_W = 960, 60
ROOT = TRUNK_X + TRUNK_W // 2  # 990: limbs leave the trunk here
def limb(lid, y, x1, rise, r, state, **k):
    """Limb whose walk line starts at y by the trunk and rises `rise` px to the tip at x1."""
    return {"type": "limb", "id": lid, "tree": "limb-tree", "x0": ROOT, "y0": y + r, "x1": x1, "y1": y - rise + max(1.5, r * 0.35), "r": r, "state": state, **k}
objects = [
    {"type": "poplar", "id": "limb-tree", "species": "tulip poplar", "x": TRUNK_X, "y": GY, "trunkW": TRUNK_W, "canopyY": 120, "canopyW": 260, "canopyH": 180},
    limb("limb-a", 1152, 1440, 24, 10, "active", litter=0.6),
    limb("limb-b", 832, 1400, 16, 6, "active"),
    limb("limb-c", 512, 1360, 10, 7, "dead", prune=True),
    {"type": "lumberPile", "x": 640, "y": GY, "material": "plank", "count": 3, "w": 40},
    {"type": "toolbox", "x": 760, "y": GY},
    {"type": "socket", "id": "lr-brace", "x": 1088, "y": 832, "w": 64, "accepts": "plank", "cost": {"nails": 2}, "addition": "lr-limb-brace",
     "required": False, "verb": "Brace limb", "note": "a plank knee brace from the landing up under limb-b"},
]
lvl = {"id": "limb-room", "name": "Limb room", "theme": "afternoon", "workday": False, "clock": {"start": 0.5, "rate": 0, "cloud": 0},
       "tileSize": T, "width": W, "height": H, "spawn": {"x": 560, "y": GY},
       "tileTypes": {".": "empty", "#": "solid", "=": "oneway", "H": "ladder", "^": "hazard"},
       "ramps": [], "layers": [{"name": "geometry", "rows": [''.join(x) for x in g]}],
       "litter": [{"x0": 1000, "x1": 1500, "y": GY, "amount": 0.8}],
       "objects": objects,
       "notes": "M13 debug level: live limbs (active, braceable, dead + prune), leaf litter and grip, the camera's look up / down and the sky higher up. Ladders up the tree's right side top out on landings where each limb starts."}
open('data/levels/limb-room.json', 'w').write(json.dumps(lvl, indent=2) + '\n')
brace = {"id": "lr-limb-brace", "level": 0, "name": "limb brace", "load": 1, "capacity": 8, "requires": [], "tiles": [],
         "spawns": [{"type": "limbBrace", "limb": "limb-b"},
                    {"type": "support", "kind": "brace", "x0": 1180, "y0": 838, "x1": ROOT, "y1": 900, "owner": "lr-limb-brace"}]}
open('data/additions/lr-limb-brace.json', 'w').write(json.dumps(brace, indent=2) + '\n')
print('\n'.join(''.join(x) for x in g[4:44]))
