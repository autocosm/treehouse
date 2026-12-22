// Level 6 art (M15), painted in place like draw-autumn.js: the coyote (trot cycle, a crouch before
// a lunge, eyes that catch the light at night), the electric winch (motor and drum on the main
// platform, a sheave arm on the second storey's edge, the hook and its load), stair gates, the
// motion floodlight (its cone when lit), the crow's nest's telescope and weather vane, and the
// Level 6 items and pickup (the winch crate, the lunch cooler, the air horn). The greybox draws these
// too: they need no baked art. Same inputs as the sim state in entities/coyote.js, pulley.js,
// nest.js and systems/power.js. Milestone: M15.

const X = (x, v) => Math.round(x - v.x), Y = (y, v) => Math.round(y - v.y);
const px = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

/** The coyote: a lean grey-tan body, a bushy tail held low, a trot cycle; glinting eyes after dark. */
export function drawCoyotesArt(ctx, sim, view, t) {
  const dark = 1 - (sim.values.light ?? 1);
  for (const id of sim.world.query('coyote')) {
    const c = sim.world.get(id, 'coyote'), st = c.fsm.state;
    if (st === 'den') continue;
    const b = c.body, x = X(b.x + b.w / 2, view), y = Y(b.y + b.h, view), f = c.face > 0 ? 1 : -1;
    const moving = Math.abs(b.vx) > 8, step = moving ? Math.floor(t * (st === 'flee' || st === 'lunge' ? 16 : 10)) % 4 : 0;
    const crouch = st === 'stalk' && !moving ? 2 : 0;
    const FUR = '#9c8466', BACK = '#6e5a46', BELLY = '#d8c8a8', DARK = '#3e3228';
    ctx.save(); ctx.translate(x, y); ctx.scale(f, 1);
    const legs = [[-11, 0], [-7, 2], [7, 1], [11, 3]];
    legs.forEach(([lx, ph], i) => { const lift = moving && (step + ph) % 4 < 2 ? 2 : 0; px(ctx, i % 2 ? FUR : BACK, lx, -7 + crouch - lift, 2, 7 - crouch + lift - (lift ? 2 : 0)); px(ctx, DARK, lx, -1, 3, 1); });
    px(ctx, FUR, -14, -15 + crouch, 26, 8); px(ctx, BACK, -13, -16 + crouch, 22, 3); px(ctx, BELLY, -9, -9 + crouch, 16, 2); // body, saddle, belly
    px(ctx, FUR, 10, -20 + crouch, 8, 7); px(ctx, FUR, 17, -17 + crouch, 5, 3); px(ctx, DARK, 21, -17 + crouch, 1, 1);   // head, muzzle, nose
    px(ctx, BACK, 11, -24 + crouch, 2, 4); px(ctx, BACK, 15, -24 + crouch, 2, 4);                                         // ears
    const tail = moving ? (step % 2) : 0;
    px(ctx, BACK, -21, -14 + crouch + tail, 8, 4); px(ctx, DARK, -23, -12 + crouch + tail, 3, 3);                          // tail, dark tip
    if (dark > 0.5) px(ctx, '#f8e070', 15, -18 + crouch, 2, 1); else px(ctx, DARK, 15, -18 + crouch, 1, 1);               // eye
    ctx.restore();
  }
}

/** The electric winch: motor and drum on the platform, rope up to a sheave arm on the storey's edge, the hook and its load. */
export function drawWinchArt(ctx, sim, view, colours) {
  const k = sim.winch;
  if (!k) return;
  const x = X(k.x, view), top = Y(k.top, view), gy = Y(k.ground, view), hy = Y(k.y - k.h, view);
  px(ctx, '#3a4450', x - 18, gy - 14, 14, 14); px(ctx, '#5a6a7a', x - 17, gy - 13, 12, 6); px(ctx, sim.power?.live ? '#7fe07a' : '#a04030', x - 15, gy - 5, 2, 2); // motor
  px(ctx, '#6a5038', x - 4, gy - 10, 8, 8); px(ctx, '#c8b088', x - 3, gy - 9, 6, 6);                                   // drum
  px(ctx, '#5a4632', x - 18, top - 6, 30, 4); px(ctx, '#5a4632', x - 18, top - 6, 4, 8);                               // sheave arm off the storey
  px(ctx, '#b8bcc8', x - 3, top - 8, 6, 6); px(ctx, '#7a7e88', x - 1, top - 6, 2, 2);                                  // sheave
  ctx.strokeStyle = '#d8c8a0'; ctx.beginPath(); ctx.moveTo(x + 0.5, top - 3); ctx.lineTo(x + 0.5, hy); ctx.moveTo(x + 2.5, top - 3); ctx.lineTo(x + 2.5, gy - 8); ctx.stroke();
  px(ctx, '#9aa0a8', x - 2, hy - 2, 5, 4); px(ctx, '#9aa0a8', x + 1, hy + 2, 2, 3);                                    // hook
  k.stack.forEach((it, i) => { ctx.fillStyle = colours[it.kind] ?? '#c8a070'; ctx.fillRect(x - Math.round(k.w / 2), Y(k.y, view) - 6 - i * 5, k.w, 4); });
  if (k.hoisting) { const s = Math.floor(sim.t * 12) % 2; px(ctx, '#fff4a0', x - 10 + s, gy - 15, 2, 1); }
}

/** Stair gates: a little picket gate at a flight's foot. */
export function drawGatesArt(ctx, sim, view) {
  for (const g of sim.gates?.values() ?? []) {
    const x = X(g.x, view), y = Y(g.y, view);
    px(ctx, '#7a5a3a', x - 12, y - 26, 3, 26); px(ctx, '#7a5a3a', x + 9, y - 26, 3, 26);
    px(ctx, '#e8dcc0', x - 9, y - 20, 18, 3); px(ctx, '#e8dcc0', x - 9, y - 9, 18, 3);
    for (let i = 0; i < 4; i++) px(ctx, '#f4ecd8', x - 8 + i * 5, y - 23, 3, 21);
  }
}

/** The motion floodlight on the stair tree; its cone over the yard while lit. */
export function drawFloodlightArt(ctx, sim, view) {
  for (const d of sim.power?.devices ?? []) {
    if (d.kind !== 'floodlight') continue;
    const x = X(d.x, view), y = Y(d.y, view);
    if (d.lit > 0) {
      ctx.fillStyle = 'rgba(255,244,200,0.12)'; ctx.beginPath();
      ctx.moveTo(x - 4, y + 4); ctx.lineTo(X(d.x0, view), Y(d.groundY, view)); ctx.lineTo(X(d.x1, view), Y(d.groundY, view)); ctx.closePath(); ctx.fill();
    }
    px(ctx, '#3a3a40', x - 2, y - 2, 8, 3); px(ctx, '#2a2a30', x - 7, y, 9, 7); px(ctx, d.lit > 0 ? '#fffbe0' : '#8a8a80', x - 8, y + 2, 2, 4);
    px(ctx, '#c04030', x + 1, y + 1, 1, 1); // the motion sensor's eye
  }
}

/** The crow's nest's fittings: a brass telescope on a tripod, a weather vane on the mast. */
export function drawNestArt(ctx, sim, view, t) {
  const N = sim.nest;
  if (N?.scope) {
    const x = X(N.scope.x, view), y = Y(N.scope.y, view);
    px(ctx, '#5a4632', x - 6, y - 14, 1, 14); px(ctx, '#5a4632', x + 5, y - 14, 1, 14); px(ctx, '#5a4632', x, y - 14, 1, 14);
    px(ctx, '#c8a040', x - 9, y - 20, 18, 4); px(ctx, '#e8c860', x - 9, y - 20, 18, 1); px(ctx, '#8a6a20', x + 9, y - 21, 3, 6);
    if (Math.floor(t * 2) % 6 === 0) px(ctx, '#ffffff', x + 10, y - 20);
  }
  if (N?.vane) {
    const x = X(N.vane.x, view), y = Y(N.vane.y, view), a = Math.max(-1, Math.min(1, N.vane.angle));
    px(ctx, '#3a3a40', x, y, 1, 90 - 4);                                                // the mast pole above the nest
    px(ctx, '#3a3a40', x - 8, y + 8, 17, 1); px(ctx, '#3a3a40', x, y + 4, 1, 9);
    ctx.fillStyle = '#e8e0c8'; ctx.font = '6px monospace'; ctx.fillText('W', x - 13, y + 11); ctx.fillText('E', x + 10, y + 11);
    const len = Math.round(9 * Math.abs(a) + 3), dir = a >= 0 ? 1 : -1;
    px(ctx, '#202024', x - len * dir, y - 1, len * 2, 2);                               // the arrow swings with the wind
    px(ctx, '#202024', x + len * dir - (dir > 0 ? 0 : 2), y - 3, 3, 6);                  // its head points downwind
    px(ctx, '#c04030', x - len * dir - (dir > 0 ? 3 : 0), y - 3, 3, 4);                  // the tail fin
  }
}

/** Level 6 items drawn in place of a plain block: the winch crate and the lunch cooler. @returns {boolean} drawn */
export function drawNightItem(ctx, kind, x, y) {
  x = Math.round(x); y = Math.round(y);
  if (kind === 'winch') {
    px(ctx, '#3a4450', x - 14, y - 14, 28, 14); px(ctx, '#5a6a7a', x - 13, y - 13, 26, 5); px(ctx, '#c8b088', x - 4, y - 12, 8, 10);
    px(ctx, '#202428', x - 14, y - 2, 28, 2); px(ctx, '#e0a030', x + 8, y - 8, 4, 3); return true;
  }
  if (kind === 'cooler') {
    px(ctx, '#2a6ab0', x - 12, y - 14, 24, 14); px(ctx, '#f0f0f0', x - 12, y - 16, 24, 4); px(ctx, '#3a8ad0', x - 11, y - 11, 22, 3);
    px(ctx, '#d0d0d0', x - 5, y - 18, 10, 2); return true;
  }
  return false;
}

/** The air horn pickup: a red can with a white trumpet, bobbing. */
export function drawHornArt(ctx, sim, view, t) {
  for (const id of sim.world.query('pickup')) {
    const q = sim.world.get(id, 'pickup');
    if (q.taken || q.kind !== 'horn') continue;
    const x = X(q.x, view), y = Y(q.y, view) - 6 + Math.round(Math.sin(t * 3 + q.x) * 2);
    px(ctx, '#d03030', x - 4, y - 10, 7, 10); px(ctx, '#f06060', x - 3, y - 9, 2, 8); px(ctx, '#2a2a2a', x - 3, y - 12, 5, 2);
    px(ctx, '#f0f0f0', x + 1, y - 16, 3, 4); px(ctx, '#f0f0f0', x + 3, y - 18, 5, 8);
  }
}
