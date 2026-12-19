// Context prompts: a key glyph plus one verb near the player; each verb fades after N uses.
// Milestone: M3. See docs/MILESTONES.md.

/**
 * TODO(M3): implement.
 * @param {{fadeAfter: number, hideAfter: number}} opts
 * @returns {{show(action: string, verb: string, at: {x:number, y:number}): void, used(verb: string): void, draw(ctx: CanvasRenderingContext2D, camera: object, font: object): void}}
 */
export function createPrompts(opts) {
  void [opts];
  throw new Error('createPrompts: not implemented (M3)');
}
