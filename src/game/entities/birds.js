// What the crow and the hawk share: a perch to come back to, flying to a point, a swing that shoos or
// hits one out of the air, and the greybox bird. Each bird's own plan is in crow.js (steals) and
// hawk.js (dives at Luke). Milestone: M14; two birds, Mike 2026-12-23.

import { blowOf, struck, spook, shoo, calm } from '../systems/foes.js';

export const BIRDS = ['crow', 'hawk'];

/** The point a bird goes for on Luke: his head and shoulders. */
export const lukeAt = (p) => ({ x: p.body.x + p.body.w / 2, y: p.body.y + 12 });
/** Is Luke somewhere the bird would bother with? */
export const lukeInRange = (sim, c, range) => Math.abs(lukeAt(sim.player).x - c.home.x) <= range && !sim.sleep && !(sim.player.koT > 0);

/**
 * Perch a bird and let swings reach it. @param {object} sim @param {'crow'|'hawk'} kind its component and its tunables
 * @param {{x: number, y: number}} def @param {object} own fields of its own @param {(c: object) => void} [onShooed] before it flees
 */
export function spawnBird(sim, kind, def, own, onShooed = () => {}) {
  const c = { kind, x: def.x, y: def.y, home: { x: def.x, y: def.y }, state: 'perch', face: -1, t: 0, onShooed, cool: sim.T[kind].firstDelay * (0.7 + 0.6 * sim.rng.next()), sim, ...own };
  sim.world.spawn({ [kind]: c }, [kind]);
  sim.events.on('swing', (s) => {
    const B = sim.T.birds, dx = c.x - s.x, dy = c.y - (s.y - 34);
    if (c.state === 'perch' || c.state === 'home' || c.state === 'shooed') return;
    if (Math.sign(dx) !== s.facing || Math.abs(dx) > s.reach + B.shooPad || Math.abs(dy) > B.shooHeight) return;
    onShooed(c);
    c.state = 'shooed'; c.cool = sim.T[kind].sulk;
    const how = blowOf(sim, s, dx);
    if (how) { struck(sim, c, kind, how, c); c.tumble = sim.T.foes.birdTumble; c.knock = s.facing; } else { spook(sim, c, kind, c); shoo(sim, c); }
    sim.events.emit('birdShooed', { who: kind, x: c.x, y: c.y });
  });
  return c;
}

/** Fly toward (x, y) at speed; true on arrival (within `near`). */
export function fly(c, x, y, speed, dt, near = 6) {
  const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy);
  if (d <= Math.max(near, speed * dt)) { c.x = x; c.y = y; return true; }
  c.x += (dx / d) * speed * dt; c.y += (dy / d) * speed * dt;
  if (Math.abs(dx) > 1) c.face = Math.sign(dx);
  return false;
}

/** A hit bird's tumble, then the flight home (faster if it was shooed) and the wait on its perch. */
export function goHome(sim, c, dt) {
  const own = sim.T[c.kind], F = sim.T.foes;
  if (c.tumble > 0) { // hit: it drops, tumbling, before it finds its wings
    c.tumble -= dt;
    if (c.tumble < F.birdTumble - F.hitPause) { c.x += c.knock * F.birdKnock * dt; c.y += F.birdDrop * dt; }
    if (c.tumble <= 0) spook(sim, c, c.kind, c);
  } else if (fly(c, c.home.x, c.home.y, c.state === 'shooed' ? sim.T.birds.fleeSpeed : own.speed, dt)) {
    c.cool = c.state === 'shooed' ? own.sulk : own.every * (0.6 + 0.8 * sim.rng.next());
    c.state = 'perch'; c.face = -1; calm(c);
  }
}

/** Is there light enough to hunt by? Birds roost at night. */
export const birdsUp = (sim) => (sim.values.light ?? 1) >= sim.T.birds.dayLight;

/** Greybox: a wedge with a flapping wing, black or brown; a crow's loot under it. */
export function drawBirds(ctx, sim, view) {
  for (const kind of BIRDS) for (const e of sim.world.query(kind)) {
    const c = sim.world.get(e, kind), x = Math.round(c.x - view.x), y = Math.round(c.y - view.y);
    const flap = c.state === 'perch' ? 0 : Math.round(Math.sin(c.t * 18) * 4);
    ctx.fillStyle = kind === 'hawk' ? '#7a4a26' : '#1a1a22'; ctx.fillRect(x - 8, y - 5, 16, 8); ctx.fillRect(x - 6, y - 5 - flap, 10, 3);
    ctx.fillStyle = '#e0b030'; ctx.fillRect(x + (c.face > 0 ? 8 : -11), y - 3, 3, 2);
    if (c.loot) { ctx.fillStyle = '#d8d8e0'; ctx.fillRect(x - 2, y + 3, 4, 4); }
  }
}

/** Debug: each bird's state and cooldown, a crow's loot and drop point, a hawk's dive line. */
export function debugBirds(sim, overlay) {
  const list = BIRDS.flatMap((k) => [...sim.world.query(k)].map((e) => sim.world.get(e, k)));
  if (!list.length) return;
  overlay.section('BIRDS');
  list.forEach((c, i) => {
    const loot = c.loot ? (c.loot.nails ? `${c.loot.nails} nails` : `${c.loot.tape} tape`) : '-';
    overlay.value(`${c.kind} ${i + 1}`, `${c.state}${c.state === 'perch' ? ` ${Math.max(0, c.cool).toFixed(0)}s` : ''} ${c.kind === 'crow' ? `loot ${loot} stole ${c.steals}` : `pass ${c.passes} hit ${c.hits}`}`);
    overlay.box(c.x - 9, c.y - 7, 18, 12, c.state === 'swoop' || c.state === 'dive' ? '#f44' : c.state === 'hover' ? '#fa4' : '#ccc');
    if (c.state === 'dive') for (let k = 1; k < 6; k++) overlay.box(c.x + (c.aim.x - c.x) * k / 5 - 1, c.y + (c.aim.y - c.y) * k / 5 - 1, 3, 3, '#f44');
    overlay.label(c.x - 14, c.y - 18, c.state);
    if (c.drop) { overlay.box(c.drop.x - 6, c.drop.y - 12, 12, 12, '#ff0'); overlay.label(c.drop.x - 12, c.drop.y - 24, 'drop'); }
  });
}
