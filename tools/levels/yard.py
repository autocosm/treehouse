"""The front yard every level shares (Mike, 2026-12-19: the walk from the house was much too far).
The house sits on the hill, and the yard left of it is walled off and out of frame (level JSON
`left`: the camera's left bound), so the walk from the house and its lumber piles to the stairs
(flight A's foot, x 1280) is about a third of what it was: yard beam pile 340 -> 968, curb 40 -> 776. Piles stand
24 px apart so one never answers for its neighbour.

Hill: plateau tiles 18-31 (x 576-1024, y 608), a 15-degree terrain slope down to the ground at
x 1143. Everything in front of the house stands on the plateau (y 608). The saw (1150) and toolbox
(1220) sit at the foot of the hill."""
import math
T, GY = 32, 640
LEFT = 576                       # camera left bound; tiles left of it are solid
HILL_Y, HILL_X0, HILL_X1 = 608, 576, 1024
RUN1 = 32 / math.tan(math.radians(15))
HOUSE = {"type": "house", "x": 584, "y": HILL_Y, "w": 224, "h": 160}
BEAM_PILE_X, BEAM_PILE_W = 968, 56   # on the plateau, by the top of the slope
PLANK_PILE_X = 904                   # the yard plank pile (Levels 1, 3, 4)
CURB_PLANK_X, CURB_BEAM_X = 776, 840 # the curb piles: deliveries land here (M11)
SAW_X, TOOLBOX_X = 1150, 1220
SPAWN = {"x": 750, "y": HILL_Y}


def at(x, **k):
    """An object on the plateau."""
    return {"x": x, "y": HILL_Y, **k}


def heart_at(id, y):
    """One of the game's three heart containers (Mike, 2026-12-23). A level places each one whose spot it has, and the
    game leaves out those Luke already took (save.hearts), so one he missed still hangs there in the next level."""
    x, where = {"bridge": (2510, "at the second oak's end of the rope bridge"), "nest": (1500, "up in the crow's nest"),
                "sycamore": (3300, "on the sycamore's landing, at the top of the express lane")}[id]
    return {"type": "pickup", "kind": "heart", "id": id, "x": x, "y": y, "note": where}


def built(level):
    """Everything a finished level hands on: every socket's build (the whole list has to be done, Mike 2026-12-23)."""
    return [o["addition"] for o in level["objects"] if o["type"] == "socket"]


def carve(g):
    """Wall off the yard left of LEFT and raise the hill in a geometry grid (list of row lists)."""
    for y in range(0, 20):
        for x in range(0, LEFT // T): g[y][x] = '#'
    for x in range(HILL_X0 // T, HILL_X1 // T): g[19][x] = '#'


def hill_ramps(r):
    """The hill's slope down to the yard (r = the generator's ramp helper)."""
    return [r(HILL_X1 + RUN1, GY, HILL_X1, HILL_Y, kind='terrain', note='hill down from the house')]


def beam_pile(count):
    return {"type": "lumberPile", **at(BEAM_PILE_X), "material": "beam", "count": count, "w": BEAM_PILE_W}


def plank_pile(count):
    return {"type": "lumberPile", **at(PLANK_PILE_X), "material": "plank", "count": count, "w": 40}


def house_front(outlet, board):
    """Outlet and board in front of the house (x offsets from the house's left edge)."""
    return [{"type": "outlet", **at(HOUSE["x"] + outlet)}, {"type": "board", **at(HOUSE["x"] + board)}]


def stations():
    return [{"type": "saw", "x": SAW_X, "y": GY}, {"type": "toolbox", "x": TOOLBOX_X, "y": GY}]
