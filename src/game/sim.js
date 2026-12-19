// The simulation for one level: all state plus the systems, in a fixed order. No DOM and no fetch,
// so tests drive exactly the code the game runs. Step order:
//   player -> items -> raccoons -> clock -> values -> stamina -> haste -> carrying -> repair ->
//   pickups -> damage -> structure -> checkpoints -> objectives -> neighbor -> texts -> camera
// Milestone: M3 (carrying), M4 (raccoons, health, structure, clock, neighbor).

import { createWorld, createSystems, createPrompts, createEvents } from './engine.js';
import { createPlayer, updatePlayer, centre } from './entities/player.js';
import { spawnItem, updateItems } from './entities/material.js';
import { spawnStation } from './entities/stations.js';
import { spawnSocket } from './entities/socket.js';
import { spawnRaccoon, raccoonSystem } from './entities/raccoon.js';
import { spawnNeighbor, updateNeighbor } from './entities/neighbor.js';
import { spawnPickup, pickupsSystem } from './entities/pickups.js';
import { staminaSystem } from './systems/stamina.js';
import { hasteSystem } from './systems/haste.js';
import { carryingSystem, dropCarried } from './systems/carrying.js';
import { repairSystem } from './systems/repair.js';
import { damageSystem } from './systems/damage.js';
import { createStructureGlue } from './systems/structure.js';
import { createCheckpoints } from './systems/checkpoints.js';
import { objectivesSystem } from './systems/objectives.js';
import { createClock, clockSystem } from './systems/clock.js';
import { createNoise, neighborAngerSystem } from './systems/neighborAnger.js';
import { applyAddition } from './progression.js';
import { createValues, couple } from './values.js';

/**
 * @param {{level: object, T: object, input: object, rng: object, strings: object, additions: Record<string, object>, events?: object, camera?: object}} o
 */
export function createSim({ level, T, input, rng, strings, additions, events = createEvents(), camera = null }) {
  const world = createWorld();
  const sim = {
    level, T, input, rng, events, strings, world, camera, additions,
    player: createPlayer(level.spawn, T),
    prompts: createPrompts({ get fadeAfter() { return T.ui.promptFadeAfter; }, get hideAfter() { return T.ui.promptHideAfter; } }),
    values: createValues(),
    clock: createClock(level.def.clock),
    applied: [], texts: [], complete: false, over: false, progress: { required: 0, filled: 0 }, t: 0,
    say(p, text) { sim.texts.push({ text, x: p.body.x + p.body.w / 2, y: p.body.y - 26, t: 1.5 }); },
    applyAddition(id, quality = 1) { const def = additions[id]; if (def) applyAddition(def, sim, quality); else console.warn(`[sim] missing addition ${id}`); },
    dropCarried: (toss) => dropCarried(sim, toss),
  };
  sim.noise = createNoise(sim);
  const structure = createStructureGlue(sim);
  for (const o of level.def.objects ?? []) {
    if (o.type === 'socket') spawnSocket(world, o);
    else if (o.type === 'item') spawnItem(world, o.kind, o.x, o.y);
    else if (o.type === 'raccoonSpawn') spawnRaccoon(sim, o);
    else if (o.type === 'neighborFence') spawnNeighbor(sim, o);
    else if (o.type === 'pickup') spawnPickup(world, o);
    else spawnStation(world, o);
  }
  events.on('levelComplete', () => { sim.beatLine = strings.all(level.def.beat ?? '').join(' '); });

  const systems = createSystems();
  systems.add({ name: 'player', update: (s, dt) => updatePlayer(s.player, { input: s.input, map: s.level.map, ramps: s.level.ramps, T: s.T }, dt) });
  systems.add({ name: 'items', update: (s, dt) => updateItems(s.world, s.level, s.T, dt) });
  systems.add(raccoonSystem);
  systems.add(clockSystem);
  systems.add({ name: 'values', update: (s, dt) => couple(s.values, s.T, dt) });
  systems.add(staminaSystem);
  systems.add(hasteSystem);
  systems.add(carryingSystem);
  systems.add(repairSystem);
  systems.add(pickupsSystem);
  systems.add(damageSystem);
  systems.add(structure);
  systems.add(createCheckpoints(sim));
  systems.add(objectivesSystem);
  systems.add(neighborAngerSystem);
  systems.add({ name: 'texts', update: (s, dt) => { updateNeighbor(s.neighbor, dt); for (const t of s.texts) t.t -= dt; s.texts = s.texts.filter((t) => t.t > 0); } });
  sim.systems = systems;
  sim.step = (dt) => {
    if (sim.over) return;
    sim.t += dt;
    systems.run(sim, dt);
    world.flush();
    if (sim.camera) sim.camera.follow(centre(sim.player), T.camera, dt, rng.next);
  };
  return sim;
}
