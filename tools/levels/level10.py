"""Level 10 (Sound Check, M19): Level 9's map, not a column wider or a row taller. Reads
data/levels/level-09.json, so run level09.py first. Run from the repo root:
python3 tools/levels/level10.py. Writes data/levels/level-10.json and the l10-* additions.

Summer. The empty space under the second oak's platform (x 2400-2656, 8 tiles high) becomes two rooms of
4: a workshop on the ground and a drum loft over it, framed in Luke's order (posts, beam, joists,
flooring), then walls, double doors, a cable and a light. The crate pulley comes indoors as a chain
hoist that stops at the loft too. The workbench turns a beam into a lag bolt. The kick drum comes from
the house on the cart, the toms and cymbals on the board (cymbals crash at bumps), quilts from the shed
and an old mattress from the cabin down the fire pole. The neighbor sits in a lawn chair by the back
fence and naps from 1 to 3 PM (entities/neighbor-yard.js); the last job is one song they can sleep through."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from yard import built, heart_at
from trees import post, support
L9 = json.load(open('data/levels/level-09.json'))
T, GY, PLATEAU, MAIN_Y = 32, 1344, 1312, 1088
STOREY_Y, NEST_Y, LOFT_Y = 832, 512, 1216
X0, X1 = 2400, 2624                     # the rooms, between the old ladder and the second oak's trunk
LADDER_COL = 82                         # the loft's own ladder, inside, nailed up beside the trunk
HOIST_X, CHAIR_X = 2540, 3164

keep = {'house', 'poplar', 'support', 'oak', 'playhouse', 'shed', 'generator', 'toolbox', 'saw', 'outlet', 'board', 'neighborFence', 'limb',
        'sycamore', 'backFence', 'alley'}
objects = [o for o in L9['objects'] if o['type'] in keep]
def sock(id, x, y, w, accepts, cost, verb, note, requires=(), required=True, **k):
    return {"type": "socket", "id": id, "x": x, "y": y, "w": w, "accepts": accepts, "cost": cost, "addition": id, "requires": list(requires),
            "required": required, "verb": verb, **k, "note": note}
def item(kind, x, y, note): return {"type": "item", "kind": kind, "x": x, "y": y, "note": note}
objects += [
    {"type": "cart", "x": 840, "y": PLATEAU, "load": ["kick", "lamp", "beam", "beam"], "note": "the kick drum under the first lumber: tow it down the hill behind the board, straight in under the platform"},
    {"type": "lumberPile", "x": 2290, "y": GY, "material": "beam", "count": 2, "w": 56},
    {"type": "lumberPile", "x": 2200, "y": GY, "material": "plank", "count": 6, "w": 40},
    item("toms", 690, PLATEAU, "out of the garage: they ride along on the board"),
    item("cymbals", 640, PLATEAU, "they crash at every bump: no jumps, no stairs at a run"),
    item("dock", 2100, GY, "a dock for the one-wheel, still in its wrapper"),
    item("cable", 2766, GY, "by the generator"),
    item("hoist", 2944, GY, "a chain hoist, by the shed"),
    item("quilts", 3012, GY, "two piles of quilts out of the shed"), item("quilts", 3030, GY, "the other pile"),
    item("mattress", 1880, STOREY_Y, "her old mattress, in the cabin: down the fire pole with it"),
    item("lemonade", 2656, MAIN_Y, "cold, by the mini fridge"),
    item("gascan", 2706, GY, "spare gas, behind the wind break"),
    {"type": "neighborChair", "x": CHAIR_X, "y": GY, "note": "the neighbor's lawn chair, by the back fence"},
    {"type": "pickup", "kind": "hat", "x": 2366, "y": GY, "note": "at the site: acorns come down here"},
    {"type": "pickup", "kind": "rubber", "x": 2340, "y": GY},
    {"type": "pickup", "kind": "bolt", "id": "bolt-10a", "x": 1660, "y": STOREY_Y, "note": "on the second storey, on the way to the cabin"},
    heart_at("bridge", MAIN_Y), heart_at("nest", NEST_Y), heart_at("sycamore", 832),
    {"type": "acornSpot", "x": 2560, "y": 918, "w": 80, "note": "over the second platform"},
    {"type": "coyoteSpawn", "x": 3060, "y": GY, "den": 3060, "range": [1100, 3420]},
    {"type": "hawkSpawn", "x": 1508, "y": 740, "note": "in the stair tree: it hunts the run to the house, the crow and the squirrel have the second oak"},
    {"type": "crowSpawn", "x": 2720, "y": 1024, "yard": [1700, 3000], "shiny": [2060, 2180], "note": "anything that shines: cymbals left lying about too, dropped in the open yard (shiny)"},
    {"type": "raccoonSpawn", "x": 2160, "y": GY, "patrol": [2040, 2280]},
    {"type": "squirrelSpawn", "x": 2520, "y": LOFT_Y, "patrol": [2416, 2610], "home": 2640, "after": "l10-cable", "note": "moves into the loft once there is a cable to chew"},
    # two rooms, in Luke's order (on the ground nothing sits within reach of the hoist at x 2540: there L loads it)
    sock("l10-posts", 2412, GY, 56, "beam", {"nails": 1}, "Set posts", "either side of the space under the platform", count=2),
    sock("l10-beam", 2446, GY, 48, "beam", {"nails": 2}, "Set beam", "under the loft floor", ["l10-posts"], ghost={"type": "deck", "y": LOFT_Y + 9, "h": 8}),
    sock("l10-joists", 2446, GY, 48, "plank", {"nails": 1}, "Set joists", "the loft floor's joists", ["l10-beam"], ghost={"type": "deck", "y": LOFT_Y, "h": 8}),
    sock("l10-floor", 2446, GY, 48, "plank", {"nails": 1}, "Lay floor", "flooring: the loft can be walked on", ["l10-joists"], ghost={"type": "deck", "y": LOFT_Y, "h": 8}),
    sock("l10-walls", 2446, GY, 48, "plank", {"nails": 1}, "Board up", "walls round both rooms", ["l10-floor"], count=2),
    sock("l10-doors", 2404, GY, 36, "plank", {"nails": 2}, "Hang doors", "double doors, wide enough for the cart", ["l10-walls"]),
    # the workshop
    sock("l10-cable", 2584, LOFT_Y, 32, "cable", {"tape": 1}, "Lay cable", "from the generator next door up into the loft", ["l10-floor"]),
    sock("l10-light", 2452, LOFT_Y, 40, "lamp", {"nails": 1}, "Hang", "a light for the loft and the workshop", ["l10-cable", "l10-walls"], ghost={"type": "lamp", "y": LOFT_Y - 92}),
    sock("l10-hoist", 2524, LOFT_Y, 32, "hoist", {"rope": 2}, "Hang hoist", "the crate pulley comes indoors as a chain hoist: it stops at the loft too", ["l10-floor"]),
    sock("l10-bench", 2592, GY, 30, "plank", {"nails": 2}, "Build bench", "a workbench", ["l10-walls"]),
    sock("l10-bolt", 2592, GY, 30, "beam", {}, "Make lag bolt", "one a day, for a beam", ["l10-bench"], time=2.5),
    # the kit
    sock("l10-kick", 2474, LOFT_Y, 30, "kick", {"nails": 1}, "Set drum", "up the hoist from the cart", ["l10-hoist", "l10-walls"]),
    sock("l10-toms", 2446, LOFT_Y, 26, "toms", {}, "Set toms", "off the board, up the ladder", ["l10-walls"]),
    sock("l10-cymbals", 2508, LOFT_Y, 14, "cymbals", {}, "Set cymbals", "in one quiet piece", ["l10-walls"]),
    sock("l10-quilts", 2556, LOFT_Y, 26, "quilts", {"nails": 1}, "Hang quilts", "on the loft walls: they take the edge off", ["l10-walls"], count=2),
    sock("l10-mattress", 2592, LOFT_Y, 28, "mattress", {"nails": 1}, "Stand it up", "against the wall on the neighbor's side", ["l10-walls"]),
    sock("l10-soundcheck", 2410, LOFT_Y, 30, None, {}, "Sound check (hold)", "one song through, with the light on (entities/drums.js)", ["l10-kick", "l10-toms", "l10-cymbals", "l10-light"], play=True),
    # extras
    sock("l10-dock", 2466, GY, 30, "dock", {"tape": 1}, "Wire dock", "a charger for the one-wheel, out of the rain", ["l10-cable"], False),
    sock("l10-lemonade", 3140, GY, 28, "lemonade", {}, "Give lemonade", "the neighbor hears less after a cold drink", (), False, time=0.6),
]
lvl = {"id": "level-10", "name": "Sound Check", "theme": "afternoon",
  "clock": {"start": 8 / 24, "rate": 0.55, "cloud": 0.05},
  "wind": {"seed": 10, "base": 0.12, "gusts": [{"at": 80, "strength": 0.5, "duration": 3}, {"at": 220, "strength": 0.6, "duration": 3}]},
  "weather": L9['weather'], "frame": {"tired": {"l5-flight-4": 18}},
  "supplies": {"rope": True, "tape": True},
  "delivery": {"plank": 1, "beam": 1},
  "tileSize": T, "width": L9['width'], "height": L9['height'], "left": L9['left'], "spawn": L9['spawn'],
  "raise": L9['raise'],
  "inherits": L9['inherits'] + ["level-09"],
  "defaultInherited": {**L9['defaultInherited'], "level-09": built(L9)},
  "power": L9['power'], "mud": L9['mud'], "litter": [],
  "tileTypes": L9['tileTypes'], "typeFlags": L9['typeFlags'], "ramps": L9['ramps'],
  "layers": L9['layers'],
  "objects": objects, "objectives": {"main": "l10-main", "extras": ["l10-dock", "l10-lemonade"]},
  "beat": "l10.beat.house", "teaser": "l11.teaser.pizza",
  "notes": "M19. Level 9's map, no bigger. A workshop and a drum loft under the second oak's platform, the crate pulley brought indoors as a chain hoist, a bench that makes a lag bolt, the drum kit from the house, quilts and a mattress for the noise, and a sound check the neighbor can sleep through. Extras: a dock for the one-wheel, a lemonade for the neighbor."}
open('data/levels/level-10.json', 'w').write(json.dumps(lvl, indent=2) + '\n')

def tiles(x, y, w, h, type): return [{"layer": "geometry", "x": x, "y": y, "w": w, "h": h, "type": type}]
COL, ROW, COLS = X0 // T, LOFT_Y // T, (X1 - X0) // T
UNDER = {"x": X0, "y": LOFT_Y + 9, "w": X1 - X0, "h": 8}
def framing(stage): return {"type": "framing", "stage": stage, "x0": X0 + 4, "x1": X1, "y": LOFT_Y}
def spot(x, y, w): return {"x": x - w // 2, "y": y, "w": w, "h": 8}
LOFT = ["l10-floor"]
adds = [
    {"id": "l10-posts", "name": "loft posts", "load": 1, "capacity": 44, "requires": [], "span": {**UNDER, "y": GY - 8},
     "spawns": [{"type": "ladder", "x": LADDER_COL, "y": ROW, "h": GY // T - ROW}, post(X0 + 14, LOFT_Y, GY, owner="l10-posts"), post(X1 - 10, LOFT_Y, GY, owner="l10-posts"), framing("posts")]},
    {"id": "l10-beam", "name": "loft beam", "load": 1, "capacity": 40, "requires": ["l10-posts"], "span": UNDER, "spawns": [framing("beam")]},
    {"id": "l10-joists", "name": "loft joists", "load": 1, "capacity": 36, "requires": ["l10-beam"], "tiles": tiles(COL, ROW, COLS, 1, "frame"), "spawns": [framing("joists")]},
    {"id": "l10-floor", "name": "drum loft floor", "load": 2, "capacity": 34, "requires": ["l10-joists"], "tiles": tiles(COL, ROW, COLS, 1, "oneway"), "spawns": [framing("floor")]},
    {"id": "l10-walls", "name": "workshop walls", "load": 3, "capacity": 16, "requires": LOFT,
     "tiles": tiles(COL, MAIN_Y // T + 1, COLS, 3, "wall") + tiles(COL, ROW + 1, COLS, 3, "wall"),
     "spawns": [support("post", X1 - 12, y - 83, X1 - 12, y, owner="l10-walls") for y in (LOFT_Y, GY)]},
    {"id": "l10-doors", "name": "double doors", "load": 0, "requires": ["l10-walls"]},
    {"id": "l10-cable", "name": "cable: drum loft", "load": 0, "requires": LOFT,
     "spawns": [{"type": "cable", "run": "l10-cable", "points": [[2834, GY - 14], [2780, GY - 2], [2700, GY - 2], [2632, GY - 6], [2628, LOFT_Y - 8], [2600, LOFT_Y - 6]]}]},
    {"id": "l10-light", "name": "loft light", "load": 0, "requires": ["l10-cable"], "spawns": [{"type": "loftLight", "x": 2476, "y": MAIN_Y + 30, "wire": [[2628, LOFT_Y - 8], [2628, 1110], [2476, 1106]]}]},
    {"id": "l10-hoist", "name": "chain hoist", "load": 2, "capacity": 16, "requires": LOFT, "span": spot(HOIST_X, LOFT_Y, 40),
     "spawns": [{"type": "chainHoist", "x": HOIST_X, "y": MAIN_Y, "groundY": GY, "stops": [LOFT_Y]}]},
    {"id": "l10-bench", "name": "workbench", "load": 0, "requires": [], "spawns": [{"type": "boltBench", "x": 2588, "y": GY, "w": 74}]},
    {"id": "l10-bolt", "name": "home-made lag bolt", "load": 0, "requires": ["l10-bench"], "spawns": [{"type": "madeBolt", "id": "bolt-10b"}]},
    {"id": "l10-kick", "name": "kick drum", "load": 1, "capacity": 6, "requires": LOFT, "span": spot(2488, LOFT_Y, 36), "spawns": [{"type": "drums", "part": "kick", "x": 2486, "y": LOFT_Y, "seat": 2426}]},
    {"id": "l10-toms", "name": "toms", "load": 1, "capacity": 6, "requires": LOFT, "span": spot(2470, LOFT_Y, 36), "spawns": [{"type": "drums", "part": "toms", "x": 2486, "y": LOFT_Y, "seat": 2426}]},
    {"id": "l10-cymbals", "name": "cymbals", "load": 1, "capacity": 6, "requires": LOFT, "span": spot(2512, LOFT_Y, 24), "spawns": [{"type": "drums", "part": "cymbals", "x": 2486, "y": LOFT_Y, "seat": 2426}]},
    {"id": "l10-quilts", "name": "quilts", "load": 0, "requires": ["l10-walls"], "spawns": [{"type": "soundproof", "kind": "quilts"}]},
    {"id": "l10-mattress", "name": "mattress", "load": 0, "requires": ["l10-walls"], "spawns": [{"type": "soundproof", "kind": "mattress"}]},
    {"id": "l10-soundcheck", "name": "sound check", "load": 0, "requires": []},
    {"id": "l10-dock", "name": "one-wheel dock", "load": 0, "requires": [], "spawns": [{"type": "shedOutlet", "x": 2482, "y": GY, "dock": True}]},
    {"id": "l10-lemonade", "name": "lemonade", "load": 0, "requires": [], "spawns": [{"type": "lemonade"}]},
]
for a in adds:
    a = {"level": 10, "tiles": [], "spawns": [], **a}
    open(f"data/additions/{a['id']}.json", 'w').write(json.dumps(a, indent=2) + '\n')
