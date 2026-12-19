"""Shared M9 decor for the levels built on Level 2's yard: the stair tree (a tall tulip poplar where
the scaffold stands), its dormant limbs, and the supports that hold up the scaffold, the second
oak's perch and the additions. Imported by level02.py, level03.py and level04.py.

A support is a line from its held end (x0, y0), on the piece it holds, to its holder end (x1, y1),
on the ground, a trunk, the house or another held piece. src/game/systems/supports.js checks that
every piece traces back to the ground or a tree. Supports owned by an addition go with it."""
GY = 640          # ground top
UNDER = 9         # a deck's underside is 9 px below its walk line (the deck art is 9 px thick)

STAIR_TREE = {"type": "poplar", "id": "stair-tree", "species": "tulip poplar", "x": 1508, "y": GY, "trunkW": 48,
              "canopyY": 70, "canopyW": 260, "canopyH": 180,
              "note": "M9: trunk runs above the top of the level; the landings ledger into it, the old ladder is nailed beside it"}

# limbs: art only for now (state dormant); later phases make them surfaces (active, braced, dead)
LIMBS = [{"type": "limb", "id": f"stair-limb-{i + 1}", "tree": "stair-tree", "x0": x0, "y0": y0, "x1": x1, "y1": y1, "r": r, "state": "dormant"}
         for i, (x0, y0, x1, y1, r) in enumerate([(1530, 236, 1650, 196, 7), (1486, 176, 1376, 140, 6),
                                                   (1530, 110, 1680, 70, 6), (1486, 60, 1400, 28, 5)])]


def support(kind, x0, y0, x1, y1, owner=None, knees=None, note=None):
    s = {"type": "support", "kind": kind, "x0": x0, "y0": y0, "x1": x1, "y1": y1}
    if knees: s["knees"] = knees
    if owner: s["owner"] = owner
    if note: s["note"] = note
    return s


def post(x, deck_y, floor_y, **k):
    """A post from under a deck at deck_y down to floor_y."""
    return support("post", x, deck_y + UNDER, x, floor_y, **k)


def ledger(x_on_deck, x_in_anchor, deck_y, **k):
    """A ledger under a deck, bolted into a trunk."""
    return support("ledger", x_on_deck, deck_y + 12, x_in_anchor, deck_y + 12, **k)


# the scaffold: landing 1 (x 1632-1760, y 544), landing 2 (1344-1440, 448), scaffold top (1568-1760, 384).
# M10: Luke builds them in Breaking Ground, so their supports belong to those additions. Only the old
# ladder's top step (x 1568-1600, y 384) is there from the start, ledgered into the stair tree.
SCAFFOLD_SUPPORTS = [ledger(1572, 1526, 384, note="the old ladder's top step")]
LANDING_SUPPORTS = {
    "l1-landing-1": [post(1638, 544, GY, knees="right", owner="l1-landing-1"), post(1754, 544, GY, knees="left", owner="l1-landing-1")],
    "l1-landing-2": [ledger(1436, 1490, 448, owner="l1-landing-2"), post(1350, 448, GY, knees="right", owner="l1-landing-2")],
    "l1-top-deck": [post(1754, 384, 544, knees="left", owner="l1-top-deck", note="the scaffold top's outer post stands on landing 1")],
}

# Level 2 additions toward the oak (trunk x 1970-2050): a post to the ground (clear of the playhouse at
# x 1860), a kicker onto that post, then a ledger into the oak
PLATFORM_SUPPORTS = {
    "l2-platform-1": [post(1818, 384, GY, knees="left", owner="l2-platform-1")],
    "l2-platform-2": [support("brace", 1880, 396, 1820, 452, owner="l2-platform-2")],
    "l2-platform-3": [ledger(1944, 1980, 384, owner="l2-platform-3")],
}

# string lights: a cup hook on the stair tree, a sag, the house gutter (house x 584-808 on its hill, eave y 454)
LIGHTS = {"type": "lights", "x0": 1528, "y0": 326, "x1": 820, "y1": 454, "sag": 56}

# Level 3's perch in the second oak (x 2400-2560, y 384): two posts beside the ladder
PERCH_SUPPORTS = [post(2406, 384, GY, knees="right"), post(2554, 384, GY, knees="left")]


def scaffold_decor():
    """The stair tree, its limbs and the old step's ledger, for every level on the yard."""
    return [STAIR_TREE, *LIMBS, *SCAFFOLD_SUPPORTS]
