// Game glue for the structure engine. Every applied addition becomes a node (load, capacity,
// resting on the additions it requires) whose integrity starts at the socket's build quality.
// Each step: Luke's weight on a piece, rushed-build wear and outside wear (bridge sway, gnawing) feed
// the engine; weak pieces get world markers (and screen-edge arrows in the HUD); a piece at 0
// collapses: its tiles go, debris falls, pieces resting on it collapse too, and its socket reopens.
// Costs no life. Additions without tiles (the bridge) give a px `span` instead. Milestone: M4, M5.
// M10: an addition that lays a stair flight is a node too: Luke's weight counts while he is on the
// flight, a rushed flight wears while he carries a heavy load on it, and a collapse takes the flight out.
// M12: a lumber rack's contents are extra load on its platform; hoisting wears the pulley's rope by stack weight.
// M17: snow loads the roof, rain wears what lies open to it; an addition that `fallsWith` another comes down with it.
// M21: so does the water in the hot tub.
// A lag bolt (bolts.js) stops a piece wearing for good.

import { createStructure, updateIntegrity, collapseNode, stepDebris, FLAG } from '../engine.js';
import { rackLoads } from '../entities/rack.js';
import { stackWeight } from './loads.js';
import { snowLoads } from './cabin.js';
import { rainWear } from './weather.js';
import { shedLoad } from './frame.js';
import { waterLoad } from '../entities/hottub.js';
import { drawBolts, returnBolt } from './bolts.js';

export function createStructureGlue(sim) {
  const S = createStructure();
  sim.structure = S;
  sim.debris = [];
  sim.wear = {};             // id -> { source: rate }, rebuilt every step
  const T = sim.T, ts = sim.level.map.tileSize;

  sim.events.on('additionApplied', ({ def, patched, quality, ramps = [] }) => {
    if (!def.load) return;
    const rects = patched.map((t) => ({ x: t.x * ts, y: t.y * ts, w: t.w * ts, h: t.h * ts, tile: t }));
    if (def.span) rects.push({ ...def.span, tile: null, loose: true }); // no tiles (a rope bridge): a px rect for weight + markers
    for (const r of ramps) rects.push({ x: Math.min(r.x0, r.x1), y: (r.y0 + r.y1) / 2, w: Math.abs(r.x1 - r.x0), h: 8, tile: null, ramp: r }); // M10: marker mid-flight
    S.addNode(def.id, { load: def.load, capacity: def.capacity ?? def.load * 3, supports: def.requires ?? [], integrity: quality ?? 1,
      meta: { rects, quality: quality ?? 1, name: def.name ?? def.id, ramps, fallsWith: def.fallsWith ?? [], metal: !!def.metal, underfoot: false } });
    S.get(def.id).fixed = sim.bolts.set.has(def.id); // a lag bolt from earlier (bolts.js)
  });
  sim.events.on('structure:collapse', ({ id }) => { if (!shedLoad(sim, id, collapse)) collapse(id); }); // M18: an old deck sheds what was built on it

  function collapse(id) {
    const n = S.get(id);
    if (!n) return;
    for (const d of S.dependents(id)) collapse(d.id);   // what rests on it goes too
    for (const d of [...S.nodes()]) if (d.meta.fallsWith.includes(id)) collapse(d.id);
    sim.level.map.unpatch(n.meta.rects.filter((r) => r.tile).map((r) => r.tile));
    for (const r of n.meta.ramps ?? []) { const i = sim.level.ramps.indexOf(r); if (i >= 0) sim.level.ramps.splice(i, 1); } // M10: the flight goes
    if (sim.player.ramp && n.meta.ramps?.includes(sim.player.ramp)) sim.player.fsm.go('fall');
    sim.debris.push(...collapseNode(n.meta.rects, sim.rng).debris);
    S.removeNode(id);
    returnBolt(sim, id);
    sim.applied = sim.applied.filter((a) => a !== id);
    for (const sid of sim.world.query('socket')) {
      const s = sim.world.get(sid, 'socket');
      if (s.addition === id) { s.filled = false; s.have = 0; s.quality = 1; }
    }
    sim.complete = false;
    sim.camera?.shake(0.6);
    sim.say(sim.player, 'It came down!');
    sim.events.emit('collapsed', { id });
  }

  return {
    name: 'structure',
    update(sim, dt) {
      const p = sim.player;
      // Luke's weight on the piece he stands on
      const fx = p.body.x + p.body.w / 2, fy = p.body.y + p.body.h;
      const racked = rackLoads(sim), snow = snowLoads(sim), water = waterLoad(sim), c = sim.pulley; // M12: rack contents load their platform; hoisting wears the pulley rope
      for (const n of S.nodes()) {
        const onFlight = !!p.ramp && !!n.meta.ramps?.includes(p.ramp);
        const on = onFlight || (p.onGround && n.meta.rects.some((r) => !r.ramp && fx >= r.x && fx <= r.x + r.w && (r.loose ? fy >= r.y - 4 && fy <= r.y + 80 : Math.abs(fy - r.y) < 2)));
        n.meta.underfoot = on;
        S.setExtra(n.id, (on ? T.structure.playerLoad * (1 + (p.carry?.weight ?? 0)) : 0) + (racked[n.id] ?? 0) + (snow[n.id] ?? 0) + (water[n.id] ?? 0));
        const w = (sim.wear[n.id] ??= {});
        w.rope = c && c.node === n.id && c.hoisting ? T.load.ropeWear * stackWeight(T, c.stack) : 0;
        w.rushed = n.meta.quality < 1 ? T.haste.rushedWear * (1 - n.meta.quality) * 0.1 : 0;
        w.rain = rainWear(sim, n);
        // M10 (Q1.2): a rushed flight wears under a heavy load (beam traffic)
        w.rushedLoad = onFlight && n.meta.quality < 1 && (p.carry?.weight ?? 0) >= T.structure.heavyLoad ? T.structure.rushedStairWear * (1 - n.meta.quality) : 0;
      }
      S.recompute();
      updateIntegrity(S, sim.wear, T.structure, dt, sim.events);
      stepDebris(sim.debris, T.structure.collapseGravity, dt, (x, y) => floorAt(sim.level.map, x, y));
    },
  };
}

/** y of the first standable tile top at or below y in column x. */
function floorAt(map, x, y) {
  const T = map.tileSize, tx = Math.floor(x / T);
  for (let ty = Math.max(0, Math.floor(y / T)); ty < map.height + 2; ty++) if (map.flagsAt(tx, ty) & (FLAG.SOLID | FLAG.ONEWAY)) return ty * T;
  return map.pixelHeight + 200;
}

/** Weak pieces for markers and repair: [{id, x, y, integrity}] (marker at the middle of the piece). */
export function weakSpots(sim) {
  const out = [];
  for (const n of sim.structure.nodes()) {
    if (n.integrity >= sim.T.structure.weakAt || !n.meta.rects.length) continue;
    const r = n.meta.rects[0];
    if (n.id === sim.bridge?.node) { const x = r.x + r.w / 2; out.push({ id: n.id, x, y: sim.bridge.surface.heightAt(x), integrity: n.integrity }); continue; } // M21: on the planks where they hang, or no one could reach it
    out.push({ id: n.id, x: r.x + r.w / 2, y: r.y + Math.max(0, r.h - (r.tile ? sim.level.map.tileSize : r.h)), integrity: n.integrity }); // a wall is mended from its foot
  }
  return out;
}

/** Greybox debris (unless the art kit draws it), wear shading, weak-spot markers. */
const DECK_H = 17; // px: flooring, joists and beam (art/bake-ground.js DECK)
export function drawStructure(ctx, sim, view, t, artDebris = false) {
  if (!artDebris) for (const d of sim.debris) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, d.life);
    ctx.translate(Math.round(d.x + d.w / 2 - view.x), Math.round(d.y + d.h / 2 - view.y));
    ctx.rotate(d.a);
    ctx.fillStyle = '#b08a5a'; ctx.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);
    ctx.restore();
  }
  for (const n of sim.structure.nodes()) {   // wear shading on built pieces
    const dmg = 1 - n.integrity;
    if (dmg < 0.05) continue;
    ctx.fillStyle = `rgba(40,20,10,${(dmg * 0.6).toFixed(2)})`;
    for (const r of n.meta.rects) if (!r.ramp) ctx.fillRect(Math.round(r.x - view.x), Math.round(r.y - view.y), r.w, r.tile && artDebris ? DECK_H : 6);
  }
  drawBolts(ctx, sim, view);
  const on = Math.floor(t * 2.5) % 2 === 0;
  for (const w of weakSpots(sim)) {
    const x = Math.round(w.x - view.x), y = Math.round(w.y - view.y);
    ctx.fillStyle = on ? '#ffb45a' : '#ff6a4a';
    ctx.fillRect(x - 5, y - 30, 10, 14); ctx.fillStyle = '#2a2236'; ctx.fillRect(x - 1, y - 28, 2, 7); ctx.fillRect(x - 1, y - 19, 2, 2);
  }
}

export function debugStructure(sim, overlay) {
  overlay.section('STRUCTURES');
  for (const n of sim.structure.nodes()) {
    overlay.meter(n.id.replace(/^l\d-/, ''), n.integrity, { note: `${n.carried.toFixed(0)}/${n.capacity}` });
    const r = n.meta.rects[0];
    if (r) overlay.label(r.x, r.y + 10, `${n.id} i${n.integrity.toFixed(2)} ${n.carried.toFixed(0)}/${n.capacity}`);
  }
}
