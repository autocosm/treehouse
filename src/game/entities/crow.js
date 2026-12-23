// Crows (M14, Level 5): they steal shiny supplies, and only that; the dives at Luke are the hawk's now
// (hawk.js; Mike, 2026-12-23). A crow perches in a canopy (level object crowSpawn {x, y, yard: [x0, x1]}).
// By day, every so often it caws and swoops at a tool bucket hung up top with nails in it, or at Luke if
// he has nails or tape. It takes `steal` nails (else 1 tape) and drops them somewhere in its yard span as
// a shiny pickup that gives them back when Luke walks over it. A swing in reach shoos it: it leaves with
// nothing, or drops what it carries, and sulks a while. M19: it also goes for cymbals left lying in the open. Crows roost at night. Feel values: tunables.crow
// and tunables.birds. Debug view: birds.js. Milestone: M14.

import { FLAG } from '../engine.js';
import { spawnItem } from './material.js';
import { spawnBird, fly, goHome, birdsUp, lukeAt, lukeInRange } from './birds.js';

/** @param {object} sim @param {{x: number, y: number, yard?: number[]}} def */
export const spawnCrow = (sim, def) => spawnBird(sim, 'crow', def, { yard: def.yard ?? [def.x - 600, def.x + 600], shiny: def.shiny ?? null, loot: null, drop: null, mark: null, steals: 0 },
  (c) => { if (c.loot) dropLoot(sim, c, c.x); c.mark = null; });

/** What a crow could go for now: a hung bucket with nails, or Luke with something in his pouch. */
function pickMark(sim, c) {
  const C = sim.T.crow, inv = sim.player.inv, b = sim.bucket;
  if (b?.hung && b.nails > 0 && b.y <= b.top + 0.5 && Math.abs(b.x - c.home.x) <= C.range) return { what: 'bucket' };
  const shiny = c.shiny && shinyItem(sim, c); // M19
  if (shiny) return { what: 'item', id: shiny };
  return (inv.nails > 0 || inv.tape > 0) && lukeInRange(sim, c, C.range) ? { what: 'luke' } : null;
}
/** M19: a cymbal left lying in the open, in range (level crowSpawn `shiny`: the span it drops one in). */
function shinyItem(sim, c) {
  for (const id of sim.world.query('item', 'body')) {
    const b = sim.world.get(id, 'body'), x = b.x + b.w / 2;
    if (sim.world.get(id, 'item').kind === 'cymbals' && b.resting && Math.abs(x - c.home.x) <= sim.T.crow.range && surfaceUnder(sim, x, 0) >= b.y + b.h - 1) return id;
  }
  return null;
}
const markAt = (sim, m) => (m.what === 'item' ? { x: sim.world.get(m.id, 'body').x, y: sim.world.get(m.id, 'body').y } : m.what === 'bucket' ? { x: sim.bucket.x, y: sim.bucket.y - 12 } : lukeAt(sim.player));

/** The top of the first deck or ground under x, scanning down from y. */
function surfaceUnder(sim, x, y) {
  const map = sim.level.map, T = map.tileSize, tx = Math.floor(x / T);
  for (let ty = Math.max(0, Math.floor(y / T)); ty < map.height; ty++) if (map.flagsAt(tx, ty) & (FLAG.SOLID | FLAG.ONEWAY)) return ty * T;
  return map.pixelHeight - T;
}

function grab(sim, c) {
  const C = sim.T.crow, p = sim.player;
  if (c.mark.what === 'bucket') { const n = sim.bucket.nails; sim.bucket.nails = 0; c.loot = { nails: n, tape: 0 }; sim.say(p, 'That crow took the bucket nails!'); }
  else if (c.mark.what === 'item') { sim.world.despawn(c.mark.id); c.loot = { item: 'cymbals', nails: 0, tape: 0 }; sim.say(p, 'Hey! That crow has a cymbal!'); }
  else if (p.inv.nails > 0) { const n = Math.min(C.steal, p.inv.nails); p.inv.nails -= n; c.loot = { nails: n, tape: 0 }; sim.say(p, 'Hey! My nails!'); }
  else if (p.inv.tape > 0) { p.inv.tape -= 1; c.loot = { nails: 0, tape: 1 }; sim.say(p, 'Hey! That\'s my tape!'); }
  else return false;
  c.steals++;
  const [x0, x1] = c.loot.item ? c.shiny : c.yard, x = x0 + (x1 - x0) * sim.rng.next();
  c.drop = { x, y: surfaceUnder(sim, x, 0) };
  sim.events.emit('crowSteal', { ...c.loot, x: c.x, y: c.y });
  return true;
}

function dropLoot(sim, c, x) {
  const y = surfaceUnder(sim, x, c.y);
  if (c.loot.item) spawnItem(sim.world, c.loot.item, x, c.y + 20);
  else sim.world.spawn({ pickup: { kind: 'loot', x, y, taken: false, nails: c.loot.nails, tape: c.loot.tape } }, ['pickup']);
  sim.events.emit('crowDrop', { x, y, ...c.loot });
  c.loot = null; c.drop = null;
}

export const crowSystem = {
  name: 'crows',
  update(sim, dt) {
    const C = sim.T.crow;
    for (const e of sim.world.query('crow')) {
      const c = sim.world.get(e, 'crow');
      c.t += dt;
      if (c.state === 'perch') {
        c.cool -= dt;
        if (c.cool > 0 || !birdsUp(sim) || !(c.mark = pickMark(sim, c))) continue;
        c.state = 'swoop'; c.t = 0;
        sim.events.emit('word', { word: 'caw', x: c.x, y: c.y + 8 }); sim.events.emit('caw', { x: c.x, y: c.y });
      } else if (c.state === 'swoop') {
        if (!pickMark(sim, c) || (c.mark.what === 'item' && !sim.world.get(c.mark.id, 'body')) || c.t > C.giveUp) { c.state = 'home'; c.mark = null; continue; }
        const at = markAt(sim, c.mark);
        if (fly(c, at.x, at.y, C.speed, dt, C.grabReach)) { c.state = grab(sim, c) ? 'carry' : 'home'; c.t = 0; }
      } else if (c.state === 'carry') {
        if (fly(c, c.drop.x, c.drop.y - C.dropHeight, C.speed, dt)) { dropLoot(sim, c, c.x); c.state = 'home'; }
      } else goHome(sim, c, dt);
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
