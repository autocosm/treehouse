// Level 9 (Full House, M18) drawing: the elevator (steel guides, headframe and cable, the car behind Luke
// and its gate in front of him, the motor), the bunk room in the loft, its window, bunks and flower
// boxes, the guard rails and the fire pole. Posts, knee braces and the landing are drawn by their own
// spawns and tiles. With no kit (greybox) the same pieces are plain boxes. What stands is read from
// sim.applied. Milestone: M18.

import { blit, stand } from '../engine.js';
import { box, cord, wheel } from './draw-lines.js';
import { elevatorPowered } from '../entities/elevator.js';
import { bunkWallImg, windowImg, bunksImg, flowerBoxImg, carBackImg, carFrontImg, motorImg, poleImg, railImg, BUNK_WINDOW } from './bake-fullhouse.js';

const X = (v, view) => Math.round(v - view.x), Y = (v, view) => Math.round(v - view.y);
const onScreen = (x0, x1, view) => x1 >= view.x - 60 && x0 <= view.x + 700;
const HEAD = 92, RAIL_H = 27, DECK = 17; // px: the headframe over the top landing, a guard rail, a deck's depth (its underside is the ceiling)
const POLE_UP = 58;                      // px: the pole's top bracket above the deck it leaves from

/** Additions layer, behind the machines: the bunk room and what is in it. */
export function drawBunkRoom(ctx, kit, sim, view) {
  const n = sim.structure.get('l9-walls'), r = n?.meta.rects.find((q) => q.tile);
  if (!r || !onScreen(r.x, r.x + r.w, view)) return;
  const has = (id) => sim.applied.includes(id), x0 = X(r.x, view), floor = Y(r.y + r.h, view), top = Y(r.y, view) - 32 + DECK, h = floor - top, [wx, wy, ww, wh] = BUNK_WINDOW;
  if (kit) blit(ctx, bunkWallImg(r.w, h), x0, top);
  else { box(ctx, x0, top, r.w, wy, '#5a7a72'); box(ctx, x0, top + wy, wx, wh, '#5a7a72'); box(ctx, x0 + wx + ww, top + wy, r.w - wx - ww, wh, '#5a7a72'); box(ctx, x0, top + wy + wh, r.w, h - wy - wh, '#5a7a72'); }
  if (has('l9-window')) { if (kit) blit(ctx, windowImg(ww + 2, wh + 2), x0 + wx - 1, top + wy - 1); else box(ctx, x0 + wx, top + wy, ww, wh, '#a8d0e8'); }
  if (has('l9-bunks')) { if (kit) stand(ctx, bunksImg(), x0 + r.w - 27, floor); else { box(ctx, x0 + r.w - 52, floor - 14, 48, 6, '#e58aae'); box(ctx, x0 + r.w - 52, floor - 48, 48, 6, '#5a8ad0'); } }
  if (has('l9-flowers')) {
    const at = [[x0 + wx + ww / 2, top + wy + wh + 18]], cabin = sim.weather?.def;
    if (cabin) at.push([X(cabin.roof.x0, view) + 133, Y(cabin.cabin.floor, view) - 31]); // and one under the cabin's window
    for (const [x, y] of at) if (kit) stand(ctx, flowerBoxImg(44, 22), x, y); else box(ctx, x - 20, y - 14, 40, 12, '#e86a9a');
  }
}

/** Additions layer, over the stairs and decks: guides, headframe, cable, the car's back, the motor. */
export function drawElevator(ctx, kit, sim, view, alpha = 1) {
  const e = sim.elevator;
  if (!e || !onScreen(e.x - 60, e.x + 90, view)) return;
  const x = X(e.x, view), top = Y(e.stops.at(-1), view), foot = Y(e.stops[0], view), w2 = e.w / 2;
  for (const s of [-1, 1]) { // the steel guides on the rails, and the headframe's posts
    const gx = x + s * w2;
    if (kit) blit(ctx, kit.timber(7, HEAD, 1), gx - 3, top - HEAD); else box(ctx, gx - 3, top - HEAD, 6, HEAD, '#8a6a44');
    ctx.fillStyle = '#2a2a34'; ctx.fillRect(gx - s * 3 - 1.5, top - HEAD + 8, 3, foot - top + HEAD - 8);
    ctx.fillStyle = '#aeb8c4'; ctx.fillRect(gx - s * 3 - 0.5, top - HEAD + 8, 1, foot - top + HEAD - 8);
  }
  if (kit) blit(ctx, kit.timber(e.w + 34, 9, 2), x - w2 - 8, top - HEAD - 2); else box(ctx, x - w2 - 8, top - HEAD - 2, e.w + 34, 8, '#8a6a44');
  const wy = top - HEAD + 12, side = x + w2 + 14;
  if (e.car) {
    const y = Y(e.py + (e.y - e.py) * alpha, view);
    if (e.motor) {
      const m = [X(e.motor.x, view) + 11, Y(e.motor.y, view) - 13];
      cord(ctx, [m, [side, foot - 40], [side + 4, wy], [side - 4, wy - 4], [x + 4, wy - 4], [x + 4, wy], [x, y - e.h - 2]], 1.5, '#8a94a0', '#1c1a20');
      wheel(ctx, side, wy, 5); wheel(ctx, x, wy, 5);
    }
    if (kit) blit(ctx, carBackImg(e.w, e.h), x - w2, y - e.h);
    else { box(ctx, x - w2, y - e.h, e.w, 5, '#c89a5a'); box(ctx, x - w2, y, e.w, 5, '#c89a5a'); box(ctx, x - w2, y - e.h, 4, e.h, '#8a6a44'); box(ctx, x + w2 - 4, y - e.h, 4, e.h, '#8a6a44'); }
    const on = elevatorPowered(sim); // the lamp in the roof: green ready, amber running, red on the brake
    ctx.fillStyle = !on ? '#e0483a' : e.to != null ? '#ffb45a' : '#8fe08a'; ctx.fillRect(x - 2, y - e.h + 9, 5, 3);
  }
  if (e.motor) {
    const mx = X(e.motor.x, view), my = Y(e.motor.y, view), shake = e.to != null && !e.braking ? Math.round(Math.sin(sim.t * 60)) * 0.5 : 0;
    if (kit) stand(ctx, motorImg(), mx + shake, my + 1); else box(ctx, mx - 15, my - 22, 30, 22, '#5a7a9a');
  }
}

/** Entities layer, over Luke: the car's gate. */
export function drawElevatorGate(ctx, kit, sim, view, alpha = 1) {
  const e = sim.elevator;
  if (!e?.car || !onScreen(e.x - 40, e.x + 40, view)) return;
  const x = X(e.x, view) - e.w / 2, y = Y(e.py + (e.y - e.py) * alpha, view);
  if (kit) blit(ctx, carFrontImg(e.w), x, y - 22); else box(ctx, x, y - 14, e.w, 4, '#4a86a0');
}

/** Additions layer: the guard rails, and the fire pole with its bracket and the mat at its foot. */
export function drawRailsAndPole(ctx, kit, sim, view) {
  for (const r of sim.rails) {
    if (!onScreen(r.x0, r.x1, view)) continue;
    const w = Math.max(5, r.x1 - r.x0), x = X(r.x0, view), y = Y(r.y, view) - RAIL_H;
    if (kit) blit(ctx, railImg(w, RAIL_H + 1), x, y); else { box(ctx, x, y, w, 4, '#e0b880'); box(ctx, x, y, 4, RAIL_H, '#8a6a44'); box(ctx, x + w - 4, y, 4, RAIL_H, '#8a6a44'); }
  }
  const q = sim.pole;
  if (!q || !onScreen(q.x - 30, q.x + 30, view)) return;
  const x = X(q.x, view), top = Y(q.top, view) - POLE_UP, foot = Y(q.ground, view);
  if (kit) { blit(ctx, kit.timber(6, POLE_UP + 4, 2), x - 16, top - 4); blit(ctx, kit.timber(26, 6, 1), x - 18, top - 4); blit(ctx, poleImg(foot - top), x - 3, top); }
  else { box(ctx, x - 16, top - 4, 24, 5, '#8a6a44'); box(ctx, x - 2, top, 4, foot - top, '#d8b040'); }
  box(ctx, x - 5, top - 1, 10, 4, '#b8862c'); box(ctx, x - 20, foot - 5, 40, 5, '#c8483a');
  ctx.fillStyle = '#f2d8b0'; for (const dx of [-14, 0, 14]) ctx.fillRect(x + dx - 1, foot - 5, 2, 5);
}
