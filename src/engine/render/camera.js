// Camera: follows a target with a deadzone and look-ahead in the facing direction, clamps to level
// bounds, shake (trauma that decays), and an external sway offset the game can feed (precarity).
// M13: a vertical look bias (target.lookY) so tall levels show what is above or below.
// Camera state updates in the fixed step; render interpolates between steps. Milestone: M2.

/**
 * @param {{w: number, h: number}} view
 * @param {{x: number, y: number, w: number, h: number}} bounds level bounds in px
 */
export function createCamera(view, bounds) {
  const cam = {
    x: 0, y: 0, px: 0, py: 0, view, bounds,
    trauma: 0, shakeX: 0, shakeY: 0,
    sway: { x: 0, y: 0 },
    lookX: 0, lookY: 0,
    /** Jump straight to a target (level start, respawn). */
    snapTo(tx, ty) { cam.x = tx - view.w / 2; cam.y = ty - view.h / 2; clampToBounds(); cam.px = cam.x; cam.py = cam.y; },
    /**
     * @param {{x: number, y: number, facing?: number, lookY?: number}} target point to keep in frame (player centre);
     *   lookY biases the frame up (<0) or down (>0), eased by p.lookLerp
     * @param {{deadzoneX: number, deadzoneY: number, lookAhead: number, lerp: number, lookLerp?: number}} p
     * @param {number} dt
     * @param {() => number} [rand] seeded random for shake (keep simulation deterministic)
     */
    follow(target, p, dt, rand) {
      cam.px = cam.x; cam.py = cam.y;
      cam.lookX += ((target.facing ?? 0) * p.lookAhead - cam.lookX) * Math.min(1, p.lerp * 0.5 * dt);
      cam.lookY += ((target.lookY ?? 0) - cam.lookY) * Math.min(1, (p.lookLerp ?? p.lerp * 0.5) * dt);
      const cx = cam.x + view.w / 2 - cam.lookX, cy = cam.y + view.h / 2 - cam.lookY;
      let dx = 0, dy = 0;
      if (target.x > cx + p.deadzoneX) dx = target.x - (cx + p.deadzoneX);
      else if (target.x < cx - p.deadzoneX) dx = target.x - (cx - p.deadzoneX);
      if (target.y > cy + p.deadzoneY) dy = target.y - (cy + p.deadzoneY);
      else if (target.y < cy - p.deadzoneY) dy = target.y - (cy - p.deadzoneY);
      const k = Math.min(1, p.lerp * dt);
      cam.x += dx * k; cam.y += dy * k;
      clampToBounds();
      cam.trauma = Math.max(0, cam.trauma - dt * 1.5);
      const s = cam.trauma * cam.trauma * 6;
      cam.shakeX = rand ? (rand() * 2 - 1) * s : 0;
      cam.shakeY = rand ? (rand() * 2 - 1) * s : 0;
    },
    shake(amount) { cam.trauma = Math.min(1, cam.trauma + amount); },
    /** Interpolated, pixel-snapped draw offset for this frame. */
    viewAt(alpha) {
      return {
        x: Math.round(cam.px + (cam.x - cam.px) * alpha + cam.shakeX + cam.sway.x),
        y: Math.round(cam.py + (cam.y - cam.py) * alpha + cam.shakeY + cam.sway.y),
      };
    },
    worldToScreen(x, y, parallax = 1) { return [Math.round(x - cam.x * parallax), Math.round(y - cam.y * parallax)]; },
  };
  function clampToBounds() {
    cam.x = Math.max(bounds.x, Math.min(cam.x, bounds.x + bounds.w - view.w));
    cam.y = Math.max(bounds.y, Math.min(cam.y, bounds.y + bounds.h - view.h));
    if (bounds.w < view.w) cam.x = bounds.x + (bounds.w - view.w) / 2;
    if (bounds.h < view.h) cam.y = bounds.y + (bounds.h - view.h) / 2;
  }
  return cam;
}
