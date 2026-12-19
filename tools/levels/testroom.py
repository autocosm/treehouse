import json, math
W,H=84,17
g=[['.']*W for _ in range(H)]
def fill(x0,x1,y0,y1,c):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1): g[y][x]=c
RUN=64/math.tan(math.radians(15)); RUN1=32/math.tan(math.radians(15))
fill(0,W-1,15,16,'#')                       # ground, two tiles thick (top y 480)
fill(0,0,0,14,'#'); fill(W-1,W-1,0,14,'#')
fill(12,16,13,13,'=')                       # landing 1 (x 384-544, y 416)
fill(5,9,11,11,'=')                         # landing 2 (x 160-320, y 352)
fill(4,7,8,8,'=')                           # jump-up perch above landing 2
fill(34,43,15,15,'.')                       # dip: floor drops to y 512 between x 1088-1408
fill(23,27,14,14,'#')                       # hill plateau (x 736-896, y 448)
fill(48,48,11,14,'H'); fill(49,53,11,11,'=') # ladder to a mezzanine
fill(50,54,8,8,'=')
fill(57,60,10,10,'#')                       # overhang
fill(62,66,13,14,'#'); fill(68,72,11,14,'#')
fill(73,73,7,10,'H'); fill(74,77,7,7,'=')
fill(79,81,14,14,'^')
r=lambda *a, **k: dict(zip(('x0','y0','x1','y1'), [round(v,1) for v in a]), **k)
ramps=[
 r(160,480,160+RUN,416, kind='stair', note='switchback A: up and to the right, yard -> landing 1'),
 r(528,416,528-RUN,352, kind='stair', note='switchback B: up and to the left, landing 1 -> landing 2'),
 r(736-RUN1,480,736,448, kind='terrain', note='hill up'),
 r(896+RUN1,480,896,448, kind='terrain', note='hill down'),
 r(1088+RUN1,512,1088,480, kind='terrain', note='dip down'),
 r(1408-RUN1,512,1408,480, kind='terrain', note='dip up'),
]
lvl={"id":"test-room","name":"Movement test room","theme":"afternoon","workday":False,"tileSize":32,"width":W,"height":H,
 "spawn":{"x":64,"y":480},
 "tileTypes":{".":"empty","#":"solid","=":"oneway","H":"ladder","^":"hazard"},
 "ramps":ramps,
 "layers":[{"name":"geometry","rows":[''.join(x) for x in g]}],
 "objects":[],
 "notes":"Every movement case: run, double-tap run, jump + cut, coyote, a 15° switchback stair (hold W at the foot, S at the top; W/S or A/D move along it), terrain hills and a dip (always followed), ladders, one-way platforms and S + jump drop-through, an overhang, steps and hazards."}
open('data/levels/test-room.json','w').write(json.dumps(lvl,indent=2)+'\n')
print('\n'.join(''.join(x) for x in g))
