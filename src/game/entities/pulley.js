// Crate pulley (L3). Its socket takes no material, only rope (cost), so it is built empty-handed.
// Then: at the ground, put a carried item in the crate (L); up top, hold L to hoist it (speed grows
// with strength, costs stamina; let go and it stays); take the item out at the top (L). An empty
// crate lowers itself. This is how beams, too heavy for ladders, get up. Milestone: M5.
// M12 (loads): the crate holds a stack up to `capacity` load weight (systems/loads.js; 3 = three
// planks or one beam). L at the ground loads what's in hand; S + L there unloads the top item; empty
// hands at the top take the top item. Hoist speed and stamina scale with the stack's weight; a load
// put in while rushing (haste) may be loose and slip out halfway up.
// M14 (Level 5): the block and tackle, a second hoist of the same kind (sim.tackle, addition spawn
// {type: 'tackle'}): a hook and sling instead of a crate, twice the capacity (tunables.tackle), half
// the rope speed, less stamina. Every hoist goes through the same interaction; hoists(sim) lists them.

import { loadWeight, stackWeight, fits } from '../systems/loads.js';

const near = (fx, fy, x, y, reach) => Math.abs(fx - x) <= reach && Math.abs(fy - y) <= 40;

/** @param {object} sim @param {{x: number, y: number, groundY: number}} s */
export function spawnPulley(sim, s, addition) {
  const c = { node: addition?.id ?? 'l3-pulley', x: s.x, top: s.y, ground: s.groundY, y: s.groundY, stack: [], capacity: s.capacity ?? sim.T.load.crateCapacity, w: 36, h: 26, hoisting: false, sway: 0 };
  Object.defineProperty(c, 'load', { get: () => c.stack.at(-1) ?? null }); // the top item (read-only, M5 callers)
  sim.pulley = c;
  return c;
}

/** M14: the block and tackle, hung from an addition spawn {x, y (top), groundY}. */
export function spawnTackle(sim, s, addition) {
  const c = { node: addition?.id ?? 'tackle', tackle: true, x: s.x, top: s.y, ground: s.groundY, y: s.groundY, stack: [], w: 22, h: 14, hoisting: false, sway: 0 };
  Object.defineProperty(c, 'load', { get: () => c.stack.at(-1) ?? null });
  Object.defineProperty(c, 'capacity', { get: () => sim.T.tackle.capacity }); // read each step (tunables panel)
  sim.tackle = c;
  return c;
}

/** Every hoist in the level: the crate pulley and the block and tackle. */
export const hoists = (sim) => [sim.pulley, sim.tackle].filter(Boolean);

/** The hoists' part of the interaction pass (systems/carrying.js). @returns {boolean} handled */
export function pulleyInteract(sim, head, fx, fy, grounded, dt) {
  for (const c of hoists(sim)) if (hoistInteract(sim, c, head, fx, fy, grounded, dt)) return true;
  return false;
}

/**
 * One hoist's part of the interaction pass in systems/carrying.js. Shows a prompt and acts.
 * @returns {boolean} true if the pulley took this step's interaction
 */
function hoistInteract(sim, c, head, fx, fy, grounded, dt) {
  const p = sim.player, T = sim.T, I = sim.input, K = c.tackle ? T.tackle : { speed: 1, stamina: 1 };
  const LOAD = c.tackle ? 'Hook on' : 'Load';
  c.hoisting = false;
  const R = T.pulley.reach;
  const atBottom = c.y >= c.ground - 0.5, atTop = c.y <= c.top + 0.5;
  if (grounded && near(fx, fy, c.x, c.ground, R) && atBottom) {
    if (p.carry && fits(T, c.stack, c.capacity, p.carry.kind)) {
      sim.prompts.show('L', LOAD, head);
      if (I.pressed('interact')) {
        const loose = p.haste > T.load.spillHaste && sim.rng.next() < p.haste * T.load.spillChance; // rushed: may slip out
        c.stack.push({ ...p.carry, loose }); p.carry = null; sim.prompts.used(LOAD);
        sim.say(p, c.tackle ? `${c.stack.length} on the hook.` : c.stack.length > 1 ? `${c.stack.length} in the crate.` : 'In the crate.');
      }
      return true;
    }
    if (p.carry && c.stack.length) { sim.prompts.show('L', c.tackle ? 'Sling full' : 'Crate full', head, true); return false; } // falls through to Drop
    if (!p.carry && c.stack.length) {
      sim.prompts.show('L', I.held('down') ? 'Unload' : 'Unload (S+L)', head);
      if (I.held('down') && I.pressed('interact')) { p.carry = strip(c.stack.pop()); sim.prompts.used('Unload'); }
      return true;
    }
  }
  if (grounded && near(fx, fy, c.x, c.top, R)) {
    if (c.load && !atTop) {
      if (p.exhausted) { sim.prompts.show('L', 'Too tired', head, true); return true; }
      sim.prompts.show('L', 'Hoist', head);
      if (I.held('interact')) {
        const heavy = stackWeight(T, c.stack) / T.load.weight.beam - 1; // M12: relative to one beam (the M5 feel): lighter hoists faster, heavier slower
        const speed = K.speed * T.pulley.hoistSpeed * (1 + T.pulley.strengthBonus * (p.strength - 1)) / (1 + T.load.hoistSlow * heavy);
        c.y = Math.max(c.top, c.y - speed * dt);
        c.hoisting = true;
        p.locked = true; p.body.vx = 0;
        p.stamina = Math.max(0, p.stamina - K.stamina * T.pulley.staminaDrain * (1 + T.load.hoistStamina * heavy) * dt);
        p.restT = 0;
        if (c.y <= c.top) sim.prompts.used('Hoist');
      }
      return true;
    }
    if (c.load && atTop && !p.carry) {
      sim.prompts.show('L', c.stack.length > 1 ? `Take (${c.stack.length})` : 'Take', head);
      if (I.pressed('interact')) { p.carry = strip(c.stack.pop()); sim.prompts.used('Take'); }
      return true;
    }
  }
  return false;
}

const strip = (it) => { const { loose, ...carry } = it; void loose; return carry; };

/** An empty crate (or hook) lowers itself. */
export function updatePulley(sim, dt) {
  for (const c of hoists(sim)) if (!c.stack.length && c.y < c.ground) c.y = Math.min(c.ground, c.y + sim.T.pulley.lowerSpeed * dt);
}

export function drawPulley(ctx, sim, view, colours) {
  const X = (x) => Math.round(x - view.x), Y = (y) => Math.round(y - view.y), k = sim.tackle;
  if (k) { // M14 greybox tackle: rope, block, hook, the slung items
    ctx.strokeStyle = '#d8c090'; ctx.beginPath(); ctx.moveTo(X(k.x) + 0.5, Y(k.top) - 40); ctx.lineTo(X(k.x) + 0.5, Y(k.y - k.h)); ctx.stroke();
    ctx.fillStyle = '#c8c8c8'; ctx.fillRect(X(k.x) - 4, Y(k.top) - 44, 8, 8); ctx.fillRect(X(k.x) - 3, Y(k.y - k.h) - 6, 6, 6);
    k.stack.forEach((it, i) => { ctx.fillStyle = colours[it.kind] ?? '#c8a070'; ctx.fillRect(X(k.x - k.w / 2), Y(k.y) - 6 - i * 5, k.w, 4); });
  }
  const c = sim.pulley;
  if (!c) return;
  ctx.fillStyle = '#7a5a3a';
  ctx.fillRect(X(c.x - 24) - 2, Y(c.top) - 64, 4, 64);      // post
  ctx.fillRect(X(c.x - 24) - 2, Y(c.top) - 64, 30, 4);      // arm
  ctx.fillStyle = '#c8c8c8'; ctx.fillRect(X(c.x) - 3, Y(c.top) - 62, 6, 6); // wheel
  ctx.strokeStyle = '#d8c090'; ctx.beginPath(); ctx.moveTo(X(c.x) + 0.5, Y(c.top) - 58); ctx.lineTo(X(c.x) + 0.5, Y(c.y - c.h)); ctx.stroke();
  const cx = X(c.x - c.w / 2), cy = Y(c.y - c.h);
  ctx.fillStyle = '#9a7040'; ctx.fillRect(cx, cy, c.w, c.h);
  ctx.fillStyle = '#6a4a2a'; ctx.fillRect(cx, cy + 10, c.w, 3);
  c.stack.forEach((it, i) => { ctx.fillStyle = colours[it.kind] ?? '#c8a070'; ctx.fillRect(cx + 4, cy - 6 - i * 6, c.w - 8, 5); });
}

export function debugPulley(sim, overlay) {
  if (!hoists(sim).length) return;
  overlay.section('PULLEY');
  for (const c of hoists(sim)) {
    overlay.box(c.x - c.w / 2, c.y - c.h, c.w, c.h, '#0f8');
    overlay.value(c.tackle ? 'tackle' : 'crate', `${c.stack.map((it) => it.kind).join(',') || 'empty'} (${stackWeight(sim.T, c.stack)}/${c.capacity}) y${Math.round(c.y)}${c.hoisting ? ' hoisting' : ''}`);
  }
  void loadWeight;
}
