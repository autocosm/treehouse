// Carrying and building: one item at a time; weight scales the carry penalties; heavy items can't go
// up ladders. Resolves the one interaction in reach each step and shows its prompt (key + verb):
// take / drop / build (hold) / cut (hold tool at the saw) / restock. Milestone: M3. M5: rope-only
// sockets (accepts null, built empty-handed), rope at the toolbox (levels with supplies.rope), the
// pulley crate and the board (ride / carry). M11: a plank in hand rides the board (board.haul).
// M12: the crate stacks (entities/pulley.js), lumber racks and the tool bucket hook in here; S + L
// at a toolbox picks it up (heavy: no ladders, no board); it restocks again once set on a workbench
// socket or back down where it started. M16: the lumber cart, the truck's tailgate and the zip line's top hook in too. M18: so do the elevator and the fire pole. M19: the drums and the bolt bench. M20: the pizza oven, the bench at the movie and the antenna. M21: the hot tub's tap.

import { socketOpen } from '../entities/socket.js';
import { spawnItem } from '../entities/material.js';
import { rampEndNear } from '../engine.js';
import { pulleyInteract } from '../entities/pulley.js';
import { spareOf } from './objectives.js';
import { boardInteract } from '../entities/board.js';
import { powerInteract, powerReady, finishPull } from './power.js';
import { rackInteract } from '../entities/rack.js';
import { bucketInteract } from '../entities/bucket.js';
import { spawnStation } from '../entities/stations.js';
import { bedInteract } from './workday.js';
import { cartInteract } from '../entities/cart.js';
import { zipInteract } from '../entities/zipline.js';
import { elevatorInteract } from '../entities/elevator.js';
import { poleInteract } from '../entities/firepole.js';
import { truckInteract } from './deliveries.js';
import { drumsInteract } from '../entities/drums.js';
import { benchInteract, finishBenchBolt } from './workshop.js';
import { shortOf, payFor } from './bolts.js';
import { serveInteract } from './movie.js';
import { ovenInteract } from '../entities/oven.js';
import { hottubInteract } from '../entities/hottub.js';
import { antennaInteract, finishAntenna } from '../entities/antenna.js';

const HANDS_BUSY = new Set(['ride', 'zip', 'lift', 'pole']); // player states with nothing to interact with
const near = (fx, fy, x0, x1, y, reach) => fx >= x0 - reach && fx <= x1 + reach && Math.abs(fy - y) <= 40;

/** Drop the carried item at Luke's feet with a little toss. */
export function dropCarried(sim, toss = 0) {
  const p = sim.player;
  if (!p.carry) return;
  const at = p.carry.from;
  if (p.carry.kind === 'toolbox' && at && Math.abs(p.body.x + p.body.w / 2 - at.x) <= sim.T.load.homeReach && Math.abs(p.body.y + p.body.h - at.y) < 40) {
    spawnStation(sim.world, { type: 'toolbox', x: at.x - 15, y: at.y }); p.carry = null; return; // back where it started: on its old spot
  }
  if (p.carry.kind === 'toolbox' && p.onGround) { // Mike (2026-12-22): set down anywhere, it is a toolbox again: L restocks, S + L lifts it
    spawnStation(sim.world, { type: 'toolbox', x: p.body.x + p.body.w / 2 + p.facing * 20 - 15, y: p.body.y + p.body.h }); p.carry = null; return;
  }
  const id = spawnItem(sim.world, p.carry.kind, p.body.x + p.body.w / 2 + p.facing * 20, p.body.y + p.body.h - 20, p.carry.home);
  const b = sim.world.get(id, 'body'); b.vx = toss; b.vy = -120;
  if (p.carry.kind === 'board') sim.world.get(id, 'board').charge = p.carry.charge ?? 1;
  if (p.carry.kind === 'toolbox' || p.carry.kind === 'bucket') Object.assign(sim.world.get(id, 'item'), { from: p.carry.from, nails: p.carry.nails }); // keep where it came from / what's in it
  p.carry = null;
}

function setMods(p, T) {
  const C = T.carry;
  const w = (p.carry?.weight ?? 0);
  p.mods.speed = Math.pow(C.speedMult, w) * (p.exhausted ? T.stamina.exhaustedSpeed : 1) * (p.slow?.foot ?? 1) * (p.iceMult ?? 1) * (p.clung ? T.raccoon.clingSlow : 1); // M16: mud; M17: icy stairs
  p.mods.jump = Math.pow(C.jumpMult, w);
  p.mods.climb = Math.pow(C.climbMult, w);
  p.mods.accel = Math.pow(C.accelMult, w);
  p.canJump = !p.exhausted;
  p.canClimb = !p.exhausted && !(p.carry && p.carry.weight > C.ladderMaxWeight);
}

function finishAction(sim, a) {
  const p = sim.player, T = sim.T;
  if (a.type === 'build') {
    const s = a.target;
    payFor(sim, s);
    s.have++;
    s.quality = Math.min(s.quality, a.quality);
    if (s.accepts) p.carry = null; // rope-only sockets (accepts null) are built empty-handed
    sim.prompts.used(s.verb);
    if (s.have >= s.need) {
      s.filled = true;
      sim.applyAddition(s.addition, s.quality);
      sim.events.emit('socketFilled', { socket: s, x: p.body.x + p.body.w / 2, y: p.body.y + p.body.h });
    }
  } else if (a.type === 'pull') {
    finishPull(sim);
  } else if (a.type === 'bolt') {
    finishBenchBolt(sim); // M19
  } else if (a.type === 'antenna') {
    finishAntenna(sim); // M20
  } else if (a.type === 'saw') {
    p.carry = null;
    const st = a.target;
    for (let i = 0; i < 2; i++) spawnItem(sim.world, 'plank', st.x + 14 + i * 32, st.y - 30, null);
    sim.prompts.used('Cut');
    sim.say(p, 'Two planks.');
  }
  void T;
}

export const carryingSystem = {
  name: 'carrying',
  update(sim, dt) {
    const { player: p, T, input: I, world } = sim;
    setMods(p, T);
    p.drumming = false;
    p.cranking = null; // the hoist Luke is winding this step (pulley.js)
    if (HANDS_BUSY.has(p.fsm.state) || p.offBoard) { p.locked = false; p.offBoard = false; return; }
    const fx = p.body.x + p.body.w / 2, fy = p.body.y + p.body.h;
    const head = { x: fx, y: p.body.y - T.ui.labelRise };
    p.nearSupplies = false;

    // ---- a timed action in progress (hold to keep going, release to cancel)
    if (p.action) {
      const a = p.action;
      const key = a.type === 'saw' ? 'tool' : 'interact';
      if (!I.held(key)) { p.action = null; p.locked = false; return; }
      a.t += dt;
      sim.noise?.(a.type === 'saw' || a.type === 'bolt' ? T.neighbor.sawNoise * dt : T.neighbor.buildNoise * dt);
      if (a.t >= a.dur) { p.action = null; p.locked = false; finishAction(sim, a); }
      return;
    }
    p.locked = p.koT > 0; // out cold
    if (p.locked) return;
    const grounded = p.onGround && p.fsm.state !== 'climb';

    // ---- sockets, stations, items, piles in reach (first match wins)
    let sock = null;
    for (const id of world.query('socket')) {
      const s = world.get(id, 'socket');
      if (s.play || !socketOpen(world, s) || !near(fx, fy, s.x, s.x + s.w, s.y, T.build.socketReach)) continue;
      const fits = s.accepts ? s.accepts === p.carry?.kind : !p.carry;
      if (!sock || fits) sock = s; // prefer the socket that takes what's in hand (sockets can be side by side)
      if (fits) break;
    }
    if (sock) p.nearSupplies = true;
    let tool = null;
    for (const id of world.query('station')) { const s = world.get(id, 'station'); if (near(fx, fy, s.x, s.x + s.w, s.y, T.supplies.toolboxReach)) tool = s; }
    if (tool?.type === 'toolbox') p.nearSupplies = true;

    if (drumsInteract(sim, head, fx, fy, grounded, dt)) return; // M19
    if (sim.power?.tripped && powerInteract(sim, head, fx, fy, grounded)) return; // a tripped breaker comes before the dead winch beside it
    if (pulleyInteract(sim, head, fx, fy, grounded, dt)) return;
    if (powerInteract(sim, head, fx, fy, grounded)) return;
    if (bucketInteract(sim, head, fx, fy, grounded, dt)) return;
    if (rackInteract(sim, head, fx, fy, grounded)) return;
    const buildable = sock && grounded && (sock.accepts ? sock.accepts === p.carry?.kind : !p.carry);
    if (buildable) {
      const short = shortOf(sim, sock);
      if (short) { sim.prompts.show('L', short[0] === 'bolts' ? 'Need a lag bolt' : `Need ${short[1]} ${short[0]}`, head, true); return; }
      if (sock.needsPower && !powerReady(sim)) { sim.prompts.show('L', sim.power?.tripped ? 'Breaker tripped' : 'No power yet', head, true); return; }
      sim.prompts.show('L', sock.verb, head);
      if (I.pressed('interact')) {
        const rushed = p.haste;
        p.action = { type: 'build', t: 0, dur: (sock.time ?? T.build.placeTime) * (1 - T.haste.buildSpeedGain * rushed), target: sock,
          quality: 1 - T.haste.buildQualityLoss * rushed };
        p.locked = true; p.body.vx = 0;
      }
      return;
    }
    if (benchInteract(sim, head, fx, fy, grounded)) return; // M19
    if (serveInteract(sim, head, fx, fy, grounded) || ovenInteract(sim, head, fx, fy, grounded) || antennaInteract(sim, head, fx, fy, grounded)) return; // M20
    if (hottubInteract(sim, head, fx, fy, grounded)) return; // M21
    if (zipInteract(sim, head, fx, fy, grounded)) return; // M16
    if (elevatorInteract(sim, head, fx, fy, grounded)) return; // M18
    if (poleInteract(sim, head, fx, fy, grounded)) return;
    if (truckInteract(sim, head, fx, fy, grounded)) return;
    if (cartInteract(sim, head, fx, fy, grounded)) return;
    if (p.carry) {
      if (tool?.type === 'saw' && p.carry.kind === 'beam' && grounded) {
        if (spareOf(sim, 'beam') < 1) { sim.prompts.show('J', 'Needed for the build', head, true); return; } // no spare: cutting would strand the goal
        sim.prompts.show('J', 'Cut', head);
        if (I.pressed('tool')) { p.action = { type: 'saw', t: 0, dur: T.saw.cutTime, target: tool }; p.locked = true; p.body.vx = 0; p.facing = Math.sign(tool.x + tool.w / 2 - fx) || p.facing; }
        return;
      }
      if (grounded && sim.T.board.haul[p.carry.kind]) { // M11: a plank in hand can ride the board
        for (const id of world.query('item', 'board')) {
          const b = world.get(id, 'body');
          if (near(fx, fy, b.x, b.x + b.w, b.y + b.h, T.carry.reach) && boardInteract(sim, id, head)) return;
        }
      }
      if (p.carry.kind === 'panel' && grounded && sim.wind.gust > sim.T.panel.warnGust && p.sail > 1) { sim.prompts.show('S', 'Hold it flat', head); return; } // M17
      if (p.ladderBlocked) { sim.prompts.show('W', 'Too heavy', head, true); return; }
      if (grounded && Math.abs(p.body.vx) < 10) sim.prompts.show('L', 'Drop', head);
      if (I.pressed('interact') && grounded) { dropCarried(sim); sim.prompts.used('Drop'); }
      return;
    }

    if (!grounded) return;
    if (bedInteract(sim, head, fx, fy)) return; // evenings, at the house door
    const S = T.supplies, rope = !!sim.level.def.supplies?.rope, tape = !!sim.level.def.supplies?.tape; // L3 on: rope; L4 on: electrical tape
    const full = p.inv.nails >= S.nailsMax && (!rope || p.inv.rope >= S.ropeMax) && (!tape || p.inv.tape >= S.tapeMax);
    if (tool?.type === 'toolbox' && (!full || I.held('down'))) { // full and not carrying it off: items beside it come first
      if (I.held('down')) { // M12: pick the toolbox up (one portable toolbox, Q5.1 default)
        sim.prompts.show('L', 'Carry toolbox', head);
        if (I.pressed('interact')) {
          for (const id of world.query('station')) if (world.get(id, 'station') === tool) world.despawn(id);
          p.carry = { kind: 'toolbox', weight: T.materials.toolbox, home: null, from: { x: tool.x + tool.w / 2, y: tool.y } };
          sim.prompts.used('Carry toolbox');
        }
        return;
      }
      sim.prompts.show('L', 'Restock (S+L carry)', head);
      if (I.pressed('interact')) {
        p.inv.nails = S.nailsMax;
        if (rope) p.inv.rope = S.ropeMax;
        if (tape) p.inv.tape = S.tapeMax;
        sim.prompts.used('Restock (S+L carry)'); sim.say(p, tape ? 'Nails, rope, tape.' : rope ? 'Nails and rope.' : 'Nails.');
      }
      return;
    }
    const atPile = [...world.query('pile')].some((id) => { const pl = world.get(id, 'pile'); return pl.count > 0 && near(fx, fy, pl.x, pl.x + pl.w, pl.y, 8); });
    for (const id of world.query('item', 'body')) {
      const b = world.get(id, 'body');
      if (!near(fx, fy, b.x, b.x + b.w, b.y + b.h, T.carry.reach)) continue;
      const it = world.get(id, 'item');
      if (it.kind === 'board') { if (atPile) continue; boardInteract(sim, id, head); return; } // a board parked at a pile doesn't hide the pile
      sim.prompts.show('L', 'Take', head);
      if (I.pressed('interact')) { p.carry = { kind: it.kind, weight: T.materials[it.kind] ?? 0.5, home: it.home, from: it.from, nails: it.nails }; world.despawn(id); sim.prompts.used('Take'); }
      return;
    }
    for (const id of world.query('pile')) {
      const pl = world.get(id, 'pile');
      if (pl.count <= 0 || !near(fx, fy, pl.x, pl.x + pl.w, pl.y, 8)) continue;
      sim.prompts.show('L', 'Take', head);
      if (I.pressed('interact')) { pl.count--; p.carry = { kind: pl.kind, weight: T.materials[pl.kind] ?? 0.5, home: id }; sim.prompts.used('Take'); }
      return;
    }
    if (rampEndNear(p.ramps, fx, fy, T.slope.footReach, 'foot', 'stair')) { sim.prompts.show('W', 'Up', head); return; }
    if (rampEndNear(p.ramps, fx, fy, T.slope.footReach, 'top', 'stair')) sim.prompts.show('S', 'Down', head);
  },
};
