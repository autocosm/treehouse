// Live tree limbs (M13). A `limb` object in level JSON (decor: x0, y0 at the trunk, x1, y1 the tip,
// r its radius) with a `state`:
//   dormant - art only (M9);
//   active  - a flexing surface (engine/world/flex.js) you can stand on; overloading it cracks it;
//   braced  - after a brace addition ({type: 'limbBrace', limb: id}): much stiffer and stronger, no wear;
//   dead    - weak and brittle: it cracks fast under load.
// `prune: true` marks a limb for the saw: hold J with empty hands at its root. A cut or cracked limb
// falls as a branch that hurts Luke (and spooks raccoons) where it lands. Loads: Luke (with what he
// carries). Feel values: tunables.limb. Milestone: M13.

import { createFlex, stepFlex, FLAG } from '../engine.js';
import { hurt } from '../systems/damage.js';

const STATE = { active: { cap: 1, stiff: 1, wear: 1 }, braced: { cap: 'braceMult', stiff: 'braceStiff', wear: 0 }, dead: { cap: 'deadMult', stiff: 1, wear: 'deadWear' } };

/** Make every non-dormant limb in the level a surface. Called once at level start. */
export function spawnLimbs(sim) {
  sim.limbs = [];
  sim.branches = [];
  for (const d of sim.level.def.objects ?? []) if (d.type === 'limb' && d.state && d.state !== 'dormant') addLimb(sim, d);
}

function addLimb(sim, d) {
  const L = sim.T.limb, r = d.r ?? 6;
  const flex = createFlex({ id: d.id, x0: d.x0, y0: d.y0 - r, x1: d.x1, y1: d.y1 - Math.max(1.5, r * 0.35), capacity: L.capacity * (d.capacity ?? 1) * (r / 6) });
  const limb = { id: d.id, def: d, state: d.state, flex, prune: !!d.prune, litter: d.litter ?? 0, cut: 0 };
  setState(sim, limb, d.state);
  sim.limbs.push(limb);
  sim.level.ramps.push(flex);
  return limb;
}

function setState(sim, limb, state) {
  const L = sim.T.limb, S = STATE[state] ?? STATE.active, val = (k) => (typeof k === 'string' ? L[k] : k);
  limb.state = state;
  limb.flex.capacity = L.capacity * (limb.def.capacity ?? 1) * ((limb.def.r ?? 6) / 6) * val(S.cap);
  limb.flex.stiffness = val(S.stiff);
  limb.wear = val(S.wear);
}

/** Addition spawn {type: 'limbBrace', limb}: brace that limb. */
export function braceLimb(sim, s) {
  const limb = sim.limbs?.find((l) => l.id === s.limb);
  if (!limb || limb.flex.broken) return;
  setState(sim, limb, 'braced');
  limb.flex.integrity = 1;
  sim.events.emit('limbBraced', { id: limb.id });
}

/** Drop a limb: off the surface list, a falling branch from where it hung. */
export function dropLimb(sim, limb, why) {
  limb.flex.broken = true;
  const i = sim.level.ramps.indexOf(limb.flex);
  if (i >= 0) sim.level.ramps.splice(i, 1);
  const p = sim.player;
  if (p.ramp === limb.flex) { p.ramp = null; p.fsm.go('fall'); }
  if (p.riding?.surface === limb.flex) p.riding.surface = null;
  const d = limb.def;
  const sawyer = why === 'cut' && Math.abs(p.body.x + p.body.w / 2 - d.x0) <= sim.T.limb.pruneReach + 8; // M14: a cut limb falls away from the one sawing at its root
  sim.branches.push({ def: d, x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1, r: d.r ?? 6, vy: 0, a: 0, spin: (d.x1 > d.x0 ? 1 : -1) * 1.6, landed: false, hurtDone: sawyer, t: 0 });
  sim.say(p, why === 'cut' ? 'Timber!' : 'CRACK!');
  for (const e of sim.world.query('socket')) { const s = sim.world.get(e, 'socket'); s.requires = s.requires.filter((r) => r !== `prune:${limb.id}`); } // M14: out of the way
  sim.events.emit('limbDown', { id: limb.id, why });
}

/** Root of a prunable limb near Luke's feet (for systems/repair.js), or null. */
export function prunableNear(sim, fx, fy) {
  const R = sim.T.limb.pruneReach;
  return sim.limbs?.find((l) => l.prune && !l.flex.broken && Math.abs(fx - l.def.x0) <= R && Math.abs(fy - (l.def.y0 - (l.def.r ?? 6))) <= 40) ?? null;
}

export const limbSystem = {
  name: 'limbs',
  update(sim, dt) {
    if (!sim.limbs) return;
    const L = sim.T.limb, p = sim.player, fx = p.body.x + p.body.w / 2;
    for (const limb of sim.limbs) {
      const f = limb.flex;
      if (f.broken) continue;
      const on = p.ramp === f || (p.riding?.surface === f);
      const loads = on ? [{ x: fx, w: L.playerLoad * (1 + (p.carry?.weight ?? 0)) }] : [];
      const params = { give: L.give, settle: L.settle, swayAmp: L.swayAmp, swayRate: L.swayRate, wearRate: L.wearRate * limb.wear };
      const before = f.integrity;
      if (stepFlex(f, loads, sim.values.wind ?? 0, sim.t, dt, params)) dropLimb(sim, limb, 'crack');
      else if (before >= L.creakAt && f.integrity < L.creakAt) { sim.say(p, 'It creaks...'); sim.events.emit('limbCreak', { id: limb.id }); }
    }
    for (const b of sim.branches) { // falling branches: drop, tumble, hurt on the way down, rest a while, fade
      b.t += dt;
      if (!b.landed) {
        b.vy = Math.min(L.branchMaxFall, b.vy + sim.T.gravity * L.branchGravity * dt);
        const dy = b.vy * dt; b.y0 += dy; b.y1 += dy; b.a += b.spin * dt;
        const lo = Math.min(b.x0, b.x1), hi = Math.max(b.x0, b.x1), bottom = Math.max(b.y0, b.y1);
        const pb = p.body;
        if (!b.hurtDone && pb.x + pb.w > lo && pb.x < hi && bottom >= pb.y && bottom - dy <= pb.y + pb.h) { b.hurtDone = true; hurt(sim, sim.T.damage.branch, 'branch', (lo + hi) / 2); }
        const floor = groundUnder(sim, (lo + hi) / 2, bottom);
        if (bottom >= floor) { const k = floor - bottom; b.y0 += k; b.y1 += k; b.landed = true; sim.camera?.shake(0.3); sim.events.emit('branchLand', { x: (lo + hi) / 2, y: floor }); }
      }
    }
    sim.branches = sim.branches.filter((b) => !b.landed || b.t < L.branchLinger);
  },
};

function groundUnder(sim, x, y) {
  const map = sim.level.map, T = map.tileSize, tx = Math.floor(x / T);
  for (let ty = Math.max(0, Math.floor(y / T)); ty < map.height; ty++) if (map.flagsAt(tx, ty) & (FLAG.SOLID | FLAG.ONEWAY)) return ty * T;
  return map.pixelHeight;
}

/** Debug: flex (dip) and integrity bars at each live limb's tip, stress and state. */
export function debugLimbs(sim, overlay) {
  if (!sim.limbs?.length) return;
  overlay.section('LIMBS');
  for (const l of sim.limbs) {
    const f = l.flex;
    overlay.meter(l.id, f.integrity, { note: `${l.state}${f.broken ? ' DOWN' : ''} stress ${f.stress.toFixed(2)} dip ${f.dip.toFixed(1)}`, color: f.integrity < sim.T.limb.creakAt ? '#ff8a5a' : '#8fe08a' });
    if (!f.broken) overlay.label(l.def.x1 - 20, l.def.y1 - 26, `${l.state} ${Math.round(f.integrity * 100)}%${l.prune ? ' PRUNE' : ''}`);
  }
}

/** Greybox: falling and fallen branches as thick lines about their middle. */
export function drawBranches(ctx, sim, view) {
  ctx.strokeStyle = '#6a6258';
  for (const b of sim.branches ?? []) {
    const cx = (b.x0 + b.x1) / 2 - view.x, cy = (b.y0 + b.y1) / 2 - view.y, hx = (b.x1 - b.x0) / 2, hy = (b.y1 - b.y0) / 2;
    const c = Math.cos(b.landed ? 0 : b.a), s = Math.sin(b.landed ? 0 : b.a);
    ctx.lineWidth = Math.max(2, b.r * 0.8); ctx.beginPath();
    ctx.moveTo(Math.round(cx - hx * c + hy * s), Math.round(cy - hx * s - hy * c)); ctx.lineTo(Math.round(cx + hx * c - hy * s), Math.round(cy + hx * s + hy * c)); ctx.stroke();
  }
  ctx.lineWidth = 1;
}
