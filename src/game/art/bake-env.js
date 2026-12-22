// Procedural environment art baked at level load: the oaks (trunk, limbs, layered canopy), Luke's
// house, and the foreground bushes. Port of the sandbox's art_env.js, sized from level decor. The
// sky and distant plates are PNGs (assets/plates/); night is the lighting overlay. Milestone: M7.

import { ramp, mix, darkOf, vnoise, h2, bayer } from './palette.js';
import { createPixelBuffer, baked } from './pixelbuffer.js';
import { createRng } from '../engine.js';

const clampI = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Bake an oak from its decor def {x, y (ground), trunkW, canopyY, canopyW, canopyH}.
 * @param {{x:number, y:number, trunkW:number, canopyY:number, canopyW:number, canopyH:number}} d
 * @param {{leaf:string, trunk:string}} A theme art palette
 * @returns {{trunk: HTMLCanvasElement, canopy: HTMLCanvasElement, x: number, y: number}}
 */
export function bakeOak(d, A) {
  return baked(`oak:${A.leaf}:${d.x}:${d.y}:${d.canopyY}:${d.canopyW}:${d.canopyH}:${d.trunkW}`, () => {
    const B = d.canopyW / 310, BY = d.canopyH / 170, G = d.y, otop = d.canopyY - 20 * BY;
    const ow = Math.ceil(360 * B), top = Math.floor(otop - 70 * BY), oh = G + 6 - top, cx = ow / 2;
    const trunk = createPixelBuffer(ow, oh), canopy = createPixelBuffer(ow, oh);
    const TR = ramp(A.trunk, 5, 0.075), LF = ramp(A.leaf, 5, 0.085), rnd = createRng(d.x | 0).next;
    const Y = (y) => y - top;
    // limbs reach out under the canopy (and under the decks that hang there)
    const limbs = [[0, otop + 120 * BY, -90 * B, otop + 56 * BY, 9 * B, 3.5], [0, otop + 110 * BY, 100 * B, otop + 46 * BY, 9 * B, 3.5],
      [-40 * B, otop + 86 * BY, -120 * B, otop + 70 * BY, 4, 2], [44 * B, otop + 80 * BY, 128 * B, otop + 62 * BY, 4, 2],
      [0, otop + 70 * BY, -14 * B, otop - 10 * BY, 7 * B, 3], [-50 * B, otop + 76 * BY, -64 * B, otop + 20 * BY, 4, 2]];
    for (const [x0, y0, x1, y1, r0, r1] of limbs) trunk.limb(cx + x0, Y(y0), cx + x1, Y(y1), r0, r1, (u, v, x, y) => {
      let t = u < -0.3 ? 3 : u > 0.45 ? 1 : 2; if (vnoise(x * 0.3, y * 0.3, 4) < 0.25) t--; return TR[clampI(t, 0, 4)];
    });
    // trunk: flared roots, light from the left, bark ridges, moss on the shady side
    const t0 = otop + 30, span = G - t0 - 10;
    const half = (y) => { const v = (y - t0 - 10) / span, root = Math.max(0, (v - 0.82) / 0.18); return (d.trunkW / 2) * (0.82 + 0.18 * v) + root * root * 26 * B; };
    for (let y = Math.floor(t0); y < G + 4; y++) {
      const hw = half(Math.min(y, G)), wob = (vnoise(y * 0.05, 2, 11) - 0.5) * 4;
      for (let x = -hw; x <= hw; x++) {
        const u = x / hw, n = vnoise((cx + x) * 0.42, y * 0.045, 7);
        let t = u < -0.45 ? 3 : u < 0.25 ? 2 : u < 0.72 ? 1 : 0;
        if (n < 0.28) t -= 1; else if (n > 0.8 && u < 0.3) t += 1;
        if (u < -0.82) t = 1;
        let c = TR[clampI(t, 0, 4)];
        if (u > 0.4 && y > otop + 120 && h2(cx + x, y, 3) < 0.08) c = LF[1];
        if (y > G - 2 && bayer(x | 0, y) < 0.5) c = TR[0];
        trunk.set(cx + x + wob, Y(y), c);
      }
    }
    trunk.disc(cx + d.trunkW * 0.12, Y(otop + 150 * BY), 5 * B, (x, y, dx, dy) => (Math.hypot(dx, dy) > 0.7 ? TR[3] : dy < 0 ? TR[0] : '#1a120c'));
    // canopy: shade-tone body, then hundreds of leaf clumps back to front, lit from the upper left
    const blobs = [[0, 20, 70], [-70, 46, 50], [70, 40, 54], [-120, 70, 34], [118, 66, 36], [0, -20, 46], [-40, -6, 40], [44, -4, 42]];
    const clumps = [];
    for (const [bx, by, br] of blobs) {
      const n = ((br * br * B * B) / 34) | 0;
      for (let i = 0; i < n; i++) {
        const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * br * B * 0.95;
        clumps.push({ x: cx + bx * B + Math.cos(a) * r, y: Y(otop + by * BY) + Math.sin(a) * r * 0.85, r: (4.5 + rnd() * 5.5) * (0.8 + 0.3 * B), s: (rnd() * 1000) | 0 });
      }
    }
    clumps.sort((a, b) => a.y - b.y);
    const ccy = Y(otop + 30 * BY);
    for (const [bx, by, br] of blobs) canopy.disc(cx + bx * B, Y(otop + by * BY), br * B * 0.98, (x, y, dx, dy) => {
      const rr = 0.86 + 0.14 * vnoise(Math.atan2(dy, dx) * 5 + bx, by, 3);
      if (Math.hypot(dx, dy) > rr) return null;
      return LF[h2(x, y, 5) < 0.12 ? 1 : dy > 0.3 ? 0 : 1];
    });
    for (const k of clumps) {
      const g = -(((k.x - cx) / (170 * B)) * 0.45 + ((k.y - ccy) / (110 * B)) * 0.9);
      canopy.disc(k.x, k.y, k.r + 2, (x, y, dx, dy) => {
        const rr = 0.74 + 0.26 * vnoise(Math.atan2(dy, dx) * 2.6 + k.s, k.s, 5), dd = (Math.hypot(dx, dy) * (k.r + 2)) / k.r;
        if (dd > rr) return null;
        const lit = -(dx * 0.55 + dy * 0.83);
        let t = 2 + (lit > 0.42 ? 1 : lit < -0.3 ? -1 : 0) + (g > 0.55 ? 1 : g > 0.05 ? 0 : g > -0.5 ? -1 : -2);
        if (lit > 0.7 && g > 0.3) t = 4;
        if (dd > rr - 0.14 && lit < 0) t = Math.min(t, 1);
        const sp = h2(x, y, k.s);
        if (sp < 0.08) t += 1; else if (sp > 0.93) t -= 1;
        return LF[clampI(t, 0, 4)];
      });
    }
    for (let i = 0; i < 7 * B; i++) { // sky holes
      const hx = cx + (rnd() - 0.5) * 220 * B, hy = Y(otop + (rnd() - 0.3) * 120 * BY);
      if (canopy.has(hx, hy) && canopy.has(hx + 6, hy + 4)) canopy.disc(hx, hy, 1.5 + rnd() * 2.5, () => 0);
    }
    canopy.outline((p) => darkOf(p, 0.6, [20, 30, 20]), true);
    return { trunk: trunk.canvas(), canopy: canopy.canvas(), x: Math.round(d.x - cx), y: top };
  });
}

/**
 * Luke's house from its decor def {x, y (ground), w, h}: lap siding, shingled roof with a chimney,
 * windows (lit at night by the lighting pass), a door with a step, trim.
 * @returns {{img: HTMLCanvasElement, x: number, y: number}}
 */
export function bakeHouse(d, A) {
  return baked(`house:${A.wall}:${d.x}:${d.y}:${d.w}:${d.h}`, () => {
    const rh = 70, pad = 14, w = d.w + pad * 2, h = d.h + rh + 12, pb = createPixelBuffer(w, h);
    const wall = ramp(A.wall, 5, 0.06), roof = ramp(A.roof, 5, 0.08), trim = A.trim, base = h, x0 = pad, top = base - d.h;
    pb.fill(x0, top, x0 + d.w, base, (x, y) => { const r = (y - top) % 8; return wall[r === 7 ? 1 : r === 0 ? 3 : x < x0 + 8 ? 3 : x > x0 + d.w - 10 ? 1 : 2]; });
    pb.rect(x0, top, 4, d.h, trim); pb.rect(x0 + d.w - 4, top, 4, d.h, trim);
    pb.rect(x0 + d.w * 0.72, top - rh * 0.95, 16, rh * 0.6, roof[1]); pb.rect(x0 + d.w * 0.72 - 2, top - rh * 0.95, 20, 4, roof[0]); // chimney
    const apex = [x0 + d.w / 2, top - rh];
    pb.poly([[x0 - 12, top + 4], apex, [x0 + d.w + 12, top + 4]], (x, y) => {
      const row = ((y - apex[1]) / 6) | 0, off = row % 2 ? 5 : 0, edge = (x + off) % 10 === 0;
      return roof[edge ? 0 : (y - apex[1]) % 6 === 0 ? 1 : x < apex[0] ? 3 : 2];
    });
    pb.poly([[x0 - 12, top + 4], apex, [x0 + d.w + 12, top + 4], [x0 + d.w + 12, top + 7], apex.map((v, i) => v + (i ? 4 : 0)), [x0 - 12, top + 7]], trim);
    pb.rect(x0 - 13, top + 7, d.w + 26, 3, '#8a8e94'); pb.rect(x0 - 13, top + 7, d.w + 26, 1, '#b8bcc2'); // gutter (M9: the lights hang from it)
    pb.rect(x0 - 11, top + 10, 3, d.h - 10, '#7a7e84'); // downspout
    const win = (wx, wy, ww, wh) => {
      pb.rect(wx - 3, wy - 3, ww + 6, wh + 6, trim);
      pb.fill(wx, wy, wx + ww, wy + wh, (x, y) => { const k = (x - wx) + (y - wy); return k > 6 && k < 10 ? mix(A.lit, '#ffffff', 0.35) : y < wy + 3 ? mix(A.lit, A.roof, 0.55) : mix(A.lit, A.roof, 0.3); });
      pb.rect(wx + ww / 2 - 1, wy, 2, wh, trim); pb.rect(wx, wy + wh / 2 - 1, ww, 2, trim);
      pb.rect(wx - 5, wy + wh + 3, ww + 10, 3, wall[0]);
    };
    win(x0 + 30, top + 30, 40, 30);
    win(x0 + d.w - 64, top + 30, 34, 30);
    win(apex[0] - 10, top - 36, 20, 16);
    const dx = x0 + d.w - 70; // the door sits where the greybox put it
    pb.rect(dx - 3, base - 70, 36, 70, trim);
    pb.fill(dx, base - 66, dx + 30, base, (x, y) => ramp('#6a3a2a', 5, 0.08)[x < dx + 3 ? 3 : x > dx + 27 ? 1 : (y - base) % 20 === 0 ? 1 : 2]);
    pb.disc(dx + 24, base - 32, 1.5, '#e8c860');
    pb.rect(dx - 8, base - 4, 46, 4, '#9a9088'); pb.rect(dx - 8, base - 4, 46, 1, '#c8c0b8');
    for (let x = x0; x < x0 + d.w; x++) if (h2(x, 1, 9) < 0.5) pb.set(x, base - 1, wall[0]); // foundation shadow
    pb.outline((p) => darkOf(p, 0.35));
    return { img: pb.canvas(), x: d.x - pad, y: d.y - h };
  });
}

/**
 * Foreground leaf clusters (in front of everything, parallax 1.2): a few dark leafy shapes per oak.
 * @returns {HTMLCanvasElement[]}
 */
export function bakeBushes(A, count = 3) {
  return Array.from({ length: count }, (_, i) => baked(`bush:${A.fg}:${A.leaf}:${i}`, () => {
    const rnd = createRng(99 + i * 7).next, w = 150, h = 60, pb = createPixelBuffer(w, h);
    const LF = ramp(A.leaf, 5, 0.085), base = mix(LF[0], A.fg, 0.35), mid = LF[0], rim = LF[1];
    const n = 7 + ((rnd() * 4) | 0);
    for (let k = 0; k < n; k++) { // nearer leaves: the canopy's own shade tones, lit a little on top
      const cx = 20 + rnd() * (w - 40), cy = h - 14 - rnd() * 22, r = 9 + rnd() * 10, s = (rnd() * 1000) | 0;
      pb.disc(cx, cy, r, (x, y, dx, dy) => {
        if (Math.hypot(dx, dy) > 0.74 + 0.26 * vnoise(Math.atan2(dy, dx) * 2.6 + s, s, 5)) return null;
        const lit = -(dx * 0.55 + dy * 0.83), sp = h2(x, y, s);
        return lit > 0.5 && sp < 0.7 ? rim : sp < 0.12 ? rim : lit < -0.2 || sp > 0.9 ? base : mid;
      });
    }
    pb.outline((p) => darkOf(p, 0.6, [20, 30, 20]));
    return pb.canvas();
  }));
}
