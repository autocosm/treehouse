// The bottom HUD in the HTML prototype's layout (Mike, 2026-12-22): Luke's portrait with lives,
// pixel hearts that empty a quarter at a time, what he is wearing (hard hat, gloves, rubber gloves)
// as icons, and a CARRYING panel with the item's picture and name. Uses the baked art kit when it
// has loaded, greybox shapes before that. Drawn by ui/hud-layout.js in screen space.

import { widgets, blit, imgW, imgH } from '../engine.js';

const { panel } = widgets;
const INK = '#f4ead2', DIM = '#cfc8dc';
// 7x7 pixel heart, drawn at 2x: k outline, r fill, w shine (from the prototype)
const HEART = ['.kk.kk.', 'krrkrrk', 'krwrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'];
const WORN = [['hat', 'hard hat'], ['gloves', 'gloves'], ['rubber', 'rubber gloves']];
const NAMES = { beam: 'beam', plank: 'plank', board: 'the board', toolbox: 'toolbox', gascan: 'gas can', lights: 'string lights',
  panel: 'steel roofing', door: 'pink door', tarp: 'tarp', gutter: 'gutter', heater: 'space heater', shovel: 'snow shovel', lantern: 'her lantern', battery: 'battery bank' };

/** One heart with `q` quarters (0..4) filled from the left. */
export function drawHeart(ctx, x, y, q) {
  const fill = Math.ceil((q / 4) * 7);
  for (let r = 0; r < HEART.length; r++) for (let c = 0; c < 7; c++) {
    const ch = HEART[r][c];
    if (ch === '.') continue;
    const on = q >= 4 || c < fill;
    ctx.fillStyle = ch === 'k' ? '#1a1018' : !on ? (r < 3 ? '#4a3e54' : '#3a3046') : ch === 'w' ? '#ffd0c8' : r >= 4 ? '#b8303a' : r === 1 ? '#ff7a6a' : '#e8484a';
    ctx.fillRect(x + c * 2, y + r * 2, 2, 2);
  }
}

/** Draw `img` scaled down (never up) to fit a w x h box centred at (cx, cy). */
function fit(ctx, img, cx, cy, w, h) {
  const iw = imgW(img), ih = imgH(img), s = Math.min(1, w / iw, h / ih), dw = Math.max(1, Math.round(iw * s)), dh = Math.max(1, Math.round(ih * s));
  ctx.save(); ctx.imageSmoothingEnabled = s < 1; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, Math.round(cx - dw / 2), Math.round(cy - dh / 2), dw, dh);
  ctx.restore();
}

/** Item picture for HUD icons: the kit's art, else a coloured chip. */
export function itemIcon(ctx, kit, kind, cx, cy, w, h, colours = {}) {
  const img = kit?.items?.[kind] ?? kit?.sprites?.[kind];
  if (img) { fit(ctx, img, cx, cy, w, h); return; }
  ctx.fillStyle = colours[kind] ?? (kind === 'lights' ? '#ffe7a0' : kind === 'bucket' ? '#9aa4b0' : kind === 'hammock' ? '#e07a6a' : kind === 'loot' ? '#d8dce8' : '#c8a070');
  ctx.fillRect(Math.round(cx - w / 3), Math.round(cy - h / 4), Math.round((w * 2) / 3), Math.round(h / 2));
}

/** Readable name for a carried kind. */
export const itemName = (kind) => NAMES[kind] ?? kind;

/**
 * Bottom-left panel (portrait, lives, hearts), then WORN and CARRYING panels to its right.
 * @returns {number} x just right of the last panel
 */
export function drawBottomHud(ctx, sim, font, VIEW, kit, colours) {
  const p = sim.player, n = p.maxQuarters / 4, y = VIEW.h - 31;
  const w = 30 + n * 16 + 4;
  panel(ctx, 6, y, w, 26);
  ctx.fillStyle = '#2a2436'; ctx.fillRect(8, y + 2, 22, 22);
  if (kit) blit(ctx, kit.sprites.portrait, 8, y + 2);
  else { ctx.fillStyle = '#e8c070'; ctx.fillRect(13, y + 5, 12, 12); }
  font.draw(ctx, `x${p.lives}`, 22, y + 17, INK);
  for (let i = 0; i < n; i++) drawHeart(ctx, 34 + i * 16, y + 6, Math.max(0, Math.min(4, p.quarters - i * 4)));
  let x = 6 + w + 4;
  const worn = WORN.filter(([k]) => p.armor[k]);
  if (worn.length) {
    const pw = 8 + worn.length * 18;
    panel(ctx, x, y, pw, 26, { bg: 'rgba(26,20,34,0.82)' });
    font.draw(ctx, 'worn', x + 4, y + 2, DIM);
    worn.forEach(([k], i) => itemIcon(ctx, kit, k, x + 13 + i * 18, y + 18, 16, 10, colours));
    x += pw + 4;
  }
  if (p.carry) {
    const name = itemName(p.carry.kind), pw = Math.max(70, font.measure(name) + 44);
    panel(ctx, x, y, pw, 26, { bg: 'rgba(26,20,34,0.82)' });
    font.draw(ctx, 'carrying', x + 4, y + 2, DIM);
    itemIcon(ctx, kit, p.carry.kind, x + 18, y + 18, 28, 10, colours);
    font.draw(ctx, name, x + 36, y + 13, INK);
    x += pw + 4;
  }
  return x;
}
