// AABB vs tiles (resolve X then Y), AABB vs AABB, one-way logic, ladder and hazard contacts.
// Bodies never move more than half a tile per step (physics.js caps velocity), so resolving against
// the tiles the moved box overlaps is enough; no sweep needed. Milestone: M2.

import { FLAG } from './tilemap.js';

const EPS = 1e-4;

/**
 * Move a body by its velocity for one step and resolve against the tilemap.
 * One-way tiles block only when falling onto them from above and not dropping through; while
 * `climbing` they are ignored. Ladder tops (a ladder tile with no ladder above) act as one-way.
 * @param {{x:number,y:number,w:number,h:number,vx:number,vy:number,dropThrough?:boolean,climbing?:boolean}} body
 * @param {ReturnType<import('./tilemap.js').createTilemap>} map
 * @param {number} dt
 * @returns {{onGround: boolean, groundFlags: number, hitWall: -1|0|1, hitCeiling: boolean, ladder: number, hazard: boolean}}
 */
export function moveAndCollide(body, map, dt) {
  const T = map.tileSize;
  const c = { onGround: false, groundFlags: 0, hitWall: 0, hitCeiling: false, ladder: -1, hazard: false };

  // ---- X
  body.x += body.vx * dt;
  {
    const [tx0, ty0, tx1, ty1] = map.tileRange(body.x, body.y, body.w, body.h);
    let wallTx = null; // nearest solid column in the direction of travel
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      if (!(map.flagsAt(tx, ty) & FLAG.SOLID)) continue;
      if (body.vx > 0 && (wallTx === null || tx < wallTx)) wallTx = tx;
      else if (body.vx < 0 && (wallTx === null || tx > wallTx)) wallTx = tx;
    }
    if (wallTx !== null) {
      if (body.vx > 0) { body.x = wallTx * T - body.w - EPS; c.hitWall = 1; }
      else { body.x = (wallTx + 1) * T + EPS; c.hitWall = -1; }
      body.vx = 0;
    }
  }

  // ---- Y
  const prevBottom = body.y + body.h;
  body.y += body.vy * dt;
  {
    const [tx0, ty0, tx1, ty1] = map.tileRange(body.x, body.y, body.w, body.h);
    let floorTy = null, ceilTy = null, floorFlags = 0; // nearest floor below / ceiling above
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const f = map.flagsAt(tx, ty);
      const top = ty * T;
      const land = (f & FLAG.SOLID && body.vy > 0) ||
        (!(f & FLAG.SOLID) && body.vy >= 0 && !body.dropThrough && !body.climbing && prevBottom <= top + EPS && isPlatformTop(map, tx, ty, f));
      if (land && (floorTy === null || ty < floorTy)) { floorTy = ty; floorFlags = f; }
      if (f & FLAG.SOLID && body.vy < 0 && (ceilTy === null || ty > ceilTy)) ceilTy = ty;
    }
    if (floorTy !== null) { body.y = floorTy * T - body.h; c.onGround = true; c.groundFlags = floorFlags; body.vy = 0; }
    else if (ceilTy !== null) { body.y = (ceilTy + 1) * T + EPS; c.hitCeiling = true; body.vy = 0; }
  }

  // ---- contacts at the body's centre column
  const cx = body.x + body.w / 2;
  const ctx = Math.floor(cx / T);
  const [, ty0, , ty1] = map.tileRange(body.x, body.y, body.w, body.h);
  for (let ty = ty0; ty <= ty1; ty++) if (map.flagsAt(ctx, ty) & FLAG.LADDER) { c.ladder = ctx; break; }
  const [hx0, hy0, hx1, hy1] = map.tileRange(body.x + 2, body.y + 2, body.w - 4, body.h - 2);
  for (let ty = hy0; ty <= hy1 && !c.hazard; ty++) for (let tx = hx0; tx <= hx1; tx++) if (map.flagsAt(tx, ty) & FLAG.HAZARD) { c.hazard = true; break; }
  return c;
}

/** Can a falling body land on this non-solid tile? One-way tiles and ladder tops. */
function isPlatformTop(map, tx, ty, f) {
  if (f & FLAG.ONEWAY) return true;
  return !!(f & FLAG.LADDER) && !(map.flagsAt(tx, ty - 1) & FLAG.LADDER);
}

/** Is there standable ground directly under a box (feet within 1 px)? Used for coyote/ledge checks. */
export function groundBelow(body, map) {
  const T = map.tileSize, feet = body.y + body.h;
  const ty = Math.floor((feet + 1) / T);
  if (Math.abs(feet - ty * T) > 1) return 0;
  const [tx0, , tx1] = map.tileRange(body.x, body.y, body.w, body.h);
  for (let tx = tx0; tx <= tx1; tx++) {
    const f = map.flagsAt(tx, ty);
    if (f & FLAG.SOLID || (!body.dropThrough && isPlatformTop(map, tx, ty, f))) return f || FLAG.SOLID;
  }
  return 0;
}

/** @param {{x:number,y:number,w:number,h:number}} a @param {{x:number,y:number,w:number,h:number}} b */
export function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
