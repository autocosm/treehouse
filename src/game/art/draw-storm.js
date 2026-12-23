// Level 8 (Storm Season, M17) drawing: the cabin as it goes up (ladder and posts are drawn by their
// own spawns; here the beam, steel roof, walls, pink door, gutter, heater, lantern), the tarp on the
// generator, the battery bank and its charge, leaks and the wet floor, snow lying on the roof and on
// every deck open to the sky, and the rain and snow in front of it all. With no kit (greybox) the
// same pieces are plain boxes. What stands is read from sim.applied. Milestone: M17.

import { blit, blitPart, stand, drawPrecip, imgW, imgH, FLAG } from '../engine.js';
import { box } from './draw-lines.js';
import { wallImg, steelImg } from './bake-storm.js';
import { heaterOn } from '../systems/cabin.js';
import { lampLit } from '../systems/power.js';

const X = (v, view) => Math.round(v - view.x), Y = (v, view) => Math.round(v - view.y);
const DOOR_W = 32, CEILING = 17, WINDOW = [84, 30, 34, 34]; // px: the door's tile, the roof deck's depth, the window in the wall
const SNOW = '#f2f6fc', SNOW_SHADE = '#c3d0e4', MARGIN = 40;

/** Additions layer, before the machines: the cabin's shell. */
export function drawCabin(ctx, kit, sim, view) {
  const W = sim.weather;
  if (!W) return;
  const { roof, cabin } = W.def, has = (id) => sim.applied.includes(id);
  const x0 = X(roof.x0, view), x1 = X(roof.x1, view), top = Y(roof.y, view), floor = Y(cabin.floor, view), h = floor - top - CEILING;
  if (x1 < -MARGIN || x0 > 640 + MARGIN) return;
  if (has('l8-walls')) {
    if (kit) blit(ctx, wallImg(x1 - x0 - DOOR_W, h, WINDOW), x0 + DOOR_W, top + CEILING);
    else box(ctx, x0 + DOOR_W, top + CEILING, x1 - x0 - DOOR_W, h, '#9a7050');
    const bx = Math.round((x0 + x1) / 2), lit = lampLit(sim); // a bare bulb on a cord, off the breaker or the battery bank
    ctx.fillStyle = '#1e1418'; ctx.fillRect(bx, top + CEILING, 1, 12); box(ctx, bx - 2, top + CEILING + 12, 5, 6, lit ? '#fff4c0' : '#8a8a80');
  }
  if (has('l8-door')) { if (kit) blitPart(ctx, kit.sprites.cabinDoor, 0, 0, DOOR_W - 2, imgH(kit.sprites.cabinDoor), x0 + 1, top + CEILING, DOOR_W - 2, h); else box(ctx, x0 + 1, top + CEILING, DOOR_W - 2, h, '#e07aa0'); }
  if (has('l8-beam') && !has('l8-rafters')) { if (kit) blit(ctx, kit.timber(x1 - x0, 8, 2), x0, top + 9); else box(ctx, x0, top + 9, x1 - x0, 8, '#8a6a44'); }
  if (has('l8-roofing')) { if (kit) blit(ctx, steelImg(x1 - x0 + 12, 7), x0 - 6, top - 1); else box(ctx, x0 - 6, top - 1, x1 - x0 + 12, 6, '#8ea0b0'); }
  if (has('l8-gutters')) {
    if (kit) { downspout(ctx, x1 + 3, top + 13, floor - top - 14); gutterRun(ctx, kit.sprites.gutter, x0 - 8, top + 5, x1 - x0 + 16); }
    else { box(ctx, x0 - 8, top + 7, x1 - x0 + 16, 6, '#d8dce0'); box(ctx, x1 + 3, top + 13, 4, floor - top - 14, '#d8dce0'); }
  }
  if (has('l8-lantern')) { box(ctx, x0 - 12, top + 38, 13, 2, '#4a4a52'); if (kit) stand(ctx, kit.items.lantern, x0 - 9, top + 60); else box(ctx, x0 - 14, top + 42, 10, 16, '#f0c060'); }
}

const CAP = 7, GUTTER_H = 9; // px: the gutter picture's end caps, its height on the eave
/** The gutter at any length: its two ends as drawn, the plain trough between them repeated. */
function gutterRun(ctx, img, x, y, w) {
  const W = imgW(img), H = imgH(img), mid = W - CAP * 2;
  for (let at = CAP; at < w - CAP; at += mid) { const part = Math.min(mid, w - CAP - at); blitPart(ctx, img, CAP, 0, part, H, x + at, y, part, GUTTER_H); }
  blitPart(ctx, img, 0, 0, CAP, H, x, y, CAP, GUTTER_H); blitPart(ctx, img, W - CAP, 0, CAP, H, x + w - CAP, y, CAP, GUTTER_H);
}
/** A round downspout: lit on the left, strapped to the wall, turned out at the foot. */
function downspout(ctx, x, y, h) {
  box(ctx, x, y, 5, h, '#dfe2e2'); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 1, y, 1, h); ctx.fillStyle = '#9aa0a8'; ctx.fillRect(x + 3.5, y, 1.5, h);
  for (let k = 14; k < h - 8; k += 34) box(ctx, x - 1, y + k, 7, 2.5, '#8b929c');
  box(ctx, x, y + h - 5, 9, 5, '#dfe2e2');
}

/** Additions layer, over the machines: the tarp, the battery bank, the heater, leaks and wet boards. */
export function drawStormFittings(ctx, kit, sim, view, t) {
  const W = sim.weather, P = sim.power;
  if (!W) return;
  if (P?.gen && sim.applied.includes(W.def.tarp)) { const x = X(P.gen.x, view), y = Y(P.gen.y, view); if (kit) stand(ctx, kit.sprites.tarped, x, y + 1); else box(ctx, x - 27, y - 36, 54, 24, '#3a70b0'); }
  if (P?.battery) drawBattery(ctx, kit, P, view);
  for (const d of P?.devices ?? []) if (d.kind === 'heater') {
    const x = X(d.x, view), y = Y(d.y, view);
    if (kit) stand(ctx, kit.items.heater, x, y + 1); else box(ctx, x - 11, y - 20, 22, 20, '#d06a3a');
    if (heaterOn(sim)) for (let i = 0; i < 3; i++) { ctx.fillStyle = Math.sin(t * 5 + i) > -0.4 ? '#ff8a3a' : '#e0602a'; ctx.fillRect(kit ? x - 9 : x - 7, y - (kit ? 15 : 16) + i * (kit ? 4 : 3), 13, 1.5); }
  }
  const { cabin, roof } = W.def, floor = Y(cabin.floor, view), ceil = Y(roof.y, view) + CEILING;
  if (W.soak > 0.02) { ctx.fillStyle = `rgba(110,160,210,${(0.25 + 0.4 * W.soak).toFixed(2)})`; const w = (roof.x1 - roof.x0) * Math.min(1, 0.15 + W.soak); ctx.fillRect(X((roof.x0 + roof.x1) / 2, view) - Math.round(w / 2), floor - 1, Math.round(w), 2); }
  for (const l of W.leaks) if (l.open) {
    const x = X(l.x, view);
    ctx.fillStyle = 'rgba(30,50,80,0.45)'; ctx.fillRect(x - 6, ceil, 12, 3);
    ctx.fillStyle = '#a8d0f4';
    for (let i = 0; i < 4; i++) { const u = (t * 1.7 + i / 4 + l.x * 0.13) % 1; ctx.fillRect(x - 1 + (i % 2) * 2, ceil + 3 + Math.round((floor - ceil - 8) * u * u), 1.5, 6); }
    const s = (t * 3) % 1; ctx.fillRect(x - 3 - s * 5, floor - 2 - s * 4, 1.5, 1.5); ctx.fillRect(x + 3 + s * 5, floor - 2 - s * 4, 1.5, 1.5); ctx.fillRect(x - 9, floor - 1, 18, 1.5);
  }
}

function drawBattery(ctx, kit, P, view) {
  const B = P.battery, x = X(B.x, view), y = Y(B.y, view);
  if (kit) stand(ctx, kit.items.battery, x, y + 1); else box(ctx, x - 16, y - 18, 32, 18, '#3a8a6a');
  box(ctx, x - 14, y - 27, 28, 4, '#1c2420'); // the charge gauge: amber while it carries a load
  ctx.fillStyle = B.using ? '#ffb45a' : '#7ad0c0'; ctx.fillRect(x - 14, y - 27, Math.round(28 * B.charge), 4);
}

/** After the entities' ground: snow lying on what is open to the sky, and the drifts on the roof. */
export function drawLyingSnow(ctx, sim, view) {
  const W = sim.weather;
  if (!W) return;
  const map = sim.level.map, T = map.tileSize, H = Math.round(5 * W.sky.cover);
  if (H > 0) {
    const roof = W.def.roof, up = sim.applied.includes(roof.id), slopes = sim.level.ramps.filter((r) => r.kind === 'terrain');
    for (let tx = Math.floor(view.x / T); tx <= Math.floor((view.x + 640) / T); tx++) {
      let ty = 0; // the first thing the snow meets on its way down
      while (ty < map.height && !(map.flagsAt(tx, ty) & (FLAG.SOLID | FLAG.ONEWAY))) ty++;
      const y = ty * T, x = tx * T;
      if (ty >= map.height || y < view.y - T || y > view.y + 360 + T) continue;
      if (up && y === roof.y && x >= roof.x0 && x < roof.x1) continue; // the drifts below
      if (slopes.some((r) => x + T > Math.min(r.x0, r.x1) && x < Math.max(r.x0, r.x1))) continue;
      cap(ctx, X(x, view), Y(y, view), T, H, tx);
    }
    for (const r of sim.level.ramps) if (r.kind === 'terrain' || (r.kind === 'stair' && !r.walkable)) slope(ctx, r, view, r.kind === 'terrain' ? H : Math.ceil(H / 2));
  }
  const top = Y(W.def.roof.y, view);
  for (const [i, d] of W.drifts.entries()) if (d.amount > 0) {
    const x0 = X(d.x0, view), w = d.x1 - d.x0, h = Math.max(2, 20 * d.amount);
    ctx.fillStyle = SNOW_SHADE; mound(ctx, x0, top, w, h, i); ctx.fillStyle = SNOW; mound(ctx, x0 + 1, top - 1, w - 3, h - 2, i);
  }
}
function cap(ctx, x, y, w, h, k) {
  ctx.fillStyle = SNOW_SHADE; ctx.fillRect(x, y - h + 1, w, h + 1);
  ctx.fillStyle = SNOW; ctx.fillRect(x, y - h, w, h); ctx.fillRect(x + ((k * 11) % 13), y - h - 1, 15, 1);
}
function slope(ctx, r, view, h) {
  ctx.strokeStyle = SNOW; ctx.lineWidth = h; ctx.beginPath(); ctx.moveTo(X(r.x0, view), Y(r.y0, view) - h / 2 + 1); ctx.lineTo(X(r.x1, view), Y(r.y1, view) - h / 2 + 1); ctx.stroke(); ctx.lineWidth = 1;
}
function mound(ctx, x, y, w, h, k) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x, y - h, x + w * 0.3, y - h * (0.9 + 0.1 * (k % 2))); ctx.lineTo(x + w * 0.75, y - h); ctx.quadraticCurveTo(x + w, y - h, x + w, y); ctx.closePath(); ctx.fill(); }

/** In front of the world: rain and snow, kept out of the cabin; a flash whitens the sky (`flash` 0..1). */
export function drawStormSky(ctx, sim, view, VIEW, t) {
  const W = sim.weather;
  if (!W) return;
  const { roof, cabin } = W.def, covers = sim.applied.includes(roof.id) ? [{ x: roof.x0, y: roof.y, w: roof.x1 - roof.x0, h: cabin.floor - roof.y }] : [];
  drawPrecip(ctx, view, VIEW, { t, rain: W.sky.rain, snow: W.sky.snow, wind: sim.wind.force(1, sim.T.wind.baseForce, sim.T.wind.gustMax), covers });
}

/** Behind the land: the sky lights up for a moment, with a fork when the bolt is near. */
export function drawFlash(ctx, VIEW, flash, near, k = 0) {
  if (flash <= 0.02) return;
  ctx.fillStyle = `rgba(214,226,255,${Math.min(0.75, flash).toFixed(2)})`; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  if (!near || flash < 0.35) return;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); let x = 420; ctx.moveTo(x, 0);
  for (let y = 18, i = 0; y < 230; y += 18, i++) { x += ((i * 37 + k * 13) % 29) - 13; ctx.lineTo(x, y); }
  ctx.stroke(); ctx.lineWidth = 1;
}
