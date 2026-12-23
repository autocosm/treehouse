// Comic-book words: THWACK!, POW!, SHOO! and the rest burst out where the blow lands, tilt one way
// then the other, drift up and fade, drawn over everything so they never get lost among the speech
// bubbles. A star flashes at the point of impact. Driven by the sim's `word`, `thwack` and `hurt`
// events; the pictures are assets/sprites/words.png. Feel values: tunables.words. View only.
// Debug: the live words in the RENDER section. Milestone: comic words (Mike, 2026-12-23).

import { blitPart, imgW, imgH } from '../engine.js';
import { FONTS } from '../ui/fonts.js';

const SMALL = new Set(['shoo', 'scram', 'git', 'honk']); // a scare is a smaller word than a blow
const HURT = { ropeBurn: 'ouch', shock: 'zap', chomp: 'chomp', scratch: 'ouch' };
const ASIDE = 66; // px: his own OUCH! stands clear of his face and of the glove sign
const MARGIN = 6, TOP = 46; // px kept from the screen's edges (the top is the HUD's)

/** @param {object} sim @param {Record<string, HTMLCanvasElement>|null} pics kit.words */
export function createWordFx(sim, pics = null) {
  const words = [], stars = [];
  let tilt = 1;
  const pop = (word, x, y) => {
    const W = sim.T.words;
    let up = y - W.above;
    for (const w of words) if (w.t < W.time * 0.7 && Math.abs(w.x - x) < 64 && Math.abs(w.y - up) < 44) up = w.y - 46; // over the last one, not on it
    tilt = -tilt;
    words.push({ word, x, y: up, t: 0, tilt });
  };
  sim.events.on('word', ({ word, x, y }) => { const b = sim.player.body; pop(word, x + (Math.sign(x - b.x - b.w / 2) || 1) * sim.T.words.aside, y); }); // clear of Luke's face
  sim.events.on('thwack', ({ x, y }) => stars.push({ x, y, t: 0 }));
  sim.events.on('splat', ({ x, y }) => pop('splat', x, y - 30));
  sim.events.on('hurt', ({ kind }) => { const b = sim.player.body; if (HURT[kind]) pop(HURT[kind], b.x + b.w / 2 + sim.player.facing * ASIDE, b.y + (kind === 'scratch' ? -6 : 34)); }); // higher for a scratch: he runs on, or has a raccoon on him
  const age = (list, dt, life) => { for (let i = list.length - 1; i >= 0; i--) if ((list[i].t += dt) >= life) list.splice(i, 1); };
  return {
    words, stars,
    update(dt) { age(words, dt, sim.T.words.time); age(stars, dt, sim.T.words.starTime); },
    /** @param {{w: number, h: number}} VIEW screen size, game px */
    draw(ctx, view, VIEW) {
      const W = sim.T.words;
      for (const s of stars) {
        const u = s.t / W.starTime, img = pics?.star;
        ctx.save(); ctx.translate(s.x - view.x, s.y - view.y); ctx.rotate(u * 0.5); ctx.globalAlpha = 1 - u * u;
        const k = W.starSize * (0.5 + 0.7 * Math.sqrt(u));
        if (img) blitPart(ctx, img, 0, 0, imgW(img), imgH(img), (-imgW(img) / 2) * k, (-imgH(img) / 2) * k, imgW(img) * k, imgH(img) * k);
        else { ctx.fillStyle = '#fff2a0'; ctx.fillRect(-16 * k, -16 * k, 32 * k, 32 * k); }
        ctx.restore();
      }
      for (const w of words) {
        const img = pics?.[w.word], size = SMALL.has(w.word) ? W.small : 1, bw = (img ? imgW(img) : 80) * size, bh = (img ? imgH(img) : 40) * size;
        const x = clamp(w.x - view.x, bw / 2 + MARGIN, VIEW.w - bw / 2 - MARGIN), y = clamp(w.y - view.y - W.rise * (w.t / W.time), TOP + bh / 2, VIEW.h - bh / 2 - MARGIN);
        ctx.save(); ctx.translate(x, y); ctx.rotate(w.tilt * W.tilt); ctx.globalAlpha = Math.min(1, (W.time - w.t) / (W.time * 0.25));
        const k = wordScale(w.t, W) * size; ctx.scale(k, k);
        if (img) blitPart(ctx, img, 0, 0, imgW(img), imgH(img), -imgW(img) / 2, -imgH(img) / 2);
        else { FONTS.huge.draw(ctx, `${w.word.toUpperCase()}!`, 2, -12, '#7a1010', 'center'); FONTS.huge.draw(ctx, `${w.word.toUpperCase()}!`, 0, -14, '#ffd21a', 'center'); }
        ctx.restore();
      }
    },
  };
}

/** Size of a word t s after it appears: from nothing to past full size, then settling. */
export function wordScale(t, W) {
  if (t < W.pop) return (t / W.pop) * W.over;
  return 1 + (W.over - 1) * Math.max(0, 1 - (t - W.pop) / W.pop);
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
