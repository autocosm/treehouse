import json, math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from trees import scaffold_decor, PLATFORM_SUPPORTS, LIGHTS
W,H=70,22
T=32
g=[['.']*W for _ in range(H)]
def fill(x0,x1,y0,y1,c):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1): g[y][x]=c
t15=math.tan(math.radians(15)); RUN1=32/t15; RUN2=64/t15; RUN3=96/t15
GY=640  # ground top (row 20)
fill(0,W-1,20,21,'#'); fill(0,0,0,19,'#'); fill(W-1,W-1,0,19,'#')
# hill between the house and the yard: plateau row 19 tiles 17-20 (x 544-672, y 608)
fill(17,20,19,19,'#')
# dip: tiles 26-33 of row 20 removed, floor y 672
fill(26,33,20,20,'.')
# scaffold: three switchback flights up to the oak platform level (y 384)
fill(51,54,17,17,'=')   # landing 1 (x 1632-1760, y 544)
fill(42,44,14,14,'=')   # landing 2 (x 1344-1440, y 448)
fill(49,54,12,12,'=')   # landing 3 = scaffold top (x 1568-1760, y 384)
fill(48,48,12,19,'H')   # ladder: the light-items way up (beams are too heavy)
r=lambda x0,y0,x1,y1,**k: dict(x0=round(x0,1),y0=y0,x1=round(x1,1),y1=y1,**k)
ramps=[
 r(544-RUN1,GY,544,608,kind='terrain',note='hill up'),
 r(672+RUN1,GY,672,608,kind='terrain',note='hill down'),
 r(832+RUN1,672,832,GY,kind='terrain',note='dip down'),
 r(1088-RUN1,672,1088,GY,kind='terrain',note='dip up'),
 r(1280,GY,1280+RUN3,544,kind='stair',note='flight A: up and right to landing 1'),
 r(1744,544,1744-RUN3,448,kind='stair',note='flight B: up and left to landing 2'),
 r(1360,448,1360+RUN2,384,kind='stair',note='flight C: up and right to the scaffold top'),
]
objects=[
 {"type":"house","x":32,"y":GY,"w":224,"h":160},
 *scaffold_decor(),
 {"type":"oak","x":2010,"y":GY,"trunkW":80,"canopyY":300,"canopyW":420,"canopyH":260},
 {"type":"playhouse","x":1860,"y":GY},
 {"type":"lumberPile","x":340,"y":GY,"material":"beam","count":4,"w":96},
 {"type":"item","kind":"lights","x":200,"y":GY},
 {"type":"saw","x":1130,"y":GY},
 {"type":"toolbox","x":1220,"y":GY},
]
for i in range(3):
    objects.append({"type":"socket","id":f"l2-beam-{i+1}","x":1760+64*i,"y":384,"w":64,"accepts":"beam",
      "addition":f"l2-platform-{i+1}","cost":{"nails":2},"ghost":{"type":"deck","y":384,"h":10},"requires":[f"l2-beam-{i}"] if i else [],"required":True})
objects.append({"type":"socket","id":"l2-lights","x":1568,"y":384,"w":96,"accepts":"lights","addition":"l2-string-lights","requires":[],"required":False,
  "ghost":{"type":"lights","y":330},"note":"by the stair tree at the scaffold top: a cup hook on the tree, strung down to the house gutter (M9); open from the start (Mike: no obvious place before)"})
objects.append({"type":"socket","id":"l2-sign","x":1780,"y":GY,"w":48,"accepts":"plank","addition":"l2-keep-out-sign","cost":{"nails":1},"required":False})
objects.append({"type":"raccoonSpawn","x":1500,"y":GY,"patrol":[1150,1750]})
objects.append({"type":"neighborFence","x":2180,"y":GY})
objects.append({"type":"pickup","kind":"hat","x":280,"y":GY})
objects.append({"type":"pickup","kind":"gloves","x":1255,"y":GY})
objects.append({"type":"pickup","kind":"token","x":608,"y":608})
objects.append({"type":"pickup","kind":"token","x":1392,"y":448})
objects.append({"type":"pickup","kind":"token","x":1000,"y":672})
lvl={"id":"level-02","name":"Ground Work","theme":"dusk","clock":{"start":0.64,"rate":0.5,"cloud":0},
 "tileSize":T,"width":W,"height":H,"spawn":{"x":300,"y":GY},
 "tileTypes":{".":"empty","#":"solid","=":"oneway","H":"ladder","^":"hazard","s":"shelter"},
 "ramps":ramps,"layers":[{"name":"geometry","rows":[''.join(x) for x in g]}],
 "objects":objects,"objectives":{"main":"l2-main","extras":["l2-lights","l2-sign"]},"beat":"l2.beat.nextTree",
 "notes":"Greybox. House on the left, a hill and a dip in the yard, then a scaffold with three 15° switchback flights (beams are too heavy for the ladder). Three beam sockets extend the platform toward the oak, one after another. Extras: string lights from the house, a sign from a plank cut at the saw. M9: the stair tree (a tulip poplar) stands in the scaffold; landings ledger into it or stand on posts, the platforms kick onto landing 1 and ledger into the oak, and the lights hang from a cup hook on the tree to the house gutter."}
open('data/levels/level-02.json','w').write(json.dumps(lvl,indent=2)+'\n')
for i in range(3):
    a={"id":f"l2-platform-{i+1}","level":2,"load":4,"name":f"platform {i+1}","capacity":[30,20,10][i],"requires":[f"l2-platform-{i}"] if i else [],
       "tiles":[{"layer":"geometry","x":55+2*i,"y":12,"w":2,"h":1,"type":"oneway"}],"spawns":PLATFORM_SUPPORTS[f"l2-platform-{i+1}"],
       "art":{"sprite":"platform_a","x":1760+64*i,"y":384}}
    open(f'data/additions/l2-platform-{i+1}.json','w').write(json.dumps(a,indent=2)+'\n')
open('data/additions/l2-string-lights.json','w').write(json.dumps({"id":"l2-string-lights","level":2,"load":1,"requires":[],"tiles":[],"spawns":[LIGHTS],"art":{"sprite":"string_lights"}},indent=2)+'\n')
open('data/additions/l2-keep-out-sign.json','w').write(json.dumps({"id":"l2-keep-out-sign","level":2,"load":1,"requires":[],"tiles":[],"spawns":[{"type":"sign","x":1804,"y":GY,"text":"KEEP OUT RACCOONS"}],"art":{"sprite":"sign_keep_out"}},indent=2)+'\n')
print('\n'.join(''.join(x) for x in g))
