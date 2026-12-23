// Sprite atlas: frame rects, durations and pivots from an atlas JSON (format: docs/ASSETS.md, "Atlas JSON").
// A sheet can hold `density` image pixels per game pixel, a frame can carry named anchor points
// (`"head": [x, y]` in game pixels from the pivot), and `rects` names still images on the sheet.
// Works without a DOM (the image may be null in tests). Milestone: M7.

/**
 * Wrap an image and its atlas JSON.
 * @param {CanvasImageSource|null} image
 * @param {{meta?: {frameSize?: number[], pivot?: number[], [k: string]: any}, animations?: Record<string, {loop?: boolean, frames: object[]}>}} json
 * @returns {{image: CanvasImageSource|null, meta: object, names: string[], pivot: [number, number], density: number, has(name: string): boolean,
 *   anim(name: string): {loop: boolean, frames: {x:number,y:number,w:number,h:number,ms:number}[]}, rect(name: string): {x:number,y:number,w:number,h:number}|null}}
 */
export function createAtlas(image, json) {
  const meta = { ...json?.rects, ...json?.meta };
  const size = meta.frameSize ?? [32, 32];
  const pivot = /** @type {[number, number]} */ (meta.pivot ?? [size[0] / 2, size[1] - 1]);
  const anims = {};
  for (const [name, a] of Object.entries(json?.animations ?? {})) {
    const frames = (a.frames ?? []).map((f) => ({ x: f.x | 0, y: f.y | 0, w: f.w ?? size[0], h: f.h ?? size[1], ms: Math.max(1, f.ms ?? 100), event: f.event ?? null, ...points(f) }));
    if (frames.length) anims[name] = { loop: a.loop !== false, frames };
  }
  const names = Object.keys(anims);
  const missing = { loop: true, frames: [{ x: 0, y: 0, w: size[0], h: size[1], ms: 1000, event: null }] };
  return {
    image, meta, names, pivot, density: meta.density ?? 1,
    has: (name) => name in anims,
    /** Unknown names fall back to the first animation, so a missing clip never throws. */
    anim: (name) => anims[name] ?? anims[names[0]] ?? missing,
    /** A named rect in meta (for example `portrait`). */
    rect: (name) => meta[name] && typeof meta[name] === 'object' && 'w' in meta[name] ? meta[name] : null,
  };
}

/** The anchor points of a frame (every key holding a pair of numbers) and its patches (six numbers, see render/sprite.js drawPatch). */
const points = (f) => Object.fromEntries(Object.entries(f).filter(([, v]) => Array.isArray(v) && (v.length === 2 || v.length === 6)));
