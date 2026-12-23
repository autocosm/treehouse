// The simulation for one level: all state plus the systems, in a fixed order. No DOM and no fetch,
// so tests drive exactly the code the game runs. Step order:
//   player -> items -> raccoons -> squirrels -> acorns -> crows -> hawks -> coyotes -> clock -> workday -> weather -> wind -> values -> bridge -> stamina -> haste -> carrying ->
//   precarity -> grip -> leaves -> board -> cart -> zip -> elevator -> limbs -> pulley -> loads -> rack -> bucket -> power -> television -> oven -> movie -> hot tub -> inspection -> drums -> repair -> pickups -> nest -> deliveries -> guard rails -> damage ->
//   frame -> structure -> checkpoints ->
//   objectives -> neighbor -> texts -> camera
// Milestone: M3 (carrying), M4 (raccoons, health, structure, clock, neighbor), M5 (wind, bridge,
// precarity, pulley, board, inherited additions), tuning (workday: lights out at 11 PM, sleep freezes
// every other system, next-day lumber delivery), Level 4 (squirrels, power: generator, cable, breaker,
// devices, frays and shocks), M12 (crate stacks, lumber racks, the tool bucket), M13 (live limbs, grip,
// the camera looking up and down a tall level), M14 (crows, the block and tackle, falling leaves,
// taller levels: inherited additions lowered by the level's `raise`), M15 (the coyote, stair gates, the
// electric winch, the floodlight, the crow's nest's telescope and vane, the lunch cooler), M16 (the
// lumber cart, the truck at the far curb, mud and the board track, the zip line, the shed outlet), M17 (the
// storm: weather, the cabin's leaks and snow load), M18 (the elevator, the fire pole, guard rails, the old
// frame's worn boards and reinforcements), M19 (the neighbor in the yard, the drums, the workshop's bench and chain hoist), M20 (the television, the antenna, the pizza oven, movie night), M21 (the hot tub, raking, the inspection).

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
import { createBolts } from './systems/bolts.js';
import { repairSystem } from './systems/repair.js';
import { damageSystem } from './systems/damage.js';
import { createStructureGlue } from './systems/structure.js';
import { createCheckpoints } from './systems/checkpoints.js';
import { objectivesSystem } from './systems/objectives.js';
import { createClock, clockSystem } from './systems/clock.js';
import { createWorkday } from './systems/workday.js';
import { createNoise, neighborAngerSystem } from './systems/neighborAnger.js';
import { spawnAnchor, spawnBridge, spawnRailing, removeBridge, bridgeSystem } from './entities/bridge.js';
import { spawnPulley, spawnTackle, spawnWinch, spawnChain, hoistLost, updatePulley } from './entities/pulley.js';
import { spawnRack, rackSystem } from './entities/rack.js';
import { spawnBucketRope, updateBucket } from './entities/bucket.js';
import { loadsSystem } from './systems/loads.js';
import { spawnBoard, boardSystem } from './entities/board.js';
import { createLevelWind, windSystem } from './systems/wind.js';
import { precaritySystem } from './systems/precarity.js';
import { applyAddition, applyInherited } from './progression.js';
import { createValues, couple } from './values.js';
import { createPower, spawnGenerator, powerSystem } from './systems/power.js';
import { spawnSquirrel, squirrelSystem } from './entities/squirrel.js';
import { spawnLimbs, braceLimb, limbSystem } from './entities/limb.js';
import { createGrip } from './systems/grip.js';
import { lookBias } from './systems/look.js';
import { createAcorns, spawnAcornSpot, acornSystem } from './entities/acorns.js';
import { spawnCrow, crowSystem } from './entities/crow.js';
import { spawnHawk, hawkSystem } from './entities/hawk.js';
import { raiseAdditions } from './raise.js';
import { spawnCoyote, coyoteSpawners, coyoteSystem } from './entities/coyote.js';
import { nestSpawners, nestSystem } from './entities/nest.js';
import { trackSpawners, removeTrack } from './entities/track.js';
import { spawnCart, cartSystem } from './entities/cart.js';
import { ziplineSpawners, zipSystem } from './entities/zipline.js';
import { spawnTruck, deliveriesSystem } from './systems/deliveries.js';
import { elevatorSpawners, elevatorSystem, elevatorLost } from './entities/elevator.js';
import { poleSpawners } from './entities/firepole.js';
import { railSpawners, railSystem } from './systems/guardrails.js';
import { createFrame, weatherFrame, frameSystem } from './systems/frame.js';
import { spawnYardNeighbor, updateYardNeighbor, neighborSpawners } from './entities/neighbor-yard.js';
import { drumSpawners, drumsSystem } from './entities/drums.js';
import { workshopSpawners } from './systems/workshop.js';
import { createStorm, weatherSystem } from './systems/weather.js';
import { createTelevision, televisionSystem } from './entities/television.js';
import { antennaSpawners } from './entities/antenna.js';
import { ovenSpawners, ovenSystem } from './entities/oven.js';
import { createMovie, movieSystem } from './systems/movie.js';
import { hottubSpawners, hottubSystem } from './entities/hottub.js';
import { fittingSpawners } from './entities/fittings.js';
import { createInspection, inspectionSystem } from './systems/inspection.js';
import { leavesSystem } from './systems/leaves.js';

/**
 * @param {{level: object, T: object, input: object, rng: object, strings: object, additions: Record<string, object>, events?: object, camera?: object, inherited?: string[], hearts?: string[], bolts?: {found: string[], set: string[]}}} o
 *   hearts: ids of the heart containers Luke already has (save.hearts: bridge, nest, sycamore)
 *   bolts: lag bolts found and the additions bolted (save.bolts)
 *   inherited: addition ids from earlier levels to re-apply first (progression.inheritedFor)
 */
export function createSim({ level, T, input, rng, strings, additions, events = createEvents(), camera = null, inherited = [], hearts = [], bolts = {} }) {
  additions = raiseAdditions(additions, level.def, level.map.tileSize); // M14: a taller level lowers what earlier levels built
  const world = createWorld();
  const sim = {
    level, T, input, rng, events, strings, world, camera, additions,
    player: createPlayer(level.spawn, T, hearts.length), bolts: createBolts(bolts),
    promptOpts: { get fadeAfter() { return T.ui.promptFadeAfter; }, get hideAfter() { return T.ui.promptHideAfter; }, font: null }, // scene sets font
    values: createValues(),
    clock: createClock(level.def.clock),
    applied: [], texts: [], complete: false, over: false, progress: { required: 0, filled: 0 }, t: 0,
    say(p, text) { sim.texts.push({ text, x: p.body.x + p.body.w / 2, y: p.body.y - T.ui.bubbleRise, t: 1.5 }); },
    applyAddition(id, quality = 1) { const def = additions[id]; if (def) applyAddition(def, sim, quality); else console.warn(`[sim] missing addition ${id}`); },
    dropCarried: (toss) => dropCarried(sim, toss),
    wind: createLevelWind(level.def.wind),
    outlets: [], bridge: null, bridgeAnchor: null, pulley: null, tackle: null, winch: null, racks: [], bucket: null,
  };
  sim.prompts = createPrompts(sim.promptOpts);
  sim.player.sim = sim;
  sim.spawners = {
    bridgeAnchor: (sp) => spawnAnchor(sim, sp),
    bridge: (sp, add) => spawnBridge(sim, sp, add),
    bridgeRailing: () => spawnRailing(sim),
    pulley: (sp, add) => spawnPulley(sim, sp, add),
    tackle: (sp, add) => spawnTackle(sim, sp, add),     // M14
    rack: (sp, add) => spawnRack(sim, sp, add),           // M12
    bucketRope: (sp, add) => spawnBucketRope(sim, sp, add),
    limbBrace: (sp) => braceLimb(sim, sp),                // M13
    winch: (sp, add) => spawnWinch(sim, sp, add),         // M15
  };
  Object.assign(sim.spawners, coyoteSpawners(sim), nestSpawners(sim)); // M15: stair gates, telescope, vane
  Object.assign(sim.spawners, trackSpawners(sim), ziplineSpawners(sim), { // M16: board track, zip line and brake, the shed outlet
    shedOutlet: (sp) => sim.outlets.push({ x: sp.x, y: sp.y, power: true, dock: !!sp.dock }),
  });
  Object.assign(sim.spawners, elevatorSpawners(sim), poleSpawners(sim), railSpawners(sim)); // M18
  Object.assign(sim.spawners, drumSpawners(sim), workshopSpawners(sim), neighborSpawners(sim), { chainHoist: (sp, add) => spawnChain(sim, sp, add) }); // M19
  createFrame(sim);
  createAcorns(sim);
  spawnLimbs(sim);
  createPower(sim);
  sim.noise = createNoise(sim);
  const structure = createStructureGlue(sim);
  createStorm(sim); // M17
  createTelevision(sim); createMovie(sim); Object.assign(sim.spawners, antennaSpawners(sim), ovenSpawners(sim)); // M20
  createInspection(sim); Object.assign(sim.spawners, hottubSpawners(sim), fittingSpawners(sim)); // M21
  for (const o of level.def.objects ?? []) {
    if (o.type === 'socket') spawnSocket(world, o);
    else if (o.type === 'item') spawnItem(world, o.kind, o.x, o.y);
    else if (o.type === 'raccoonSpawn') spawnRaccoon(sim, o);
    else if (o.type === 'squirrelSpawn') spawnSquirrel(sim, o);
    else if (o.type === 'acornSpot') spawnAcornSpot(sim, o);
    else if (o.type === 'crowSpawn') spawnCrow(sim, o);
    else if (o.type === 'hawkSpawn') spawnHawk(sim, o);
    else if (o.type === 'coyoteSpawn') spawnCoyote(sim, o); // M15
    else if (o.type === 'cart') spawnCart(sim, o);           // M16
    else if (o.type === 'truck') spawnTruck(sim, o);
    else if (o.type === 'generator') spawnGenerator(sim, o);
    else if (o.type === 'neighborFence') spawnNeighbor(sim, o);
    else if (o.type === 'neighborChair') spawnYardNeighbor(sim, o); // M19
    else if (o.type === 'pickup') { const had = (o.kind === 'heart' && hearts.includes(o.id)) || (o.kind === 'bolt' && sim.bolts.found.has(o.id)); if (!had) spawnPickup(world, o); } // a heart container or lag bolt he already has is gone
    else if (o.type === 'board') spawnBoard(world, o.x, o.y, o.charge ?? 1);
    else { if (o.type === 'outlet') sim.outlets.push({ x: o.x, y: o.y }); spawnStation(world, o); }
  }
  applyInherited(inherited, additions, sim);
  weatherFrame(sim); // M18: what winter left of it
  sim.inherited = [...sim.applied];
  events.on('collapsed', ({ id }) => {
    if (id === sim.bridge?.node) removeBridge(sim);
    if (id === 'l3-bridge-railing' && sim.bridge) sim.bridge.railing = false;
    if (id === 'l3-bridge-anchor' || (sim.bridgeAnchor && !sim.structure.has('l3-bridge-anchor'))) sim.bridgeAnchor = null;
    for (const k of ['pulley', 'tackle', 'winch']) { const c = sim[k]; if (c && !sim.structure.has(c.node)) hoistLost(sim, k); }
    if (id === sim.zip?.node) sim.zip = null; // M16
    elevatorLost(sim, id); // M18
    if (id === sim.pole?.node) sim.pole = null;
    sim.rails = sim.rails.filter((r) => r.node !== id);
    removeTrack(sim, id);
    if (sim.bucket && !sim.structure.has(sim.bucket.id)) { if (sim.bucket.hung) spawnItem(world, 'bucket', sim.bucket.x, sim.bucket.ground); sim.bucket = null; }
  });
  events.on('levelComplete', () => { sim.beatLine = strings.all(level.def.beat ?? '').join(' '); });

  const systems = createSystems();
  systems.add({ name: 'player', update: (s, dt) => updatePlayer(s.player, { input: s.input, map: s.level.map, ramps: s.level.ramps, T: s.T }, dt) });
  systems.add({ name: 'items', update: (s, dt) => updateItems(s.world, s.level, s.T, dt) });
  systems.add(raccoonSystem);
  systems.add(squirrelSystem);
  systems.add(acornSystem);   // thrown and falling acorns
  systems.add(crowSystem);    // M14
  systems.add(hawkSystem);
  systems.add(coyoteSystem);  // M15
  systems.add(clockSystem);
  const workday = createWorkday(sim);
  systems.add(workday);
  systems.add(weatherSystem); // M17: before the wind it stirs up
  systems.add(windSystem);
  systems.add({ name: 'values', update: (s, dt) => couple(s.values, s.T, dt) });
  systems.add(bridgeSystem);
  systems.add(staminaSystem);
  systems.add(hasteSystem);
  systems.add(carryingSystem);
  systems.add(precaritySystem);
  systems.add(createGrip(sim));
  systems.add(leavesSystem); // M21
  systems.add(boardSystem);
  systems.add(cartSystem);   // M16: the lumber cart, mud and the tow (sets player.slow)
  systems.add(zipSystem);
  systems.add(elevatorSystem); // M18
  systems.add(limbSystem);   // M13: flexing limbs, falling branches
  systems.add({ name: 'pulley', update: updatePulley });
  systems.add(loadsSystem);   // M12: crate sway and spills
  systems.add(rackSystem);
  systems.add({ name: 'bucket', update: updateBucket });
  systems.add(powerSystem);
  systems.add(televisionSystem); // M20: knocks, before the drums clear his landing speed
  systems.add(ovenSystem);
  systems.add(movieSystem);
  systems.add(hottubSystem); // M21
  systems.add(inspectionSystem);
  systems.add(drumsSystem);   // M19: crashes, the kit shaking the decks
  systems.add(repairSystem);
  systems.add(pickupsSystem);
  systems.add(nestSystem);    // M15: telescope lines, the vane, lunch
  systems.add(deliveriesSystem); // M16: the lumber truck at the far curb
  systems.add(railSystem);    // M18: after everything that pushes him
  systems.add(damageSystem);
  systems.add(frameSystem);   // M18: before the loads are weighed
  systems.add(structure);
  systems.add(createCheckpoints(sim));
  systems.add(objectivesSystem);
  systems.add(neighborAngerSystem);
  systems.add({ name: 'texts', update: (s, dt) => { updateNeighbor(s.neighbor, dt); updateYardNeighbor(s.neighbor?.yard, dt); for (const t of s.texts) t.t -= dt; s.texts = s.texts.filter((t) => t.t > 0); } });
  sim.systems = systems;
  sim.step = (dt) => {
    if (sim.over) return;
    sim.t += dt;
    if (sim.sleep) { workday.update(sim, dt); sim.prompts.clear(); return; } // asleep: the world waits
    systems.run(sim, dt);
    world.flush();
    if (sim.camera) sim.camera.follow({ ...centre(sim.player), lookY: lookBias(sim) }, T.camera, dt, rng.next);
  };
  return sim;
}
