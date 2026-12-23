// Every feel value in one object. The tunables panel (F2, ?debug) edits this object live, so game code
// must read values from here each step and never copy them into locals at load time.
// Distances are written as tile multiples of TILE so a later resolution change touches one constant.
// Starting values come from docs/SPEC.md ("Starting tunables") and the sandbox v4 (source/core.js).
// When you change a value, note old -> new and why in the commit message.

export const TILE = 32;
export const VIEW = { w: 640, h: 360, density: 2 }; // game px, and buffer px per game px (matches art/pixelbuffer.js)

export const tunables = {
  // movement (px/s, px/s²)
  gravity: 87.5 * TILE,          // 2800
  maxFallSpeed: 26.25 * TILE,    // 840
  runSpeed: 6.875 * TILE,        // 220
  groundAccel: 56.25 * TILE,     // 1800
  groundDecel: 75 * TILE,        // 2400
  airControl: 0.65,
  jumpVelocity: 23.75 * TILE,    // 760, about 3.2 tiles high
  jumpCutMultiplier: 0.45,
  coyoteTime: 0.08,
  jumpBuffer: 0.10,
  climbSpeed: 3.75 * TILE,       // 120
  maxStep: 0.5 * TILE,           // no body moves more than half a tile per step
  player: { w: 24, h: 58 },      // collision box (Luke's sprite is 64x64, about 60 px tall)
  ladder: { grabReach: 10, jumpOffMult: 0.5, restRegen: 0.5, bailTime: 0.6 }, // spent on a ladder: hang there, regen x restRegen; for bailTime s after leaving one, a stair catches you
  dropThroughTime: 0.18,         // s that one-way platforms ignore you after S + jump

  sprint: { mult: 1.45, doubleTap: 0.25, staminaDrain: 0.06 },
  slope: { rampGrade: 15, upMult: 0.94, downMult: 1.04, footReach: 12, terrainSnap: 6, // 15° (was 30°, Mike 2026-12-19); speed mults halved to match
    surfaceMult: { rough: 0.7, tread: 1, smooth: 1 }, roughDrain: 0.05, // M10: a stringer without treads is slow and tiring
    rattle: { rough: 0.9, tread: 0.3, smooth: 0 } }, // M11: board balance drain per s at full speed on a stair (a board lane is smooth) // M10: a stringer without treads is slow and tiring
  carry: { speedMult: 0.7, jumpMult: 0.75, climbMult: 0.7, accelMult: 0.75, ladderMaxWeight: 0.8,
    reach: 30, dropToss: 60 },
  // weight per material, in "units" that scale the carry penalties (multiplier ^ weight)
  materials: { beam: 1.0, plank: 0.4, lights: 0.2, sign: 0.3, hammock: 0.5, gascan: 0.5, cable: 0.6, breaker: 0.3, lamp: 0.3, fridge: 1.2, toolbox: 1.2, bucket: 0.3, winch: 1.2, cooler: 0.5, trolley: 0.4,
    panel: 0.7, door: 0.9, tarp: 0.4, gutter: 0.4, heater: 0.6, shovel: 0.3, lantern: 0.2, battery: 0.7, motor: 0.9, window: 0.5, pole: 0.5, flowers: 0.3,
    kick: 1.2, toms: 0.5, cymbals: 0.4, quilts: 0.5, mattress: 0.8, dock: 0.4, hoist: 0.7, lemonade: 0.2,
    tv: 3, tvCracked: 3, bricks: 0.7, bracket: 0.4, antenna: 0.4, chair: 0.4, pizza: 0.2,
    hottub: 3, hose: 0.4, plaque: 0.2, groundrod: 0.5, rake: 0.3, permit: 0.1 }, // M21: the hot tub is a crawl too // M20: the TV is a crawl, and no ladder takes it // M19: the kick drum is too heavy for ladders, the mattress only just isn't // M12: the toolbox is too heavy for ladders and the board // L4: the fridge is too heavy for ladders
  supplies: { toolboxReach: 12, nailsStart: 4, nailsMax: 10, ropeStart: 0, ropeMax: 4, tapeStart: 0, tapeMax: 4 },
  bolt: { holdStart: 0.2, time: 1.4 }, // lag bolts: s S + J is held before the job starts (a tap still swings), and s to drive one in
  stamina: { carryDrain: 0.04, uphillDrain: 0.06, // 0.10 / 0.40 before 15° switchbacks (longer climbs)
     climbDrain: 0.12, regen: 0.30, restDelay: 0.4,
    recoverAt: 0.35, bigSwing: 0.22, smallSwing: 0.03, plankSwing: 0.08, exhaustedSpeed: 0.5 },
  haste: { sprintGain: 0.2, carryGain: 0.45, urgencyGain: 0.03, decay: 0.18, stumbleAt: 0.40, stumbleRate: 3.0,
    buildQualityLoss: 0.55, buildSpeedGain: 0.4, rushedWear: 0.25, criticalAt: 0.7 },
  precarity: { start: 6 * TILE, full: 12 * TILE, accelLoss: 0.25, windGain: 1.0, camSway: 2, ceiling: 40 * TILE, altitudeWind: 0.8, altitudeSway: 1.5 },
  // precarity 192..384 px up (was 320..512: MVP decks sit 256 px up); M13: altitude 0..1 from full to ceiling, more wind exposure and camera sway

  wind: { baseForce: 2.5 * TILE, gustMax: 8.75 * TILE, groundExposure: 0.35, bridgeExposure: 1.6, braceAt: 0.7, braceTime: 0.8,
    pushScale: 0.3, airScale: 0.6, footing: 300 }, // push = force x pushScale px/s on foot; airScale while airborne; footing: force a standing Luke resists
  bridge: { segments: 12, stiffness: 0.9, damping: 0.985, iterations: 8, slack: 1.015, gravity: 900, // slack 1.03 -> 1.015: 58 px sag was a ditch, now ~34
    windLift: 1400, loadPull: 2600, swayThreshold: 0.55, swayWear: 0.012, stumbleCooldown: 2.5, braceSway: 0.4 },

  hurt: { knockback: 10 * TILE, iFrames: 1.0, stun: 0.3 },
  damage: { bite: 2, fallingObject: 2, ropeBurn: 1, fall: 4, fallMinPx: 6 * TILE, bail: 1, shock: 3, acorn: 2, scratch: 1, branch: 3, zipSlam: 1 }, // quarters of a heart
  lives: { start: 3, nailCost: 2, koTime: 1.3 }, // koTime: s he lies there after a deadly fall
  // the heart meter: s a lost quarter flashes, s a healed heart swells and by how much, s a new container bursts, quarters it beats from, beats per s
  heartMeter: { loss: 0.6, gain: 0.35, swell: 0.22, burst: 0.9, lowAt: 4, beat: 1.6 },
  hearts: { start: 3, max: 6 },                 // three heart containers in the whole game; damage is in quarters
  armor: { hatDefense: 1, glovesBlockRopeBurn: 1 }, // quarters subtracted / 1 = gloves stop rope burn; rubber gloves stop shocks; the hat does nothing for a shock
  fall: { safeDrop: 6 * TILE, deadly: VIEW.h },  // px of drop before fall damage (damage.fall quarters), and the drop that takes a life outright (a whole screen, Mike 2026-12-23)
  hazardKnock: 420,

  build: { placeTime: 1.0, repairTime: 1.2, bigSwingHold: 0.3, repairRestore: 0.4, socketReach: 28 },
  saw: { cutTime: 1.2 },
  structure: { wearAboveLoad: 0.7, wearRate: 0.06, windWear: 0.5, rainWear: 0.0015, weakAt: 0.7, playerLoad: 2, collapseGravity: 2000,
    rushedStairWear: 0.25, heavyLoad: 1 }, // M10 (Q1.2): a rushed flight wears per s while Luke carries a load this heavy (a beam) on it
  repair: { reach: 40, nails: 1 },
  swing: { quickTime: 0.25, bigTime: 0.4, cooldown: 0.15, plankTime: 0.35, plankReach: 84 }, // plank thwack (Level 4): one tap, longer reach
  // M12 loads: load weight per item (crate and rack capacity units; carry feel still uses materials), the crate's capacity,
  // hoist slowdown and stamina per beam's worth of weight over one beam (a single beam hoists as in M5), rope wear per unit while hoisting, wind swing (px at full wind and a
  // full crate), a rushed load (haste over spillHaste) is loose with chance haste * spillChance and slips out halfway up,
  // and how close to its old spot a set-down toolbox becomes a restock point again
  load: { weight: { plank: 1, beam: 3, toolbox: 3, gascan: 2, fridge: 3, cable: 1, lights: 1, sign: 1, hammock: 1, breaker: 1, lamp: 1, bucket: 1, winch: 3, cooler: 1, trolley: 1,
    panel: 1, door: 2, tarp: 1, gutter: 1, heater: 1, shovel: 1, lantern: 1, battery: 2, motor: 3, window: 1, pole: 1, flowers: 1,
    kick: 3, toms: 2, cymbals: 1, quilts: 1, mattress: 2, dock: 1, hoist: 2, lemonade: 1,
    tv: 7, tvCracked: 7, bricks: 2, bracket: 1, antenna: 1, chair: 1, pizza: 1,
    hottub: 7, hose: 1, plaque: 1, groundrod: 1, rake: 1, permit: 1 }, // M20: the TV and three loads of bricks just fill the cart
    crateCapacity: 3, hoistSlow: 0.25, hoistStamina: 0.25, ropeWear: 0.002, windSwing: 6, swingRate: 2.2, spillHaste: 0.5, spillChance: 0.6, homeReach: 40 },
  rack: { slots: 6, reach: 10, loadPerWeight: 0.3, nightLight: 0.35, raccoonReach: 40, knockEvery: 6, holds: { plank: 1, beam: 1, cable: 1, gascan: 1 } },
  bucket: { nails: 6, reach: 24, haulSpeed: 90, staminaDrain: 0.05, lowerSpeed: 160 },
  // birds (crow and hawk): speed px/s of one that was shooed, light below which they roost, extra reach and height of a swing that shoos
  birds: { fleeSpeed: 260, dayLight: 0.35, shooPad: 24, shooHeight: 60 },
  // M14 crows steal: flight speed px/s, first and repeat raid delays s (jittered), range from the perch, nails stolen,
  // grab distance, give up after s, sulk s after a shoo, drop height
  crow: { speed: 150, firstDelay: 9, every: 20, range: 700, steal: 2, grabReach: 12, giveUp: 6, sulk: 22, dropHeight: 30 },
  // the hawk dives (Mike, 2026-12-23): speed px/s home and up to its place, first and repeat attack delays s, range from the perch, sulk s, give up after s,
  hawk: { speed: 170, stageSpeed: 220, firstDelay: 14, every: 15, range: 700, sulk: 22, giveUp: 6,
    // the dive: how far up and out to the side it starts (px, least..most: 35 to 60 degrees), s it hovers first (low enough to stay on screen beside Luke), speed px/s,
    // s of Luke's run it leads by, s to pull out, passes before it goes home, touching distance px, quarters its talons cost, share of the usual knockback
    diveUp: 92, diveOut: [66, 130], hover: 0.7, diveSpeed: 430, lead: 0.2, pullTime: 0.5, passes: 2, reach: 12, talons: 2, knock: 0.6 },
  // M14 block and tackle: load capacity, rope speed and stamina as shares of the crate pulley's
  tackle: { capacity: 9, speed: 0.5, stamina: 0.5 },
  // M15 electric winch: load capacity, rope speed as a share of the crate's; no stamina, it runs off the breaker (power.loads.winch while it hauls)
  winch: { capacity: 8, speed: 2 },
  // M15 coyote: body px; speeds px/s (roam, stalk, lunge, flee, dragging loot); boldness 0..1 rises per s with dark x darkRise and Luke on
  // the ground nearby x groundRise, falls per s with light x fall, drops scareDrop when scared; it stalks, steals, lunges at these;
  // it coils windup s, pounces from lungeReach px (lungeUp px/s up, at most lungeTime s), quarters a bite and s it floors Luke, s it backs off, skids
  // after a miss, s between attacks and after a bite that landed (it keeps standOff px away meanwhile), boldness a bite spends; snaps up at Luke within snapUp px above and snapReach px aside (jump px/s);
  // the hammer misses it with chance dodge (it hops back dodgeHop px/s); a plank or the board never does and keeps it away thwackHide x longer;
  // it gives up past giveUp px, notices Luke within aggroRange px; out of the den at dusk below arriveLight; howls every s (neighbor
  // noise); raccoons within raccoonScare px bolt; flees fleeTime s, then hides denTime s (dayShy x longer by day); air horn blasts per pickup, range px, noise;
  // a lit floodlight takes floodScare boldness per s; items within stealFar px of Luke are safe
  coyote: { w: 34, h: 20, roam: 70, stalk: 165, lunge: 340, flee: 260, drag: 90, darkRise: 0.06, groundRise: 0.02, fall: 0.05, scareDrop: 0.5,
    stalkAt: 0.25, stealAt: 0.35, lungeAt: 0.45, windup: 0.4, lungeReach: 104, lungeUp: 460, lungeTime: 0.6, bite: 4, floorTime: 0.8, backOff: 0.7, skidTime: 0.5, lungeCooldown: 2, biteRest: 4.5, standOff: 80,
    biteCalm: 0.1, howlTime: 0.9, snapUp: 110, snapReach: 26, snapJump: 720, thwackHide: 1.6, dodge: 0.5, dodgeHop: 220,
    giveUp: 420, aggroRange: 380, arriveLight: 0.45, howlEvery: 40, howlNoise: 0.2, raccoonScare: 140, fleeTime: 5, denTime: 12, dayShy: 2.5,
    hornBlasts: 3, hornRange: 200, hornNoise: 0.35, floodScare: 0.8, stealFar: 260 },
  // M15 motion floodlight: stays lit hold s after motion in its cone at night (light below nightBelow); lunch cooler: quarters and stamina a
  // lunch break gives (once a day, walk into the cooler); crow's nest: the weather vane warns of a gust this many s ahead, telescope reach px, s between its lines
  flood: { hold: 6, nightBelow: 0.4 },
  cooler: { quarters: 4, stamina: 1, reach: 20 },
  nest: { vaneWarn: 5, scopeReach: 28, scopeEvery: 12 },
  pulley: { hoistSpeed: 60, staminaDrain: 0.12, rope: 2, reach: 36, lowerSpeed: 160,
    crankX: 24, crankTravel: 36 }, // the windlass: px left of the crate, px of rope per turn of its crank (drawing)
  board: { maxSpeed: 440, accel: 520, brake: 900, coast: 220, hop: 0.55, balanceRecover: 0.45,
    landImpact: 520, roughness: 0.5, chargeDrain: 0.035, idleDrain: 0.004, chargeRate: 0.12,
    pushback: 0.15, pushbackMult: 0.45, weight: 1.2, outletReach: 40, bailBelow: 0.05, turnBrake: 1.6,
    pivotSpeed: 40, pivotTime: 0.22, slopeGain: 0.5, leapCarry: 0.6, boardKeep: 0.8, rollFriction: 240,
    // M11 hauling: which items ride along (1 yes, 0 too heavy; Q3.1 default: planks only), balance cost per s at full speed with a plank (scaled by weight),
    // charge drain on a climb, and the stall: slower than stallSpeed up a flight after stallGrace s puts Luke on foot
    haul: { plank: 1, beam: 0, flowers: 1, window: 1, pole: 1, toms: 1, cymbals: 1, quilts: 1, dock: 1, lemonade: 1, antenna: 1, chair: 1, pizza: 1, hose: 1, plaque: 1, groundrod: 1, rake: 1, permit: 1 }, carryPlankBalance: 0.25, climbChargeMult: 2.5, stallSpeed: 40, stallGrace: 0.6 },

  // the backdrop: light levels where the day, the low sun and night take over; how far each land plate sinks as the camera climbs; windows light up;
  // the time of day (0..1) a level drawn for sunset turns from its morning (up to noon) to its own light (from about 2:10 PM)
  backdrop: { dayAt: 0.7, lowAt: 0.42, nightAt: 0.16, morningUntil: 0.5, dayFrom: 0.59, farY: 0.02, townY: 0.12, nearY: 0.5, windowsAt: 0.55, windowsFade: 0.25, moonGlow: 150, dawnLift: 0.7 },
  clock: { dayLengthSec: 480, sunrise: 0.25, sunset: 0.8, nightLight: 0.06 },
  // lights out at quitHour (hard stop), lumber from day 2 at deliveryHour (Mike 2026-12-19). Mike 2026-12-23: from bedHour L at the house
  // door (within doorReach px) ends the day: up at wakeHour, full stamina, and restQuarters of health back if the neighbor never had to
  // complain. Still out at quitHour: he nods off where he is, up at lateWakeHour with lateStamina, and the neighbor has a word.
  // warnHour 22.5 -> 22: the walk home from the far oak takes most of an hour on the fastest clock
  workday: { bedHour: 20, warnHour: 22, quitHour: 23, wakeHour: 7, lateWakeHour: 9, lateStamina: 0.5, restQuarters: 4, doorReach: 14,
    deliveryHour: 11, sleepTime: 3, delivery: { plank: 2, beam: 1 } },
  neighbor: { quietBelowLight: 0.35, hammerNoise: 0.12, buildNoise: 0.15, sawNoise: 0.45, decay: 0.02, appearAt: 0.6,
    // M19, the neighbor in the yard: hours they nap and sleep, px a noise carries (it fades with distance), share they hear after a lemonade, anger
    // that makes a napper stir; px/s on foot, s a jolt, a shaken fist, at the switch and a line lasts, s between sips and a sip; noise per s of a bare stair at a run or on the board
    nap: [13, 15], night: [21, 7], earshot: 2600, lemonade: 0.6, stirAt: 0.3, walk: 90, joltTime: 1, fistTime: 1.6, switchTime: 1, lineTime: 3.5, sipEvery: 9, sipTime: 1.6, stairNoise: 0.12,
    comeAt: 20 }, // M20: the hour an invited neighbor sets off for the movie
  // M19 drums: noise per s of playing (heard at any hour), shares the quilts and the mattress let out; s a song (the sound check); px from the stool for L;
  // pests within range px bolt, every scareEvery s; decks within shakeRange px wear shakeWear per s; noise of crashing cymbals and a dropped drum,
  // px/s a landing takes to set them off (setting one down is slower), s between crashes on a stair at a run
  drums: { noise: 0.32, quilts: 0.45, mattress: 0.45, song: 8, reach: 16, range: 420, scareEvery: 0.8, shakeRange: 160, shakeWear: 0.012, crash: 0.35, thump: 0.2, crashSpeed: 400, jangleEvery: 0.6 },
  // M19 workshop: s at the bench to make a lag bolt out of a beam, bolts a day; the chain hoist: load capacity, rope speed and stamina as shares of the crate pulley's
  workshop: { boltTime: 2.5, perDay: 1 },
  chain: { capacity: 8, speed: 1, stamina: 0.5 },
  // M20 the television: px/s a landing takes to be a hard knock, of the cart it rides on and of the box itself (dropped, spilled, a jump with it);
  // knocks that crack the screen, s in which bumps count as one, camera shake
  tv: { cartKnock: 240, dropKnock: 420, cracksAt: 3, knockGap: 0.6, shake: 0.4 },
  // M20 the antenna: reach px for L, s to turn it back, how quickly it swings (drawing)
  antenna: { reach: 26, turnTime: 0.8, swing: 5 },
  // M20 the pizza oven: reach px, s to bake and s from done to burnt; sparks fly while a gust is over `gust`: s between them, at most so many,
  // s in the air, s one smoulders, wear per s each on the deck, px of Luke's boot
  oven: { reach: 44, bake: 6, burn: 16, gust: 0.3, sparkEvery: 0.7, sparksMax: 4, fly: 0.7, ember: 12, emberWear: 0.003, stamp: 14 },
  // M20 movie night: s without a picture before they go home, patience regained per s with one, slices a burnt and a stolen pizza cost, s the raccoon eats;
  // clock x hurry once there is nothing left to do, hours late it may still start; the generator's fuel when it runs low; the gust that turns
  // the antenna and its s; reach px of the bench; the hour his daughter takes her seat
  movie: { seatedAt: 20, patience: 34, recover: 0.02, burnt: 0.25, stolen: 0.25, eatTime: 5, hurry: 12, late: 0.25, lowFuel: 0.05, gust: 0.8, gustTime: 2.5, serveReach: 48 },
  // M21 the hot tub: s to fill it, load units of water in it (it rests on four decks), reach px for L, s between creaks
  hottub: { fillTime: 36, water: 48, reach: 44, creakEvery: 4 },
  // M21 the rake: leaves a stroke clears, below clean a landing counts as raked, reach px, s and stamina a stroke
  rake: { sweep: 1, clean: 0.08, reach: 56, time: 0.45, stamina: 0.04 },
  // M21 the inspector: px/s on foot and up a ladder; s they look at a stop, s a verdict takes, s to look again from the crow's nest; clock x hurry
  // while there is nothing left to do; how loose a board and how frayed a cable that goes during the walk is; leaves (0..1) they slip on and s
  // they lie there; s in the tub, eating and signing; px beside the tub the permit lies; the pulse's px/s, s between the last one's, s a line lasts
  inspector: { speed: 110, climb: 110, look: 2.6, verdict: 1.4, again: 1.5, hurry: 12, loose: 0.5, fray: 0.7, slipAt: 0.3, slipTime: 2.4,
    soak: 5, eat: 3, sign: 3, permitOut: 62, pulseSpeed: 420, pulseGap: 0.45, lineTime: 3.5 },
  raccoon: { speed: 130, fleeSpeed: 230, scareReach: 52, bigReach: 96, biteCooldown: 2.2,
    // the leap: s it crouches first, from how far px, px/s along and up, nails it takes; on Luke's back: s between scratches, s it holds on, his speed
    windup: 0.4, leapReach: 88, leap: 270, leapUp: 480, nails: 2, clingEvery: 1.1, clingTime: 4, clingSlow: 0.6,
    gnawRate: 0.004, pullDamage: 0.35, boldAt: 0.45, aggroRange: 220, hideTime: 8, knockToss: 140, w: 28, h: 20,
    thwackKnock: 420, thwackLift: 300, thwackDaze: 0.7, thwackHide: 1.5 }, // plank thwack: px/s back and up, s dazed, hideTime multiplier
  // what pests share when Luke swings (systems/foes.js): a swing that lands within hitReach px is a hit, beyond it only a scare; a hit holds
  // still for hitPause s, then knocks back (the hammer and the coyote: share of raccoon.thwackKnock); camera shake; a bird's tumble s and px/s.
  // Drawing: flash s and times per s, its glow in the dark px, spin rad/s while knocked, the threat mark's rise px
  // the board bowls over a ground pest from boardHit px/s, keeps boardSlow of its speed and costs boardBalance
  foes: { boardHit: 170, boardSlow: 0.7, boardBalance: 0.3, hitReach: 44, hitPause: 0.08, hammerKnock: 0.6, hammerDaze: 0.4, coyoteKnock: 0.7, shake: 0.3, birdTumble: 0.55, birdKnock: 160, birdDrop: 70,
    flashTime: 0.8, flashRate: 9, flashGlow: 48, spin: 9, markRise: 20 },
  // comic words (art/word-fx.js): s on screen, s to pop in, how far past full size, px above the spot and to the side away from Luke, px drift, tilt rad, shout size, the impact star's s and size
  words: { time: 0.95, pop: 0.08, over: 1.35, above: 40, aside: 24, rise: 12, tilt: 0.1, small: 0.8, starTime: 0.18, starSize: 0.85 },
  // sore hands (art/luke-hands.js): s they glow after a rope burn or a shock, glow px, pulses per s; the glove callout's px above Luke's body box
  hands: { soreTime: 2.6, glow: 13, pulse: 3, calloutRise: 46 },
  // Level 4 power: capacity in load units; fuel 0..1 drains at fuelDrain x (idleFuel + load) per s;
  // over capacity for tripAfter s trips; frays past frayAt spark (sparkLoad each, shock within shockReach px)
  power: { capacity: 1, fuelDrain: 0.0025, idleFuel: 0.2, tripAfter: 0.8, sparkLoad: 0.15, frayAt: 0.6, shockReach: 26,
    rushedFray: 1.5, loads: { lamp: 0.3, lights: 0.15, fridge: 0.25, winch: 0.3, floodlight: 0.2, outlet: 0.2, heater: 0.25, elevator: 0.3, loftLight: 0.1, tv: 0.2 }, surgeEvery: 18, surgeLoad: 0.25, surgeTime: 1.5,
    reach: 36, refuelBelow: 0.9, pullTime: 1.2, pullStamina: 0.15, genNoise: 0.01, tapeTime: 1.0, tape: 1 },
  // squirrel (Level 4): runs its deck, chews cable (fray per s), hides up the trunk; throws volleys of acorns at Luke within throwRange px aside and
  // throwDrop px below: every s, s it winds up, acorns a volley and s between them, px they scatter, s of his run it leads by
  squirrel: { speed: 170, fleeSpeed: 280, w: 18, h: 14, chewRate: 0.02, aggroRange: 150, acornEvery: 7, throwRange: 230, throwDrop: 330, volley: 3, volleyGap: 0.28, spread: 34, lead: 0.15,
    dropTime: 0.55, hideTime: 10, zapTime: 1.2, scareReach: 52, chewCooldown: 8 },
  // acorns (entities/acorns.js): gravity px/s², a throw's speed px/s and least and most s in the air, knockback share; a laden twig shakes warn s when
  // Luke is within margin px of its spread on the floor below, drops one every gap s, grows back after every s; a swing bats them away
  acorn: { gravity: 900, speed: 300, minFlight: 0.45, maxFlight: 1.1, knock: 0.45, warn: 0.6, gap: 0.12, margin: 18, every: 20, batHeight: 46, batSpeed: 320 },
  objective: { lostBelow: 64 },

  // M16 Express Lane. Mud (level `mud` spans, covered by the board track): foot speed and board top speed multipliers, board balance
  // cost per s at full speed in it; a kicker ramp's lip throws the board up at speed x slope x kick; bare joists (tile type frame) x frame on foot
  mud: { foot: 0.55, board: 0.35, balance: 0.3, kick: 4.5, frame: 0.45 },
  // lumber cart: capacity in load units, tow bar px, reach px for L / S+L; towed on foot it tops out at footMax px/s (less loadSlow x load share);
  // on the board, top speed x boardTop and charge drain x boardDrain at a full cart (emptyDrain empty); falls at gravity; the load tips on a
  // spring (spring, damp) kicked by bumps (rad per px/s of landing speed) and hard braking (rad per px/s² over brakeFree); spills past spill rad
  cart: { capacity: 14, hitch: 40, reach: 30, footMax: 60, loadSlow: 0.3, boardTop: 0.75, boardDrain: 2.5, emptyDrain: 1.3, gravity: 1800,
    spring: 30, damp: 5, bump: 0.015, brake: 0.008, brakeFree: 1200, spill: 0.55, unhitchRise: 40, kick: 2 }, // M20: off a ramp that throws, up at speed x slope x kick
  // the lumber truck: loads one item into a cart at its tailgate every loadEvery s (reach px); comes back returnAfter game hours after it
  // leaves and waits wait hours
  truck: { loadEvery: 0.5, reach: 70, returnAfter: 3, wait: 1 },
  // zip line: gravity share along the rope, rolling friction px/s², air drag per px, top speed, grab reach px, hands px below the rope,
  // what rides along (1 yes), the brake board's stop decel, a stop without it: damage above slamSpeed; the trolley reels back in returnTime s
  zip: { gain: 1, friction: 20, drag: 0.0011, maxSpeed: 520, reach: 28, hang: 6, carry: { plank: 1, trolley: 1, pizza: 1 }, brakeDecel: 1400, slamSpeed: 160, returnTime: 4 },
  // M17 battery bank (Mike, 2026-12-23): what its bigger breaker adds to power.capacity (the heater then runs all evening; with the winch it is still over), size in load units x s (0.3 over the breaker's capacity lasts 0.3 / size per s), charge when it goes in,
  // most it charges at (load units), what the lamp takes from it while the power is out
  battery: { breaker: 0.3, size: 6, start: 0.5, chargeMax: 0.3, lamp: 0.12 },
  // M17 Storm Season. The weather field (engine/world/weather.js): ease = change of a front per s, squall = share that comes and goes, rates
  // per s at full strength, boltEvery = mean s between distant flashes; the debug graph keeps samples x sampleEvery s
  weather: { ease: 0.12, squall: 0.35, wetRate: 0.05, dryRate: 0.01, freezeRate: 0.04, thawRate: 0.01, coverRate: 0.03, boltEvery: 14, sampleEvery: 1, samples: 160 },
  // the storm: wind base at its height (snowCalm = share the cold takes off it), rain push px/s², snowfall in the evening and next morning,
  // roof snow per s while awake, on the roof after a night (0..1), its load at 1, clock x hurry while there is nothing to build
  storm: { wind: 0.5, snowCalm: 0.7, rainForce: 30, nightSnow: 0.6, flurries: 0.25, roofRate: 0.004, overnight: 0.85, snowLoad: 5, hurry: 6 },
  // grip lost to wet and to ice in the open; gutters leave this share of the ice; stairs slowed; a rush (run, or haste) on ice over slipAt
  // slips: chance per s, stun s, slide px/s; board braking lost at full ice (wetBoard: wet counts as this much ice)
  ice: { wetLoss: 0.25, iceLoss: 0.35, gutter: 0.4, stairSlow: 0.2, slipAt: 0.3, haste: 0.4, slipRate: 1.5, slipSpeed: 60, stun: 0.6, slide: 220, board: 0.6, wetBoard: 0.5 },
  // a roofing panel in the wind: push x sail, x flat while held flat (S); the prompt shows above warnGust
  panel: { sail: 1.8, flat: 0.5, warnGust: 0.4 },
  // the cabin: s between leaks (x gutterGain with gutters; a rushed roof leaks sooner), soak per s per leak, per open side, drying (x heatDry
  // with the heater), patch hold s and reach px, too dark to patch below this light with no power, rain s an untarped generator takes,
  // soaked through: soak starts over at `after` and the rain eases to lullRain for lull s; heatMelt: share of a night's snow the heater melts
  cabin: { leakEvery: 13, gutterGain: 1.4, rushedLeaks: 0.6, leakSoak: 0.028, sideSoak: 0.02, dry: 0.01, heatDry: 2, patchTime: 1, leakReach: 26, darkBelow: 0.3,
    genSoak: 10, after: 0.4, lull: 12, lullRain: 0.3, heatMelt: 0.3 },
  // the snow shovel: snow a stroke takes off a drift, below clean it counts as clear, s and stamina a stroke, reach px past a drift's ends
  shovel: { scoop: 0.45, clean: 0.12, time: 0.45, stamina: 0.05, reach: 4 },
  // M18 elevator: speed px/s, accel px/s² (it brakes at the same rate), the last px/s it settles in at, brakeSpeed = creeping down with no power,
  // reach px from the shaft for L, load units it lifts (Luke not counted), px/s Luke steps to the middle of the car
  elevator: { speed: 200, accel: 400, crawl: 12, brakeSpeed: 50, reach: 16, capacity: 6, stepIn: 160 },
  // M18 fire pole: grab reach px, slide speed px/s and accel px/s², px/s he swings onto it, px his middle hangs to the side of it
  pole: { reach: 28, speed: 520, accel: 900, swing: 200, side: 9 },
  // M18 guard rails: px above the deck a rail still stops him (a jump clears it)
  guardrail: { height: 28 },
  // M18 the old frame: integrity an old piece holds on with after the new rooms on it come down
  frame: { shed: 0.35 },
  // demo mode autopilot (src/game/demo/): title idle s before the demo starts (0 = off), s on the
  // level-complete card, walk / link tolerances, give-up times (linkKnocked: s before standing at a link's start again means he was knocked off it), the crate pulley's
  // route cost in px of walking (pulleyCost), bedMargin: s to spare when it heads home to bed, bedPace: trip time over a flat run; rest at a ladder foot below climbRest stamina, brace above this sway, spanReach: px off the rope bridge's planks that still count as lying on it, edgeReach: px past a floor's end a thing can lie and be taken from the end, set a load down when a raccoon is this close
  demo: { attractAfter: 30, completeHold: 5, arriveTol: 4, settleSpeed: 60, linkTimeout: 30, linkKnocked: 1.5, stepTimeout: 150, pulleyCost: 300, climbRest: 0.75, braceSway: 0.45, spanReach: 14, edgeReach: 16, guardRange: 110, repair: 1, seed: 1,
    bedMargin: 12, bedPace: 1.5, hopMin: 220, hopNear: 90, hopTol: 20, hopShort: 56, stormNails: 2 }, // Mike (2026-12-22, demos with boardHops): ride the board for runs over hopMin px when it is within hopNear; step off hopShort px early; M17: restock in a storm below stormNails

  // M13: look up while climbing, down while holding S / descending (px); the sky deepens as the view climbs skyRange px above the ground view
  camera: { deadzoneX: 48, deadzoneY: 32, lookAhead: 40, lerp: 8, lookUp: 88, lookDown: 96, lookLerp: 3, skyRange: 640, skyStretch: 1.2 },
  // M13 live limbs: capacity (moment units at r 6), dip px per unit, settle rate, sway px at full wind, wear per s per overload, braced / dead multipliers,
  // creak warning, prune time and reach, falling branch gravity share, max fall, how long it lies there
  limb: { capacity: 1.6, playerLoad: 1, give: 14, settle: 6, swayAmp: 5, swayRate: 1.7, wearRate: 0.6, braceMult: 4, braceStiff: 3, deadMult: 0.35, deadWear: 3,
    creakAt: 0.5, pruneTime: 1.6, pruneReach: 24, branchGravity: 0.6, branchMaxFall: 700, branchLinger: 4 },
  // M13 grip: litter 1 -> grip 1 - litterLoss; stopping rate lost at grip 0; a beam slips (per s, scaled by how far under slipBelow) above slipSpeed x run; a swing sweeps
  grip: { litterLoss: 0.8, stopLoss: 0.75, slipBelow: 0.5, slipSpeed: 0.5, slipRate: 2.5, sweep: 0.35, bigSweep: 2, leafWind: 1.5 }, // M14: leaf fall x (1 + leafWind x wind)
  // music (systems/music.js): level = how loud it sits under the sound effects at the same slider (Mike, 2026-12-23: was too loud), paused = share of that under the pause menu
  music: { level: 0.6, paused: 0.5 },
  ui: { clockFlash: 3, promptFadeAfter: 3, promptHideAfter: 6, ringBelow: 0.4, sweatBelow: 0.6, labelRise: 31, bubbleRise: 40, meterRise: 47 }, // *Rise: px above Luke's body box
};

/** Slider ranges for the tunables panel: path -> [min, max, step]. Values not listed get a range around their start. */
export const tunableRanges = {
  gravity: [500, 6000, 10],
  jumpVelocity: [200, 1400, 10],
  airControl: [0, 1, 0.01],
  'slope.rampGrade': [5, 30, 1],
  'player.w': [8, 32, 1],
  'player.h': [24, 62, 1],
  coyoteTime: [0, 0.3, 0.01],
  jumpBuffer: [0, 0.3, 0.01],
};
