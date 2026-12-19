// Typed-array pixel buffer for baking procedural art once at load (no getImageData during play);
// ported from the sandbox PB class.
// Milestone: M7. See docs/MILESTONES.md.

/**
 * TODO(M7): implement.
 * @param {number} w
 * @param {number} h
 * @returns {{set(x:number, y:number, c:string|number): void, rect(x:number,y:number,w:number,h:number,c:string): void, canvas(): HTMLCanvasElement}}
 */
export function createPixelBuffer(w, h) {
  void [w, h];
  throw new Error('createPixelBuffer: not implemented (M7)');
}
