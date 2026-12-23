// Crows (M14, Level 5): they dive at Luke and steal shiny supplies. A crow perches in a canopy (level
// object crowSpawn {x, y, yard: [x0, x1]}). By day, every so often it goes for Luke, or for a tool bucket
// hung up top with nails in it. For Luke it flies up to one side, hovers and caws (the tell), then folds
// its wings and dives along a slant at where he was heading, comes out the other side and dives again
// from there, up to `passes` times. A peck costs half a heart and takes `steal` nails (else 1 tape), which
// it drops somewhere in its yard span as a shiny pickup that gives them back when Luke walks over it.
// The bucket it robs in a straight swoop. A swing in reach shoos it: it leaves with nothing, or drops
// what it carries. It sulks a while either way. Crows roost at night. Feel values: tunables.crow. Debug
// view: state, the dive's line, loot and the drop point. Milestone: M14; the dives, Mike 2026-12-23.

import { FLAG } from '../engine.js';
import { blowOf, struck, spook, shoo, calm } from '../systems/foes.js';
import { hurt } from '../systems/damage.js';

const DIVING = new Set(['stage', 'hover', 'dive', 'pull']);
const AIRBORNE = new Set(['swoop', 'stage', 'hover', 'dive', 'pull', 'carry']);

/** @param {object} sim @param {{x: number, y: number, yard?: number[]}} def */
export function spawnCrow(sim, def) {
  const C = sim.T.crow;
  const c = { kind: 'crow', x: def.x, y: def.y, home: { x: def.x, y: def.y }, yard: def.yard ?? [def.x - 600, def.x + 600],
    state: 'perch', face: -1, cool: C.firstDelay * (0.7 + 0.6 * sim.rng.next()), t: 0, loot: null, drop: null, mark: null, side: 1, passes: 0, aim: null, angle: 0, steals: 0, pecks: 0, sim };
  sim.world.spawn({ crow: c }, ['crow']);
  sim.events.on('swing', (s) => {
    if (!AIRBORNE.has(c.state)) return;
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
/** What a crow could go for now: a hung bucket with nails, or Luke. */
function pickMark(sim, c) {
  const C = sim.T.crow, p = sim.player, b = sim.bucket;
  if (b?.hung && b.nails > 0 && b.y <= b.top + 0.5 && Math.abs(b.x - c.home.x) <= C.range) return { what: 'bucket' };
  const at = lukeAt(p);
  if (Math.abs(at.x - c.home.x) <= C.range && !sim.sleep && !(p.koT > 0)) return { what: 'luke' };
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
  else if (p.inv.nails > 0) { const n = Math.min(C.steal, p.inv.nails); p.inv.nails -= n; c.loot = { nails: n, tape: 0 }; sim.say(p, 'Hey! My nails!'); }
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

/** The point beside and above Luke that a dive starts from; every pass has its own slant. */
function stagePoint(sim, c) {
  const C = sim.T.crow, at = lukeAt(sim.player), out = C.diveOut[0] + (C.diveOut[1] - C.diveOut[0]) * c.slant;
  return { x: at.x + c.side * out, y: Math.max(24, at.y - C.diveUp) };
}

function nextPass(sim, c, side) { c.side = side; c.slant = sim.rng.next(); c.state = 'stage'; c.t = 0; }

/** Luke's side of the attack: stage, hover (the tell), dive along a slant, pull out and come round again. */
function attack(sim, c, dt) {
  const C = sim.T.crow, p = sim.player;
  if (!pickMark(sim, c)) { c.state = 'home'; c.mark = null; return; }
  if (c.state === 'stage') {
    const s = stagePoint(sim, c);
    if (fly(c, s.x, s.y, C.speed * 1.4, dt, 10) || c.t > C.giveUp) { c.state = 'hover'; c.t = 0; sim.events.emit('word', { word: 'caw', x: c.x, y: c.y + 8 }); sim.events.emit('caw', { x: c.x, y: c.y }); }
  } else if (c.state === 'hover') {
    const at = lukeAt(p), s = stagePoint(sim, c), k = Math.min(1, dt * 4);
    c.face = Math.sign(at.x - c.x) || c.face; c.x += (s.x - c.x) * k; c.y += (s.y - c.y) * k + Math.sin(c.t * 14) * 0.4;
    if (c.t < C.hover) return;
    const tx = at.x + p.body.vx * C.lead, ty = at.y + 10, d = Math.hypot(tx - c.x, ty - c.y) || 1;
    c.aim = { dx: (tx - c.x) / d, dy: (ty - c.y) / d, x: tx, y: ty }; c.angle = Math.atan2(c.aim.dy, Math.abs(c.aim.dx));
    c.face = Math.sign(c.aim.dx) || c.face; c.state = 'dive'; c.t = 0;
    sim.events.emit('crowDive', { x: c.x, y: c.y, tx, ty });
  } else if (c.state === 'dive') {
    c.x += c.aim.dx * C.diveSpeed * dt; c.y += c.aim.dy * C.diveSpeed * dt;
    const b = p.body, hit = c.x > b.x - C.grabReach && c.x < b.x + b.w + C.grabReach && c.y > b.y - 8 && c.y < b.y + b.h;
    if (hit && !(p.iFrames > 0)) {
      if (hurt(sim, C.peck, 'peck', c.x - c.aim.dx * 40, { knock: C.knock })) c.pecks++;
      c.passes = C.passes;
      if (grab(sim, c)) { c.state = 'carry'; c.t = 0; } else { c.state = 'pull'; c.t = 0; }
    } else if (c.y >= c.aim.y + 4) { c.state = 'pull'; c.t = 0; }
  } else { // pull: out of the dive and up the far side
    const u = Math.min(1, c.t / C.pullTime);
    c.x += c.face * C.diveSpeed * (1 - 0.5 * u) * dt; c.y -= C.diveSpeed * (1.2 * u - 0.15) * dt;
    if (c.t < C.pullTime) return;
    if (++c.passes >= C.passes) { c.state = 'home'; c.mark = null; } else nextPass(sim, c, c.face);
  }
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
        if (day && c.cool <= 0 && (c.mark = pickMark(sim, c))) { c.t = 0; c.passes = 0; if (c.mark.what === 'luke') nextPass(sim, c, Math.sign(c.x - lukeAt(sim.player).x) || 1); else c.state = 'swoop'; }
      } else if (DIVING.has(c.state)) {
        attack(sim, c, dt);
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
    overlay.value(`crow ${i + 1}`, `${c.state}${c.state === 'perch' ? ` ${Math.max(0, c.cool).toFixed(0)}s` : ''} loot ${loot} stole ${c.steals} pecked ${c.pecks}`);
    overlay.box(c.x - 9, c.y - 7, 18, 12, c.state === 'swoop' || c.state === 'dive' ? '#f44' : c.state === 'hover' ? '#fa4' : '#ccc');
    if (c.state === 'dive') for (let k = 1; k < 6; k++) overlay.box(c.x + (c.aim.x - c.x) * k / 5 - 1, c.y + (c.aim.y - c.y) * k / 5 - 1, 3, 3, '#f44');
    overlay.label(c.x - 14, c.y - 18, c.state);
    if (c.drop) { overlay.box(c.drop.x - 6, c.drop.y - 12, 12, 12, '#ff0'); overlay.label(c.drop.x - 12, c.drop.y - 24, 'drop'); }
  });
}
