"""Luke, the raccoon, the coyote, the squirrel and the crow: which raw pose becomes which frame."""

LUKE = 0.335  # raw px to sheet px: 446 px tall in the raws, about 149 px (74 px on screen) in the sheet


def luke(P, out):
    poses = {}

    def add(name, src, box, f=1.0, mode='torso', lift=0, flip=False):
        im = P.cut(src, box, LUKE * f)
        if flip:
            im = P.mirror(im)
        px = P.centre_x(im, 0.12, 0.45) if mode == 'torso' else P.centre_x(im, 0.93, 1) if mode == 'feet' else mode * im.width
        poses[name] = (im, px, lift, {'head': P.crown(im), 'grip': (P.centre_x(im, 0.18, 0.3), im.height * 0.245)})

    for i, b in enumerate([(62, 30, 404, 478), (592, 28, 822, 480), (1090, 28, 1358, 480)]):
        add(f'run{i}', 'luke_run', b)
    for i, b in enumerate([(48, 32, 426, 460), (624, 32, 850, 466), (1128, 32, 1384, 466)]):
        add(f'run{i + 3}', 'luke_run2', b, 1.04)
    for i, b in enumerate([(48, 544, 426, 980), (624, 544, 832, 988), (1128, 544, 1384, 988)]):
        add(f'haul{i}', 'luke_run2', b, 1.02)
    add('idle0', 'luke_poses', (112, 64, 234, 500), 1.01)
    add('idle1', 'luke_poses', (480, 54, 600, 500), 0.995)
    add('jump', 'luke_poses', (798, 18, 1006, 440), lift=6)
    add('fall', 'luke_poses', (1146, 54, 1512, 498), 0.97)
    add('crouch', 'luke_poses', (58, 660, 328, 976), mode=0.36)
    add('reach', 'luke_poses', (436, 562, 674, 976), 1.04, mode='feet')
    add('hold', 'luke_poses', (826, 548, 988, 976), 1.02, mode='feet')
    add('balance', 'luke_poses', (1098, 592, 1490, 974), 1.02, mode='feet')
    for i, b in enumerate([(78, 36, 290, 484), (426, 94, 736, 482), (782, 144, 1100, 480), (1228, 96, 1444, 482)]):
        add(f'hammer{i}', 'luke_acts', b, 1.1, mode='feet')
    add('hurt', 'luke_acts', (88, 576, 298, 952), 1.08, mode='feet')
    add('climb0', 'luke_acts', (1242, 510, 1392, 976), 1.05)
    add('climb1', 'luke_acts', (1242, 510, 1392, 976), 1.05, flip=True)
    add('kneel', 'luke_acts', (428, 658, 648, 946), 1.08, mode=0.5)
    add('sit', 'luke_acts', (752, 640, 1092, 948), 1.08, mode=0.45)
    # a small bob: the same pose a pixel or two lower
    for n in ('hold', 'balance', 'reach'):
        im, px, lift, ex = poses[n]
        short = im.resize((im.width, im.height - 2), 0)
        poses[n + '2'] = (short, px, lift, {k: (v[0], v[1]) for k, v in ex.items()})
    clips = {
        'idle': (True, [('idle0', 620), ('idle1', 480)]),
        'run': (True, [('run0', 90), ('run1', 80, 'step'), ('run2', 90), ('run3', 90), ('run4', 80, 'step'), ('run5', 90)]),
        'jump': (False, [('jump', 200)]),
        'fall': (True, [('fall', 200)]),
        'land': (False, [('crouch', 160)]),
        'climb': (True, [('climb0', 180), ('climb1', 180)]),
        'carry_idle': (True, [('hold', 520), ('hold2', 420)]),
        'carry_run': (True, [('haul0', 100), ('haul1', 90, 'step'), ('haul2', 100), ('haul0', 100), ('haul1', 90, 'step'), ('haul2', 100)]),
        'interact': (True, [('reach', 180), ('reach2', 160)]),
        'hammer': (True, [('hammer3', 90), ('hammer0', 120), ('hammer1', 60), ('hammer2', 130)]),
        'hurt': (False, [('hurt', 200)]),
        'balance': (True, [('balance', 260), ('balance2', 240)]),
        'ko': (False, [('hurt', 160), ('kneel', 260), ('sit', 600)]),
    }
    P.sheet(poses, clips, (160, 168), (74, 165), 7, {'name': 'luke', 'facing': 'right'}, out + '/sprites/luke', 200)


def creatures(P, out):
    def pack(name, facing, cell, pivot, cols, items, clips, colours=96, eyes=None):
        poses = {}  # eyes: {pose: (x, y)} in game px from the feet, written out as an `eye` anchor
        for n, src, box, f, lift, *anchor in items:
            im = P.cut(src, box, f)
            px = (anchor[0] if anchor else 0.5) * im.width
            eye = {'eye': (px + eyes[n][0] * P.DENSITY, im.height - 1 + lift + eyes[n][1] * P.DENSITY)} if eyes else {}
            poses[n] = (im, px, lift, eye)
        P.sheet(poses, clips, cell, pivot, cols, {'name': name, 'facing': facing}, out + '/sprites/' + name, colours)

    R = 0.30
    pack('raccoon', 'left', (144, 96), (62, 93), 4, [
        ('run0', 'raccoon_run', (32, 122, 756, 346), R * 0.62, 10, 0.42), ('run1', 'raccoon_run', (854, 122, 1502, 410), R * 0.62, 0, 0.36),
        ('run2', 'raccoon_run', (70, 596, 742, 920), R * 0.62, 6, 0.36), ('run3', 'raccoon_run', (874, 554, 1498, 958), R * 0.56, 4, 0.42),
        ('idle', 'raccoon', (44, 570, 346, 856), R, 0, 0.42), ('gnaw0', 'raccoon', (422, 636, 726, 856), R, 0, 0.42),
        ('gnaw1', 'raccoon', (796, 628, 1110, 856), R, 0, 0.42), ('startled', 'raccoon', (1164, 610, 1510, 856), R, 0, 0.42),
    ], {'walk': (True, [('run0', 110), ('run1', 110), ('run2', 110), ('run3', 110)]), 'busy': (True, [('gnaw0', 170), ('gnaw1', 170)]),
        'idle': (True, [('idle', 400)]), 'startled': (False, [('startled', 300)])})
    C = 0.28
    pack('coyote', 'right', (148, 96), (70, 93), 3, [
        ('trot0', 'coyote', (32, 138, 496, 418), C, 0, 0.52), ('trot1', 'coyote', (572, 138, 942, 422), C, 0, 0.5),
        ('trot2', 'coyote', (1040, 112, 1496, 408), C, 3, 0.52), ('stand', 'coyote', (48, 604, 446, 902), C, 0, 0.55),
        ('stalk', 'coyote', (512, 682, 936, 898), C, 0, 0.55), ('lunge', 'coyote', (1022, 620, 1504, 884), C, 6, 0.52),
    ], {'trot': (True, [('trot0', 100), ('trot1', 100), ('trot2', 100), ('trot1', 100)]), 'stand': (True, [('stand', 400)]),
        'stalk': (True, [('stalk', 400)]), 'lunge': (False, [('lunge', 300)])},
        eyes={'trot0': (22, -29), 'trot1': (19, -30), 'trot2': (23.5, -33), 'stand': (18, -32), 'stalk': (20, -14), 'lunge': (24, -30)})
    S = 0.25
    pack('squirrel', 'left', (100, 80), (48, 77), 4, [
        ('run0', 'squirrel_crow', (28, 104, 382, 266), S, 6, 0.42), ('run1', 'squirrel_crow', (462, 68, 726, 312), S, 0, 0.42),
        ('run2', 'squirrel_crow', (832, 96, 1084, 292), S, 0, 0.4), ('idle', 'squirrel_crow', (1210, 74, 1490, 304), S, 0, 0.38),
        ('chew0', 'squirrel_crow', (38, 382, 322, 624), S, 0, 0.6), ('chew1', 'squirrel_crow', (446, 426, 710, 628), S * 1.08, 0, 0.6),
        ('zapped', 'squirrel_crow', (788, 384, 1096, 632), S, 0, 0.5),
    ], {'walk': (True, [('run0', 80), ('run1', 80), ('run2', 80), ('run0', 80)]), 'busy': (True, [('chew0', 130), ('chew1', 130)]),
        'idle': (True, [('idle', 400)]), 'zapped': (True, [('zapped', 300)])})
    K = 0.2
    pack('crow', 'right', (96, 72), (46, 60), 4, [
        ('perch', 'squirrel_crow', (52, 726, 302, 958), K, 0, 0.55), ('up', 'squirrel_crow', (438, 680, 680, 968), K, -6, 0.5),
        ('level', 'squirrel_crow', (738, 766, 1118, 932), K, 4, 0.55), ('down', 'squirrel_crow', (1206, 766, 1478, 952), K, -6, 0.5),
    ], {'perch': (True, [('perch', 400)]), 'fly': (True, [('up', 90), ('level', 70), ('down', 90), ('level', 70)])}, 48)


def build(P, out):
    luke(P, out)
    creatures(P, out)
