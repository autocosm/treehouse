// Draw a frame from an atlas at a pivot, with horizontal flip and whole-pixel snapping.
// Milestone: M7.

/**
 * Draw `frame` so the atlas pivot lands on (x, y) in screen pixels.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{image: CanvasImageSource|null, pivot: [number, number]}} atlas
 * @param {{x:number,y:number,w:number,h:number}} frame
 * @param {number} x screen x of the pivot
 * @param {number} y screen y of the pivot
 * @param {boolean} [flip] mirror horizontally around the pivot
 */
export function drawFrame(ctx, atlas, frame, x, y, flip = false) {
  if (!atlas?.image || !frame) return;
  const [px, py] = atlas.pivot;
  const sx = Math.round(x), sy = Math.round(y) - py;
  if (!flip) { ctx.drawImage(atlas.image, frame.x, frame.y, frame.w, frame.h, sx - px, sy, frame.w, frame.h); return; }
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(-1, 1);
  ctx.drawImage(atlas.image, frame.x, frame.y, frame.w, frame.h, -px, 0, frame.w, frame.h);
  ctx.restore();
}

/**
 * Draw a whole image (a baked canvas) at a rounded position, optionally mirrored in place.
 * @param {CanvasRenderingContext2D} ctx @param {CanvasImageSource & {width: number}} img
 * @param {number} x @param {number} y @param {boolean} [flip]
 */
export function blit(ctx, img, x, y, flip = false) {
  if (!img) return;
  const sx = Math.round(x), sy = Math.round(y);
  if (!flip) { ctx.drawImage(img, sx, sy); return; }
  ctx.save(); ctx.translate(sx + img.width, sy); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0); ctx.restore();
}
