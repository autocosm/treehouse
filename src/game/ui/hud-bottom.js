// The bottom HUD in the HTML prototype's layout (Mike, 2026-12-22): Luke's portrait with lives,
// his hearts (ui/heart-meter.js), what he is wearing (hard hat, gloves, rubber gloves)
// as icons, the lag bolts in his pocket, and a CARRYING panel with the item's picture and name. Uses the baked art kit when it
// has loaded, greybox shapes before that. Drawn by ui/hud-layout.js in screen space.

import { widgets, blit, imgW, imgH } from '../engine.js';
import { HEART_STEP } from './heart-meter.js';
import { boltsInHand } from '../systems/bolts.js';

const { panel } = widgets;
const INK = '#f4ead2', DIM = '#cfc8dc';
const WORN = [['hat', 'hard hat'], ['gloves', 'gloves'], ['rubber', 'rubber gloves']];
const NAMES = { beam: 'beam', plank: 'plank', board: 'the board', toolbox: 'toolbox', gascan: 'gas can', lights: 'string lights',
  panel: 'steel roofing', door: 'pink door', tarp: 'tarp', gutter: 'gutter', heater: 'space heater', shovel: 'snow shovel', lantern: 'her lantern', battery: 'battery bank' };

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
 * @param {ReturnType<import('./heart-meter.js').createHeartMeter>} hearts
 * @returns {number} x just right of the last panel
 */
export function drawBottomHud(ctx, sim, font, VIEW, kit, colours, hearts) {
  const p = sim.player, n = p.maxQuarters / 4, y = VIEW.h - 31;
  const w = 31 + n * HEART_STEP + 4;
  panel(ctx, 6, y, w, 26);
  ctx.fillStyle = '#2a2436'; ctx.fillRect(8, y + 2, 22, 22);
  if (kit) blit(ctx, kit.sprites.portrait, 8, y + 2);
  else { ctx.fillStyle = '#e8c070'; ctx.fillRect(13, y + 5, 12, 12); }
  font.draw(ctx, `x${p.lives}`, 22, y + 17, INK);
  hearts.draw(ctx, 35, y + 5, kit?.icons ?? null);
  let x = 6 + w + 4;
  const worn = WORN.filter(([k]) => p.armor[k]);
  if (worn.length) {
    const pw = 8 + worn.length * 18;
    panel(ctx, x, y, pw, 26, { bg: 'rgba(26,20,34,0.82)' });
    font.draw(ctx, 'worn', x + 4, y + 2, DIM);
    worn.forEach(([k], i) => itemIcon(ctx, kit, k, x + 13 + i * 18, y + 18, 16, 10, colours));
    x += pw + 4;
  }
  const bolts = boltsInHand(sim);
  if (bolts) {
    panel(ctx, x, y, 34, 26, { bg: 'rgba(26,20,34,0.82)' });
    font.draw(ctx, 'bolts', x + 4, y + 2, DIM);
    itemIcon(ctx, kit, 'bolt', x + 10, y + 18, 10, 12, colours);
    font.draw(ctx, `x${bolts}`, x + 18, y + 13, INK);
    x += 38;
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
