// Boot scene (milestone 1 check): a greybox box that moves with the mapped actions at a fixed 60 Hz.
// Replaced by the title scene once M8 lands; kept as the engine smoke test (?scene=boot).

import { clamp, approach, LAYER } from '../engine.js';

export function createBootScene(game) {
  const box = { x: 304, y: 280, w: 32, h: 60, vx: 0, vy: 0, px: 304, py: 280, onGround: true };
  const ground = 320;
  let layer;
  return {
    enter() {
      layer = game.renderer.addLayer({
        order: LAYER.ENTITIES, parallax: 1,
        draw(ctx, camera, alpha) {
          ctx.fillStyle = '#2a2236'; ctx.fillRect(0, 0, 640, 360);
          ctx.fillStyle = '#4a3a2a'; ctx.fillRect(0, ground, 640, 40);
          const x = Math.round(box.px + (box.x - box.px) * alpha), y = Math.round(box.py + (box.y - box.py) * alpha);
          ctx.fillStyle = '#e8c070'; ctx.fillRect(x, y - box.h, box.w, box.h);
          ctx.fillStyle = '#e8e0d0'; ctx.font = '8px monospace';
          ctx.fillText("Luke's Treehouse · scaffold (M1 box). A/D move, K jump. ?debug for overlay.", 8, 352);
        },
      });
    },
    exit() { game.renderer.removeLayer(layer); },
    update(dt) {
      const { input, tunables: T } = game;
      box.px = box.x; box.py = box.y;
      const dir = input.axis('left', 'right');
      const speed = T.runSpeed * (input.held('run') ? T.sprint.mult : 1);
      box.vx = approach(box.vx, dir * speed, (dir ? T.groundAccel : T.groundDecel) * dt);
      if (box.onGround && input.buffered('jump', T.jumpBuffer)) { box.vy = -T.jumpVelocity; box.onGround = false; input.consume('jump'); }
      if (!input.held('jump') && box.vy < 0) box.vy *= T.jumpCutMultiplier;
      box.vy = Math.min(box.vy + T.gravity * dt, T.maxFallSpeed);
      box.x = clamp(box.x + box.vx * dt, 0, 640 - box.w);
      box.y += box.vy * dt;
      if (box.y >= ground) { box.y = ground; box.vy = 0; box.onGround = true; }
      game.overlay.box(box.x, box.y - box.h, box.w, box.h);
      game.overlay.value('vx', box.vx);
    },
  };
}
