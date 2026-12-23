// The coyote (M15, Level 6; Q6.1 default: it arrives here). A ground roamer that lives in a den by
// the back fence (level object coyoteSpawn {x, y, den, range: [x0, x1]}) and comes out at dusk. Its
// boldness (0..1) rises with the dark and with Luke on the ground nearby, falls in daylight, and drops
// when it is scared. It roams; once bold enough it stalks Luke (it takes stairs, never ladders, and a
// stair gate stops it), attacks (coyote-attacks.js: a pounce that costs a whole heart, a snap at his boots), and steals what is left lying on the ground (the
// lunch cooler too) and drags it to its den. Its howl carries to the neighbor; raccoons bolt from it.
// Counters: a hammer swing (it dodges half of them), a swung plank (it never dodges that), the board (it can't keep up, and at
// speed the board runs it over; both send it home for longer), the stair gate extra, the
// motion floodlight extra (lit, it scares it off), the air horn pickup (J near it: it bolts, the
// neighbor hears). A spawn with `brave` (0..1) comes out by day too and is never less bold than that. Feel values: tunables.coyote. Debug view: state, boldness, den, stolen goods.
// Milestone: M15.

import { createBody, integrate, moveAndCollide, terrainUnder, rampHeightAt, approach, createFSM } from '../engine.js';
import { blowOf, struck, spook, shoo, calm, held, runOver } from '../systems/foes.js';
import { COYOTE_ATTACKS, underLuke } from './coyote-attacks.js';
const mid = (b) => b.x + b.w / 2, feet = (b) => b.y + b.h;
const luke = (sim) => ({ x: mid(sim.player.body), y: feet(sim.player.body) });

/** @param {object} sim @param {{x: number, y: number, den?: number, range?: number[]}} def */
export function spawnCoyote(sim, def) {
  const C = sim.T.coyote;
  const c = { kind: 'coyote', body: createBody(def.x - C.w / 2, def.y - C.h, C.w, C.h), face: -1, den: { x: def.den ?? def.x, y: def.y },
    range: def.range ?? [def.x - 1500, def.x], bold: 0, cool: 0, howlT: 0, ramp: null, rampDir: 0, loot: null, target: null, out: false,
    brave: def.brave ?? 0, sulk: 1, hideFor: 0, floodT: 0, steals: 0, bites: 0, last: '', sim };
  c.fsm = createFSM(STATES, 'den', c);
  sim.world.spawn({ coyote: c }, ['coyote']);
  sim.events.on('swing', (s) => onSwing(sim, c, s));
  return c;
}

/** Addition spawners: {type: 'stairGate', ramp, x, y} closes a stair to the coyote. */
export function coyoteSpawners(sim) {
  sim.gates = new Map();
  return { stairGate: (sp) => { sim.gates.set(sp.ramp, { x: sp.x, y: sp.y }); } };
}

const OPEN = new Set(['lunge', 'snap', 'skid']); // committed: too late to dodge

/** J near the coyote: the air horn if Luke has one (it bolts, the neighbor hears), else a swing it may dodge. */
function onSwing(sim, c, s) {
  const C = sim.T.coyote, p = sim.player, st = c.fsm.state;
  if (st === 'den' || st === 'flee' || st === 'thwacked') return;
  const dx = mid(c.body) - s.x, dy = Math.abs(feet(c.body) - s.y);
  if (p.inv.horn > 0 && Math.abs(dx) <= C.hornRange && dy < 120) {
    p.inv.horn--; sim.noise(C.hornNoise, { what: 'horn' }); sim.events.emit('word', { word: 'honk', x: s.x, y: p.body.y });
    sim.events.emit('airHorn', { x: s.x, y: s.y, left: p.inv.horn });
    scareRaccoons(sim, s.x, s.y, C.hornRange);
    return scare(sim, c, 'horn');
  }
  if (Math.sign(dx) !== s.facing || Math.abs(dx) > s.reach + C.w / 2 || dy >= 40) return;
  if (!s.plank && !OPEN.has(st) && sim.rng.next() < C.dodge) { c.fsm.go('dodge'); sim.events.emit('coyoteDodge', { x: mid(c.body), y: c.body.y }); return; }
  const how = blowOf(sim, s, Math.max(0, Math.abs(dx) - C.w / 2)), at = { x: mid(c.body), y: c.body.y };
  if (how) { c.knock = s.facing; c.blow = how; struck(sim, c, 'coyote', how, at); } else shoo(sim, at);
  scare(sim, c, how ? (how === 'plank' ? 'thwack' : 'hammer') : 'swing', how ? 'thwacked' : 'flee');
}

/** Frighten it off (M19: the drums do too). */
export const scareCoyote = (sim, c, why) => { if (!OFF.has(c.fsm.state)) scare(sim, c, why); };
const OFF = new Set(['den', 'flee', 'thwacked']);

function scare(sim, c, why, then = 'flee') {
  c.bold = Math.max(c.brave, c.bold - sim.T.coyote.scareDrop);
  if (why === 'thwack' || why === 'board') c.sulk = sim.T.coyote.thwackHide;
  dropLoot(c);
  c.last = why; c.ramp = null;
  c.fsm.go(then);
  if (then === 'flee') spook(sim, c, 'coyote', { x: mid(c.body), y: c.body.y });
  sim.events.emit('coyoteScared', { why, x: mid(c.body), y: c.body.y });
}

function scareRaccoons(sim, x, y, range) {
  for (const id of sim.world.query('raccoon')) {
    const r = sim.world.get(id, 'raccoon'), st = r.fsm.state;
    if (st === 'hidden' || st === 'flee' || st === 'thwacked') continue;
    if (Math.abs(mid(r.body) - x) <= range && Math.abs(feet(r.body) - y) < 80) { r.fsm.go('flee'); spook(sim, r, 'raccoon', { x: mid(r.body), y: r.body.y }); }
  }
}

function howl(sim, c) {
  c.howlT = 0;
  sim.noise(sim.T.coyote.howlNoise, { x: mid(c.body), what: 'howl' });
  sim.texts.push({ text: 'Awoooooo!', x: mid(c.body), y: c.body.y - 14, t: 1.8 });
  sim.events.emit('howl', { x: mid(c.body), y: c.body.y });
}

/** A loose item lying on the coyote's ground (not the board, not too near Luke), nearest first. */
function stealable(sim, c) {
  const C = sim.T.coyote, L = luke(sim), x = mid(c.body);
  let best = null, bd = Infinity;
  for (const id of sim.world.query('item', 'body')) {
    const it = sim.world.get(id, 'item'), b = sim.world.get(id, 'body');
    if (it.kind === 'board' || it.dragged || !b.resting || Math.abs(feet(b) - c.den.y) > 40) continue;
    if (Math.abs(mid(b) - c.den.x) < 40) continue; // already in the den
    if (Math.hypot(mid(b) - L.x, feet(b) - L.y) < C.stealFar) continue;
    if (mid(b) < c.range[0] || mid(b) > c.range[1]) continue;
    const d = Math.abs(mid(b) - x);
    if (d < bd) { bd = d; best = id; }
  }
  return best;
}

function dropLoot(c) {
  if (c.loot == null) return;
  const b = c.sim.world.get(c.loot, 'body'), it = c.sim.world.get(c.loot, 'item');
  if (b) { b.resting = false; b.vy = 0; } if (it) it.dragged = false;
  c.loot = null;
}

/** The end of an open stair at the coyote's feet level (the foot to go up, the top to go down), nearest first. */
function stairEnd(sim, c, up) {
  const b = c.body, x = mid(b), y = feet(b);
  let best = null;
  for (const r of sim.level.ramps) {
    if (r.kind !== 'stair' || sim.gates?.has(r.id)) continue;
    const lowA = r.y0 >= r.y1, fx = lowA ? r.x0 : r.x1, fy = Math.max(r.y0, r.y1), tx = lowA ? r.x1 : r.x0, ty = Math.min(r.y0, r.y1);
    const ex = up ? fx : tx, ey = up ? fy : ty;
    if (Math.abs(ey - y) > 6) continue;
    if (!best || Math.abs(ex - x) < Math.abs(best.x - x)) best = { r, x: ex, dir: Math.sign((up ? tx : fx) - ex) };
  }
  return best;
}

/** Steer toward Luke at speed: up or down stairs when he is on another floor, along the ground otherwise. */
function chase(sim, c, speed) {
  const L = luke(sim), b = c.body, dy = L.y - feet(b);
  if (c.ramp) { // on a stair: keep climbing toward him (or back down)
    const up = dy < 0;
    c.tv = (up ? c.rampDir : -c.rampDir) * speed; c.face = Math.sign(c.tv) || c.face; return;
  }
  let tx = L.x;
  if (Math.abs(dy) > 24) {
    const e = stairEnd(sim, c, dy < 0);
    if (e) {
      tx = e.x;
      if (Math.abs(mid(b) - e.x) <= 6 && c.grounded) { c.ramp = e.r; c.rampDir = dy < 0 ? e.dir : -e.dir; c.tv = e.dir * speed; return; }
    } else if (dy < 0) { const pace = Math.abs(L.x - mid(b)) < 24 ? 0 : speed * 0.6; c.tv = Math.sign(L.x - mid(b)) * pace; if (c.tv) c.face = Math.sign(c.tv); return; } // pace below him
  }
  const dx = tx - mid(b);
  c.tv = Math.abs(dx) < 3 ? 0 : Math.sign(dx) * speed;
  if (c.tv) c.face = Math.sign(c.tv);
}

const goTo = (c, x, speed) => { const dx = x - mid(c.body); c.tv = Math.abs(dx) < 4 ? 0 : Math.sign(dx) * speed; if (c.tv) c.face = Math.sign(c.tv); return Math.abs(dx) < 8; };
const C_ = (c) => c.sim.T.coyote;
const dawn = (c) => !c.brave && (c.sim.values.light ?? 1) >= C_(c).arriveLight + 0.15;
const wantsLuke = (c) => {
  const L = luke(c.sim), C = C_(c), b = c.body;
  return c.bold >= C.stalkAt && Math.abs(L.x - mid(b)) < C.aggroRange && !c.sim.sleep && Math.abs(L.y - feet(b)) < 400;
};

const STATES = {
  den: { // hidden in the den; out at dusk
    enter(c) { calm(c); c.ramp = null; c.tv = 0; const b = c.body; b.x = c.den.x - b.w / 2; b.y = c.den.y - b.h; b.vx = b.vy = 0; },
    update(c, dt, f) {
      if ((c.brave || (c.sim.values.light ?? 1) < C_(c).arriveLight) && f.time >= c.hideFor) {
        c.sulk = 1;
        if (!c.out) { c.out = true; howl(c.sim, c); return 'howl'; }
        return 'roam';
      }
    },
  },
  roam: {
    update(c) {
      const C = C_(c), x = mid(c.body);
      if (dawn(c)) return 'home';
      const L = luke(c.sim), sniff = Math.abs(L.x - x) < C.aggroRange * 2 && Math.abs(L.y - c.den.y) < 40 && Math.abs(L.x - x) > 60; // Luke on the ground: it drifts his way
      if (x <= c.range[0]) c.face = 1; else if (x >= c.range[1]) c.face = -1; else if (sniff) c.face = Math.sign(L.x - x);
      c.tv = c.face * C.roam;
      if (wantsLuke(c)) return 'stalk';
      if (c.bold >= C.stealAt && (c.target = stealable(c.sim, c)) != null) return 'steal';
    },
  },
  stalk: {
    update(c) {
      const C = C_(c), L = luke(c.sim), b = c.body, dx = L.x - mid(b);
      if (dawn(c)) return 'home';
      if (c.bold < C.stalkAt * 0.5 || Math.abs(dx) > C.giveUp || c.sim.sleep) return 'roam'; // outrun (the board) or calmed down
      chase(c.sim, c, C.stalk);
      if (c.cool > 0 && !c.ramp && Math.abs(dx) < C.standOff) { c.tv = -Math.sign(dx) * C.stalk * 0.4; c.face = Math.sign(dx) || c.face; return; } // between attacks: keeps its distance, eyes on him
      if (c.ramp || c.bold < C.lungeAt || c.cool > 0 || !c.grounded || c.sim.player.koT > 0) return;
      if ((Math.abs(dx) <= C.lungeReach && Math.abs(L.y - feet(b)) < 20) || underLuke(c)) return 'crouch';
    },
  },
  ...COYOTE_ATTACKS,
  dodge: { // a swing missed: it hops back out of reach
    enter(c) { c.ramp = null; const away = -Math.sign(luke(c.sim).x - mid(c.body)) || 1; c.tv = away * C_(c).dodgeHop; c.body.vx = c.tv; c.body.vy = -200; },
    update(c, dt, f) { if (f.time > 0.45) { c.face = -Math.sign(c.tv) || c.face; return 'stalk'; } },
  },
  steal: {
    update(c) {
      const C = C_(c), b = c.sim.world.get(c.target, 'body'), it = c.sim.world.get(c.target, 'item');
      if (!b || !it || !b.resting || it.dragged || dawn(c)) return 'roam';
      if (wantsLuke(c) && Math.hypot(luke(c.sim).x - mid(c.body), luke(c.sim).y - feet(c.body)) < C.stealFar * 0.6) return 'stalk';
      if (goTo(c, mid(b), C.stalk)) { c.loot = c.target; it.dragged = true; return 'drag'; }
    },
  },
  drag: { // loot in its jaws, back to the den
    update(c) {
      const C = C_(c), b = c.sim.world.get(c.loot, 'body');
      if (!b) { c.loot = null; return 'roam'; }
      const home = goTo(c, c.den.x, C.drag);
      b.x = mid(c.body) - b.w / 2 + c.face * 14; b.y = feet(c.body) - b.h; b.vx = b.vy = 0; b.resting = true;
      if (home) {
        const it = c.sim.world.get(c.loot, 'item'); it.dragged = false; it.stashed = true;
        c.steals++; c.sim.events.emit('coyoteStash', { kind: it.kind, x: c.den.x, y: c.den.y }); c.loot = null;
        c.hideFor = C.denTime; return 'den';
      }
    },
  },
  thwacked: { // hit: held for a beat, knocked back on its tail, then it runs
    enter(c) { c.ramp = null; c.tv = 0; c.launched = false; },
    update(c, dt, f) {
      if (held(c, f.time)) return;
      const R = c.sim.T.raccoon, F = c.sim.T.foes, k = F.coyoteKnock * (c.blow === 'hammer' ? F.hammerKnock : 1), t = f.time - F.hitPause;
      if (!c.launched) { c.launched = true; c.face = -c.knock; c.body.vx = c.knock * R.thwackKnock * k; c.body.vy = -R.thwackLift * k; }
      c.tv = c.knock * R.thwackKnock * k * Math.max(0, 1 - t / F.hammerDaze);
      if (t > F.hammerDaze) { spook(c.sim, c, 'coyote', { x: mid(c.body), y: c.body.y }); return 'flee'; }
    },
  },
  flee: { // scared: run for the den; hide there a while if it gets home
    update(c, dt, f) {
      const C = C_(c);
      if (goTo(c, c.den.x, C.flee)) { c.hideFor = C.denTime * c.sulk * ((c.sim.values.light ?? 1) >= C.arriveLight ? C.dayShy : 1); return 'den'; }
      if (f.time > C.fleeTime * c.sulk) { calm(c); return 'roam'; }
    },
  },
  home: { // daybreak: back to the den
    update(c) { if (goTo(c, c.den.x, C_(c).roam)) { c.hideFor = 0; c.out = false; return 'den'; } },
  },
};

/** Physics: along a stair it is on, else gravity, tiles and terrain like the raccoon. */
function move(sim, c, dt) {
  const T = sim.T, b = c.body;
  if (c.ramp) {
    const r = c.ramp, x = mid(b) + (c.tv ?? 0) * dt;
    if (x < Math.min(r.x0, r.x1) || x > Math.max(r.x0, r.x1)) { c.ramp = null; b.x += (c.tv ?? 0) * dt; b.vy = 0; } // off an end onto the floor
    else { b.x = x - b.w / 2; b.y = rampHeightAt(r, x) - b.h; b.vx = c.tv ?? 0; b.vy = 0; c.grounded = true; return; }
  }
  const prev = feet(b);
  b.vx = approach(b.vx, c.tv ?? 0, 1400 * dt);
  integrate(b, { gravity: T.gravity, maxFall: T.maxFallSpeed, maxStep: T.maxStep }, dt);
  const hit = moveAndCollide(b, sim.level.map, dt);
  const r = terrainUnder(sim.level.ramps, mid(b), feet(b), prev, 6);
  if (r && b.vy >= 0) { b.y = rampHeightAt(r, mid(b)) - b.h; b.vy = 0; }
  c.grounded = !!(hit.onGround || r);
  if (hit.hitWall) c.face = -c.face;
  if (b.y > sim.level.bounds.h) c.fsm.go('den');
}

export const coyoteSystem = {
  name: 'coyotes',
  update(sim, dt) {
    const C = sim.T.coyote, light = sim.values.light ?? 1, L = luke(sim);
    for (const id of sim.world.query('coyote')) {
      const c = sim.world.get(id, 'coyote');
      c.cool = Math.max(0, c.cool - dt); c.floodT = Math.max(0, c.floodT - dt);
      const near = Math.abs(L.x - mid(c.body)) < C.aggroRange && Math.abs(L.y - c.den.y) < 40;
      c.bold = Math.min(1, Math.max(c.brave, c.bold + dt * (C.darkRise * (1 - light) + (near ? C.groundRise : 0) - C.fall * light)));
      c.fsm.update(dt);
      if (c.fsm.state === 'den') continue;
      if (c.fsm.state !== 'thwacked' && runOver(sim, c, 'coyote')) scare(sim, c, 'board', 'thwacked');
      if (c.fsm.state !== 'flee' && c.fsm.state !== 'thwacked') for (const d of sim.power?.devices ?? []) { // a lit floodlight over it
        if (d.kind !== 'floodlight' || !(d.lit > 0) || mid(c.body) < d.x0 || mid(c.body) > d.x1 || Math.abs(feet(c.body) - d.groundY) > 48) continue;
        c.bold = Math.max(0, c.bold - C.floodScare * dt);
        if (c.floodT <= 0) { c.floodT = 3; scare(sim, c, 'light'); }
      }
      scareRaccoons(sim, mid(c.body), feet(c.body), C.raccoonScare);
      c.howlT += dt; if (c.howlT >= C.howlEvery) howl(sim, c);
      move(sim, c, dt);
    }
  },
};

/** Greybox: a lean tan dog shape, tail low; the stolen item is drawn where it is dragged. */
export function drawCoyotes(ctx, sim, view) {
  for (const id of sim.world.query('coyote')) {
    const c = sim.world.get(id, 'coyote');
    if (c.fsm.state === 'den') continue;
    const b = c.body, x = Math.round(b.x - view.x), y = Math.round(b.y - view.y), f = c.face > 0;
    ctx.fillStyle = '#a08060'; ctx.fillRect(x + 4, y + 6, b.w - 8, 9);
    ctx.fillStyle = '#8a6a4a'; ctx.fillRect(f ? x + b.w - 10 : x, y, 10, 9); ctx.fillRect(f ? x - 4 : x + b.w - 4, y + 9, 8, 3);
    ctx.fillStyle = '#6a5038'; for (const lx of [6, 12, b.w - 14, b.w - 8]) ctx.fillRect(x + lx, y + 15, 2, 5);
  }
}

/** Debug: state, boldness, steals and bites; boxes on it, its den and stair gates. */
export function debugCoyotes(sim, overlay) {
  const list = [...sim.world.query('coyote')].map((e) => sim.world.get(e, 'coyote'));
  if (!list.length) return;
  overlay.section('COYOTE');
  for (const c of list) {
    const C = sim.T.coyote;
    overlay.value('state', `${c.fsm.state}${c.ramp ? ` on ${c.ramp.id ?? 'stair'}` : ''}${c.loot != null ? ' dragging' : ''}${c.last ? ` (last scare: ${c.last})` : ''}`);
    overlay.meter('boldness', c.bold, { note: c.bold >= C.lungeAt ? 'lunges' : c.bold >= C.stealAt ? 'steals' : c.bold >= C.stalkAt ? 'stalks' : 'wary', color: '#d0a060' });
    overlay.value('stolen / bites', `${c.steals} / ${c.bites}`);
    if (c.fsm.state !== 'den') { overlay.box(c.body.x, c.body.y, c.body.w, c.body.h, '#fa4'); overlay.label(c.body.x, c.body.y - 10, c.fsm.state); }
    overlay.box(c.den.x - 20, c.den.y - 24, 40, 24, '#a86'); overlay.label(c.den.x - 10, c.den.y - 34, 'den');
  }
  for (const [ramp, g] of sim.gates ?? []) { overlay.box(g.x - 10, g.y - 28, 20, 28, '#8f8'); overlay.label(g.x - 14, g.y - 38, `gate ${ramp}`); }
}
