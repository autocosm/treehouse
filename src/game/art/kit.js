// The art kit: everything a level draws, ready as canvases. Items, creatures, buildings and Luke come
// from the drawn sheets (sprites.js); ground, decks, stairs, trees and lumber are painted once at
// load from the textures and the theme's art palette. Browser only (baking makes canvases); without
// a kit the game draws its greybox. Milestone: M7, art pass 2.

import { FLAG } from '../engine.js';
import { bakeGroundTex, bakeTileArt, bakeWedge, createTilePainter } from './bake-ground.js';
import * as P from './bake-props.js';
import { bakeOak, bakePoplar, bakeLimb, bakeBushes, boardImg, hookImg } from './bake-trees.js';
import { bakeStats, baked } from './pixelbuffer.js';
import { tinted, litWindows } from './sprites.js';
import { stormItems, panelPileImg } from './bake-storm.js';
import { fullhouseItems } from './bake-fullhouse.js';

const DEFAULT_ART = { leaf: '#4a7a30', trunk: '#5a3e28', grass: '#6a9a3a', dirt: '#5a4028', rim: '#fff0c0', fg: '#142014', lit: '#f2e8b8', wall: '#c8c0b0', roof: '#5a4a4a', trim: '#ffffff' };
/** Lumber as carried: a 4x4 beam and a 2x6 plank, in px. */
export const BEAM = [76, 12], PLANK_SIZE = [44, 9];

/**
 * @param {{def: object, ramps: object[], tileSize?: number}} level loaded level (levels.js)
 * @param {{art?: object}} themeDef data/themes/<id>.json
 * @param {Awaited<ReturnType<typeof import('./sprites.js').loadArt>>} art the loaded sheets
 */
export function createArtKit(level, themeDef, art) {
  const A = { ...DEFAULT_ART, ...(themeDef?.art ?? {}) }, T = level.def.tileSize ?? 32, decor = level.def.objects ?? [];
  const tex = bakeGroundTex(A), tiles = bakeTileArt(T), sprites = art.props;
  const light = (name) => baked(`tint:${name}:${A.wall}`, () => tinted(sprites[name], A.wall === DEFAULT_ART.wall ? '#ffffff' : A.wall, 0.55)); // big buildings take the theme's light
  const [red, green] = [1, 3].map((i) => parseInt(A.leaf.slice(i, i + 2), 16)); // acorn twigs turn with the leaves
  const icons = red > green ? { ...art.icons, acorns: baked('acorns:turned', () => tinted(art.icons.acorns, '#ff9a58', 0.75)) } : art.icons;
  const kit = {
    A, tex, tiles, sprites, words: art.words, icons, hands: art.hands, outlet: P.outletImg(),
    items: { beam: P.beamImg(...BEAM), plank: P.beamImg(...PLANK_SIZE), ...sprites, chair: sprites.lawnchair, ...(level.def.weather ? stormItems() : {}), ...(level.def.frame ? fullhouseItems() : {}) }, // M17: the storm's loads; M18: Level 9's
    luke: art.luke, raccoon: art.raccoon, coyote: art.coyote, squirrel: art.squirrel, crow: art.crow, hawk: art.hawk, neighbor: art.neighbor, show: art.luke_show, family: art.family, inspector: art.inspector, showHands: art.showHands,
    paint: createTilePainter(tex, tiles, level.ramps ?? [], T, decor.filter((d) => d.type === 'limb')),
    bushes: bakeBushes(A),
    house: light('house'), playhouse: light('playhouse'), shed: light('shed'), fence: light('fence'),
    windows: { house: baked('lit:house', () => litWindows(sprites.house)), playhouse: baked('lit:playhouse', () => litWindows(sprites.playhouse, [[53, 24, 24, 24], [26, 62, 32, 34], [80, 66, 22, 20]])) },
    oak: (d) => bakeOak(d, A),
    sycamore: (d) => bakeOak(d, { ...A, trunk: '#b8b2a2' }), // M16: the back lot's tree, pale bark and the season's leaves
    wedge: (r) => bakeWedge(r, tex),
    stair: (r) => P.stairImg(r, Math.max(r.y0, r.y1), P.stairPostXs(r).map((x) => floorBelow(level, x, yOn(r, x)))),
    poplar: (d) => bakePoplar(d, A),
    limb: (d) => bakeLimb(d, A),
    board: (len, th, k) => boardImg(len, th, k),
    timber: (w, h, k) => P.timberImg(w, h, k),
    hook: hookImg(),
    pile: (p) => (p.kind === 'panel' ? panelPileImg(p.w, p.count) : P.pileImg(p.w - 8, p.count, p.kind)),
    bridgePlank: (w, k) => P.bridgePlankImg(w, k),
    stats: bakeStats,
  };
  for (const d of decor) { if (d.type === 'oak') kit.oak(d); else if (d.type === 'sycamore') kit.sycamore(d); else if (d.type === 'poplar') kit.poplar(d); else if (d.type === 'limb') kit.limb(d); }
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
