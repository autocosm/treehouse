"""The people and things of Levels 10 to 12, and the hawk that could take the crow's place.

Animated sheets: neighbor, inspector, family, hawk, luke_show (Luke at the drums, with pizza, the peel and the rake). Named
rects, one sheet a level so each keeps its own palette: soundcheck (10), movienight (11), inspection (12)."""
import importlib.util
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))

#  name: (raw image, box, width on screen, height on screen or None to keep the shape)
SOUNDCHECK = {
    'drumkit': ('drums', (24, 44, 428, 336), 92, None), 'kick': ('drums', (476, 88, 724, 328), 38, None),
    'toms': ('drums', (856, 72, 1040, 320), 27, None), 'cymbals': ('drums', (1240, 20, 1424, 336), 30, None),
    'stool': ('drums', (88, 396, 276, 636), 22, None), 'workbench': ('drums', (400, 376, 772, 664), 76, None),
    'hoist': ('drums', (912, 352, 1012, 668), 15, None), 'quilts': ('drums', (1168, 400, 1488, 664), 40, None),
    'quilt': ('drums', (28, 688, 332, 976), 48, None), 'mattress': ('drums', (380, 776, 784, 944), 78, None),
    'lemonade': ('drums', (892, 700, 1036, 964), 9, None), 'dock': ('drums', (1180, 776, 1500, 940), 34, None),
    'lawnchair': ('neighbor_chair', (820, 672, 1076, 976), 42, None),
}
TV = 112  # px on screen
MOVIENIGHT = {
    'tv': ('movie', (24, 96, 364, 304), TV, None), 'tvSnow': ('movie', (792, 96, 1132, 304), TV, None),
    'tvCracked': ('movie', (1176, 96, 1516, 304), TV, None), 'tvBox': ('movie', (24, 380, 360, 620), 118, None),
    'tvBoxDented': ('movie', (412, 380, 740, 616), 115, None), 'bracket': ('movie', (800, 376, 1120, 612), 46, None),
    'antenna': ('movie', (1180, 364, 1524, 624), 58, None), 'pizza': ('movie', (12, 704, 352, 948), 30, None),
    'pizzaBox': ('movie', (396, 732, 740, 916), 28, None), 'bench': ('movie', (756, 712, 1164, 920), 100, None),
    'bricks': ('movie', (1192, 676, 1520, 952), 44, None),
    # the oven's four stages share one scale, so each stands on the last one's base
    'ovenHearth': ('oven', (308, 216, 652, 464), 66, None), 'ovenDome': ('oven', (852, 88, 1240, 464), 66 * 388 / 344, None),
    'oven': ('oven', (308, 508, 652, 976), 66, None), 'ovenLit': ('oven', (856, 508, 1208, 980), 66 * 352 / 344, None),
}
FILM = [(12, 14, 751, 493), (784, 14, 1523, 493), (12, 530, 751, 1008), (784, 530, 1523, 1008)]
INSPECTION = {
    'hottub': ('tub', (44, 72, 356, 316), 100, None), 'hottubFull': ('tub', (428, 72, 744, 316), 101.3, None),
    'hose': ('tub', (824, 52, 1100, 324), 30, None), 'notice': ('tub', (1232, 76, 1468, 308), 20, None),
    'redtag': ('tub', (124, 372, 304, 632), 11, None), 'permit': ('tub', (452, 376, 700, 636), 28, None),
    'plaque': ('tub', (828, 412, 1092, 600), 24, None), 'groundrod': ('tub', (1264, 368, 1448, 668), 18, None),
    'rake': ('tub', (36, 668, 348, 976), 42, None), 'leaves': ('tub', (392, 732, 760, 964), 56, None),
    'stamp': ('tub', (856, 712, 1064, 956), 13, None), 'brace': ('tub', (1200, 688, 1480, 968), 52, None),
}


def sib(name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, name + '.py'))
    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
    return mod


def erase(P, name, *boxes):
    """Rub stray marks out of a raw picture before it is cut."""
    for b in boxes:
        P.raw(name).paste((0, 0, 0, 0), b)


def pack(P, out, name, cell, pivot, cols, items, clips, colours=128, facing='right'):
    """items: (pose, raw, box, scale, pivot as a share of the width or 'feet', lift px)."""
    poses = {}
    for n, src, box, f, mid, lift in items:
        im = P.cut(src, box, f)
        poses[n] = (im, P.centre_x(im, 0.93, 1) if mid == 'feet' else mid * im.width, lift, {})
    P.sheet(poses, clips, cell, pivot, cols, {'name': name, 'facing': facing}, f'{out}/sprites/{name}', colours)


def neighbor(P, out):
    erase(P, 'neighbor_walk', (240, 552, 286, 598))  # the anger marks by his fist: the game draws its own
    W, S, C = 0.33, 0.333, 0.328
    pack(P, out, 'neighbor', (128, 148), (58, 145), 5, [
        ('walk0', 'walks', (48, 552, 336, 984), W, 0.48, 0), ('walk1', 'walks', (504, 548, 640, 988), W, 0.5, 0),
        ('walk2', 'walks', (804, 552, 1104, 984), W, 0.48, 0), ('walk3', 'walks', (1268, 548, 1404, 988), W, 0.5, 0),
        ('stand', 'neighbor_walk', (1272, 44, 1420, 468), S, 'feet', 0), ('fist', 'neighbor_walk', (40, 564, 308, 984), S, 'feet', 0),
        ('switch', 'neighbor_walk', (436, 576, 674, 984), S, 'feet', 0), ('eat', 'neighbor_walk', (860, 552, 1052, 984), S, 'feet', 0),
        ('wave', 'neighbor_walk', (1244, 552, 1476, 984), S, 'feet', 0), ('carry', 'neighbor_chair', (1188, 540, 1488, 976), C, 0.48, 0),
        # in the lawn chair: the pivot is under the seat, the same place in the empty chair (soundcheck `lawnchair`)
        ('sit', 'neighbor_chair', (24, 60, 348, 468), C, 0.42, 0), ('nap', 'neighbor_chair', (416, 68, 744, 468), C, 0.42, 0),
        ('jolt', 'neighbor_chair', (776, 52, 1084, 468), C, 0.42, 0), ('sip', 'neighbor_chair', (1188, 68, 1500, 468), C, 0.42, 0),
        ('pizza', 'neighbor_chair', (28, 560, 340, 976), C, 0.42, 0), ('clap', 'neighbor_chair', (420, 560, 736, 976), C, 0.42, 0),
    ], {'walk': (True, [('walk0', 150), ('walk1', 150), ('walk2', 150), ('walk3', 150)]), 'stand': (True, [('stand', 600)]),
        'fist': (True, [('fist', 260), ('stand', 160)]), 'switch': (False, [('switch', 500)]), 'eat': (True, [('eat', 600)]),
        'wave': (True, [('wave', 600)]), 'carry': (True, [('carry', 300)]), 'sit': (True, [('sit', 600)]), 'nap': (True, [('nap', 900)]),
        'jolt': (False, [('jolt', 700)]), 'sip': (True, [('sip', 900)]), 'pizza': (True, [('pizza', 700)]), 'clap': (True, [('clap', 300), ('sit', 160)])})


def inspector(P, out):
    W, S, T = 0.332, 0.318, 0.2
    pack(P, out, 'inspector', (128, 156), (58, 153), 5, [
        ('walk0', 'walks', (52, 32, 340, 476), W, 0.46, 0), ('walk1', 'walks', (500, 32, 672, 480), W, 0.5, 0),
        ('walk2', 'walks', (820, 32, 1116, 476), W, 0.46, 0), ('walk3', 'walks', (1268, 32, 1440, 480), W, 0.5, 0),
        ('lookup', 'inspector', (868, 28, 1020, 488), S, 'feet', 0), ('knock', 'inspector', (1244, 56, 1480, 488), S, 'feet', 0),
        ('write', 'inspector', (92, 536, 284, 1004), S, 'feet', 0), ('tag', 'inspector', (496, 536, 740, 1004), S, 'feet', 0),
        ('thumbsup', 'inspector', (856, 536, 1060, 1004), S, 'feet', 0), ('stunned', 'inspector', (1260, 536, 1400, 1004), S, 'feet', 0),
        # in the hot tub, from the chest up: the pivot is the water line (stand her on inspection `hottubFull`)
        ('tub0', 'inspector_tub', (92, 200, 428, 482), T, 0.4, 0), ('tub1', 'inspector_tub', (608, 200, 944, 482), T, 0.4, 0),
        ('tub2', 'inspector_tub', (1120, 200, 1456, 500), T, 0.4, 0),
    ], {'walk': (True, [('walk0', 150), ('walk1', 150), ('walk2', 150), ('walk3', 150)]), 'stand': (True, [('stunned', 600)]),
        'lookup': (True, [('lookup', 700)]), 'knock': (True, [('knock', 180), ('write', 260)]), 'write': (True, [('write', 600)]),
        'tag': (False, [('tag', 600)]), 'thumbsup': (False, [('thumbsup', 800)]), 'stunned': (False, [('stunned', 900)]),
        'tub': (True, [('tub0', 900)]), 'tub_eat': (True, [('tub1', 700)]), 'tub_sign': (True, [('tub2', 900)])})


def family(P, out):
    F = 0.303
    pack(P, out, 'family', (112, 144), (52, 141), 4, [
        ('teen_sit', 'family', (60, 92, 352, 480), F, 0.4, 0), ('teen_wave', 'family', (452, 36, 692, 492), F, 'feet', 0),
        ('teen_walk', 'family', (852, 60, 1096, 488), F, 0.5, 0), ('teen_look', 'family', (1272, 60, 1428, 492), F, 'feet', 0),
        ('grown_point', 'family', (72, 528, 304, 972), F, 'feet', 0), ('grown_walk', 'family', (452, 540, 700, 968), F, 0.5, 0),
        ('child_run', 'family', (860, 680, 1088, 956), F, 0.45, 0), ('child_look', 'family', (1296, 700, 1424, 972), F, 'feet', 0),
    ], {n: (True, [(n, 600)]) for n in ('teen_sit', 'teen_wave', 'teen_walk', 'teen_look', 'grown_point', 'grown_walk', 'child_run', 'child_look')})


def hawk(P, out):
    """A red-tailed hawk with every clip the crow has under the same names, so either sheet can fly the same bird."""
    K = 0.22
    pack(P, out, 'hawk', (112, 112), (54, 80), 4, [
        ('perch', 'hawk', (52, 40, 288, 316), K, 0.62, 0), ('up', 'hawk', (412, 8, 688, 292), K, 0.5, 0),
        ('level', 'hawk', (752, 136, 1160, 260), K, 0.55, 2), ('down', 'hawk', (1196, 112, 1500, 340), K, 0.55, -24),
        ('scared', 'hawk', (32, 708, 340, 992), K, 0.5, -10), ('hit', 'hawk', (416, 704, 744, 996), K, 0.5, -10),
        ('hover', 'hawk', (12, 368, 364, 648), K, 0.5, -14), ('dive', 'hawk', (452, 396, 704, 664), K, 0.55, -14),
        ('strike', 'hawk', (788, 376, 1072, 648), K, 0.55, -10), ('carry', 'hawk', (1192, 384, 1516, 688), K, 0.55, -28),
        ('scream', 'hawk', (812, 732, 1080, 984), K, 0.55, 0), ('peck', 'hawk', (1184, 780, 1480, 972), K, 0.58, 0),
    ], {'perch': (True, [('perch', 400)]), 'fly': (True, [('up', 110), ('level', 90), ('down', 110), ('level', 90)]),
        'scared': (True, [('scared', 100), ('up', 90)]), 'hit': (True, [('hit', 300)]), 'hover': (True, [('hover', 120), ('up', 90)]),
        'dive': (True, [('dive', 300)]), 'strike': (True, [('strike', 300)]), 'glide': (True, [('level', 400)]),
        'carry': (True, [('carry', 300)]), 'scream': (False, [('scream', 700)]), 'peck': (True, [('peck', 200), ('perch', 200)])}, 96)


def luke_show(P, out, C):
    """Luke's new poses on a sheet of their own (clips drum, cheer, munch, peel, rake, proud), gloves and all, like `luke`."""
    poses, hands = {}, {}
    for n, box, mode in [('drum0', (72, 28, 296, 488), 0.26), ('drum1', (468, 32, 688, 488), 0.26), ('drum2', (856, 136, 1100, 488), 0.225),
                         ('drum3', (1236, 28, 1488, 488), 0.425), ('munch', (44, 600, 272, 972), 0.3), ('peel', (404, 548, 760, 976), 0.27),
                         ('rake', (824, 572, 1168, 980), 0.28), ('proud', (1260, 536, 1440, 980), 'feet')]:
        C.luke_pose(P, poses, hands, n, 'luke_show', box, 1.02, mode)
    P.sheet(poses, {
        'drum': (True, [('drum0', 110), ('drum2', 110), ('drum1', 110), ('drum2', 110)]), 'cheer': (True, [('drum3', 600)]), 'munch': (True, [('munch', 700)]),
        'peel': (True, [('peel', 400)]), 'rake': (True, [('rake', 300)]), 'proud': (True, [('proud', 800)]),
    }, (172, 168), (74, 165), 4, {'name': 'luke_show', 'facing': 'right'}, out + '/sprites/luke_show', 200, hands)


def film(P, tv):
    """The four stills of the movie, each cut to the lit part of the television. @returns {name: image}"""
    f = tv.width / 332; w, h = round(312 * f), round(174 * f)
    return {f'film{i + 1}': P.harden(P.raw('film').crop(b).resize((w, h), Image.BOX)) for i, b in enumerate(FILM)}


def build(P, out):
    props = sib('props')
    neighbor(P, out); inspector(P, out); family(P, out); hawk(P, out)
    luke_show(P, out, sib('characters'))
    props.pack(P, out, 'soundcheck', props.cut_all(P, SOUNDCHECK), 512)
    movie = props.cut_all(P, MOVIENIGHT)
    props.pack(P, out, 'movienight', {**movie, **film(P, movie['tv'])}, 768)
    props.pack(P, out, 'inspection', props.cut_all(P, INSPECTION), 512)
