// The demo's evenings (Mike, 2026-12-23): when the time left before lights out is about what the trip
// home takes (plus demo.bedMargin s), Luke sets down what he carries, walks to the house door and turns
// in with L, so no demo ever nods off in the yard. The step he was on carries on in the morning. A
// {bed: true} step goes home as soon as bed is open. Feel values: tunables.demo. Milestone: demo.

import { planRoute, floorOf, floorAt, navigate } from './navigate.js';
import { bedOpen, houseDoor, secondsLeft } from '../systems/workday.js';

const centre = (b) => b.x + b.w / 2;

/** Seconds the trip from Luke's floor to the house door takes, or null while he is between floors. */
function tripHome(bot, sim, door, home) {
  const b = sim.player.body, D = sim.T.demo, fx = centre(b), floor = floorOf(bot.def.floors, fx, b.y + b.h);
  const route = floor && planRoute(bot.nav, sim, floor, fx, home);
  if (!route) return null;
  const last = route.at(-1);
  return ((route.cost + Math.abs((last ? last.exit ?? last.at : fx) - door.x)) / sim.T.runSpeed) * D.bedPace;
}

/** Run before the current step. @returns {boolean} true while Luke is on his way to bed (this step's keys are written) */
export function bedtime(bot, sim, keys, dt) {
  if (!bedOpen(sim)) { if (bot.homeward) { bot.homeward = false; bot.caption = bot.dayCaption; bot.nav.link = null; } return false; }
  const p = sim.player, door = houseDoor(sim), home = floorAt(bot.def.floors, door.x, door.y);
  if (!home) return false;
  if (!bot.homeward) {
    if (p.action) return false; // finish the nail first
    const trip = tripHome(bot, sim, door, home);
    if (trip == null || secondsLeft(sim) > trip + sim.T.demo.bedMargin) return false;
    goHome(bot, sim);
  }
  const press = (a) => { keys[a] = !bot.last[a]; };
  bot.goal = p.carry ? `put the ${p.carry.kind} down for the night` : 'home to bed';
  if (p.carry && !bot.nav.link) { if (p.onGround) press('interact'); return true; }
  if (navigate(bot.nav, sim, { x: door.x, floor: home, tol: sim.T.workday.doorReach / 2 }, keys, dt) === 'arrived') press('interact');
  return true;
}

/** Start the trip home. */
export function goHome(bot, sim) {
  if (bot.homeward) return;
  bot.homeward = true; bot.hop = null;
  bot.dayCaption = bot.caption; bot.caption = sim.strings.get('demo.bed');
}
