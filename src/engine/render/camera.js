// Camera: follows a target with a deadzone and look-ahead, clamps to level bounds, shake (trauma),
// and an external sway offset (the game feeds precarity sway).
// Milestone: M2. See docs/MILESTONES.md.

/**
 * TODO(M2): implement.
 * @param {{w: number, h: number}} view
 * @param {{x:number, y:number, w:number, h:number}} bounds
 * @returns {{x:number, y:number, follow(target: {x:number, y:number, facing?: number}, dt: number): void, shake(amount: number): void, sway: {x:number, y:number}, worldToScreen(x:number, y:number, parallax?: number): [number, number]}}
 */
export function createCamera(view, bounds) {
  void [view, bounds];
  throw new Error('createCamera: not implemented (M2)');
}
