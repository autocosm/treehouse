// Crows (M14, Level 5), a nuisance that steals shiny supplies. A crow perches in a canopy (level
// object crowSpawn {x, y, yard: [x0, x1]}). By day, every so often it picks a mark in range: Luke
// when he has nails or tape on him, or a tool bucket hung up top with nails in it. It swoops
// (straight flight with a flap bob), grabs (`steal` nails, else 1 tape; from the bucket, its nails),
// flies off and drops the loot somewhere in its yard span as a shiny pickup that gives them back when
// Luke walks over it, then flies home. A swing in reach shoos it: a swooping crow leaves with nothing,
// a crow carrying loot drops it there. It sulks a while either way. Crows roost at night.
// Feel values: tunables.crow. Debug view: state, loot and the drop point. Milestone: M14.

import { FLAG } from '../engine.js';
import { blowOf, struck, spook, shoo, calm } from '../systems/foes.js';

/** @param {object} sim @param {{x: number, y: number, yard?: number[]}} def */
export function spawnCrow(sim, def) {
  const C = sim.T.crow;
  const c = { kind: 'crow', x: def.x, y: def.y, home: { x: def.x, y: def.y }, yard: def.yard ?? [def.x - 600, def.x + 600],
    state: 'perch', face: -1, cool: C.firstDelay * (0.7 + 0.6 * sim.rng.next()), t: 0, loot: null, drop: null, mark: null, steals: 0, sim };
  sim.world.spawn({ crow: c }, ['crow']);
  sim.events.on('swing', (s) => {
    if (c.state !== 'swoop' && c.state !== 'carry') return;
    const dx = c.x - s.x, dy = c.y - (s.y - 34);
    if (Math.sign(dx) !== s.facing || Math.abs(dx) > s.reach + sim.T.crow.shooPad || Math.abs(dy) > sim.T.crow.shooHeight) return;
    if (c.loot) dropLoot(sim, c, c.x);
    c.state = 'shooed'; c.cool = sim.T.crow.sulk; c.mark = null;
    const how = blowOf(sim, s, dx);
    if (how) { struck(sim, c, 'crow', how, c); c.tumble = sim.T.foes.crowTumble; c.knock = s.facing; } else { spook(sim, c, 'crow', c); shoo(sim, c); }
    sim.events.emit('crowShooed', { x: c.x, y: c.y });
  });
  return c;
}

const lukeAt = (p) => ({ x: p.body.x + p.body.w / 2, y: p.body.y + 12 });
/** What a crow could rob now: Luke with something shiny on him, or a hung bucket with nails. */
function pickMark(sim, c) {
  const C = sim.T.crow, p = sim.player, b = sim.bucket;
  if (b?.hung && b.nails > 0 && b.y <= b.top + 0.5 && Math.abs(b.x - c.home.x) <= C.range) return { what: 'bucket' };
  const at = lukeAt(p);
  if ((p.inv.nails >= C.minNails || p.inv.tape > 0) && Math.abs(at.x - c.home.x) <= C.range && !sim.sleep) return { what: 'luke' };
  return null;
}
const markAt = (sim, m) => (m.what === 'bucket' ? { x: sim.bucket.x, y: sim.bucket.y - 12 } : lukeAt(sim.player));

/** Fly toward (x, y) at speed; true on arrival (within `near`). */
function fly(c, x, y, speed, dt, near = 6) {
  const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy);
  if (d <= Math.max(near, speed * dt)) { c.x = x; c.y = y; return true; }
  c.x += (dx / d) * speed * dt; c.y += (dy / d) * speed * dt;
  if (Math.abs(dx) > 1) c.face = Math.sign(dx);
  return false;
}

/** The top of the first deck or ground under x, scanning down from y. */
function surfaceUnder(sim, x, y) {
  const map = sim.level.map, T = map.tileSize, tx = Math.floor(x / T);
  for (let ty = Math.max(0, Math.floor(y / T)); ty < map.height; ty++) if (map.flagsAt(tx, ty) & (FLAG.SOLID | FLAG.ONEWAY)) return ty * T;
  return map.pixelHeight - T;
}

function grab(sim, c) {
  const C = sim.T.crow, p = sim.player;
  if (c.mark.what === 'bucket') { const n = sim.bucket.nails; sim.bucket.nails = 0; c.loot = { nails: n, tape: 0 }; sim.say(p, 'That crow took the bucket nails!'); }
  else if (p.inv.nails >= C.minNails) { const n = Math.min(C.steal, p.inv.nails); p.inv.nails -= n; c.loot = { nails: n, tape: 0 }; sim.say(p, 'Hey! My nails!'); }
  else if (p.inv.tape > 0) { p.inv.tape -= 1; c.loot = { nails: 0, tape: 1 }; sim.say(p, 'Hey! That\'s my tape!'); }
  else return false;
  c.steals++;
  const [x0, x1] = c.yard, x = x0 + (x1 - x0) * sim.rng.next();
  c.drop = { x, y: surfaceUnder(sim, x, 0) };
  sim.events.emit('crowSteal', { ...c.loot, x: c.x, y: c.y });
  return true;
}

function dropLoot(sim, c, x) {
  const y = surfaceUnder(sim, x, c.y);
  sim.world.spawn({ pickup: { kind: 'loot', x, y, taken: false, nails: c.loot.nails, tape: c.loot.tape } }, ['pickup']);
  sim.events.emit('crowDrop', { x, y, ...c.loot });
  c.loot = null; c.drop = null;
}

export const crowSystem = {
  name: 'crows',
  update(sim, dt) {
    const C = sim.T.crow, day = (sim.values.light ?? 1) >= C.dayLight;
    for (const e of sim.world.query('crow')) {
      const c = sim.world.get(e, 'crow');
      c.t += dt;
      if (c.state === 'perch') {
        c.cool -= dt;
        if (day && c.cool <= 0 && (c.mark = pickMark(sim, c))) { c.state = 'swoop'; c.t = 0; }
      } else if (c.state === 'swoop') {
        if (!pickMark(sim, c) || c.t > C.giveUp) { c.state = 'home'; c.mark = null; continue; }
        const at = markAt(sim, c.mark);
        if (fly(c, at.x, at.y, C.speed, dt, C.grabReach)) { c.state = grab(sim, c) ? 'carry' : 'home'; c.t = 0; }
      } else if (c.state === 'carry') {
        if (fly(c, c.drop.x, c.drop.y - C.dropHeight, C.speed, dt)) { dropLoot(sim, c, c.x); c.state = 'home'; }
      } else if (c.tumble > 0) { // hit: it drops, tumbling, before it finds its wings
        const F = sim.T.foes;
        c.tumble -= dt;
        if (c.tumble < F.crowTumble - F.hitPause) { c.x += c.knock * F.crowKnock * dt; c.y += F.crowDrop * dt; }
        if (c.tumble <= 0) spook(sim, c, 'crow', c);
      } else if (c.state === 'home' || c.state === 'shooed') {
        if (fly(c, c.home.x, c.home.y, c.state === 'shooed' ? C.fleeSpeed : C.speed, dt)) {
          c.cool = c.state === 'shooed' ? C.sulk : C.every * (0.6 + 0.8 * sim.rng.next());
          c.state = 'perch'; c.face = -1; calm(c);
        }
      }
    }
  },
};

/** pickups.js hook: walking over dropped loot gives the supplies back (up to the carry limits). */
export function collectLoot(sim, q) {
  const p = sim.player, S = sim.T.supplies;
  q.taken = true;
  p.inv.nails = Math.min(S.nailsMax, p.inv.nails + (q.nails ?? 0));
  p.inv.tape = Math.min(S.tapeMax, p.inv.tape + (q.tape ?? 0));
  sim.say(p, q.tape ? 'Got my tape back.' : `Got ${q.nails} nails back.`);
}

/** Greybox: a dark wedge with a flapping wing; loot under it in yellow. */
export function drawCrows(ctx, sim, view) {
  for (const e of sim.world.query('crow')) {
    const c = sim.world.get(e, 'crow'), x = Math.round(c.x - view.x), y = Math.round(c.y - view.y);
    const flap = c.state === 'perch' ? 0 : Math.round(Math.sin(c.t * 18) * 4);
    ctx.fillStyle = '#1a1a22'; ctx.fillRect(x - 8, y - 5, 16, 8); ctx.fillRect(x - 6, y - 5 - flap, 10, 3);
    ctx.fillStyle = '#e0b030'; ctx.fillRect(x + (c.face > 0 ? 8 : -11), y - 3, 3, 2);
    if (c.loot) { ctx.fillStyle = '#d8d8e0'; ctx.fillRect(x - 2, y + 3, 4, 4); }
  }
}

/** Debug: each crow's state, cooldown and loot, a box on it and on its drop point. */
export function debugCrows(sim, overlay) {
  const list = [...sim.world.query('crow')].map((e) => sim.world.get(e, 'crow'));
  if (!list.length) return;
  overlay.section('CROWS');
  list.forEach((c, i) => {
    const loot = c.loot ? `${c.loot.nails ? `${c.loot.nails} nails` : `${c.loot.tape} tape`}` : '-';
    overlay.value(`crow ${i + 1}`, `${c.state}${c.state === 'perch' ? ` ${Math.max(0, c.cool).toFixed(0)}s` : ''} loot ${loot} stole ${c.steals}`);
    overlay.box(c.x - 9, c.y - 7, 18, 12, c.state === 'swoop' ? '#f44' : '#ccc');
    overlay.label(c.x - 14, c.y - 18, c.state);
    if (c.drop) { overlay.box(c.drop.x - 6, c.drop.y - 12, 12, 12, '#ff0'); overlay.label(c.drop.x - 12, c.drop.y - 24, 'drop'); }
  });
}
