"""Luke, the raccoon, the coyote, the squirrel and the crow: which raw pose becomes which frame."""

LUKE = 0.335  # raw px to sheet px: 446 px tall in the raws, about 149 px (74 px on screen) in the sheet


def luke_pose(P, poses, hands, name, src, box, f=1.0, mode='torso', lift=0, flip=False):
    """Cut one Luke pose, paint his gloves for it, and mark where his head, grip and hand are."""
    im = P.cut(src, box, LUKE * f)
    at = im.info['at']; gloves = P.P_HANDS.paint(im, name, at)
    hx, hy = P.P_HANDS.HANDS[name][0][:2]
    hand = ((hx - at[0]) * at[2] - at[3], (hy - at[1]) * at[2] - at[4])
    if flip:
        im, gloves, hand = P.mirror(im), [P.mirror(g) for g in gloves], (im.width - hand[0], hand[1])
    hands[name] = gloves
    px = P.centre_x(im, 0.12, 0.45) if mode == 'torso' else P.centre_x(im, 0.93, 1) if mode == 'feet' else mode * im.width
    poses[name] = (im, px, lift, {'head': P.crown(im), 'grip': (P.centre_x(im, 0.18, 0.3), im.height * 0.245), 'hand': hand})


def luke(P, out):
    poses, hands = {}, {}

    def add(name, src, box, f=1.0, mode='torso', lift=0, flip=False):
        luke_pose(P, poses, hands, name, src, box, f, mode, lift, flip)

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
    # working and hurting (Mike, 2026-12-23): the pull cord, the crank, the hand saw, the zip line, sore hands
    for i, b in enumerate([(56, 108, 344, 490), (448, 54, 736, 490), (792, 26, 1100, 490), (1184, 26, 1496, 490)]):
        add(f'pull{i}', 'luke_work', b, 0.985, mode='feet')
    for i, b in enumerate([(40, 520, 336, 996), (436, 584, 712, 996), (812, 530, 1056, 996), (1208, 526, 1460, 996)]):
        add(f'crank{i}', 'luke_work', b, 0.965, mode='feet')
    for i, b in enumerate([(44, 76, 324, 490), (420, 78, 700, 492), (794, 76, 1200, 492)]):
        add(f'saw{i}', 'luke_saw', b, 0.95, mode='feet')
    add('zip0', 'luke_saw', (26, 524, 330, 986), 0.95, mode=0.62)
    add('zip1', 'luke_saw', (476, 524, 710, 926), 0.95, mode=0.5)
    add('sore0', 'luke_saw', (832, 558, 1062, 1000), 1.0, mode='feet')
    add('sore1', 'luke_saw', (1230, 542, 1440, 1000), 0.97, mode='feet')
    # hit, floored and falling (Mike, 2026-12-23): a long fall, face down, fending off, a raccoon on his back, ducking, getting up
    for n, b, m in [('plunge0', (12, 88, 372, 408), 0.45), ('plunge1', (396, 66, 734, 392), 0.45), ('splat', (762, 240, 1172, 414), 0.5), ('guard', (1170, 176, 1518, 420), 0.5),
                    ('shake0', (48, 472, 300, 944), 'feet'), ('shake1', (416, 472, 700, 948), 'feet'), ('duck', (800, 568, 1036, 938), 'feet'), ('getup', (1162, 608, 1500, 938), 0.4)]:
        add(n, 'luke_hit', b, 0.96, mode=m)
    # a small bob: the same pose a pixel or two lower
    for n in ('hold', 'balance', 'reach'):
        im, px, lift, ex = poses[n]
        short = im.resize((im.width, im.height - 2), 0)
        poses[n + '2'] = (short, px, lift, {k: (v[0], v[1]) for k, v in ex.items()})
        hands[n + '2'] = [g.resize(short.size, 0) for g in hands[n]]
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
        'pull': (True, [('pull0', 170), ('pull1', 80), ('pull2', 100), ('pull3', 170)]),
        'crank': (True, [('crank0', 130), ('crank1', 130), ('crank2', 130), ('crank3', 130)]),
        'saw': (True, [('saw0', 100), ('saw1', 90), ('saw2', 110), ('saw1', 90)]),
        'zip': (True, [('zip0', 400), ('zip1', 400)]),
        'sore': (True, [('sore1', 130), ('sore0', 420), ('sore1', 130), ('sore0', 420)]),
        'plunge': (True, [('plunge0', 110), ('plunge1', 110)]),
        'splat': (False, [('splat', 600)]),
        'floored': (False, [('guard', 600)]),
        'getup': (False, [('getup', 300)]),
        'shake': (True, [('shake0', 130), ('shake1', 130)]),
        'duck': (False, [('duck', 300)]),
        'ko': (False, [('hurt', 160), ('kneel', 260), ('sit', 600)]),
    }
    P.sheet(poses, clips, (172, 168), (74, 165), 7, {'name': 'luke', 'facing': 'right'}, out + '/sprites/luke', 220, hands)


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
    pack('raccoon', 'left', (144, 136), (62, 133), 4, [
        ('run0', 'raccoon_run', (32, 122, 756, 346), R * 0.62, 10, 0.42), ('run1', 'raccoon_run', (854, 122, 1502, 410), R * 0.62, 0, 0.36),
        ('run2', 'raccoon_run', (70, 596, 742, 920), R * 0.62, 6, 0.36), ('run3', 'raccoon_run', (874, 554, 1498, 958), R * 0.56, 4, 0.42),
        ('idle', 'raccoon', (44, 570, 346, 856), R, 0, 0.42), ('gnaw0', 'raccoon', (422, 636, 726, 856), R, 0, 0.42),
        ('gnaw1', 'raccoon', (796, 628, 1110, 856), R, 0, 0.42), ('startled', 'raccoon', (1164, 610, 1510, 856), R, 0, 0.42),
        ('scared', 'scared', (12, 108, 420, 400), 0.27, 8, 0.45), ('hit', 'scared', (32, 592, 388, 936), 0.27, 0, 0.5),
        ('crouch', 'raccoon_attack', (20, 70, 456, 440), 0.27, 0, 0.42), ('leap', 'raccoon_attack', (490, 56, 1024, 392), 0.255, 0, 0.42),
        ('swipe', 'raccoon_attack', (1072, 24, 1528, 486), 0.25, 0, 0.42), ('cling0', 'raccoon_attack', (120, 482, 344, 1000), 0.25, 0, 0.0),
        ('cling1', 'raccoon_attack', (624, 474, 832, 1000), 0.25, 0, 0.0), ('loot', 'raccoon_attack', (970, 610, 1504, 920), 0.255, 0, 0.42),
    ], {'walk': (True, [('run0', 110), ('run1', 110), ('run2', 110), ('run3', 110)]), 'busy': (True, [('gnaw0', 170), ('gnaw1', 170)]),
        'idle': (True, [('idle', 400)]), 'startled': (False, [('startled', 300)]),
        'scared': (True, [('scared', 110), ('run3', 90)]), 'hit': (True, [('hit', 300)]), 'crouch': (True, [('crouch', 300)]),
        'leap': (False, [('leap', 300)]), 'swipe': (False, [('swipe', 250)]), 'cling': (True, [('cling0', 160), ('cling1', 160)]), 'loot': (True, [('loot', 120), ('run1', 100)])})
    C = 0.28
    pack('coyote', 'right', (152, 144), (70, 141), 3, [
        ('trot0', 'coyote', (32, 138, 496, 418), C, 0, 0.52), ('trot1', 'coyote', (572, 138, 942, 422), C, 0, 0.5),
        ('trot2', 'coyote', (1040, 112, 1496, 408), C, 3, 0.52), ('stand', 'coyote', (48, 604, 446, 902), C, 0, 0.55),
        ('stalk', 'coyote', (512, 682, 936, 898), C, 0, 0.55), ('lunge', 'coyote', (1022, 620, 1504, 884), C, 6, 0.52),
        ('scared', 'scared', (444, 112, 784, 412), 0.29, 6, 0.5), ('hit', 'scared', (440, 552, 772, 940), 0.25, 0, 0.45),
        ('crouch', 'coyote_attack', (8, 176, 520, 488), 0.265, 0, 0.5), ('pounce', 'coyote_attack', (552, 40, 1112, 520), 0.25, 0, 0.5),
        ('snap', 'coyote_attack', (1144, 8, 1448, 566), 0.25, 0, 0.45), ('howl', 'coyote_attack', (560, 520, 976, 982), 0.255, 0, 0.5),
        ('skid', 'coyote_attack', (1008, 656, 1528, 982), 0.265, 0, 0.5),
    ], {'trot': (True, [('trot0', 100), ('trot1', 100), ('trot2', 100), ('trot1', 100)]), 'stand': (True, [('stand', 400)]),
        'stalk': (True, [('stalk', 400)]), 'lunge': (False, [('lunge', 300)]),
        'scared': (True, [('scared', 120), ('trot0', 90)]), 'hit': (True, [('hit', 300)]), 'crouch': (True, [('crouch', 300)]),
        'pounce': (False, [('pounce', 300)]), 'snap': (False, [('snap', 300)]), 'howl': (False, [('howl', 900)]), 'skid': (False, [('skid', 400)])},
        eyes={'trot0': (22, -29), 'trot1': (19, -30), 'trot2': (23.5, -33), 'stand': (18, -32), 'stalk': (20, -14), 'lunge': (24, -30), 'scared': (18, -32), 'hit': (0, -30),
              'crouch': (22, -11), 'pounce': (20, -51), 'snap': (0, -55), 'howl': (13, -50), 'skid': (24, -17)})
    S = 0.25
    pack('squirrel', 'left', (100, 80), (48, 77), 4, [
        ('run0', 'squirrel_crow', (28, 104, 382, 266), S, 6, 0.42), ('run1', 'squirrel_crow', (462, 68, 726, 312), S, 0, 0.42),
        ('run2', 'squirrel_crow', (832, 96, 1084, 292), S, 0, 0.4), ('idle', 'squirrel_crow', (1210, 74, 1490, 304), S, 0, 0.38),
        ('chew0', 'squirrel_crow', (38, 382, 322, 624), S, 0, 0.6), ('chew1', 'squirrel_crow', (446, 426, 710, 628), S * 1.08, 0, 0.6),
        ('zapped', 'squirrel_crow', (788, 384, 1096, 632), S, 0, 0.5),
        ('scared', 'scared', (816, 104, 1152, 420), 0.225, 6, 0.42), ('hit', 'scared', (828, 564, 1104, 944), 0.2, 0, 0.5),
        ('aim', 'crow_attack', (32, 512, 376, 976), 0.165, 0, 0.45), ('throw', 'crow_attack', (400, 544, 784, 968), 0.165, 0, 0.55),
    ], {'walk': (True, [('run0', 80), ('run1', 80), ('run2', 80), ('run0', 80)]), 'busy': (True, [('chew0', 130), ('chew1', 130)]),
        'idle': (True, [('idle', 400)]), 'zapped': (True, [('zapped', 300)]),
        'scared': (True, [('scared', 100), ('run1', 70)]), 'hit': (True, [('hit', 300)]),
        'aim': (True, [('aim', 300)]), 'throw': (False, [('throw', 200)])})
    K = 0.2
    pack('crow', 'right', (96, 88), (46, 76), 4, [
        ('perch', 'squirrel_crow', (52, 726, 302, 958), K, 0, 0.55), ('up', 'squirrel_crow', (438, 680, 680, 968), K, -6, 0.5),
        ('level', 'squirrel_crow', (738, 766, 1118, 932), K, 4, 0.55), ('down', 'squirrel_crow', (1206, 766, 1478, 952), K, -6, 0.5),
        ('scared', 'scared', (1168, 32, 1520, 436), 0.17, -8, 0.55), ('hit', 'scared', (1184, 592, 1516, 972), 0.17, -8, 0.5),
        ('hover', 'crow_attack', (8, 12, 376, 480), 0.17, -10, 0.55), ('dive', 'crow_attack', (424, 112, 768, 488), 0.18, -10, 0.55), ('strike', 'crow_attack', (1064, 144, 1528, 472), 0.18, -8, 0.55),
    ], {'perch': (True, [('perch', 400)]), 'fly': (True, [('up', 90), ('level', 70), ('down', 90), ('level', 70)]),
        'scared': (True, [('scared', 90), ('down', 80)]), 'hit': (True, [('hit', 300)]),
        'hover': (True, [('hover', 110), ('level', 80)]), 'dive': (True, [('dive', 300)]), 'strike': (True, [('strike', 300)])}, 64)


def build(P, out):
    luke(P, out)
    creatures(P, out)
