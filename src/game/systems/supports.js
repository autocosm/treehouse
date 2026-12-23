// Supports (M9): every built piece must visibly hang from a tree, a post or the house. This builds
// the anchor graph for the engine solver (engine/structure/anchors.js) from what's in the level now:
// roots are the ground, tree trunks and the house; pieces are base landings (one-way tile runs),
// built additions' tiles, stair flights, the rope bridge and the string lights; links are the
// `support` decor (posts, ledgers, braces, hooks) plus the ends of flights, the bridge and the
// lights. M14: live limbs are pieces rooted in their trunk. Posts are pieces as well (a brace can kick onto one), standing on whatever is at their foot. The debug view (key 5 or the Supports toolbar button) draws every link and flags any
// piece with no path to a root as FLOATING. Art only: nothing here changes play. Milestone: M9.

import { solveAnchors } from '../engine.js';

const TOL = 3; // px: how close a support end must sit to the piece it holds (authoring tolerance)

/**
 * Points along a string of lights: hung between two hooks with a sag (x0, y0, x1, y1, sag), or the
 * older straight run (x, y, w) with a gentle wave.
 * @param {{x0?:number, y0?:number, x1?:number, y1?:number, sag?:number, x?:number, y?:number, w?:number}} d
 * @param {number} [step] px between points along x
 * @returns {{x:number, y:number}[]}
 */
export function lightsPath(d, step = 16) {
  if (d.x0 == null) { const out = []; for (let i = 0; i < d.w; i += step) out.push({ x: d.x + i, y: d.y + 6 * Math.sin(i / 30) }); return out; }
  const n = Math.max(2, Math.round(Math.abs(d.x1 - d.x0) / step)), out = [];
  for (let i = 0; i <= n; i++) { const u = i / n; out.push({ x: d.x0 + (d.x1 - d.x0) * u, y: d.y0 + (d.y1 - d.y0) * u + 4 * (d.sag ?? 0) * u * (1 - u) }); }
  return out;
}

/** Is this support decor standing? (A support owned by an addition goes when the addition collapses.) */
export const supportActive = (sim, d) => !d.owner || !!sim.structure?.has(d.owner);

/**
 * Build the anchor graph for the level as it stands.
 * @returns {{nodes: import('../../engine/structure/anchors.js').AnchorNode[], links: import('../../engine/structure/anchors.js').AnchorLink[]}}
 */
export function supportGraph(sim) {
  const nodes = [], links = [], map = sim.level.map, T = map.tileSize;
  const end = (id, held, x, y) => links.push({ id, held, x0: x, y0: y, x1: x, y1: y });
  // roots: ground (solid tile runs), tree trunks, the house
  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width;) {
      if (map.typeAt(tx, ty) !== 'solid') { tx++; continue; }
      const x0 = tx; while (tx < map.width && map.typeAt(tx, ty) === 'solid') tx++;
      nodes.push({ id: `ground:${x0},${ty}`, root: true, rect: { x: x0 * T, y: ty * T, w: (tx - x0) * T, h: T } });
    }
  }
  const deco = [...sim.world.query('deco')].map((id) => sim.world.get(id, 'deco'));
  for (const d of deco) {
    if (d.type === 'poplar') nodes.push({ id: `tree:${d.id ?? d.x}`, root: true, rect: { x: d.x - d.trunkW / 2, y: -4000, w: d.trunkW, h: d.y + 4000 } });
    else if (d.type === 'oak' || d.type === 'sycamore') nodes.push({ id: `tree:${d.type}@${d.x}`, root: true, rect: { x: d.x - d.trunkW / 2, y: d.canopyY, w: d.trunkW, h: d.y - d.canopyY } }); // M16: the sycamore
    else if (d.type === 'house') nodes.push({ id: 'house', root: true, rect: { x: d.x - 14, y: d.y - d.h - 70, w: d.w + 28, h: d.h + 70 } });
  }
  // pieces: base landings (one-way runs in the level's own rows), built additions' tiles
  const rows = sim.level.def.layers?.[0]?.rows ?? [];
  rows.forEach((row, ty) => {
    for (let tx = 0; tx < row.length;) {
      if (sim.level.def.tileTypes?.[row[tx]] !== 'oneway') { tx++; continue; }
      const x0 = tx; while (tx < row.length && sim.level.def.tileTypes?.[row[tx]] === 'oneway') tx++;
      nodes.push({ id: `deck:${x0},${ty}`, rect: { x: x0 * T, y: ty * T, w: (tx - x0) * T, h: T } });
    }
  });
  for (const n of sim.structure?.nodes() ?? []) {
    n.meta.rects.filter((r) => r.tile).forEach((r, i) => nodes.push({ id: i ? `${n.id}#${i}` : n.id, rect: { x: r.x, y: r.y, w: r.w, h: r.h } }));
  }
  // stair flights rest on whatever their ends touch
  sim.level.ramps.forEach((r, i) => {
    if (r.kind !== 'stair' || r.walkable) return;
    const id = `flight:${i}`;
    nodes.push({ id, seg: { x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1 } });
    end(`${id}:a`, id, r.x0, r.y0); end(`${id}:b`, id, r.x1, r.y1);
  });
  // M14: live limbs are pieces too (a brace kicks onto one, a deck rests on them), grown from their root
  for (const l of sim.limbs ?? []) {
    if (l.flex.broken) continue;
    const d = l.def, id = `limb:${l.id}`;
    nodes.push({ id, seg: { x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1 } });
    end(`${id}:root`, id, d.x0, d.y0);
  }
  // the rope bridge hangs from its two anchors and the stake line
  const A = sim.bridgeAnchor;
  if (A) {
    nodes.push({ id: 'bridge', seg: { x0: A.ax, y0: A.ay, x1: A.bx, y1: A.by } });
    end('bridge:a', 'bridge', A.ax, A.ay); end('bridge:b', 'bridge', A.bx, A.by);
    if (A.stake) links.push({ id: 'bridge:stake', held: 'bridge', x0: A.bx, y0: A.by, x1: A.stake.x, y1: A.stake.y });
  }
  // string lights and support decor
  deco.forEach((d, i) => {
    if (d.type === 'lights' && d.x0 != null) {
      const id = `lights:${i}`;
      nodes.push({ id, seg: { x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1 } });
      end(`${id}:a`, id, d.x0, d.y0); end(`${id}:b`, id, d.x1, d.y1);
    } else if (d.type === 'lights') nodes.push({ id: `lights:${i}`, seg: { x0: d.x, y0: d.y, x1: d.x + d.w, y1: d.y } }); // old straight run: hangs from nothing
    else if (d.type === 'support' && supportActive(sim, d)) {
      links.push({ id: `${d.kind}:${i}`, x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1, kind: d.kind });
      if (d.kind === 'post') { // a post is a piece too (braces can kick onto it); it stands on its foot
        const id = `post:${i}`;
        nodes.push({ id, post: true, seg: { x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1 } });
        end(`${id}:foot`, id, d.x1, d.y1);
      }
    }
  });
  return { nodes, links };
}

/**
 * Solve the graph: which pieces are anchored, which float, which support ends touch nothing.
 * @returns {ReturnType<typeof solveAnchors> & ReturnType<typeof supportGraph>}
 */
export function supportReport(sim) {
  const g = supportGraph(sim);
  return { ...g, ...solveAnchors(g.nodes, g.links, TOL) };
}

/** Debug view: every support line and its two ends, pieces outlined green (held) or red (FLOATING). */
export function drawSupportsDebug(ctx, sim, view) {
  const R = supportReport(sim), X = (v) => Math.round(v - view.x) + 0.5, Y = (v) => Math.round(v - view.y) + 0.5;
  ctx.save(); ctx.lineWidth = 1; ctx.font = '8px monospace';
  for (const n of R.nodes) {
    if (n.root || n.post) continue;
    const ok = R.anchored.has(n.id);
    ctx.strokeStyle = ok ? 'rgba(90,240,120,0.8)' : '#ff3a3a';
    if (n.rect) ctx.strokeRect(X(n.rect.x), Y(n.rect.y), n.rect.w - 1, Math.min(n.rect.h, 12) - 1);
    else { ctx.beginPath(); ctx.moveTo(X(n.seg.x0), Y(n.seg.y0)); ctx.lineTo(X(n.seg.x1), Y(n.seg.y1)); ctx.stroke(); }
    if (!ok) { const x = n.rect ? n.rect.x : Math.min(n.seg.x0, n.seg.x1), y = n.rect ? n.rect.y : Math.min(n.seg.y0, n.seg.y1); ctx.fillStyle = '#ff3a3a'; ctx.fillText('FLOATING', X(x), Y(y) - 4); }
  }
  for (const l of R.links) {
    const bad = R.dangling.includes(l.id);
    ctx.strokeStyle = bad ? '#ff3a3a' : '#ffe060';
    ctx.beginPath(); ctx.moveTo(X(l.x0), Y(l.y0)); ctx.lineTo(X(l.x1), Y(l.y1)); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(X(l.x0) - 2, Y(l.y0) - 2, 4, 4);   // held end
    ctx.fillStyle = bad ? '#ff3a3a' : '#40c0ff'; ctx.fillRect(X(l.x1) - 2, Y(l.y1) - 2, 4, 4); // holder end
  }
  ctx.restore();
}

/** Overlay readout: pieces, supports, floating and dangling counts. */
export function debugSupports(sim, overlay) {
  const R = supportReport(sim), pieces = R.nodes.filter((n) => !n.root && !n.post).length;
  overlay.section('SUPPORTS');
  overlay.value('pieces held', `${pieces - R.floating.length}/${pieces}`);
  overlay.value('supports', R.links.length);
  if (R.floating.length) overlay.value('floating', R.floating.join(' '));
  if (R.dangling.length) overlay.value('dangling', R.dangling.join(' '));
}
