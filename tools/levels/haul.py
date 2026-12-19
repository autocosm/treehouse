"""M11 (the board hauls): shared bits for the level generators. Curb piles in front of the house where
the 11 AM lumber delivery lands, and the board-lane extra (1 plank on a flight makes it smooth, so the
board doesn't rattle on it). Flight segments come from Breaking Ground's additions (level01.py first)."""
import json
from yard import CURB_PLANK_X, CURB_BEAM_X, HILL_Y
GY = 640


def curb(planks=0, beams=0):
    """The curb piles on the hill by the house (yard.py). Deliveries prefer piles marked `curb`."""
    return [{"type": "lumberPile", "x": CURB_PLANK_X, "y": HILL_Y, "material": "plank", "count": planks, "w": 40, "curb": True},
            {"type": "lumberPile", "x": CURB_BEAM_X, "y": HILL_Y, "material": "beam", "count": beams, "w": 40, "curb": True}]


def board_lane(level, flight):
    """(socket, addition) for a board lane on Breaking Ground's flight `flight` ('a', 'b' or 'c')."""
    seg = json.load(open(f'data/additions/l1-flight-{flight}.json'))['spawns'][0]
    lid = f"l{level}-board-lane"
    foot_x = seg['x0'] if seg['x1'] > seg['x0'] else seg['x0'] - 48
    sock = {"type": "socket", "id": lid, "x": foot_x, "y": seg['y0'], "w": 48, "accepts": "plank", "cost": {"nails": 1},
            "addition": lid, "requires": [], "required": False, "verb": "Lay board lane",
            "ghost": {"type": "flight", "x0": seg['x0'], "y0": seg['y0'], "x1": seg['x1'], "y1": seg['y1']},
            "note": f"a plank down the middle of flight {flight.upper()}: smooth for the board"}
    add = {"id": lid, "level": level, "name": f"board lane {flight.upper()}", "load": 1, "capacity": 14, "requires": [], "tiles": [],
           "spawns": [{"type": "rampSurface", "ramp": f"l1-flight-{flight}", "surface": "smooth"}], "art": {"sprite": "board_lane"}}
    return sock, add
