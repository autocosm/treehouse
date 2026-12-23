// Level 12 (Final Inspection, M21) drawing: the leaves on the landings, the garden hose from the house up to the
// roof, the hot tub and its water, the X braces between the new posts, the ground rod, the house number and the
// permit on the stair tree, the notice on the house door, the red tags and stamps the inspector leaves, and the
// inspector, on foot and in the tub. With no kit (greybox) the same pieces are plain boxes. What stands is read
// from sim.tub, sim.hose, sim.fittings, sim.litter and sim.inspection. Milestone: M21.

import { blit, blitPart, stand, imgW, imgH, drawFrame } from '../engine.js';
import { box, cord } from './draw-lines.js';
import { frameAt } from './sprites.js';
import { FONTS } from '../ui/fonts.js';
import { drawPulses } from './draw-pulse.js';
import { faults } from '../systems/inspection.js';
import { leafPiles } from '../systems/leaves.js';

const X = (v, view) => Math.round(v - view.x), Y = (v, view) => Math.round(v - view.y);
const onScreen = (x0, x1, view) => x1 >= view.x - 80 && x0 <= view.x + 720;
const TUB = { cx: 43, water: 25, front: 23, top: [9, 77], edge: 20 }; // px in its picture: middle, where a bather sits, where the near rim starts; the water's ends and height
const NOTICE_UP = 46, TAG_UP = 58;                       // px over the floor
const BRACE_TALL = 1.25;                                  // the X, taller than it is wide
const POST = 9;                                           // px, a 4x4 seen side on
const FITTING = { groundRod: 'groundrod', plaque: 'plaque', permit: 'permit' };
const HEAP = 54;                                          // px, one heap of leaves

/** Additions layer, over the decks and behind everyone. @param {object|null} kit @param {number} t s */
export function drawInspectionBack(ctx, kit, sim, view, t) {
  const V = sim.inspection;
  for (const f of sim.fittings) if (onScreen(f.x - 40, f.x + 40, view)) fitting(ctx, kit, f, X(f.x, view), Y(f.y, view), sim, view);
  if (sim.hose) hose(ctx, sim, view);
  if (sim.tub && onScreen(sim.tub.x - 60, sim.tub.x + 60, view)) tub(ctx, kit, sim, view, t);
  if (!V) return;
  leaves(ctx, kit, sim, view);
  const N = V.def.notice;
  if (V.phase !== 'signed' && !sim.complete && onScreen(N.x, N.x, view)) { if (kit) blit(ctx, kit.sprites.notice, X(N.x, view) - 9, Y(N.y, view) - NOTICE_UP); else box(ctx, X(N.x, view) - 9, Y(N.y, view) - NOTICE_UP, 18, 18, '#ffe25a'); }
  for (const s of V.def.stops) {
    const tag = V.tags.has(s.id), ok = V.passed.has(s.id);
    if ((!tag && !ok) || !onScreen(s.x, s.x, view)) continue;
    const x = X(s.x, view) + 20, y = Y(s.y, view) - TAG_UP;
    if (kit) { const img = kit.sprites[tag ? 'redtag' : 'stamp']; blit(ctx, img, x, y + (tag ? Math.sin(t * 2 + s.x) : 0)); } else box(ctx, x, y, 10, 14, tag ? '#e0483a' : '#8fe08a');
  }
  drawPulses(ctx, sim, view, (s) => !faults(sim, s).length);
}

function fitting(ctx, kit, f, x, y, sim, view) {
  if (f.kind === 'groundRod' && sim.power?.gen) cord(ctx, [[X(sim.power.gen.x, view) - 14, y - 14], [x + 12, y - 4], [x, y - 20]], 1.5, '#4aa04a');
  if (f.kind === 'crossBrace') { brace(ctx, kit, f, x, y); return; }
  if (!kit) { const [w, h, c] = { groundRod: [6, 28, '#c8783a'], plaque: [22, 14, '#2f5a8a'], permit: [26, 26, '#f4ecd0'] }[f.kind]; box(ctx, x - w / 2, y - h, w, h, c); return; }
  const img = kit.sprites[FITTING[f.kind]];
  stand(ctx, img, x, y + (f.kind === 'groundRod' ? 4 : 0));
  if (f.kind === 'permit') box(ctx, x - 1.5, y - imgH(img) - 1, 4, 4, '#cfd6de'); // the last lag bolt
}

/** Two new posts under the deck above, and the X between them. */
function brace(ctx, kit, f, x, y) {
  const w = f.w / 2, top = y - f.h;
  if (kit) { const img = kit.sprites.brace, bw = f.w - 6, bh = bw * BRACE_TALL; blitPart(ctx, img, 0, 0, imgW(img), imgH(img), x - bw / 2, y - f.h / 2 - bh / 2, bw, bh); }
  else { cord(ctx, [[x - w, top + 24], [x + w, y - 24]], 5, '#8a6a44'); cord(ctx, [[x + w, top + 24], [x - w, y - 24]], 5, '#8a6a44'); }
  for (const px of [x - w, x + w]) if (kit) blit(ctx, kit.timber(POST, f.h, 1), px - POST / 2, top); else box(ctx, px - POST / 2, top, POST, f.h, '#8a6a44');
}

/** The hose, sagging a little between the places it is tied. */
function hose(ctx, sim, view) {
  const P = sim.hose.points;
  if (!onScreen(P[0][0], P.at(-1)[0], view)) return;
  const pts = [[X(P[0][0], view), Y(P[0][1], view)]];
  for (let i = 1; i < P.length; i++) {
    const [ax, ay] = P[i - 1], [bx, by] = P[i], sag = Math.abs(bx - ax) > 60 && Math.abs(by - ay) < 20 && ay < 1200 ? 8 : 0;
    if (sag) pts.push([X((ax + bx) / 2, view), Y((ay + by) / 2 + sag, view)]);
    pts.push([X(bx, view), Y(by, view)]);
  }
  cord(ctx, pts, 2, sim.tub?.on ? '#6ac86a' : '#3f8f4a', '#16301c');
}

function tub(ctx, kit, sim, view, t) {
  const T = sim.tub, x = X(T.x, view) - TUB.cx, y = Y(T.y, view) + 1, full = T.water >= 1;
  if (!kit) { box(ctx, x, y - 60, 86, 60, '#a8683a'); if (T.water > 0) box(ctx, x + 4, y - 56 * T.water, 78, 56 * T.water, '#5ab8e8'); }
  else {
    const img = kit.sprites[full ? 'hottubFull' : 'hottub'];
    blit(ctx, img, x, y - imgH(img));
    if (T.water > 0 && !full) { // the level climbs up the inside of the staves
      const k = T.water, wy = y - imgH(img) + TUB.edge + 6 * (1 - k); ctx.fillStyle = `rgba(80,190,205,${(0.45 + 0.4 * k).toFixed(2)})`;
      ctx.beginPath(); ctx.ellipse(x + TUB.cx, wy, 26 + 10 * k, 4 + 6 * k, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (T.on) { ctx.fillStyle = '#bfe8f4'; for (let i = 0; i < 4; i++) ctx.fillRect(x + 9 + i * 0.6, y - 74 + i * 5 + ((t * 40) % 5), 2, 3); } // out of the hose
  if (T.straining.length) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 3; i++) ctx.fillRect(x + 12 + i * 30 + Math.sin(t * 30 + i) * 2, y + 6, 3, 1.5); } // the roof shakes dust loose
  if (full) for (let i = 0; i < 3; i++) { const u = (t * 0.25 + i / 3) % 1; ctx.fillStyle = `rgba(240,246,250,${(0.28 * (1 - u)).toFixed(2)})`; ctx.beginPath(); ctx.arc(x + 20 + i * 24 + Math.sin(t + i) * 4, y - 74 - u * 34, 4 + u * 7, 0, Math.PI * 2); ctx.fill(); }
}

/** Heaps along each landing that hasn't been raked: smaller as they are swept. */
function leaves(ctx, kit, sim, view) {
  for (const s of leafPiles(sim)) {
    if (!onScreen(s.x0, s.x1, view)) continue;
    const n = Math.max(1, Math.round((s.x1 - s.x0) / HEAP)), step = (s.x1 - s.x0) / n;
    for (let i = 0; i < n; i++) {
      const x = X(s.x0 + step * (i + 0.5), view), y = Y(s.y, view) + 2, h = 6 + 14 * s.amount * (i % 2 ? 0.8 : 1), w = step + 8;
      if (kit) { const img = kit.sprites.leaves; blitPart(ctx, img, 0, 0, imgW(img), imgH(img), x - w / 2, y - h, w, h); } else box(ctx, x - w / 2, y - h, w, h, '#c0702a');
    }
  }
}

/** Entities layer, behind Luke: the inspector, and what they have to say. */
export function drawInspector(ctx, kit, sim, view, t) {
  const V = sim.inspection, w = V?.who;
  if (!w || !onScreen(w.x - 40, w.x + 40, view)) return;
  const bathing = w.clip.startsWith('tub') && sim.tub, x = X(w.x, view), y = Y(w.y, view) + 1, top = bathing ? y - 96 : y - 90;
  if (!bathing) { if (kit) drawFrame(ctx, kit.inspector, frameAt(kit.inspector, w.clip, w.clipT > 0 || w.slipT > 0 ? t : t), x, y, w.face < 0); else { box(ctx, x - 10, y - 60, 20, 60, '#f08a2a'); box(ctx, x - 9, y - 66, 18, 6, '#ffffff'); } }
  else if (kit) {
    const img = kit.sprites.hottubFull, tx = X(sim.tub.x, view) - TUB.cx, ty = y - imgH(img), F = TUB.front, bob = Math.sin(t * 1.6);
    drawFrame(ctx, kit.inspector, frameAt(kit.inspector, w.clip, t), tx + TUB.cx + 6, ty + TUB.water + bob, false);
    ctx.save(); ctx.beginPath(); ctx.ellipse(tx + TUB.cx, ty + 19, 40, 13, 0, 0, Math.PI); ctx.lineTo(tx - 2, ty + imgH(img)); ctx.lineTo(tx + 100, ty + imgH(img)); ctx.lineTo(tx + 90, ty + 19); ctx.closePath(); // the near side of the tub, in front of them
    ctx.clip('evenodd'); blitPart(ctx, img, 0, F, imgW(img), imgH(img) - F, tx, ty + F); ctx.restore();
  } else { box(ctx, x - 10, y - 84, 20, 26, '#f08a2a'); }
  if (w.lineT <= 0 || !w.line) return;
  const n = sim.neighbor?.yard, up = n?.lineT > 0 && Math.abs(n.x - w.x) < 320 && Math.abs(n.y - w.y) < 40 ? 18 : 0; // the neighbor is talking too: a row higher
  const bw = FONTS.body.measure(w.line) + 8, bx = Math.max(4, Math.min(636 - bw, x - Math.round(bw / 2)));
  ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, top - up, bw, 14); FONTS.body.draw(ctx, w.line, bx + 4, top - up + 3, '#2a2236');
}
