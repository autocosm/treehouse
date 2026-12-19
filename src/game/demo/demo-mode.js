// Demo mode glue for the scenes: the play scene runs a level with its own scripted input (so real
// keys never reach the sim), its own seeded rng (every demo plays the same), no save writes, the
// autopilot's caption banner, and any key back to the title. The title starts it from its menu or
// after tunables.demo.attractAfter idle seconds; ?demo in the URL starts it too. Level 2 -> ... -> Level 4 ->
// level-complete card -> intermission -> Level 3 (on the default Level 2 build) -> title.
// Milestone: demo mode.

import { createInput, createRng } from '../engine.js';
import { createAutopilot, debugAutopilot } from './autopilot.js';

const BANNER_UP = 44; // caption strip top, px up from the bottom edge (layout, not feel)

/** Gameplay actions that end the demo (debug digits and mute are left alone). */
export const EXIT_ACTIONS = ['left', 'right', 'up', 'down', 'run', 'jump', 'interact', 'tool', 'pause', 'confirm'];

/** Did the person press a gameplay key this step? */
export const exitPressed = (input) => EXIT_ACTIONS.some((a) => input.pressed(a));

/** Params for the play scene that start the demo at `level` (Level 2 by default). */
export const demoParams = (level = 'level-02') => ({ level, demo: true, fresh: true });

/**
 * Load a level's demo script and make the demo's input and rng (before the sim is built).
 * @returns {Promise<object|null>} null when the level has no demo script
 */
export async function loadDemo(game, levelId) {
  const def = await game.assets.json(`demo:${levelId}`, `data/demo/${levelId}.json`);
  if (!def) { console.warn(`[demo] no data/demo/${levelId}.json`); return null; }
  const input = createInput({ target: new EventTarget() }); // no keyboard: only the autopilot drives it
  const demo = {
    def, input, rng: createRng(game.tunables.demo.seed), bot: null, sim: null,
    /** Start the autopilot on a freshly built sim. */
    attach(sim) { demo.sim = sim; demo.bot = createAutopilot(def, sim); },
    /** Call once per step before sim.step: the autopilot's keys become this step's input. */
    feed(dt) { demo.input.setScript(demo.bot.tick(dt)); demo.input.sample(dt); },
    debug(overlay) { debugAutopilot(demo.bot, demo.sim, overlay); },
    /** Caption strip low in the middle (clear of the hearts, the carry line, the top HUD stacks and the debug toolbar), DEMO tag on the right. */
    draw(ctx, font, view) {
      const text = demo.bot?.caption ?? '', tag = demo.sim.strings.get('demo.banner'), y = view.h - BANNER_UP;
      if (text) {
        const w = font.measure(text) + 16;
        ctx.fillStyle = 'rgba(12,10,18,0.75)';
        ctx.fillRect(Math.round(view.w / 2 - w / 2), y, w, 14);
        font.draw(ctx, text, view.w / 2, y + 4, '#f4ead2', 'center');
      }
      const tw = font.measure(tag) + 8;
      ctx.fillStyle = 'rgba(58,106,168,0.9)';
      ctx.fillRect(view.w - tw - 4, y + 1, tw, 12);
      font.draw(ctx, tag, view.w - tw / 2 - 4, y + 4, '#f4ead2', 'center');
    },
  };
  return demo;
}
