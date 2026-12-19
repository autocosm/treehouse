// Rope bridge (L3), built in three sockets: anchor ropes (rope), planks (3 planks), railing (rope).
// The planks are a verlet chain (engine/world/verlet.js) pushed into level.ramps as a walkable
// surface, so Luke walks it like terrain. Each step: wind lifts the chain, Luke's weight pulls it
// down, and the motion gives a 0..1 sway. Sway over the threshold wears the planks and makes Luke
// stumble (a carried item drops) unless he braces on the railing (hold S): bracing stops the wind
// push, but without gloves the rope burns every braceTime. Anchor ropes are tied to a ground stake
// that a raccoon can gnaw. Milestone: M5.

import { createChain, stepChain, applyLoad, chainHeightAt, chainSway } from '../engine.js';
import { hurt } from '../systems/damage.js';

/** Anchor ropes: remember the two ends and the ground stake (no physics yet). */
export function spawnAnchor(sim, s) {
  sim.bridgeAnchor = { ax: s.ax, ay: s.ay, bx: s.bx, by: s.by, stake: s.stake ?? null };
}

/** The planks: a chain between the anchor ends, walkable. */
export function spawnBridge(sim, s, addition) {
  const A = sim.bridgeAnchor, B = sim.T.bridge;
  if (!A) { console.warn('[bridge] planks without anchor'); return null; }
  const chain = createChain({ ax: A.ax, ay: A.ay, bx: A.bx, by: A.by, segments: s.segments ?? B.segments, slack: B.slack });
  for (let i = 0; i < 180; i++) stepChain(chain, B, 1 / 60);        // settle into its hang before anyone sees it
  for (const q of chain.points) { q.ox = q.x; q.oy = q.y; }
  chain.motion = 0;
  const surface = { kind: 'bridge', walkable: true, x0: A.ax, y0: A.ay, x1: A.bx, y1: A.by, heightAt: (x) => chainHeightAt(chain, x) };
  sim.level.ramps.push(surface);
  sim.bridge = { chain, surface, node: addition.id, railing: false, sway: 0, braceT: 0, stumbleT: 0 };
  return sim.bridge;
}

export function spawnRailing(sim) { if (sim.bridge) sim.bridge.railing = true; }

/** Take the bridge out (its node collapsed). */
export function removeBridge(sim) {
  const br = sim.bridge;
  if (!br) return;
  sim.level.ramps.splice(sim.level.ramps.indexOf(br.surface), 1);
  if (sim.player.ramp === br.surface) sim.player.fsm.go('fall');
  sim.bridge = null;
}

export const onBridge = (sim) => !!sim.bridge && sim.player.ramp === sim.bridge.surface && sim.player.fsm.state === 'ramp';

export const bridgeSystem = {
  name: 'bridge',
  update(sim, dt) {
    const br = sim.bridge, p = sim.player;
    p.bracing = false;
    if (!br) return;
    const B = sim.T.bridge, W = sim.T.wind;
    const on = onBridge(sim);
    if (on) {
      const fx = p.body.x + p.body.w / 2;
      const weight = 1 + (p.carry?.weight ?? 0);
      applyLoad(br.chain, fx, B.loadPull * weight * (p.onGround && p.body.vx ? 1 : 0.8));
    }
    const wind = sim.wind?.value ?? 0, gust = sim.wind?.gust ?? 0;
    stepChain(br.chain, B, dt, (i, q) => -B.windLift * (wind * 0.4 + gust) * Math.sin(i * 1.7 + sim.t * 6) * 0.5);
    br.sway = chainSway(br.chain);
    sim.values.sway = br.sway;
    // brace on the railing: S while on the bridge
    p.bracing = on && br.railing && sim.input.held('down') && !p.locked;
    if (p.bracing) {
      p.windPush = 0;
      br.braceT += dt;
      if (br.braceT >= W.braceTime) {
        br.braceT = 0;
        if (!p.armor.gloves) hurt(sim, sim.T.damage.ropeBurn, 'ropeBurn', null);
      }
    } else br.braceT = 0;
    // wear and stumbles from sway
    const over = br.sway > B.swayThreshold;
    (sim.wear[br.node] ??= {}).sway = over ? B.swayWear * (p.bracing ? B.braceSway : 1) : 0;
    br.stumbleT = Math.max(0, br.stumbleT - dt);
    if (on && over && !p.bracing && p.carry && br.stumbleT <= 0) {
      br.stumbleT = B.stumbleCooldown;
      sim.say(p, br.railing ? 'Whoa! (hold S)' : 'Whoa!');
      sim.dropCarried(0);
    }
  },
};

/** Greybox: anchor ropes, planks along the chain, railing rope, the stake. */
export function drawBridge(ctx, sim, view) {
  const A = sim.bridgeAnchor;
  if (!A) return;
  const X = (x) => Math.round(x - view.x), Y = (y) => Math.round(y - view.y);
  ctx.strokeStyle = '#d8c090'; ctx.lineWidth = 1;
  const br = sim.bridge;
  const pts = br ? br.chain.points : [{ x: A.ax, y: A.ay }, { x: (A.ax + A.bx) / 2, y: (A.ay + A.by) / 2 + 30 }, { x: A.bx, y: A.by }];
  ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(X(q.x), Y(q.y) + 2) : ctx.moveTo(X(q.x), Y(q.y) + 2))); ctx.stroke();
  if (A.stake) {
    ctx.beginPath(); ctx.moveTo(X(A.bx), Y(A.by)); ctx.lineTo(X(A.stake.x), Y(A.stake.y)); ctx.stroke();
    ctx.fillStyle = '#7a5a3a'; ctx.fillRect(X(A.stake.x) - 3, Y(A.stake.y) - 12, 6, 12);
  }
  if (!br) return;
  ctx.fillStyle = '#b08a5a';
  const P = br.chain.points;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1];
    ctx.save(); ctx.translate(X((a.x + b.x) / 2), Y((a.y + b.y) / 2)); ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
    ctx.fillRect(-(b.x - a.x) / 2 + 1, 0, b.x - a.x - 2, 5); ctx.restore();
  }
  if (br.railing) {
    ctx.strokeStyle = '#e8d8a8';
    ctx.beginPath(); P.forEach((q, i) => (i ? ctx.lineTo(X(q.x), Y(q.y) - 34) : ctx.moveTo(X(q.x), Y(q.y) - 34))); ctx.stroke();
    for (const q of P) { ctx.beginPath(); ctx.moveTo(X(q.x), Y(q.y)); ctx.lineTo(X(q.x), Y(q.y) - 34); ctx.stroke(); }
  }
}

/** Debug view: chain points, sway, brace timer. */
export function debugBridge(sim, overlay) {
  const br = sim.bridge;
  if (!br) return;
  for (const q of br.chain.points) overlay.box(q.x - 2, q.y - 2, 4, 4, q.pinned ? '#f0f' : '#0ff');
  overlay.section('BRIDGE');
  overlay.meter('sway', br.sway, { color: '#e0a04a' });
  overlay.value('bracing', `${sim.player.bracing ? 'yes' : 'no'} ${br.braceT.toFixed(1)}`);
}
