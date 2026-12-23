// Level 7 (Express Lane, M16) drawing: with an art kit from the drawn sheets (draw-yard.js) and the
// sycamore baked in the season's colours; without one (greybox) as plain fills: the sycamore, the back fence and the
// gravel alley, the lumber truck, the back lot's mud, the board track's boardwalk berms and the
// kicker, the sycamore tower in its framing stages (posts, beam, joists, flooring), the shed outlet,
// the zip line with its trolley and brake board, and the lumber cart with its load. Milestone: M16.

import { blit, stand, imgW, lineY } from '../engine.js';
import { FONTS } from '../ui/fonts.js';
import * as YARD from './draw-yard.js';

const X = (x, v) => Math.round(x - v.x), Y = (y, v) => Math.round(y - v.y);
const onScreen = (x0, x1, v) => x1 >= v.x - 40 && x0 <= v.x + 680;
const WOOD = { plank: '#e0b880', beam: '#c89a5a', dark: '#8a6a44', edge: '#6a4a2a' };
const GROUND = 1344; // px: the back lot, where the tower's posts stand
const hash = (n) => { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };

/** Back layer (with the trees): the sycamore, the back fence, the alley and the truck. */
export function drawExpressBack(ctx, sim, view, kit = null) {
  for (const id of sim.world.query('deco')) {
    const d = sim.world.get(id, 'deco');
    if (d.type === 'sycamore') { if (kit) drawSycamoreArt(ctx, kit, d, view); else drawSycamore(ctx, d, view); }
    else if (d.type === 'backFence') drawBackFence(ctx, d, view, kit);
    else if (d.type === 'alley') drawAlley(ctx, d, view, sim.level.map.pixelWidth, kit);
  }
  if (sim.truck) drawTruck(ctx, sim.truck, view, kit);
}

/** The sycamore from the bark and leaf textures, in the season's colours. */
function drawSycamoreArt(ctx, kit, d, view) {
  const s = kit.sycamore(d), x = X(s.x, view), y = Y(s.y, view);
  if (x > 640 || x + imgW(s.trunk) < 0) return;
  blit(ctx, s.trunk, x, y); blit(ctx, s.canopy, x, y);
}

function drawSycamore(ctx, d, view) {
  if (!onScreen(d.x - d.canopyW, d.x + d.canopyW, view)) return;
  const x0 = X(d.x - d.trunkW / 2, view), yb = Y(d.y, view), yt = Y(d.canopyY - 20, view);
  ctx.fillStyle = '#c8c2b0'; ctx.fillRect(x0, yt, d.trunkW, yb - yt); // pale bark, shaded round at the edges
  ctx.fillStyle = '#a8a294'; ctx.fillRect(x0, yt, 6, yb - yt); ctx.fillRect(x0 + d.trunkW - 8, yt, 8, yb - yt);
  ctx.fillStyle = '#e0dccc'; ctx.fillRect(x0 + 10, yt, 4, yb - yt);
  for (let i = 0; i < 46; i++) { // the sycamore's peeling patches: olive, tan and white
    const r = hash(i * 7919 + d.x), py = yt + Math.floor(hash(i * 31 + 3) * (yb - yt)), w = 8 + Math.floor(r * 16), h = 6 + Math.floor(hash(i + 99) * 14);
    ctx.fillStyle = r < 0.33 ? '#8a8a62' : r < 0.66 ? '#a89a7a' : '#ecebe2';
    ctx.fillRect(x0 + Math.floor(hash(i * 13 + 5) * (d.trunkW - w)), py, w, h);
  }
  ctx.strokeStyle = '#d8d2c0'; ctx.lineWidth = 6; ctx.beginPath(); // two big white limbs into the crown
  ctx.moveTo(X(d.x, view), Y(d.canopyY + 40, view)); ctx.lineTo(X(d.x - 90, view), Y(d.canopyY - 50, view));
  ctx.moveTo(X(d.x + 6, view), Y(d.canopyY + 10, view)); ctx.lineTo(X(d.x + 100, view), Y(d.canopyY - 70, view)); ctx.stroke(); ctx.lineWidth = 1;
  const blobs = [[0, -30, 1], [-90, 0, 0.7], [90, -10, 0.75], [-40, -80, 0.7], [50, -90, 0.65], [0, 40, 0.6]];
  for (const [dx, dy, s] of blobs) { ctx.fillStyle = '#4e6a38'; ctx.beginPath(); ctx.ellipse(X(d.x + dx, view), Y(d.canopyY + dy, view), (d.canopyW / 2) * s, (d.canopyH / 2) * s * 0.8, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#6a8a48'; for (const [dx, dy, s] of blobs) { ctx.beginPath(); ctx.ellipse(X(d.x + dx - 10, view), Y(d.canopyY + dy - 14, view), (d.canopyW / 3) * s, (d.canopyH / 3) * s * 0.7, 0, 0, Math.PI * 2); ctx.fill(); }
}

function drawBackFence(ctx, d, view, kit) {
  const w = d.w ?? 300;
  if (!onScreen(d.x - w, d.x + 300, view)) return;
  if (kit) { YARD.backFenceArt(ctx, kit, d, view); return; }
  const y = Y(d.y, view);
  for (let x = d.x - w; x < d.x + 40; x += 12) {
    if (x >= d.gate[0] && x < d.gate[1]) continue; // the gate stands open
    ctx.fillStyle = '#9a7a5a'; ctx.fillRect(X(x, view), y - 64, 10, 64);
    ctx.fillStyle = '#7a5a3a'; ctx.fillRect(X(x, view), y - 66, 10, 3);
  }
  ctx.fillStyle = '#7a5a3a'; ctx.fillRect(X(d.x - w, view), y - 48, w - 20, 4); ctx.fillRect(X(d.x - w, view), y - 18, w - 20, 4);
  ctx.fillStyle = '#9a7a5a'; ctx.fillRect(X(d.gate[1] - 4, view), y - 62, 6, 62); // the open gate, side on
}

function drawAlley(ctx, d, view, right, kit) {
  if (!onScreen(d.x, right, view)) return;
  if (kit) { YARD.alleyArt(ctx, kit, d, view, right); return; }
  const y = Y(d.y, view);
  ctx.fillStyle = '#8a8478'; ctx.fillRect(X(d.x, view), y - 2, right - d.x, 6); // gravel
  ctx.fillStyle = '#a8a294'; for (let x = d.x; x < right; x += 9) ctx.fillRect(X(x + (x % 5), view), y - 2 + (x % 3), 2, 2);
  ctx.fillStyle = '#b8b2a4'; ctx.fillRect(X(d.x, view), y - 6, 6, 8); // the curb
}

function drawTruck(ctx, tr, view, kit) {
  const leaving = 2 - tr.drive, off = tr.here ? tr.drive * 200 : tr.drive > 0 ? leaving * 200 : 400; // drives off east, comes back from the east
  const x = X(tr.tail + off, view), y = Y(tr.y, view);
  if (x > 700 || x < -260) return;
  if (kit) { YARD.truckArt(ctx, kit, tr, x, y); return; }
  ctx.fillStyle = '#d8d0c0'; ctx.fillRect(x, y - 52, 150, 34);               // flatbed box
  ctx.fillStyle = '#b0a898'; ctx.fillRect(x, y - 22, 150, 4);
  ctx.fillStyle = '#4a6a8a'; ctx.fillRect(x + 150, y - 60, 50, 42);          // cab
  ctx.fillStyle = '#a8c8e0'; ctx.fillRect(x + 172, y - 54, 22, 16);          // window
  ctx.fillStyle = '#2a2a30'; for (const wx of [24, 120, 176]) { ctx.beginPath(); ctx.arc(x + wx, y - 10, 10, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#e0e0e0'; for (const wx of [24, 120, 176]) ctx.fillRect(x + wx - 3, y - 13, 6, 6);
  FONTS.body.draw(ctx, 'LUMBER', x + 75, y - 38, '#2a2236', 'center');
  for (let i = 0; i < tr.stack.length; i++) { // what's left in the bed
    const it = tr.stack[i];
    ctx.fillStyle = it.kind === 'trolley' ? '#8a96a8' : WOOD[it.kind] ?? WOOD.plank;
    ctx.fillRect(x + 6 + (i % 2) * 6, y - 55 - i * 3, it.kind === 'trolley' ? 18 : 130, 3);
  }
}

/** Additions layer: mud, boardwalk berms and the kicker, the tower's framing, the shed outlet, the zip line. */
export function drawExpressAdditions(ctx, sim, view, kit = null) {
  const def = sim.level.def;
  for (const m of def.mud ?? []) if (onScreen(m.x0, m.x1, view)) {
    if (kit) { YARD.mudArt(ctx, kit, m, view); continue; }
    ctx.fillStyle = '#5a4026'; ctx.fillRect(X(m.x0, view), Y(m.y, view) - 3, m.x1 - m.x0, 7);
    ctx.fillStyle = '#6e5232'; for (let x = m.x0 + 8; x < m.x1; x += 37) ctx.fillRect(X(x, view), Y(m.y, view) - 4, 14 + (x % 11), 2);
    ctx.fillStyle = '#7890a0'; for (let x = m.x0 + 30; x < m.x1; x += 90) ctx.fillRect(X(x, view), Y(m.y, view) - 2, 18, 2); // puddles
  }
  for (const r of sim.level.ramps) if (r.art === 'boardwalk') drawBoardwalk(ctx, r, view, kit);
  for (const id of sim.world.query('deco')) { const d = sim.world.get(id, 'deco'); if (d.type === 'framing') drawFraming(ctx, d, view, kit); }
  for (const o of sim.outlets ?? []) if (o.power) { if (kit) { stand(ctx, kit.sprites.plug, X(o.x, view), Y(o.y - 10, view)); ctx.fillStyle = o.charging ? '#8fe08a' : '#3a3a40'; ctx.fillRect(X(o.x + 3, view), Y(o.y - 17, view), 2, 2); continue; } ctx.fillStyle = '#d8d8d0'; ctx.fillRect(X(o.x - 6, view), Y(o.y - 30, view), 12, 16); ctx.fillStyle = o.charging ? '#9f9' : '#2a2236'; ctx.fillRect(X(o.x - 3, view), Y(o.y - 25, view), 2, 4); ctx.fillRect(X(o.x + 1, view), Y(o.y - 25, view), 2, 4); }
  const z = sim.zip;
  if (z) { if (kit) YARD.zipArt(ctx, kit, sim, z, view); else drawZip(ctx, sim, z, view); }
}

function drawBoardwalk(ctx, r, view, kit) {
  if (!onScreen(Math.min(r.x0, r.x1), Math.max(r.x0, r.x1), view)) return;
  if (kit) { YARD.boardwalkArt(ctx, kit, r, view); return; }
  const x0 = X(r.x0, view), y0 = Y(r.y0, view), x1 = X(r.x1, view), y1 = Y(r.y1, view), base = Math.max(y0, y1);
  ctx.fillStyle = WOOD.dark; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x1, base); ctx.lineTo(x0, base); ctx.closePath(); ctx.fill(); // side skirt
  ctx.strokeStyle = WOOD.plank; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, y0 + 2); ctx.lineTo(x1, y1 + 2); ctx.stroke(); ctx.lineWidth = 1; // the deck boards
  ctx.fillStyle = WOOD.edge; for (let x = Math.min(x0, x1) + 10; x < Math.max(x0, x1) - 4; x += 22) { const t = (x - x0) / ((x1 - x0) || 1); ctx.fillRect(x, Math.round(y0 + (y1 - y0) * t) + 4, 3, Math.max(0, base - Math.round(y0 + (y1 - y0) * t) - 4)); } // stakes
  if (r.lip) { const hx = r.y0 < r.y1 ? x0 : x1, hy = Math.min(y0, y1); ctx.fillStyle = '#e04a3a'; ctx.fillRect(hx - 2, hy - 1, 4, 3); } // the lip
}

function drawFraming(ctx, d, view, kit) {
  if (!onScreen(d.x0, d.x1, view)) return;
  if (kit) { YARD.framingArt(ctx, kit, d, view, d.ground ?? GROUND); return; }
  const x0 = X(d.x0, view), x1 = X(d.x1, view), y = Y(d.y, view), w = x1 - x0;
  if (d.stage === 'posts') { ctx.fillStyle = WOOD.beam; ctx.fillRect(x0 + 6, y + 8, 8, Y(GROUND, view) - y - 8); ctx.fillRect(x1 - 14, y + 8, 8, Y(GROUND, view) - y - 8); ctx.fillStyle = WOOD.edge; ctx.fillRect(x0 + 6, y + 8, 8, 2); ctx.fillRect(x1 - 14, y + 8, 8, 2); }
  else if (d.stage === 'beam') { ctx.fillStyle = WOOD.beam; ctx.fillRect(x0, y + 8, w, 8); ctx.fillStyle = WOOD.edge; ctx.fillRect(x0, y + 15, w, 1); }
  else if (d.stage === 'joists') { ctx.fillStyle = WOOD.plank; for (let x = x0 + 2; x < x1 - 2; x += 13) ctx.fillRect(x, y + 1, 4, 7); ctx.fillStyle = WOOD.dark; ctx.fillRect(x0, y + 1, 3, 7); ctx.fillRect(x1 - 3, y + 1, 3, 7); } // joist ends every 13 px (the art pass's deck)
  // the flooring is one-way tiles: the tile painter draws its boards
}

function drawZip(ctx, sim, z, view) {
  const L = z.line, n = 24;
  ctx.strokeStyle = '#5a5048'; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i <= n; i++) { const x = L.x0 + ((L.x1 - L.x0) * i) / n; const y = lineY(L, x); if (i) ctx.lineTo(X(x, view), Y(y, view)); else ctx.moveTo(X(x, view), Y(y, view)); }
  ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = '#6a5a4a'; ctx.fillRect(X(L.x0 - 3, view), Y(L.y0 - 6, view), 6, 12); ctx.fillRect(X(L.x1 - 3, view), Y(L.y1 - 6, view), 6, 12); // anchor blocks
  const p = sim.player, tx = p.zip ? p.zip.x : z.trolley === 'bottom' ? L.x1 + 10 : z.trolley === 'top' ? L.x0 - 10 : null;
  if (tx != null) { const ty = lineY(L, Math.max(Math.min(L.x0, L.x1), Math.min(Math.max(L.x0, L.x1), tx))); ctx.fillStyle = '#8a96a8'; ctx.fillRect(X(tx - 8, view), Y(ty - 4, view), 16, 8); ctx.fillStyle = '#2a2236'; ctx.fillRect(X(tx - 2, view), Y(ty + 4, view), 4, 8); }
  if (z.brake) { const bx = L.x1 - 4, by = sim.zip.bottom; ctx.fillStyle = '#d05a4a'; ctx.fillRect(X(bx - 6, view), Y(by - 52, view), 10, 44); ctx.fillStyle = '#8a6a44'; ctx.fillRect(X(bx - 2, view), Y(by - 8, view), 4, 8); } // padded brake board
}

/** Entities layer (before Luke): the lumber carts and their loads. */
export function drawCartsArt(ctx, sim, view, kit = null) {
  for (const c of sim.carts ?? []) {
    if (!onScreen(c.x - 30, c.x + 30, view)) continue;
    if (kit) { YARD.cartArt(ctx, kit, sim, c, view); continue; }
    const x = X(c.x, view), y = Y(c.y, view);
    ctx.save(); ctx.translate(x, y - 10); ctx.rotate(c.tip * 0.5);
    let h = 0; // the load, stacked in the bed (tips with the spring)
    for (const it of c.stack) { const t = it.kind === 'beam' ? 5 : 3; ctx.fillStyle = it.kind === 'trolley' ? '#8a96a8' : WOOD[it.kind] ?? '#c8a070'; ctx.fillRect(it.kind === 'beam' ? -34 : -22, -12 - h - t, it.kind === 'beam' ? 68 : 44, t); h += t; }
    ctx.restore();
    ctx.fillStyle = '#5a7a4a'; ctx.fillRect(x - 22, y - 22, 44, 12); ctx.fillStyle = '#4a6a3a'; ctx.fillRect(x - 22, y - 12, 44, 2); // the bed
    ctx.fillStyle = '#2a2a30'; ctx.beginPath(); ctx.arc(x - 14, y - 6, 6, 0, Math.PI * 2); ctx.arc(x + 14, y - 6, 6, 0, Math.PI * 2); ctx.fill();
    if (c.hitched) { const p = sim.player, hx = X(p.body.x + p.body.w / 2, view), side = Math.sign(c.x - (p.body.x + p.body.w / 2)) || 1; ctx.strokeStyle = '#3a3a40'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - side * 22, y - 16); ctx.lineTo(hx + side * 8, Y(p.body.y + p.body.h - 18, view)); ctx.stroke(); ctx.lineWidth = 1; }
  }
}
