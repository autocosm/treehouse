// Sprite atlas: frame rects, durations and pivots from an atlas JSON (format: docs/ASSETS.md, "Atlas JSON").
// Milestone: M7. See docs/MILESTONES.md.

/**
 * TODO(M7): implement.
 * @param {CanvasImageSource} image
 * @param {object} json
 * @returns {{image: CanvasImageSource, anim(name: string): {loop: boolean, frames: {x:number,y:number,w:number,h:number,ms:number}[]}, rect(name: string): {x:number,y:number,w:number,h:number}, pivot: [number, number]}}
 */
export function createAtlas(image, json) {
  void [image, json];
  throw new Error('createAtlas: not implemented (M7)');
}
