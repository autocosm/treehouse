// HUD container: named slots anchored to screen corners; each slot has a draw fn and an alpha that eases
// in/out so panels appear only when relevant.
// Milestone: M6. See docs/MILESTONES.md.

/**
 * TODO(M6): implement.
 * @param {{w: number, h: number}} view
 * @returns {{slot(name: string, anchor: string, draw: Function): void, show(name: string, on: boolean): void, update(dt: number): void, draw(ctx: CanvasRenderingContext2D): void}}
 */
export function createHud(view) {
  void [view];
  throw new Error('createHud: not implemented (M6)');
}
