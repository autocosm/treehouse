// The lumber truck at the far curb (Level 7, M16): a timed delivery. The level object {type:
// 'truck', x, y, load: [kinds], leave: hour} parks it with the load in its bed. The driver loads only
// into the lumber cart ("Cart only, buddy. Insurance."): a cart standing still at the tailgate gets
// one item every truck.loadEvery s. At the leave hour it drives off with whatever is still in the bed,
// and comes back truck.returnAfter game hours later (next morning if that is past lights out) to wait
// truck.wait hours more. So on the board, towing the cart, Luke makes it; on foot he doesn't.
// M20: orderIn() puts something on the next morning's truck. Milestone: M16.

import { cartFits, cartLoad } from '../entities/cart.js';
import { clockLabel } from './clock.js';

const TAIL = 100; // tailgate px west of the truck's x

/** Game hours since the level started (day 1, 0:00 = 0). */
export const absHour = (sim) => ((sim.day ?? 1) - 1) * 24 + sim.clock.t * 24;

/** @param {object} sim @param {{x: number, y: number, load: string[], leave: number}} def */
export function spawnTruck(sim, def) {
  sim.truck = { x: def.x, y: def.y, tail: def.x - TAIL, stack: (def.load ?? []).map((kind) => ({ kind })), here: true, done: false,
    leaveAt: def.leave, backAt: null, orders: [], loadT: 0, loaded: 0, leaves: 0, drive: 0 };
  return sim.truck;
}

/** Hour of day for an absolute hour, pushed to the next morning when it falls in the night. */
function daytime(sim, h) {
  const W = sim.T.workday, hod = h % 24;
  if (hod >= W.quitHour - 1 || hod < W.wakeHour) return Math.floor(h / 24 + (hod >= W.wakeHour ? 1 : 0)) * 24 + W.wakeHour + 1;
  return h;
}

/** M20: another `kind` comes on the truck the next morning (the television cracked). */
export function orderIn(sim, kind) { sim.truck?.orders.push({ kind, at: (sim.day ?? 1) * 24 + sim.T.workday.wakeHour + 1 }); }

/** Orders due: the truck is there with them, whatever it was doing. */
function bringOrders(sim, tr, h) {
  const due = tr.orders.filter((o) => h >= o.at);
  if (!due.length) return;
  tr.orders = tr.orders.filter((o) => h < o.at);
  tr.stack.push(...due.map(({ kind }) => ({ kind })));
  if (tr.here) tr.leaveAt = Math.max(tr.leaveAt, h + sim.T.truck.wait); else { tr.backAt = h; tr.done = false; }
}

/** The cart at the tailgate, standing still, or null. */
function cartAtTail(sim, tr) {
  const R = sim.T.truck.reach;
  return (sim.carts ?? []).find((c) => Math.abs(c.x - tr.tail) <= R && Math.abs(c.y - tr.y) < 20 && Math.abs(c.vx) < 30 && !c.air) ?? null;
}

/**
 * Luke at the tailgate on foot with empty hands: the driver's rule. From systems/carrying.js.
 * @returns {boolean} handled
 */
export function truckInteract(sim, head, fx, fy, grounded) {
  const tr = sim.truck, p = sim.player;
  if (!tr?.here || !grounded || p.carry || !tr.stack.length || Math.abs(fx - tr.tail) > 40 || Math.abs(fy - tr.y) > 30) return false;
  if (cartAtTail(sim, tr)) return false;
  sim.prompts.show('L', 'Lumber?', head);
  if (sim.input.pressed('interact')) { sim.say(p, sim.strings.get('l7.truck.cartOnly')); sim.prompts.used('Lumber?'); }
  return true;
}

export const deliveriesSystem = {
  name: 'deliveries',
  update(sim, dt) {
    const tr = sim.truck, K = sim.T.truck;
    if (!tr) return;
    const h = absHour(sim);
    tr.drive = Math.max(0, tr.drive - dt);
    bringOrders(sim, tr, h); // M20
    if (tr.here) {
      if (!tr.stack.length) { tr.here = false; tr.done = true; tr.drive = 2; sim.events.emit('truckLeft', { left: 0 }); return; }
      if (h >= tr.leaveAt) {
        tr.here = false; tr.leaves++; tr.drive = 2; tr.backAt = daytime(sim, h + K.returnAfter);
        sim.texts.push({ text: sim.strings.get('l7.truck.gone'), x: tr.x, y: tr.y - 90, t: 3 });
        sim.events.emit('truckLeft', { left: tr.stack.length, back: tr.backAt });
        return;
      }
      const c = cartAtTail(sim, tr);
      if (!c) { tr.loadT = 0; return; }
      tr.loadT += dt;
      if (tr.loadT < K.loadEvery) return;
      tr.loadT = 0;
      const i = tr.stack.length - 1;
      if (!cartFits(sim, c, tr.stack[i].kind)) return;
      c.stack.push(tr.stack.pop()); tr.loaded++;
      sim.events.emit('truckLoad', { kind: c.stack[c.stack.length - 1].kind, load: cartLoad(sim, c) });
    } else if (!tr.done && tr.backAt != null && h >= tr.backAt) {
      tr.here = true; tr.drive = 2; tr.leaveAt = h + K.wait;
      sim.texts.push({ text: sim.strings.get('l7.truck.back'), x: tr.x, y: tr.y - 90, t: 3 });
      sim.events.emit('truckBack', {});
    }
  },
};

/** HUD line: when the truck leaves (or comes back). null once it is empty and gone. */
export function truckLine(sim) {
  const tr = sim.truck;
  if (!tr || (tr.done && !tr.orders.length)) return null;
  const at = (h) => clockLabel((h % 24) / 24);
  if (tr.done) return sim.strings.get('l7.truck.away').replace('{t}', at(tr.orders[0].at)); // M20: tomorrow
  return tr.here ? sim.strings.get('l7.truck.leaves').replace('{t}', at(tr.leaveAt)) : sim.strings.get('l7.truck.away').replace('{t}', at(tr.backAt));
}

/** Delivery timers for the debug overlay. */
export function debugDeliveries(sim, overlay) {
  const tr = sim.truck;
  if (!tr) return;
  overlay.box(tr.tail - sim.T.truck.reach, tr.y - 8, sim.T.truck.reach * 2, 8, tr.here ? '#6cf' : '#555');
  overlay.section('EXPRESS');
  const h = absHour(sim);
  const secs = (hours) => Math.round((hours * sim.T.clock.dayLengthSec) / 24 / (sim.clock.rate || 1));
  overlay.value('truck', tr.done ? `done${tr.orders.length ? `, ${tr.orders.length} on order` : ''}` : tr.here ? `here, leaves in ${secs(tr.leaveAt - h)} s` : `away, back in ${secs(tr.backAt - h)} s`);
  if (!tr.done && tr.here) overlay.meter('truck wait', Math.min(1, tr.leaveAt - h), { note: `${(tr.leaveAt - h).toFixed(2)} h` });
  overlay.value('truck bed', `${tr.stack.length} left, ${tr.loaded} loaded${tr.loadT > 0 ? ' (loading)' : ''}`);
}
