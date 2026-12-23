// Carryable materials (beam, plank, lights, sign, hammock; the board is an item too): an entity with an `item` component and a body.
// Dropped items fall, land on tiles or terrain, and stay where they are set. `home` is the pile an
// item came from, so a respawn can return it. Weight comes from tunables.materials. Milestone: M3.

import { createBody, integrate, moveAndCollide, terrainUnder, rampHeightAt, approach } from '../engine.js';
import { ITEM_COLOURS } from './player.js';

const SIZE = { beam: [72, 8], plank: [40, 6], lights: [20, 10], sign: [24, 16], hammock: [28, 10], board: [44, 8], toolbox: [30, 20], bucket: [14, 14], winch: [28, 18], cooler: [24, 16], trolley: [18, 12],
  panel: [52, 8], door: [34, 10], tarp: [26, 12], gutter: [48, 6], heater: [22, 20], shovel: [36, 8], lantern: [12, 16], battery: [30, 18], // M17
  motor: [30, 22], window: [30, 30], pole: [56, 6], flowers: [34, 18], // M18
  kick: [36, 34], toms: [26, 34], cymbals: [26, 40], quilts: [38, 30], mattress: [74, 14], dock: [32, 14], hoist: [16, 24], lemonade: [8, 14], // M19
  tv: [60, 74], tvCracked: [60, 60], bricks: [40, 32], bracket: [40, 28], antenna: [52, 38], chair: [28, 26], pizza: [28, 14], // M20
  hottub: [94, 62], hose: [28, 26], plaque: [22, 14], groundrod: [14, 26], rake: [38, 12], permit: [26, 26] }; // M21

/** @returns {number} entity id */
export function spawnItem(world, kind, x, feetY, home = null) {
  const [w, h] = SIZE[kind] ?? [20, 10];
  const comps = { item: { kind, home }, body: createBody(x - w / 2, feetY - h, w, h) };
  if (kind === 'board') comps.board = { charge: 1 }; // see entities/board.js
  return world.spawn(comps, ['item']);
}

/** Fall and settle every loose item. */
export function updateItems(world, level, T, dt) {
  for (const id of world.query('item', 'body')) {
    const b = world.get(id, 'body');
    if (b.resting) continue;
    if (b.y > level.bounds.h + T.objective.lostBelow) { world.despawn(id); continue; } // lost off the map
    const prev = b.y + b.h;
    integrate(b, { gravity: T.gravity, maxFall: T.maxFallSpeed, maxStep: T.maxStep }, dt);
    if (b.rolling) b.vx = approach(b.vx, 0, T.board.rollFriction * dt); // a board left rolling (jump-off)
    else b.vx *= 0.9;
    const c = moveAndCollide(b, level.map, dt);
    if (c.hitWall) b.vx = 0;
    const r = terrainUnder(level.ramps, b.x + b.w / 2, b.y + b.h, prev, 2);
    if (r) { b.y = rampHeightAt(r, b.x + b.w / 2) - b.h; b.vy = 0; }
    if ((c.onGround || r) && Math.abs(b.vx) < 5) { b.resting = true; b.vx = 0; b.rolling = false; }
  }
}

export function drawItems(ctx, world, view) {
  for (const id of world.query('item', 'body')) {
    const b = world.get(id, 'body'), it = world.get(id, 'item');
    ctx.fillStyle = ITEM_COLOURS[it.kind] ?? '#c8a070';
    ctx.fillRect(Math.round(b.x - view.x), Math.round(b.y - view.y), b.w, b.h);
  }
}
