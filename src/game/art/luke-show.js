// Luke at the drums (Level 10, M19): the `drum` clip of assets/sprites/luke_show.png in place of his usual
// frame, with the hard hat and gloves following it as they do on his own sheet (luke.js). The sheet's
// other clips (cheer, munch, peel, rake, proud) are for later levels. Milestone: M19.

import { drawFrame, stand } from '../engine.js';
import { frameAt } from './sprites.js';

/** Is he doing something the show sheet has a pose for? @returns {string|null} clip */
export const showClip = (p) => (p.drumming ? 'drum' : null);

/** @param {object} hands luke-hands.js @param {number} x @param {number} y his feet, screen px */
export function drawShow(ctx, kit, p, clip, hands, x, y) {
  const f = frameAt(kit.show, clip, p.sim?.drums?.t ?? 0), dir = p.facing < 0 ? -1 : 1;
  drawFrame(ctx, kit.show, f, x, y + 1, dir < 0);
  hands.draw(ctx, kit.show, kit.showHands, p, f, x, y + 1, dir < 0);
  if (p.armor?.hat) stand(ctx, kit.sprites.hat, x + (f.head[0] + 2) * dir, y + f.head[1] + 9, dir < 0);
}
