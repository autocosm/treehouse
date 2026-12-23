// Draw frames and baked images in game pixels. An image can hold more than one image pixel per game
// pixel: `img.density` (default 1) says how many, imgW / imgH give its size in game pixels, and every
// draw here uses that size, so callers never see the difference. Milestone: M7, art pass 2 (density).

/** Width of an image in game pixels. @param {{width: number, density?: number}} img */
export const imgW = (img) => img.width / (img.density ?? 1);
/** Height of an image in game pixels. @param {{height: number, density?: number}} img */
export const imgH = (img) => img.height / (img.density ?? 1);

/**
 * Draw `frame` so the atlas pivot lands on (x, y) in screen pixels, snapped to whole image pixels.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{image: CanvasImageSource|null, pivot: [number, number], density?: number}} atlas
 * @param {{x:number,y:number,w:number,h:number}} frame
 * @param {number} x screen x of the pivot
 * @param {number} y screen y of the pivot
 * @param {boolean} [flip] mirror horizontally around the pivot
 */
export function drawFrame(ctx, atlas, frame, x, y, flip = false) {
  if (!atlas?.image || !frame) return;
  const D = atlas.density ?? 1, px = atlas.pivot[0] / D, py = atlas.pivot[1] / D;
  const sx = Math.round(x * D) / D, sy = Math.round(y * D) / D - py, w = frame.w / D, h = frame.h / D;
  if (!flip) { ctx.drawImage(atlas.image, frame.x, frame.y, frame.w, frame.h, sx - px, sy, w, h); return; }
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(-1, 1);
  ctx.drawImage(atlas.image, frame.x, frame.y, frame.w, frame.h, -px, 0, w, h);
  ctx.restore();
}

let scratch = null;
/** drawFrame with a colour laid over the sprite's own shape (a hit or alert flash). @param {string} colour @param {number} alpha 0..1 */
export function drawFrameTinted(ctx, atlas, frame, x, y, flip, colour, alpha) {
  if (!atlas?.image || !frame) return;
  scratch ??= document.createElement('canvas');
  if (scratch.width < frame.w || scratch.height < frame.h) { scratch.width = Math.max(scratch.width, frame.w); scratch.height = Math.max(scratch.height, frame.h); }
  const g = scratch.getContext('2d');
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, scratch.width, scratch.height);
  g.drawImage(atlas.image, frame.x, frame.y, frame.w, frame.h, 0, 0, frame.w, frame.h);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = alpha; g.fillStyle = colour; g.fillRect(0, 0, frame.w, frame.h);
  drawFrame(ctx, { image: scratch, pivot: atlas.pivot, density: atlas.density }, { x: 0, y: 0, w: frame.w, h: frame.h }, x, y, flip);
}

/**
 * Draw a small patch that belongs over a frame (gloves on a hand): `patch` is [x, y, w, h, dx, dy] in image
 * pixels, its place on `image` and its offset from the pivot. (x, y) is the same pivot point drawFrame got.
 */
export function drawPatch(ctx, atlas, image, patch, x, y, flip = false) {
  if (!image || !patch) return;
  const D = atlas.density ?? 1, [sx, sy, w, h, dx, dy] = patch;
  ctx.save();
  ctx.translate(Math.round(x * D) / D, Math.round(y * D) / D);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(image, sx, sy, w, h, dx / D, dy / D, w / D, h / D);
  ctx.restore();
}

/**
 * Draw a whole image (a baked canvas) at a rounded position, optionally mirrored in place.
 * @param {CanvasRenderingContext2D} ctx @param {CanvasImageSource & {width: number, density?: number}} img
 * @param {number} x @param {number} y @param {boolean} [flip]
 */
export function blit(ctx, img, x, y, flip = false) {
  if (!img) return;
  const sx = Math.round(x), sy = Math.round(y), w = imgW(img), h = imgH(img);
  if (!flip) { ctx.drawImage(img, sx, sy, w, h); return; }
  ctx.save(); ctx.translate(sx + w, sy); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, w, h); ctx.restore();
}

/** Draw an image standing on (x, bottom): centred on x, its lowest row just above `bottom`. */
export function stand(ctx, img, x, bottom, flip = false) {
  if (img) blit(ctx, img, x - imgW(img) / 2, bottom - imgH(img), flip);
}

/**
 * Draw part of an image, both rectangles in game pixels, unrounded (for rotated or sliced art).
 * @param {CanvasRenderingContext2D} ctx @param {CanvasImageSource & {density?: number}} img
 */
export function blitPart(ctx, img, sx, sy, sw, sh, dx, dy, dw = sw, dh = sh) {
  const D = img.density ?? 1;
  ctx.drawImage(img, sx * D, sy * D, sw * D, sh * D, dx, dy, dw, dh);
}
