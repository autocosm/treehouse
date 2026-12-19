// The art kit: bakes every sprite a level needs once at load (ground, tiles, oaks, the house, props,
// creatures, Luke's atlas) from the theme's art palette, and hands the draw code ready canvases.
// Browser only (baking makes canvases); without a kit the game draws its greybox. Milestone: M7.

import { createAtlas } from '../engine.js';
import { bakeGroundTex, bakeTileArt, bakeWedge, createTilePainter } from './bake-ground.js';
import { bakeOak, bakeHouse, bakeBushes } from './bake-env.js';
import * as P from './bake-props.js';
import { coonFrame, neighborImg, handImg } from './bake-creatures.js';
import { bakeStats } from './pixelbuffer.js';
import { bakePower } from './bake-power.js';
import { bakePoplar, bakeLimb, boardImg, hookImg } from './bake-trees.js';
import { FLAG } from '../engine.js';

const DEFAULT_ART = { leaf: '#4a7a30', trunk: '#5a3e28', grass: '#6a9a3a', dirt: '#5a4028', rim: '#fff0c0', fg: '#142014', lit: '#f2e8b8', wall: '#c8c0b0', roof: '#5a4a4a', trim: '#ffffff' };

/**
 * @param {{def: object, ramps: object[], tileSize?: number}} level loaded level (levels.js)
 * @param {{art?: object}} themeDef data/themes/<id>.json
 * @param {{image: CanvasImageSource|null, json: object}|null} [luke] sprite sheet + atlas JSON
 */
export function createArtKit(level, themeDef, luke = null) {
  const A = { ...DEFAULT_ART, ...(themeDef?.art ?? {}) };
  const tex = bakeGroundTex(A), tiles = bakeTileArt(level.def.tileSize ?? 32);
  const decor = (level.def.objects ?? []);
  for (const d of decor) { if (d.type === 'oak') bakeOak(d, A); else if (d.type === 'house') bakeHouse(d, A); else if (d.type === 'poplar') bakePoplar(d, A); else if (d.type === 'limb') bakeLimb(d, A); }
  const sprites = {
    playhouse: P.PLAYHOUSE(), sawhorse: P.SAWHORSE(), saw: P.SAW(), toolbox: P.TOOLBOX(), hat: P.HAT(), gloves: P.GLOVES(),
    token: P.TOKEN(), heart: P.HEART(), crate: P.CRATE(36, 26), board: P.BOARD(), outlet: P.OUTLET(), sign: P.SIGN(), hand: handImg(),
  };
  const power = bakePower(); // Level 4: shed, generator, power items, squirrel
  Object.assign(sprites, power.sprites);
  const items = { beam: P.beamImg(72, 8), plank: P.beamImg(40, 6), board: sprites.board, sign: sprites.sign, toolbox: sprites.toolbox, ...power.items }; // M12: the toolbox can be carried
  const kit = {
    A, tex, tiles, sprites, items,
    paint: createTilePainter(tex, tiles, level.ramps ?? [], level.def.tileSize ?? 32),
    bushes: bakeBushes(A),
    luke: luke?.image ? createAtlas(luke.image, luke.json) : null,
    oak: (d) => bakeOak(d, A),
    house: (d) => bakeHouse(d, A),
    wedge: (r) => bakeWedge(r, tex),
    stair: (r) => P.stairImg(r, Math.max(r.y0, r.y1), P.stairPostXs(r).map((x) => floorBelow(level, x, yOn(r, x)))),
    poplar: (d) => bakePoplar(d, A),
    limb: (d) => bakeLimb(d, A),
    board: (len, th, k) => boardImg(len, th, k),
    hook: hookImg(),
    pile: (p) => P.pileImg(p.w - 8, p.count, p.kind),
    fence: (len) => P.fenceImg(len),
    bridgePlank: (w, k) => P.bridgePlankImg(w, k),
    coon: (kind, f) => coonFrame(kind, f),
    neighbor: (mood) => neighborImg(mood),
    shed: power.shed,
    squirrel: power.squirrel,
    stats: bakeStats,
  };
  for (let f = 0; f < 4; f++) coonFrame('walk', f);
  coonFrame('busy', 0); coonFrame('busy', 1); coonFrame('idle', 0);
  for (const r of level.ramps ?? []) if (!r.walkable) (r.kind === 'terrain' ? kit.wedge(r) : kit.stair(r));
  return kit;
}

const yOn = (r, x) => r.y0 + ((r.y1 - r.y0) * (x - r.x0)) / (r.x1 - r.x0 || 1);

/** World y of the first thing a post can stand on below (x, y): another stair flight, a deck or the ground. */
function floorBelow(level, x, y) {
  let best = Infinity;
  for (const r of level.ramps ?? []) {
    if (r.kind !== 'stair' || r.walkable || x < Math.min(r.x0, r.x1) || x > Math.max(r.x0, r.x1)) continue;
    const ry = yOn(r, x);
    if (ry > y + 12) best = Math.min(best, ry);
  }
  const map = level.map, T = map?.tileSize ?? 32;
  if (map) for (let ty = Math.floor((y + 12) / T); ty < map.height; ty++) if (map.flagsAt(Math.floor(x / T), ty) & (FLAG.SOLID | FLAG.ONEWAY)) { best = Math.min(best, ty * T); break; }
  return Number.isFinite(best) ? Math.round(best) : Math.max(r0y(level), y);
}
const r0y = (level) => level.map?.pixelHeight ?? 0;
