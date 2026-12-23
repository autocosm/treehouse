// Ground and tile art: a tiling soil texture and grass lip (seamless in world space), terrain wedges
// under hill and dip slopes, deck planks for one-way tiles, ladder rungs and nail-board hazards.
// paintTile() is the hook the engine tile renderer calls per tile. Port of the sandbox bakeGround.
// Milestone: M7.

import { ramp, mix, pack, dith, vnoise, fbm, h2, bayer, MATERIALS } from './palette.js';
import { createPixelBuffer, baked } from './pixelbuffer.js';
import { woodFill, nail, bolt, endGrain, PLANK, FRAME, EDGE } from './bake-props.js';
import { blit, blitPart } from '../engine.js';

const WOOD = MATERIALS.wood;
const P = 256;   // texture period in px
const LIP = 8;   // grass tufts above the surface; the sod band below is another 8

/**
 * Soil and grass textures for a theme palette. Both tile every 256 px in x (soil in y too).
 * @param {{grass: string, dirt: string}} A
 * @returns {{soil: object, lip: object, soilImg: HTMLCanvasElement, lipImg: HTMLCanvasElement}}
 */
export function bakeGroundTex(A) {
  return baked(`ground:${A.grass}:${A.dirt}`, () => {
    const G = ramp(A.grass, 5, 0.08), D = ramp(A.dirt, 5, 0.06);
    const soil = createPixelBuffer(P, P);
    soil.fill(0, 0, P, P, (x, y) => dith([D[3], D[2], D[1], D[1], D[0]], 0.42 + (fbm(x / 32, y / 16, 8, 3, 8) - 0.5) * 0.9, x * 2, y * 2));
    for (let i = 0; i < 26; i++) { // pebbles
      const px = (h2(i, 7, 4) * P) | 0, py = (h2(i, 8, 4) * P) | 0;
      soil.disc(px, py, 1.5 + h2(i, 9, 4) * 1.5, (x, y, dx, dy) => (dy < -0.2 ? D[4] : D[3]));
    }
    const lip = createPixelBuffer(P, LIP * 2), put = (i, y, c) => lip.put(i, Math.round(y * 2), c);
    for (let i = 0; i < P * 2; i++) { // one blade per buffer column over a mown sod band
      const x = i / 2, bh = Math.floor(((vnoise(x / 7, 0, 21, P / 7) * 6) + h2(i, 3, 2) * 2 + (h2(i, 1, 2) < 0.1 ? 3 : 0)) * 2) / 2;
      const lit = h2(i, 5, 2);
      for (let k = 0.5; k <= bh; k += 0.5) put(i, LIP - k, k >= bh - 0.5 ? G[4] : lit > 0.6 ? G[3] : lit < 0.2 ? G[1] : G[2]);
      for (let dy = 0; dy < LIP; dy += 0.5) {
        const root = 5 + vnoise(x / 3, 1, 8, P / 3) * 3;
        put(i, LIP + dy, dy < root ? dith([G[3], G[2], G[1], G[0]], dy / root + (vnoise(x * 0.5, dy * 0.6, 4, P * 0.5) - 0.5) * 0.7, i, dy * 2) : bayer(i, dy * 2) < 0.4 ? G[0] : D[1]);
      }
    }
    for (let x = 3; x < P; x += 1) if (h2(x, 9, 4) < 0.02) { lip.set(x, LIP - 4, '#f2e070'); put(x * 2, LIP - 3, '#fff6b0'); put(x * 2, LIP - 2.5, G[1]); put(x * 2, LIP - 2, G[1]); } // dandelions
    return { key: `${A.grass}:${A.dirt}`, soil, lip, soilImg: soil.canvas(), lipImg: lip.canvas() };
  });
}

/**
 * A terrain slope wedge (ramp kind "terrain"): soil from the slope line down to its low end,
 * with the grass lip following the slope.
 * @param {{x0:number, y0:number, x1:number, y1:number}} r
 * @returns {{img: HTMLCanvasElement, x: number, y: number}}
 */
export function bakeWedge(r, tex) {
  return baked(`wedge:${r.x0}:${r.y0}:${r.x1}:${r.y1}:${tex.key}`, () => {
    const xa = Math.min(r.x0, r.x1), xb = Math.max(r.x0, r.x1), top = Math.min(r.y0, r.y1) - LIP, base = Math.max(r.y0, r.y1);
    const w = Math.ceil(xb - xa), h = Math.ceil(base - top) + LIP + 1, pb = createPixelBuffer(w, h);
    const yAt = (wx) => r.y0 + ((r.y1 - r.y0) * (wx - r.x0)) / (r.x1 - r.x0 || 1);
    const q = pb.s, mod = (v) => ((v % P) + P) % P;
    for (let i = 0; i < w * q; i++) {
      const wx = Math.floor(xa) + i / q, sy = Math.round(yAt(wx) * q) / q;
      for (let wy = sy - LIP, end = Math.max(base, sy + LIP - 1 / q); wy <= end; wy += 1 / q) { // the sod runs a little below the foot
        const dy = wy - sy, c = dy < LIP ? tex.lip.get(mod(wx), dy + LIP) : tex.soil.get(mod(wx), mod(wy));
        if (c >>> 24) pb.put(i, Math.round((wy - top) * q), c);
      }
    }
    return { img: pb.canvas(), x: Math.floor(xa), y: Math.floor(top) };
  });
}

const DECK_W = 416; // px: the deck strip's period, 13 tiles and 32 joists
const JOIST_END = [WOOD, WOOD.map((c) => mix(c, '#7a4a2a', 0.25))].map((r) => r.map((c) => mix(c, '#5a3420', 0.18))); // in the flooring's shade
const JOIST = 13;   // px between joists: 16 inches at Luke's scale
export const DECK = { floor: 4, joist: 6, beam: 7 }; // px deep, from the walk line down (17 in all)

/**
 * A deck seen from the side, as real framing (Luke, 2026-12-23): flooring, a row of joist ends, then
 * a beam running lengthwise. Tiles every DECK_W px. `floor: false` is the joists-only stage of a
 * build; `beam: false` is a deck whose joists sit on something else (braced limbs).
 * @param {{floor?: boolean, beam?: boolean}} [o] @returns {HTMLCanvasElement}
 */
export function deckStrip({ floor = true, beam = true } = {}) {
  return baked(`deck:${floor}:${beam}`, () => {
    const { floor: F, joist: J, beam: B } = DECK, pb = createPixelBuffer(DECK_W, F + J + B);
    pb.rect(0, F, DECK_W, J, floor ? '#3f2618' : pack('#3f2618', 150)); // the dark under the boards
    if (beam) {
      woodFill(pb, -4, F + J, DECK_W + 8, B, FRAME, 2);
      for (let x = 16; x < DECK_W; x += 104) { pb.rect(x + 20, F + J, 0.5, B, EDGE); bolt(pb, x + 17, F + J + B / 2); bolt(pb, x + 24, F + J + B / 2); } // beam splices
    }
    for (let k = 0; k * JOIST < DECK_W; k++) endGrain(pb, k * JOIST + 3, F - (floor ? 0.5 : 0), 6, J + 0.5, k % 3 === 2 ? JOIST_END[1] : JOIST_END[0]);
    if (floor) for (let x = 0; x < DECK_W; x += 52) { // floorboards, nailed over the joists
      woodFill(pb, x, 0, 52, F, PLANK, x / 52, 0, false, { shift: x });
      for (let k = Math.ceil(x / JOIST); k * JOIST < x + 52; k++) nail(pb, k * JOIST + 5.5, 1);
    }
    return pb.canvas();
  });
}

/** 32 px tile art: decks in their three states, ladders, hazards and windbreaks. */
export function bakeTileArt(T = 32) {
  const strips = { deck: deckStrip(), frame: deckStrip({ floor: false }), onLimb: deckStrip({ beam: false }) };
  return { ...strips, ...baked(`tiles:${T}`, () => {
    const G = MATERIALS.woodGrey, ladder = createPixelBuffer(T, T), hazard = createPixelBuffer(T, T), shelter = createPixelBuffer(T, T);
    for (const y of [5, 21]) { woodFill(ladder, 6, y, T - 12, 5, PLANK, y); }
    for (const [x, k] of [[3, 1], [T - 9, 2]]) woodFill(ladder, x, -4, 6, T + 8, WOOD, k, 0, true);
    for (const y of [5, 21]) { nail(ladder, 5.5, y + 2); nail(ladder, T - 6.5, y + 2); }
    woodFill(hazard, 0, T - 9, T, 9, G, 3);
    for (let x = 3; x < T; x += 7) { hazard.poly([[x, T - 9], [x + 1, T - 20], [x + 2, T - 9]], (px) => MATERIALS.steel[px < x + 1 ? 4 : 1]); hazard.rect(x, T - 11, 2, 2, MATERIALS.rust[1]); }
    for (let x = 0; x < T; x += 8) woodFill(shelter, x, -4, 8, T + 8, G.map((c) => mix(c, '#2a3030', 0.3)), x + 3, 0, true); // weathered boards with a rail (wind shelter, walk-through)
    woodFill(shelter, -4, 12, T + 8, 6, G.map((c) => mix(c, '#1a1a1a', 0.4)), 5);
    for (let x = 4; x < T; x += 8) nail(shelter, x, 14.5);
    return { ladder: ladder.canvas(), hazard: hazard.canvas(), shelter: shelter.canvas() };
  }) };
}

/** Draw n deck tiles from tile column tx at (x, y) in game px, with a sawn end where the deck stops. */
export function drawDeck(g, strip, tx, x, y, n = 1, T = 32, ends = [false, false]) {
  const h = DECK.floor + DECK.joist + DECK.beam;
  for (let i = 0; i < n; i++) blitPart(g, strip, ((((tx + i) * T) % DECK_W) + DECK_W) % DECK_W, 0, T, h, x + i * T, y);
  g.fillStyle = EDGE;
  if (ends[0]) g.fillRect(x, y, 1, h);
  if (ends[1]) g.fillRect(x + n * T - 1, y, 1, h);
}

/**
 * Build the paint hook for the engine tile renderer. Where a terrain wedge covers a tile's top
 * the wedge carries the grass lip, so no green seam shows under hills.
 * @param {ReturnType<typeof bakeGroundTex>} tex @param {ReturnType<typeof bakeTileArt>} art
 * @param {{x0:number,y0:number,x1:number,y1:number,kind:string}[]} [ramps] @param {number} [T]
 * @param {{x0:number,y0:number,x1:number,y1:number,state?:string}[]} [limbs] a deck just above a limb rests its joists on it
 */
export function createTilePainter(tex, art, ramps = [], T = 32, limbs = []) {
  const live = limbs.filter((l) => l.state === 'active');
  const onLimb = (wx, wy) => live.some((l) => { const u = (wx - l.x0) / (l.x1 - l.x0), y = l.y0 + (l.y1 - l.y0) * u; return u >= 0 && u <= 1 && y > wy && y < wy + 24; });
  const solidish = (t) => t === 'solid';
  const covered = new Map(); // tile -> the wedge's x range
  for (const r of ramps) {
    if (r.kind !== 'terrain') continue;
    const base = Math.max(r.y0, r.y1), ty = Math.round(base / T);
    for (let tx = Math.floor(Math.min(r.x0, r.x1) / T); tx < Math.ceil(Math.max(r.x0, r.x1) / T); tx++) covered.set(`${tx},${ty}`, [Math.min(r.x0, r.x1), Math.max(r.x0, r.x1)]);
  }
  return function paintTile(g, x, y, T, type, tx, ty, map) {
    if (type === 'solid') {
      const wx = tx * T, wy = ty * T, u = ((wx % P) + P) % P, v = ((wy % P) + P) % P;
      blitPart(g, tex.soilImg, u, v, T, T, x, y);
      let depth = 0;
      for (let k = 1; k <= 4 && solidish(map.typeAt(tx, ty - k)); k++) depth++;
      if (depth >= 4) { g.fillStyle = 'rgba(10,6,16,0.28)'; g.fillRect(x, y, T, T); } // walls and deep ground
      if (depth > 0 || ty === 0) return true;
      const c = covered.get(`${tx},${ty}`), grass = (a, b) => { if (b > a) blitPart(g, tex.lipImg, u + a, 0, b - a, LIP * 2, x + a, y - LIP); };
      if (c) { grass(0, Math.min(T, Math.ceil(c[0] - wx))); grass(Math.max(0, Math.floor(c[1] - wx)), T); } else grass(0, T); // only past the wedge's ends
      return true;
    }
    if (type === 'oneway' || type === 'frame') {
      const deck = (dx) => { const q = map.typeAt(tx + dx, ty); return q === 'oneway' || q === 'frame' || q === 'solid'; };
      const strip = type === 'frame' ? art.frame : onLimb(tx * T + T / 2, ty * T) ? art.onLimb : art.deck;
      drawDeck(g, strip, tx, x, y, 1, T, [!deck(-1), !deck(1)]);
      return true;
    }
    if (art[type]) { blit(g, art[type], x, y); return true; } // ladder, hazard, shelter
    return false;
  };
}
