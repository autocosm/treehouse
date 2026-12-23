// Luke's hands: the gloves he wears, and what a rope or a live wire does to bare ones. The sheet
// assets/sprites/luke_hands.png holds his hands for every frame in three looks (work gloves, rubber
// gloves, sore red skin); each frame's `hands` patch says where they go, so gloves follow every pose.
// Bare hands redden while he braces on a rope, then glow and throb after a burn or a shock, and a
// blinking sign over his head shows the gloves he is missing. View only: it listens to the sim's
// `hurt` events. Feel values: tunables.hands. Milestone: gloves on Luke (Mike, 2026-12-23).

import { drawPatch, blitPart, imgW, imgH } from '../engine.js';

const LOOK = { gloves: 0, rubber: 1, sore: 2 };
const NEEDS = { ropeBurn: 'gloves', shock: 'rubber' }; // what would have saved them

/** The gloves on his hands now, or null for bare. Rubber goes on over the work gloves. */
export const glovesOn = (p) => (p.armor?.rubber ? 'rubber' : p.armor?.gloves ? 'gloves' : null);

/** @param {object} [sim] its `hurt` events make the hands sore */
export function createHands(sim = null) {
  const H = {
    sore: 0, need: null,
    /** Seconds of soreness left; 0 when fine. */
    update(dt) { H.sore = Math.max(0, H.sore - dt); if (!H.sore) H.need = null; },
    /** How red the bare hands are, 0..1: rising with the rope's heat, throbbing after a burn. */
    red(p) {
      if (H.sore > 0) { const S = p.T.hands; return Math.min(1, H.sore / 0.6) * (0.65 + 0.35 * Math.cos((S.soreTime - H.sore) * S.pulse * Math.PI * 2)); }
      return p.bracing && !p.armor?.gloves ? Math.min(1, (p.sim?.bridge?.braceT ?? 0) / p.T.wind.braceTime) * 0.8 : 0;
    },
    /** Over his frame, at the same pivot. @param {HTMLImageElement} sheet */
    draw(ctx, atlas, sheet, p, f, x, y, flip) {
      if (!sheet || !f.hands) return;
      const put = (look) => { const [sx, ...rest] = f.hands; drawPatch(ctx, atlas, sheet, [sx + LOOK[look] * atlas.meta.handsStep, ...rest], x, y, flip); };
      const worn = glovesOn(p), red = H.red(p);
      if (worn) put(worn);
      if (red <= 0.02 || worn === H.need && worn) return;
      if (f.hand) glow(ctx, x + f.hand[0] * (flip ? -1 : 1), y + f.hand[1], p.T.hands.glow, red);
      if (!worn) { ctx.save(); ctx.globalAlpha = red; put('sore'); ctx.restore(); }
    },
    /** The sign over his head (UI layer): the gloves he needed, in a red frame that blinks. (x, y) is the top middle of his head, screen px. */
    callout(ctx, kit, T, x, y) {
      const img = H.need && kit?.sprites[H.need];
      if (!img || H.sore <= 0) return;
      const age = T.hands.soreTime - H.sore, pop = Math.min(1, age / 0.12), on = Math.floor(age * T.hands.pulse * 2) % 2 === 0, bang = kit.words.alert;
      ctx.save();
      ctx.globalAlpha = Math.min(1, H.sore / 0.3); ctx.translate(x, y - T.hands.calloutRise); ctx.scale(pop, pop);
      ctx.fillStyle = on ? '#ffffff' : '#ffe1d6'; ctx.strokeStyle = on ? '#e3202a' : '#8d1018'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.roundRect(-24, -15, 48, 28, 6); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-5, 13); ctx.lineTo(0, 20); ctx.lineTo(5, 13); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(-5, 13.6); ctx.lineTo(0, 20); ctx.lineTo(5, 13.6); ctx.stroke();
      blitPart(ctx, img, 0, 0, imgW(img), imgH(img), -20, -1 - imgH(img) / 2);
      if (bang) { const h = 25, w = (h * imgW(bang)) / imgH(bang); blitPart(ctx, bang, 0, 0, imgW(bang), imgH(bang), 6, -1 - h / 2, w, h); }
      ctx.restore();
    },
  };
  sim?.events?.on('hurt', ({ kind }) => { if (NEEDS[kind]) { H.sore = sim.T.hands.soreTime; H.need = NEEDS[kind]; } });
  return H;
}

/** A soft red glow, r px across its radius. */
function glow(ctx, x, y, r, k) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,70,40,${(0.75 * k).toFixed(2)})`); g.addColorStop(1, 'rgba(255,40,20,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
