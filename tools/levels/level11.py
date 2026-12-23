"""Level 11 (Pizza and a Movie, M20): Level 10's map, not a column wider or a row taller. Reads
data/levels/level-10.json, so run level10.py first. Run from the repo root:
python3 tools/levels/level11.py. Writes data/levels/level-11.json and the l11-* additions.

Late summer, the night before his daughter leaves for college. The truck at the far curb has a brick pizza
oven and a television far too big for a treehouse, and leaves at 8 AM. The bricks go up the sycamore right
beside it: a brace, a hearth, a dome, a chimney. The TV rides home on the cart, over a return ramp at the far
end of the board track, up the chain hoist and onto a frame beside the second oak, its bracket held by a lag
bolt. An antenna goes up on the crow's nest, a bench and the neighbor's front-row chair on the platform. From
8:30 to 10 PM Luke keeps the picture on and the pizza coming (systems/movie.js), all over the treehouse."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from yard import built, heart_at
from trees import support
L10 = json.load(open('data/levels/level-10.json'))
T, GY, PLATEAU, MAIN_Y = 32, 1344, 1312, 1088
NEST_Y, LOFT_Y, DECK_Y = 512, 1216, 832
BERM = GY - 16                          # the board track's height over the mud
RAMP_X0, RAMP_X1, RAMP_UP = 3456, 3376, 24  # the return ramp: foot by the back gate, lip over the track's far end
OVEN_X, ANTENNA_X = 3354, 1470
TV_X, TV_Y = 2624, 1000                 # the screen's middle and bottom edge
BENCH_X, SEAT_X = 2608, 2428            # her bench, the neighbor's chair

keep = {'house', 'poplar', 'support', 'oak', 'playhouse', 'shed', 'generator', 'toolbox', 'saw', 'outlet', 'board', 'neighborFence', 'limb',
        'sycamore', 'backFence', 'alley', 'neighborChair', 'hawkSpawn', 'crowSpawn'}
objects = [o for o in L10['objects'] if o['type'] in keep]
def sock(id, x, y, w, accepts, cost, verb, note, requires=(), required=True, **k):
    return {"type": "socket", "id": id, "x": x, "y": y, "w": w, "accepts": accepts, "cost": cost, "addition": id, "requires": list(requires),
            "required": required, "verb": verb, **k, "note": note}
def item(kind, x, y, note): return {"type": "item", "kind": kind, "x": x, "y": y, "note": note}
SCREEN = {"x": 2580, "y": MAIN_Y, "w": 40}   # where Luke stands to work on the frame and the screen
OVEN = {"x": 3326, "y": DECK_Y, "w": 40}     # and on the oven
def at(spot): return [spot["x"], spot["y"], spot["w"]]
MAIN = ["l11-ramp", "l11-chimney", "l11-cable", "l11-antenna", "l11-bench", "l11-chair"]
objects += [
    {"type": "cart", "x": 840, "y": PLATEAU, "load": ["beam"], "note": "the return ramp's beam rides out in it"},
    {"type": "truck", "x": 3560, "y": GY, "load": ["bricks", "bricks", "bricks", "tv"], "leave": 8,
     "note": "at the far curb until 8 AM: it loads the cart only, the television first, the bricks on top"},
    {"type": "lumberPile", "x": 2290, "y": GY, "material": "beam", "count": 2, "w": 56},
    {"type": "lumberPile", "x": 2200, "y": GY, "material": "plank", "count": 4, "w": 40},
    item("plank", 3292, DECK_Y, "left over on the sycamore deck: the hearth's brace"),
    item("antenna", 690, PLATEAU, "off the house: it rides along on the board"),
    item("bracket", 2602, GY, "on the workshop floor"),
    item("cable", 2766, GY, "by the generator"),
    item("chair", 2944, GY, "a folding chair, by the shed"),
    item("gascan", 2706, GY, "spare gas, behind the wind break"),
    {"type": "pickup", "kind": "hat", "x": 2366, "y": GY, "note": "at the site: acorns come down here"},
    {"type": "pickup", "kind": "rubber", "x": 2340, "y": GY},
    {"type": "pickup", "kind": "bolt", "id": "bolt-11a", "x": 2612, "y": LOFT_Y, "note": "it rolled under the drum kit: the TV's bracket takes one"},
    heart_at("bridge", MAIN_Y), heart_at("nest", NEST_Y), heart_at("sycamore", DECK_Y),
    {"type": "acornSpot", "x": 2490, "y": 918, "w": 56, "note": "over the second platform, between the ladder and the bench"},
    {"type": "coyoteSpawn", "x": 3060, "y": GY, "den": 3060, "range": [2700, 3420], "note": "keeps to the back lot tonight"},
    {"type": "raccoonSpawn", "x": 2160, "y": GY, "patrol": [2040, 2280]},
    {"type": "raccoonSpawn", "x": 2420, "y": MAIN_Y, "patrol": [2410, 2680], "gnaws": "l11-bench", "gnawAt": BENCH_X, "arrives": "movie", "note": "comes for the pizza"},
    {"type": "squirrelSpawn", "x": 2520, "y": LOFT_Y, "patrol": [2416, 2610], "home": 2640, "after": "l10-cable", "note": "lives in the drum loft now"},
    # the way home
    sock("l11-ramp", 3428, GY, 28, "beam", {"nails": 1}, "Build ramp", "a kicker back west, over the far end of the board track"),
    # the oven, 16 tiles up
    sock("l11-brace", *at(OVEN), "plank", {"nails": 1}, "Brace deck", "bricks are heavy: a brace from the trunk to the deck's far edge first"),
    sock("l11-hearth", *at(OVEN), "bricks", {}, "Lay hearth", "the oven's base", ["l11-brace"]),
    sock("l11-dome", *at(OVEN), "bricks", {}, "Build dome", "the brick dome", ["l11-hearth"]),
    sock("l11-chimney", *at(OVEN), "bricks", {}, "Build chimney", "and it draws: the oven is lit", ["l11-dome"]),
    # the television
    sock("l11-frame", *at(SCREEN), "beam", {"nails": 2}, "Set beam", "two beams beside the second oak", count=2),
    sock("l11-bracket", *at(SCREEN), "bracket", {"bolts": 1}, "Bolt bracket", "a lag bolt into the trunk holds it", ["l11-frame"], time=1.6),
    sock("l11-tv", *at(SCREEN), "tv", {}, "Hang TV", "up the chain hoist, through the hatch", ["l11-bracket"], time=2, ghost={"type": "deck", "y": TV_Y - 65, "h": 65}),
    sock("l11-cable", *at(SCREEN), "cable", {"tape": 1}, "Lay cable", "from the fridge's cable", ["l11-tv"]),
    sock("l11-antenna", ANTENNA_X - 16, NEST_Y, 32, "antenna", {"nails": 1}, "Mount antenna", "as high as the treehouse goes"),
    # the seats
    sock("l11-bench", BENCH_X - 30, MAIN_Y, 60, "plank", {"nails": 1}, "Build bench", "under the screen", count=2),
    sock("l11-chair", SEAT_X - 14, MAIN_Y, 28, "chair", {}, "Set chair", "front row, for the neighbor", time=0.6),
    sock("l11-show", BENCH_X - 30, MAIN_Y, 60, None, {}, "Movie night", "8:30 to 10 PM (systems/movie.js)", MAIN, play="movie"),
    # extra
    sock("l11-invite", 3140, GY, 28, "pizza", {}, "Give pizza", "the first pizza, and an invitation: they come and sit in the front row", ["l11-chimney"], False, time=0.6),
]
lvl = {"id": "level-11", "name": "Pizza and a Movie", "theme": "dusk",
  "clock": {"start": 7 / 24, "rate": 0.45, "cloud": 0.05},
  "wind": {"seed": 11, "base": 0.12, "gusts": [{"at": 95, "strength": 0.6, "duration": 3}, {"at": 230, "strength": 0.6, "duration": 3}]},
  "weather": L10['weather'], "frame": {"tired": {"l5-flight-4": 18}},
  "supplies": {"rope": True, "tape": True},
  "delivery": {"plank": 1, "beam": 1},
  # hours the movie runs, and what goes wrong (at: s into it; `kind` with several: one of them)
  "movie": {"start": 20.5, "end": 22, "can": [2706, GY],
            "problems": [{"at": 3, "kind": "antenna"}, {"at": 19, "kind": "fuel"}, {"at": 27, "kind": "pizza"}, {"at": 44, "kind": ["breaker", "cable"]}, {"at": 52, "kind": "raccoon"}]},
  "tileSize": T, "width": L10['width'], "height": L10['height'], "left": L10['left'], "spawn": L10['spawn'],
  "raise": L10['raise'],
  "inherits": L10['inherits'] + ["level-10"],
  "defaultInherited": {**L10['defaultInherited'], "level-10": built(L10)},
  "power": L10['power'], "mud": L10['mud'], "litter": [],
  "tileTypes": L10['tileTypes'], "typeFlags": L10['typeFlags'], "ramps": L10['ramps'],
  "layers": L10['layers'],
  "objects": objects, "objectives": {"main": "l11-main", "extras": ["l11-invite"]},
  "beat": "l11.beat.movie", "teaser": "l12.teaser.inspection",
  "notes": "M20. Level 10's map, no bigger. A brick pizza oven on the sycamore deck, a television on the second oak that only travels on the cart, a return ramp, an antenna on the crow's nest, seats, and a movie from 8:30 to 10 PM: antenna, gas, pizza, breaker or cable, raccoon. Extra: the first pizza for the neighbor, with an invitation."}
open('data/levels/level-11.json', 'w').write(json.dumps(lvl, indent=2) + '\n')

def spot(x, y, w): return {"x": x - w // 2, "y": y, "w": w, "h": 8}
TOP2, SYC = ["l3-second-platform"], ["l7-syc-floor"]
SYC_FRAME = ["l7-syc-posts", "l7-syc-beam", "l7-syc-joists", "l7-syc-floor"]
def oven(part): return {"type": "oven", "part": part, "x": OVEN_X, "y": DECK_Y, "deck": "l7-syc-floor", "x0": 3206, "x1": 3318}
adds = [
    {"id": "l11-ramp", "name": "return ramp", "load": 1, "capacity": 10, "requires": [],
     "spawns": [{"type": "ramp", "kind": "terrain", "surface": "smooth", "art": "boardwalk", "id": "l11-ramp@0", "x0": RAMP_X0, "y0": GY, "x1": RAMP_X1, "y1": GY - RAMP_UP, "lip": True, "throws": True}]},
    {"id": "l11-brace", "name": "hearth brace", "load": 1, "capacity": 16, "requires": [], "span": spot(OVEN_X, DECK_Y, 64),
     "spawns": [support("brace", 3322, 936, 3384, DECK_Y + 12, owner="l11-brace"), {"type": "reinforce", "pieces": {id: 14 for id in SYC_FRAME}}]},
    {"id": "l11-hearth", "name": "oven hearth", "load": 4, "capacity": 14, "requires": SYC + ["l11-brace"], "span": spot(OVEN_X, DECK_Y, 60), "spawns": [oven("hearth")]},
    {"id": "l11-dome", "name": "oven dome", "load": 3, "capacity": 9, "requires": ["l11-hearth"], "spawns": [oven("dome")]},
    {"id": "l11-chimney", "name": "oven chimney", "load": 1, "capacity": 6, "requires": ["l11-dome"], "spawns": [oven("chimney")]},
    {"id": "l11-frame", "name": "TV frame", "load": 1, "capacity": 14, "requires": TOP2, "span": spot(TV_X, MAIN_Y, 100),
     "spawns": [{"type": "tvFrame", "x0": TV_X - 50, "x1": TV_X + 50, "top": TV_Y - 74, "floor": MAIN_Y}, {"type": "reinforce", "pieces": {"l3-second-platform": 10}}]},
    {"id": "l11-bracket", "name": "TV bracket", "load": 1, "capacity": 12, "requires": ["l11-frame"], "spawns": [{"type": "tvBracket", "x": TV_X, "y": TV_Y - 10}]},
    {"id": "l11-tv", "name": "television", "load": 3, "capacity": 9, "requires": ["l11-bracket"], "spawns": [{"type": "television", "x": TV_X, "y": TV_Y}]},
    {"id": "l11-cable", "name": "cable: television", "load": 0, "requires": ["l11-tv"],
     "spawns": [{"type": "cable", "run": "l11-cable", "points": [[2664, MAIN_Y - 6], [2600, MAIN_Y - 2], [2576, MAIN_Y - 6], [2570, TV_Y - 20], [2580, TV_Y - 24]]}]},
    {"id": "l11-antenna", "name": "antenna", "load": 0, "requires": ["l6-nest"], "spawns": [{"type": "antenna", "x": ANTENNA_X, "y": NEST_Y}]},
    {"id": "l11-bench", "name": "movie bench", "load": 1, "capacity": 6, "requires": TOP2, "span": spot(BENCH_X, MAIN_Y, 80), "spawns": [{"type": "movieBench", "x": BENCH_X, "y": MAIN_Y}]},
    {"id": "l11-chair", "name": "front-row chair", "load": 0, "requires": TOP2, "spawns": [{"type": "guestChair", "x": SEAT_X, "y": MAIN_Y, "ladder": 2384}]},
    {"id": "l11-show", "name": "movie night", "load": 0, "requires": []},
    {"id": "l11-invite", "name": "invitation", "load": 0, "requires": [], "spawns": [{"type": "invite"}]},
]
for a in adds:
    a = {"level": 11, "tiles": [], "spawns": [], **a}
    open(f"data/additions/{a['id']}.json", 'w').write(json.dumps(a, indent=2) + '\n')
