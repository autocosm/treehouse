// Ground and tile art: a tiling soil texture and grass lip (seamless in world space), terrain wedges
// under hill and dip slopes, deck planks for one-way tiles, ladder rungs and nail-board hazards.
// paintTile() is the hook the engine tile renderer calls per tile. Port of the sandbox bakeGround.
// Milestone: M7.

import { ramp, mix, pack, dith, vnoise, fbm, h2, bayer, MATERIALS } from './palette.js';
import { createPixelBuffer, baked } from './pixelbuffer.js';
import { woodFill, nail } from './bake-props.js';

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
    soil.fill(0, 0, P, P, (x, y) => dith([D[2], D[1], D[1], D[0]], 0.35 + (fbm(x / 32, y / 16, 8, 2, 8) - 0.5) * 0.9, x, y));
    for (let i = 0; i < 26; i++) { // pebbles
      const px = (h2(i, 7, 4) * P) | 0, py = (h2(i, 8, 4) * P) | 0;
      soil.disc(px, py, 1.5 + h2(i, 9, 4) * 1.5, (x, y, dx, dy) => (dy < -0.2 ? D[4] : D[3]));
    }
    const lip = createPixelBuffer(P, LIP * 2);
    for (let x = 0; x < P; x++) {
      const bh = ((vnoise(x / 7, 0, 21, P / 7) * 6) + (h2(x, 1, 2) < 0.12 ? 3 : 0)) | 0;
      for (let k = 1; k <= bh; k++) lip.set(x, LIP - k, k === bh ? G[4] : k > bh - 2 ? G[3] : G[2]);
      for (let dy = 0; dy < LIP; dy++) lip.set(x, LIP + dy, dy < 6 ? dith([G[3], G[2], G[1]], dy / 6 + (vnoise(x * 0.3, dy, 4, P * 0.3) - 0.5) * 0.4, x, dy) : bayer(x, dy) < 0.5 ? G[0] : D[1]);
      if (h2(x, 9, 4) < 0.018) { lip.set(x, LIP - 2, '#f2e070'); lip.set(x, LIP - 1, G[1]); } // dandelions
    }
    return { soil, lip, soilImg: soil.canvas(), lipImg: lip.canvas() };
  });
}

/**
 * A terrain slope wedge (ramp kind "terrain"): soil from the slope line down to its low end,
 * with the grass lip following the slope.
 * @param {{x0:number, y0:number, x1:number, y1:number}} r
 * @returns {{img: HTMLCanvasElement, x: number, y: number}}
 */
export function bakeWedge(r, tex) {
  return baked(`wedge:${r.x0}:${r.y0}:${r.x1}:${r.y1}:${tex.soilImg.width}`, () => {
    const xa = Math.min(r.x0, r.x1), xb = Math.max(r.x0, r.x1), top = Math.min(r.y0, r.y1) - LIP, base = Math.max(r.y0, r.y1);
    const w = Math.ceil(xb - xa), h = Math.ceil(base - top) + 1, pb = createPixelBuffer(w, h);
    const yAt = (wx) => r.y0 + ((r.y1 - r.y0) * (wx - r.x0)) / (r.x1 - r.x0 || 1);
    for (let i = 0; i < w; i++) {
      const wx = Math.floor(xa) + i, sy = Math.round(yAt(wx + 0.5));
      for (let wy = sy - LIP; wy <= base; wy++) {
        const dy = wy - sy, u = ((wx % P) + P) % P;
        const c = dy < LIP ? tex.lip.get(u, dy + LIP) : tex.soil.get(u, ((wy % P) + P) % P);
        if (c >>> 24) pb.set(i, wy - top, c);
      }
    }
    return { img: pb.canvas(), x: Math.floor(xa), y: Math.floor(top) };
  });
}

/** 32 px tile art for one-way decks, ladders and hazards (a few variants each). */
export function bakeTileArt(T = 32) {
  return baked(`tiles:${T}`, () => {
    const W = MATERIALS.wood, deck = [], ladder = [], hazard = [], shelter = [];
    for (let v = 0; v < 3; v++) {
      const pb = createPixelBuffer(T, 12);
      woodFill(pb, 0, 0, T, 9, W, 11 + v * 5);
      pb.rect(0, 0, 1, 9, W[0]); nail(pb, 3, 2); nail(pb, 3, 6); nail(pb, T - 5, 2);
      pb.rect(0, 9, T, 3, pack('#000000', 60));
      deck.push(pb.canvas());
    }
    {
      const pb = createPixelBuffer(T, T);
      woodFill(pb, 5, 0, 4, T, W, 1, 0, true); woodFill(pb, T - 9, 0, 4, T, W, 2, 0, true);
      for (const y of [6, 22]) { woodFill(pb, 7, y, T - 14, 3, W, y); pb.set(8, y + 1, MATERIALS.steel[2]); pb.set(T - 9, y + 1, MATERIALS.steel[2]); }
      ladder.push(pb.canvas());
    }
    {
      const pb = createPixelBuffer(T, T);
      woodFill(pb, 0, T - 7, T, 7, MATERIALS.woodGrey, 3);
      for (let x = 3; x < T; x += 7) { pb.rect(x, T - 15, 1, 8, MATERIALS.steel[3]); pb.set(x, T - 16, MATERIALS.steel[4]); pb.set(x + 1, T - 9, MATERIALS.rust[1]); }
      hazard.push(pb.canvas());
    }
    { // windbreak: weathered vertical boards with a rail (wind shelter, walk-through)
      const pb = createPixelBuffer(T, T);
      for (let x = 0; x < T; x += 8) woodFill(pb, x, 0, 7, T, MATERIALS.woodGrey.map((c) => mix(c, '#2a3030', 0.35)), x + 3, 0, true);
      woodFill(pb, 0, 13, T, 4, MATERIALS.woodGrey.map((c) => mix(c, '#1a1a1a', 0.45)), 5);
      shelter.push(pb.canvas());
    }
    return { deck, ladder, hazard, shelter };
  });
}

/**
 * Build the paint hook for the engine tile renderer. Tiles whose top a terrain wedge covers get no
 * grass lip (the wedge carries it), so no green seam shows under hills.
 * @param {ReturnType<typeof bakeGroundTex>} tex @param {ReturnType<typeof bakeTileArt>} art
 * @param {{x0:number,y0:number,x1:number,y1:number,kind:string}[]} [ramps] @param {number} [T]
 */
export function createTilePainter(tex, art, ramps = [], T = 32) {
  const solidish = (t) => t === 'solid';
  const covered = new Set();
  for (const r of ramps) {
    if (r.kind !== 'terrain') continue;
    const base = Math.max(r.y0, r.y1), ty = Math.round(base / T);
    for (let tx = Math.floor(Math.min(r.x0, r.x1) / T); tx < Math.ceil(Math.max(r.x0, r.x1) / T); tx++) covered.add(`${tx},${ty}`);
  }
  return function paintTile(g, x, y, T, type, tx, ty, map) {
    if (type === 'solid') {
      const wx = tx * T, wy = ty * T, u = ((wx % P) + P) % P, v = ((wy % P) + P) % P;
      g.drawImage(tex.soilImg, u, v, T, T, x, y, T, T);
      let depth = 0;
      for (let k = 1; k <= 4 && solidish(map.typeAt(tx, ty - k)); k++) depth++;
      if (depth >= 4) { g.fillStyle = 'rgba(10,6,16,0.28)'; g.fillRect(x, y, T, T); } // walls and deep ground
      if (depth === 0 && ty > 0 && !covered.has(`${tx},${ty}`)) g.drawImage(tex.lipImg, u, 0, T, LIP * 2, x, y - LIP, T, LIP * 2);
      return true;
    }
    if (type === 'oneway') { g.drawImage(art.deck[(tx * 7 + ty) % art.deck.length], x, y); return true; }
    if (type === 'ladder') { g.drawImage(art.ladder[0], x, y); return true; }
    if (type === 'hazard') { g.drawImage(art.hazard[0], x, y); return true; }
    if (type === 'shelter') { g.drawImage(art.shelter[0], x, y); return true; }
    return false;
  };
}
