// When a node fails: break its rectangles into debris pieces that fall and spin (simple bodies, no
// rigid-body solver) and settle on the ground, then fade. The game removes the node's tiles and
// reopens its socket. Milestone: M4.

/**
 * @param {{x:number,y:number,w:number,h:number}[]} rects pixel rects of the failed piece
 * @param {{range: (a: number, b: number) => number}} rng seeded
 * @param {number} [pieceW] px per debris piece
 */
export function collapseNode(rects, rng, pieceW = 24) {
  const debris = [];
  for (const r of rects) {
    for (let x = r.x; x < r.x + r.w; x += pieceW) {
      debris.push({ x, y: r.y, w: Math.min(pieceW, r.x + r.w - x), h: Math.max(6, Math.min(r.h, 10)),
        vx: rng.range(-90, 90), vy: rng.range(-220, -60), a: 0, va: rng.range(-8, 8), life: 3 });
    }
  }
  return { debris };
}

/**
 * Step debris: gravity, spin, land on `floorAt(x)` (y of the ground under x), fade out.
 * @param {object[]} debris mutated in place; dead pieces removed
 * @param {number} gravity @param {number} dt @param {(x: number, y: number) => number} floorAt
 */
export function stepDebris(debris, gravity, dt, floorAt) {
  for (const d of debris) {
    d.vy += gravity * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.va * dt;
    const fy = floorAt(d.x + d.w / 2, d.y);
    if (d.y + d.h >= fy) { d.y = fy - d.h; d.vy *= -0.25; d.vx *= 0.6; d.va *= 0.5; }
    d.life -= dt;
  }
  for (let i = debris.length - 1; i >= 0; i--) if (debris[i].life <= 0) debris.splice(i, 1);
}
