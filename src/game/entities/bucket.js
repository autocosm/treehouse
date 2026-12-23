// Tool bucket on a rope (M12). The bucket is a light item ("bucket", carried nails in carry.nails).
// Fill it at a toolbox (L), hang it on the rope's foot (L), climb up and hold L at the top to haul
// it up by hand, then restock nails from it up top (L) until it is empty; an empty bucket lowers
// itself and can be taken off the rope again (L at the foot). The rope comes from an addition spawn
// {type: 'bucketRope', x, y (top), groundY}. Feel values: tunables.bucket. Milestone: M12.

import { stand } from '../engine.js';
import { restockPoints } from '../systems/loads.js';

const near = (fx, fy, x, y, reach) => Math.abs(fx - x) <= reach && Math.abs(fy - y) <= 40;

/** @returns {object} sim.bucket */
export function spawnBucketRope(sim, s, addition) {
  sim.bucket = { id: addition?.id ?? 'bucket-rope', x: s.x, top: s.y, ground: s.groundY, y: s.groundY, hung: false, nails: 0, hauling: false };
  return sim.bucket;
}

/** Interaction pass hook (systems/carrying.js). @returns {boolean} handled */
export function bucketInteract(sim, head, fx, fy, grounded, dt) {
  const p = sim.player, I = sim.input, B = sim.T.bucket, b = sim.bucket;
  if (!grounded) return false;
  if (p.carry?.kind === 'bucket' && (p.carry.nails ?? 0) < B.nails) { // fill it at a toolbox
    const box = restockPoints(sim).find((q) => q.kind === 'toolbox' && near(fx, fy, q.x, q.y, q.reach));
    if (box) {
      sim.prompts.show('L', 'Fill bucket', head);
      if (I.pressed('interact')) { p.carry.nails = B.nails; sim.prompts.used('Fill bucket'); sim.say(p, `${B.nails} nails in the bucket.`); }
      return true;
    }
  }
  if (!b) return false;
  b.hauling = false;
  const atFoot = b.y >= b.ground - 0.5, atTop = b.y <= b.top + 0.5;
  if (near(fx, fy, b.x, b.ground, B.reach)) {
    if (p.carry?.kind === 'bucket' && !b.hung) {
      sim.prompts.show('L', 'Hang bucket', head);
      if (I.pressed('interact')) { b.hung = true; b.nails = p.carry.nails ?? 0; b.y = b.ground; p.carry = null; sim.prompts.used('Hang bucket'); }
      return true;
    }
    if (!p.carry && b.hung && atFoot) {
      sim.prompts.show('L', 'Take bucket', head);
      if (I.pressed('interact')) { p.carry = { kind: 'bucket', weight: sim.T.materials.bucket, home: null, nails: b.nails }; b.hung = false; b.nails = 0; }
      return true;
    }
  }
  if (b.hung && near(fx, fy, b.x, b.top, B.reach)) {
    if (!atTop && b.nails > 0) {
      if (p.exhausted) { sim.prompts.show('L', 'Too tired', head, true); return true; }
      sim.prompts.show('L', 'Haul up', head);
      if (I.held('interact')) {
        b.y = Math.max(b.top, b.y - B.haulSpeed * dt); b.hauling = true;
        p.locked = true; p.body.vx = 0; p.restT = 0;
        p.stamina = Math.max(0, p.stamina - B.staminaDrain * dt);
      }
      return true;
    }
    if (atTop && b.nails > 0) {
      const room = sim.T.supplies.nailsMax - p.inv.nails;
      if (room <= 0) return false;
      sim.prompts.show('L', `Restock (bucket: ${b.nails})`, head);
      if (I.pressed('interact')) { const n = Math.min(room, b.nails); p.inv.nails += n; b.nails -= n; sim.prompts.used('Restock'); sim.say(p, b.nails ? 'Nails.' : 'Bucket empty.'); }
      return true;
    }
  }
  return false;
}

/** An empty bucket lowers itself to the rope's foot. */
export function updateBucket(sim, dt) {
  const b = sim.bucket;
  if (b?.hung && !b.hauling && b.nails <= 0 && b.y < b.ground) b.y = Math.min(b.ground, b.y + sim.T.bucket.lowerSpeed * dt);
}

/** Greybox / art: the rope from its hook and the bucket on it. */
export function drawBucket(ctx, sim, view, kit = null) {
  const b = sim.bucket;
  if (!b) return;
  const X = (v) => Math.round(v - view.x), Y = (v) => Math.round(v - view.y);
  ctx.fillStyle = '#5a3e2a'; ctx.fillRect(X(b.x) - 8, Y(b.top) - 40, 3, 40); ctx.fillRect(X(b.x) - 8, Y(b.top) - 40, 12, 3);
  ctx.strokeStyle = '#d8c090'; ctx.beginPath(); ctx.moveTo(X(b.x) + 0.5, Y(b.top) - 37); ctx.lineTo(X(b.x) + 0.5, Y(b.hung ? b.y - 14 : b.ground - 14)); ctx.stroke();
  if (!b.hung) return;
  if (kit) stand(ctx, kit.items.bucket, X(b.x), Y(b.y) + 1); else drawBucketShape(ctx, X(b.x), Y(b.y), b.nails > 0);
}

/** A small tin bucket with its handle, feet at (x, y). */
export function drawBucketShape(ctx, x, y, full) {
  ctx.fillStyle = '#8a929c'; ctx.fillRect(x - 7, y - 12, 14, 12);
  ctx.fillStyle = '#b8c0c8'; ctx.fillRect(x - 7, y - 12, 14, 2); ctx.fillStyle = '#5a626c'; ctx.fillRect(x - 6, y - 2, 12, 2);
  ctx.strokeStyle = '#3a3e48'; ctx.beginPath(); ctx.arc(x + 0.5, y - 12, 6, Math.PI, 0); ctx.stroke();
  if (full) { ctx.fillStyle = '#d8d8d0'; ctx.fillRect(x - 5, y - 14, 10, 2); }
}
