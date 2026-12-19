// Fixed stations: lumber pile (take an item while count > 0), toolbox (restock supplies), saw (hold
// the tool key with a beam to cut it into 2 planks), plus greybox decor (house, playhouse, oak).
// Milestone: M3. M5: the ground outlet (charges the board) and the hammock are decor here.
// M9: the stair tree (poplar), its dormant limbs and the supports (posts, ledgers, braces, hooks).
// M12: toolboxes can be carried off (systems/carrying.js) and set back on a workbench (`bench` decor).

import { lightsPath, supportActive } from '../systems/supports.js';

export function spawnStation(world, def) {
  const { type, x, y } = def;
  if (type === 'lumberPile') return world.spawn({ pile: { kind: def.material, count: def.count, x, y, w: def.w ?? 96, curb: !!def.curb } }, ['pile']); // M11: curb piles take the deliveries
  if (type === 'toolbox' || type === 'saw') return world.spawn({ station: { type, x, y, w: type === 'saw' ? 60 : 30 } }, ['station']);
  return world.spawn({ deco: { ...def } }, ['deco']);
}

/** Greybox drawing for piles, stations and decor. */
export function drawStations(ctx, world, view, layer, sim = null) {
  const X = (v) => Math.round(v - view.x), Y = (v) => Math.round(v - view.y);
  if (layer === 'back') {
    for (const id of world.query('deco')) {
      const d = world.get(id, 'deco');
      if (d.type === 'house') {
        ctx.fillStyle = '#8a7a9a'; ctx.fillRect(X(d.x), Y(d.y - d.h), d.w, d.h);
        ctx.fillStyle = '#6a5a7a'; ctx.beginPath(); ctx.moveTo(X(d.x - 12), Y(d.y - d.h)); ctx.lineTo(X(d.x + d.w / 2), Y(d.y - d.h - 70)); ctx.lineTo(X(d.x + d.w + 12), Y(d.y - d.h)); ctx.fill();
        ctx.fillStyle = '#4a3a2a'; ctx.fillRect(X(d.x + d.w - 70), Y(d.y - 64), 30, 64);
        ctx.fillStyle = '#f0e0a0'; ctx.fillRect(X(d.x + 30), Y(d.y - d.h + 30), 40, 30);
      } else if (d.type === 'oak') {
        ctx.fillStyle = '#3a5a32'; ctx.beginPath(); ctx.ellipse(X(d.x), Y(d.canopyY), d.canopyW / 2, d.canopyH / 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5a4030'; ctx.fillRect(X(d.x - d.trunkW / 2), Y(d.canopyY), d.trunkW, d.y - d.canopyY);
      } else if (d.type === 'playhouse') {
        ctx.fillStyle = '#e8d0c8'; ctx.fillRect(X(d.x), Y(d.y - 96), 112, 96);
        ctx.fillStyle = '#c86a8a'; ctx.fillRect(X(d.x + 40), Y(d.y - 52), 28, 52);
        ctx.fillStyle = '#a85a5a'; ctx.beginPath(); ctx.moveTo(X(d.x - 8), Y(d.y - 96)); ctx.lineTo(X(d.x + 56), Y(d.y - 140)); ctx.lineTo(X(d.x + 120), Y(d.y - 96)); ctx.fill();
      } else if (d.type === 'poplar') {
        ctx.fillStyle = '#6a6258'; ctx.fillRect(X(d.x - d.trunkW / 2), Math.max(0, Y(-40)), d.trunkW, Y(d.y) - Math.max(0, Y(-40)));
        ctx.fillStyle = '#3a5a32'; ctx.beginPath(); ctx.ellipse(X(d.x), Y(d.canopyY - 60), 130, 80, 0, 0, Math.PI * 2); ctx.fill();
      } else if (d.type === 'limb') { // M13: a live limb bends with its flex; a fallen one is a branch (play scene)
        const f = sim?.limbs?.find((q) => q.id === d.id)?.flex, off = f ? f.dip + f.sway : 0;
        if (!f?.broken) { ctx.strokeStyle = '#6a6258'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X(d.x0), Y(d.y0)); ctx.quadraticCurveTo(X((d.x0 + d.x1) / 2), Y((d.y0 + d.y1) / 2), X(d.x1), Y(d.y1 + off)); ctx.stroke(); ctx.lineWidth = 1; }
      } else if (d.type === 'sign' || d.type === 'lights') {
        ctx.fillStyle = d.type === 'sign' ? '#d8c8a0' : '#f0e060';
        if (d.type === 'sign') { ctx.fillRect(X(d.x - 2), Y(d.y - 40), 4, 40); ctx.fillRect(X(d.x - 24), Y(d.y - 44), 48, 18); }
        else for (const q of lightsPath(d)) ctx.fillRect(X(q.x), Y(q.y), 4, 4);
      } else if (d.type === 'outlet') {
        ctx.fillStyle = '#d8d8d0'; ctx.fillRect(X(d.x - 6), Y(d.y - 18), 12, 18); ctx.fillStyle = '#2a2236'; ctx.fillRect(X(d.x - 3), Y(d.y - 13), 2, 4); ctx.fillRect(X(d.x + 1), Y(d.y - 13), 2, 4);
      } else if (d.type === 'support' && (!sim || supportActive(sim, d))) {
        ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = d.kind === 'brace' ? 3 : 5; ctx.beginPath(); ctx.moveTo(X(d.x0), Y(d.y0)); ctx.lineTo(X(d.x1), Y(d.y1)); ctx.stroke(); ctx.lineWidth = 1;
      } else if (d.type === 'bench') { // M12 workbench
        ctx.fillStyle = '#a07a4a'; ctx.fillRect(X(d.x), Y(d.y - 19), d.w ?? 44, 4); ctx.fillRect(X(d.x + 3), Y(d.y - 16), 3, 16); ctx.fillRect(X(d.x + (d.w ?? 44) - 6), Y(d.y - 16), 3, 16);
      } else if (d.type === 'hammock') {
        ctx.strokeStyle = '#e07a6a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(d.x), Y(d.y - 40)); ctx.quadraticCurveTo(X(d.x + d.w / 2), Y(d.y - 4), X(d.x + d.w), Y(d.y - 40)); ctx.stroke(); ctx.lineWidth = 1;
      }
    }
    return;
  }
  for (const id of world.query('pile')) {
    const p = world.get(id, 'pile');
    ctx.fillStyle = p.kind === 'plank' ? '#e0b880' : '#c89a5a';
    for (let i = 0; i < p.count; i++) ctx.fillRect(X(p.x + (i % 2) * 8), Y(p.y - 9 - i * 9), p.w - 8, 8);
  }
  for (const id of world.query('station')) {
    const s = world.get(id, 'station');
    if (s.type === 'toolbox') { ctx.fillStyle = '#c04a3a'; ctx.fillRect(X(s.x), Y(s.y - 20), 30, 20); ctx.fillStyle = '#2a2236'; ctx.fillRect(X(s.x + 10), Y(s.y - 24), 10, 4); }
    else { ctx.fillStyle = '#8a6a4a'; ctx.fillRect(X(s.x), Y(s.y - 28), 60, 6); ctx.fillRect(X(s.x + 6), Y(s.y - 22), 4, 22); ctx.fillRect(X(s.x + 50), Y(s.y - 22), 4, 22); ctx.fillStyle = '#b0b8c0'; ctx.fillRect(X(s.x + 22), Y(s.y - 40), 16, 12); }
  }
}
