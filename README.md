# Luke's Treehouse

A 2D pixel-art platformer for the browser, about a treehouse that keeps growing long after its original purpose (a playhouse for Luke's daughter) has passed. Each level builds on top of the last one, and upward.

**Play it:** [autocosm.github.io/treehouse](https://autocosm.github.io/treehouse) · **Watch the demo:** [autocosm.github.io/treehouse?demo](https://autocosm.github.io/treehouse?demo)

It is built on our own engines in plain HTML, CSS and JavaScript ES modules. There is no framework, bundler, package manager or third-party code.

## Quick start

```sh
python3 -m http.server 8000     # from the repo root, then open http://localhost:8000/?debug
```

Modules don't load from `file://`, so any static server works (see [tools/serve.md](tools/serve.md)). The game opens on the title screen: Continue, New game, Watch demo and Settings.

Useful URL flags:

| Flag | Effect |
| --- | --- |
| `?debug` | Debug toolbar and keys (see [Debug tools](#debug-tools)) |
| `?level=level-04` | Skip the title and start a level (with the save's earlier builds, or the defaults) |
| `?level=test-room` | The movement test room |
| `?theme=winter` | Show the level in another season (`afternoon`, `dusk`, `overcast`, `autumn`, `lateautumn`, `frost`, `winter`, `spring`) |
| `?demo` | Start the autoplay demo |
| `?mute` | Start muted |
| `?scene=boot` | The M1 engine smoke test |

## Playing

### Controls

All keys can be remapped in Settings. Sound starts after your first key press.

| Key | Action |
| --- | --- |
| A / D | Move. Shift or a double tap runs |
| K or Space | Jump (hold for higher). S + jump drops through a one-way deck |
| W / S | Climb ladders. Hold W at the foot of a stair to take it up, S at the top to come down |
| L | Take, drop, build (hold), restock at a toolbox, reset the breaker (wearables go on when you walk into them) |
| J | Tool: tap to swing, hold and release for a big swing, hold at a weak spot to repair, hold at the saw to cut a beam, hold at a live fray to tape it. With a plank in hand, J swings the plank |
| Esc or P | Pause menu: Resume, Settings (volume, mute, key remapping), Restart level, Quit |
| M | Mute |

### Levels

Each level starts on top of what you built in the levels before it. A level ends only when everything on the list in the top left is done, the extras below included.

| Level | Goal | What it adds |
| --- | --- | --- |
| 1. Breaking Ground | Build the stairs up to the scaffold: frame two landings, lay three rough stringers, nail on the treads, and deck the top | Beams, nails, landings on posts and ledgers, flights built in two passes (a rough stringer is slow and tiring to climb; treads make it a real stair), rushed flights that wear under heavy loads. No enemies. Extras: a handrail, string lights |
| 2. Ground Work | Carry 3 beams down the house's hill, up the stairs you built, and extend the platform toward the oak | Carrying, sockets, stamina, haste, the saw, the raccoon, weak spots and collapse. Extras: a Keep Out sign, a board lane on flight A |
| 3. Expansion Phase | Bridge to the second oak and frame a deck there | Rope, the verlet rope bridge with sway and bracing, wind gusts, the crate pulley for beams, a raccoon gnawing the anchor stake, the board. Extras: a hammock, a board lane on flight B, a lumber rack, a workbench for the toolbox |
| 4. Electrification | Build a loft above the main platform, then power the treehouse: fuel and pull-start the generator, lay 3 cable runs, mount the breaker, hang the work lamp, switch on | Fuel, load and fray values, breaker trips, live-wire shocks, rubber gloves, electrical tape, the squirrel, the plank thwack. Extras: a mini fridge, a tool bucket rope |
| 5. Going Up | Build a spiral stair of 4 flights round the stair tree, rig a block and tackle, prune the dead limb in the way, brace two of the oak's upper limbs and deck a second storey on them | A world 10 rows taller (everything you built sits lower, with more sky above), the block and tackle (3 beams or 9 planks, half speed, hauled alone from above), a crow that steals nails and tape, a hawk that dives, falling leaves that keep the decks slick. Autumn. Extra: a staging rack by the tackle |
| 6. Crow's Nest | Run a cable to an electric winch, raise a 3-beam tower frame on the stair tree, deck a crow's nest above its crown and mount a telescope | A world 12 rows taller again, the electric winch (runs off the breaker), the coyote, the air horn, the lunch cooler. Late autumn, high wind, into the night. Extras: a weather vane (gust warnings), a stair gate, a motion floodlight |
| 7. Express Lane | Beat the lumber truck to the far curb with the cart in tow, lay the board track over the back lot's mud, wire an outlet on the shed, frame a tower in the sycamore (posts, beam, joists, flooring), string a zip line down to the second platform and pad its end with a brake board | A yard 16 columns longer (dense, not sprawling), the lumber cart (hitch with S + L, towed on foot or behind the board), a truck that leaves at 7:45 AM and loads the cart only, mud, the zip line, all four pests. Extra: a kicker ramp that jumps the mud |
| 8. Storm Season | Tarp the generator, wire a battery bank, and turn the second storey into a cabin (posts, beam, rafters, roofing, walls, the pink door) before the storm at 5 PM; next day shovel the roof and hang the lantern | Rain, snow, lightning and an outage, leaks, the battery bank, ice, snow load on the roof, pests indoors. Winter, on Level 7's yard. Extras: gutters, a space heater |
| 9. Full House | Reinforce the tired old frame, run an elevator from the ground to the crow's nest, close the loft in as a bunk room, mend three worn boards and put up guard rails | An old frame that can carry less, the elevator, guard rails, the fire pole. Spring, on the same yard. Extras: the fire pole, flower boxes |
| 10. Sound Check | Box in the space under the second oak's platform: a workshop on the ground and a drum loft above it (posts, beam, joists, flooring, walls, double doors), wire it, hang a chain hoist and set up a workbench, bring in the drum kit, soften the walls, and play one song the neighbor can sleep through | The neighbor in the yard: a nap from 1 to 3 PM, anger, a walk to the generator's switch. Noise that carries, drums that scare pests and shake decks, a bench that makes lag bolts, a chain hoist that stops at the loft. Summer, the same yard as Level 9. Extras: a dock that charges the board, a lemonade for the neighbor |
| 11. Pizza and a Movie | Get a brick pizza oven up on the sycamore deck and a television far too big for a treehouse onto the second oak, wire it, set an antenna on the crow's nest and put out the seats, all by 8:30 PM. Then keep the picture on and the pizza coming until 10 | A television that rides only in the cart and the chain hoist and cracks after three hard knocks, a return ramp for the board, the oven and its sparks, a show with trouble breaking out all over the treehouse. Late summer, the same yard. Extra: the first pizza for the neighbor, with an invitation |
| 12. Final Inspection | The county inspector comes at 1 PM, on the morning Luke puts a hot tub on the cabin roof. Re-rig the winch, set posts through the cabin and the bunk room, hoist the tub, run the hose, fill it, and clear the notice on the door: a house number, a ground rod, a rail. Then keep everything standing while the inspector walks the whole treehouse, and bolt the permit to the stair tree | A hot tub that gets heavy as it fills and comes down a storey if it's filled too soon, an inspector with red tags who looks at every stage of the build, things that break along their way, a pulse that shows how each deck reaches the ground. Autumn, the same yard. Extras: rake the leaves off the stairs, a seat by the tub for the neighbor |

When a level is done, the level-complete screen lists what you built and what you earned. Continue plays a short intermission, then the next level. After Level 12 it plays the ending and the credits, and the title screen's Levels menu replays any level you have reached.

### Hazards and helpers

- **How to read a pest:** a red "!" means it is coming for you, and each one winds up before it strikes: a crouch, a caw, an acorn held high. Amber flashes and sweat mean it is spooked and running. A hit bursts in a star and a comic word (THWACK!, BONK!).
- **Raccoons** crouch, then leap with their claws out. By day they scratch and run off with 2 nails, or knock the load out of your hands. Once it gets dark they cling to your back, scratching and slowing you, until you press J to shake them off. The hard hat is no help. A swing scares them, a hammer up close, a swung plank or the board knocks them flying, and hitting a thief gets your nails back.
- **The squirrel** (Level 4) chews cable runs and throws three acorns at a time when you come in range, each half a heart. The hard hat takes half off the ones that land on your head, and a swing bats them away.
- **Acorn showers** (Levels 2 to 7): a laden twig over a spot where you build or wait shakes when you stop under it, then drops its acorns. Step aside, or wear the hat. It grows back after 20 seconds.
- **The crow** (Level 5) caws, then swoops in and steals 2 nails (or a tape), which land somewhere in the yard; walk over the shiny pile to get them back. It robs a hung tool bucket too, and leaves you alone if you carry nothing. It never hurts you.
- **The red-tailed hawk** (Level 5) hovers off to one side and screams, then dives at you along a slant, and again from the other side. Its talons cost half a heart. A swing shoos either bird, or knocks it out of the air up close, and both roost at night.
- **Falling leaves** (Level 5) pile up on the decks again after you sweep them, faster in wind. Low grip makes stops long and can slip a beam out of your hands.
- **The coyote** (Level 6) comes out of its den by the back fence at dusk. It gets bolder in the dark, stalks Luke on the ground and up the stairs (never ladders), and drags off anything left in the yard, the lunch cooler too. It coils, then pounces from far off: a whole heart, and you're on your back. Up a ladder, it leaps and snaps at your boots. If it misses it skids, wide open. The hammer lands or scares it half the time; a swung plank always does, and the board outruns it or, at speed, runs it over. In Level 7 it hunts by day too. A stair gate keeps it off the stairs, a motion floodlight sends it running, and the air horn (J near it) always does, though the neighbor hears.
- **Mud** (Level 7) in the back lot slows you on foot and bogs the board down until the board track covers it. **The lumber truck** waits at the far curb only until 7:45 AM and loads the cart only: tow it out on the board. A loaded cart spills off drops and hard stops.
- **The storm** (Level 8) hits at 5 PM. Leaks and open sides soak the cabin: J under a leak patches it, and a cabin soaked through puts Luke back at the checkpoint. Lightning trips the breaker, and it's too dark to patch without the lamp. Not closed in by 8 PM? The storm is back the next day. **Wet and icy** decks and stairs are slippery, so don't rush them, and a steel panel is a sail in a gust (S holds it flat). **Snow** on the roof caves it in unless Luke shovels it (J with the shovel in hand).
- **The battery bank** (Level 8) comes with a bigger breaker. It covers short overloads and keeps the lamp lit in an outage; the third bar on the power panel is its charge.
- **The old frame** (Level 9) is tired after eight levels and a winter. Fill the loft in before it has its second posts and knee braces, and the old decks wear until the new rooms come down (the old decks stay). Three boards are worn from the winter: hold J with a nail on each. They count toward the level.
- **The elevator** (Level 9): L at the car goes up, S + L goes down, and L at another stop calls it. It carries Luke, what he holds and anything standing in the car. If the power goes, the brake catches it and it creeps down to the stop below. **The fire pole** is the quick way down: S at its top. **Guard rails** stop Luke being blown, knocked or run off an edge; he can still jump over one.
- **The neighbor** (Level 10) sits by the back fence and naps from 1 to 3 PM. Noise carries and fades with distance: hammering, the saw, the coyote, and running or riding over a bare stair (a board lane is quiet). A little and they stir; too much and they get up, walk over and switch the generator off. L starts it again. That costs time, never hearts. A lemonade settles them and dulls their hearing for the day.
- **Drums** (Level 10): hold L at the stool to play. Pests nearby bolt, and the decks around the kit shake and wear (a lag bolt stops that). The kick drum is too heavy for a ladder: cart, then chain hoist. Cymbals crash when you land hard or run on a stair, and the crow takes them if you leave them lying about. Quilts and the mattress keep the noise in; without them the sound check wakes the neighbor.
- **The workbench** (Level 10) turns a beam into a lag bolt, one a day: hold L with a beam in hand. **The chain hoist** replaces the crate pulley: L at the ground loads it, L up top or in the loft pulls it to you.
- **The television** (Level 11) comes on the truck before 8 AM and travels only in the cart and up the chain hoist. A hard landing dents the box. The third one cracks the screen, and a new one comes on the next morning's truck. Take the return ramp slowly, or roll back over the track.
- **The pizza oven** (Level 11): L slides a pizza in, L takes it out when the bell rings, and it burns if you leave it. Take it down the zip line. In a gust the oven throws sparks onto the deck, so walk over them before they wear it.
- **Movie night** (Level 11) runs from 8:30 to 10 PM. An orange arrow points at whatever goes wrong: the antenna in the crow's nest, the generator's gas, a pizza about to burn, the breaker or a chewed cable, a raccoon at the pizza. Too long without a picture and everyone goes home, until the next night. With the clock running ahead when nothing is left to build, there's no waiting around for 8:30.
- **The hot tub** (Level 12) goes up on the winch, and L turns its water on and off. The more water, the more every deck under it has to carry. When a deck creaks, stop the water and set the posts, or put a lag bolt in the piece that complains. Filled too soon, the tub comes down a storey, and the winch catches it.
- **The inspector** (Level 12) stops eight times, from the stairs to the hot tub. A loose piece, a chewed cable, no power or a job left on the notice earns a red tag. The list in the top left counts what they would tag right now. Put it right and they look again from the crow's nest. If tags are left at 5 PM they come back the next day, and what passed stays passed. A piece with a lag bolt can't come loose, and it gets a nod.
- **The rake** (Level 12) clears a landing of leaves with one stroke of J. An inspector who meets wet leaves on the stairs ends up on their back.
- **Wear.** Pieces wear under load and collapse at 0 integrity. Repair weak spots with J.
- **Falls.** A drop of 6 tiles costs a heart. A drop of a whole screen's height takes a life, however many hearts you have.
- **Heart containers** add a heart for good, in every level after. There are three in the whole game: at the second oak's end of the rope bridge (from Level 3), up in the crow's nest (Level 6) and on the sycamore's landing at the top of the express lane (Level 7). Find all three and Luke has 6 hearts. One you missed is still there in the next level.
- **Lag bolts**, the big screws lying about (at least one a level), make a build permanent. Stand on a built piece and hold S + J: it is mended and never wears again, in this level or any later one. There are 15 to find, so save them for the pieces that keep breaking. If what holds a bolted piece up falls, it falls too, but you get the bolt back.
- **Live wires** (Level 4) shock you when they are frayed. Rubber gloves stop the shock, and tape fixes the fray. Too much load, or a dead short, trips the breaker.
- **Bedtime.** A level can take several days. At 8 PM the clock turns yellow and chimes: from then on, L at the house door sends Luke to bed. He's up at 7 AM, rested, with a heart back if the neighbor never had to complain. At 10 PM the clock turns red, a bell rings and a red arrow points home. At 11 PM he nods off wherever he is, sleeps in to 9 AM, starts the day tired, and the neighbor has a word. Lumber arrives at the curb at 11 AM from day 2.
- **Loads.** The crate holds 3 planks or 1 beam (S + L unloads); load it in a rush and something may slip out. A lumber rack holds 6 items up high (raccoons raid it at night). S + L picks up the toolbox; set it down anywhere and L restocks from it again (nails never run out, 10 a restock). The tool bucket hauls nails up by rope. The block and tackle (Level 5) takes two beams at once, at half the crate's speed.
- **The board** by the house: L rides it and S + L carries it. Lean with A/D to drive and lean back to brake. It charges at the outlet. With a plank in hand, L rides with it (beams are too heavy). Hold W at a flight's foot to ride up it, and S at its top to ride down; stall on the climb and you're on foot. Treads rattle; a board lane (1 plank) makes a flight smooth.

## Demo mode

Watch demo on the title screen, `?demo`, or 30 s of idling on the title plays each level's happy path by itself, every objective on the list, with a caption for each. In Level 6 Luke goes home to bed and finishes on day 2. The autopilot presses the same actions a player would, nothing is saved, and any key returns to the title. Scripts live in [data/demo/](data/demo/README.md).

## Debug tools

Open the page with `?debug`, or click the faint "debug" link in the bottom-right corner. A toolbar appears there, and these keys work (no fn needed on a Mac; backtick and F1-F4 also work):

| Key | Tool |
| --- | --- |
| 1 | Overlay: a readout panel to the left of the game with every value as a meter (world, Luke, power, structures, demo) |
| 2 | Tunables: a panel to the right with every feel value, live |
| 0 | Freeze time |
| 3 | Step one frame |
| 4 | Slow motion |
| 5 | Supports: outlines every post, ledger and brace and flags any piece that hangs from nothing |
| 9 | Next level |

The toolbar's Level button jumps straight to any level, any level on the default earlier build, any level's demo, the intermissions, the ending, the credits, the title or the test room.

## Milestones

| # | Milestone | Status |
| --- | --- | --- |
| 1 | Skeleton | Done |
| 2 | Greybox movement | Done |
| 3 | Carrying and sockets | Done: Level 2 completable in greybox |
| 4 | Raccoon, health, failure | Done |
| 5 | Level 3 systems | Done: Level 3 completable in greybox on top of Level 2 |
| 6 | Rendering pass | Done: plates, lighting, particles, HUD |
| 7 | Art and audio | Done: baked pixel art for the world, Luke animated, procedural sound |
| 8 | MVP wrap | Done: title, pause, settings and key remap, level complete, intermission, save v2 |
| - | Level 3 tuning | Done: 4 lumber needed, slower wear, 11 PM lights out, sleep, 11 AM delivery |
| - | Demo mode | Done: autoplay of every level's happy path with objective captions |
| - | Level 4 | Done: Electrification, the loft, the squirrel and the plank thwack |
| 9 | Trees hold things up | Done: the stair tree (a tulip poplar), posts, ledgers and braces under every piece, lights hung from the tree to the house gutter; support debug view |
| 10 | Breaking Ground | Done: the new Level 1, Luke builds the stairs, no enemies |
| 11 | The board hauls | Done: planks ride the board, board lanes, curb deliveries |
| 12 | Loads and stations | Done: crate stacks, lumber rack, portable toolbox, tool bucket |
| 13 | Taller world, live limbs | Done: flexing limbs (active, braced, dead), pruning and falling branches, grip and leaf litter, vertical camera look, the limb room (debug Level list) |
| 14 | Level 5: Going Up | Done: the taller world, spiral stair, block and tackle, crows, falling leaves, second storey, demo |
| - | Whole list, bedtime | Done: every objective is needed to finish a level (demos too), go to bed at the house door from 8 PM, evening clock colors and chimes |
| 15 | Level 6: Crow's Nest | Done: the coyote and its counters, the electric winch, the tower frame and crow's nest, telescope, weather vane, lunch cooler, demo |
| 16 | Level 7: Express Lane | Done: the back lot, the lumber cart and the timed truck, mud and the board track, the kicker, the sycamore tower in framing order, the shed outlet, the zip line and brake board, demo |
| 17 | Level 8: Storm Season | Done: rain, snow and lightning, the cabin (roof, walls, pink door), leaks and soaking, the battery bank, ice, snow on the roof, pests indoors, demo |
| 18 | Level 9: Full House | Done: the old frame reinforced, worn boards, the elevator, the loft closed in as a bunk room, guard rails, the fire pole, flower boxes, demo |
| 19 | Level 10: Sound Check | Done: the workshop and the drum loft, the neighbor in the yard, noise that carries, the drum kit, the chain hoist, lag bolts from the bench, demo |
| 20 | Level 11: Pizza and a Movie | Done: the oven on the sycamore deck, the television by truck, cart and hoist, the return ramp, the antenna, movie night and its troubles, the neighbor as a guest, demo |
| 21 | Level 12: Final Inspection | Done: the hot tub and the posts under it, the notice, the inspector's round, red tags and second looks, the permit, the ending, the credits, replaying levels from the title, demo |
| - | Art pass 2 | Done: double the pixel detail, larger characters, thicker lumber and limbs, framed decks |
| - | Actions, alerts, mornings | Done: new work poses and visible gloves for Luke, sore hands, pest alerts and comic-word hits, mornings for the sunset levels, the truck, cart and storm gear redrawn |
| - | Tougher pests | Done: new attacks for every pest, acorn showers, the one-wheel and planks against the coyote, falls that take a life, heart containers that last, a redrawn heart meter and a smaller day in the HUD |
| - | Lag bolts | Done: the strength tokens became lag bolts that make one built piece permanent, on every level and saved |

Details and checks are in [docs/MILESTONES.md](docs/MILESTONES.md). Per-engine status is in [src/engine/README.md](src/engine/README.md).

## Build and check

```sh
node tools/check.mjs    # syntax, layering rules, JSON, READMEs, tests
tools/build.sh          # shell only: checks (if Node is installed), then assemble dist/ (the folder to deploy)
tools/build.sh --art    # also regenerate art from tools/art/ (python3 + Pillow + numpy, and the raw images)
```

There is no compile step. `dist/` is a checked copy of `index.html`, `styles.css`, `src/`, `data/` and `assets/`. Tests also run in the browser at `/tests/`.

## Repository layout

| Folder | What lives there |
| --- | --- |
| `src/engine/` | The 14 game-agnostic engines, one folder each with an `index.js` public API |
| `src/game/` | Everything specific to Luke's Treehouse: tunables, scenes, entities, systems, HUD layout, procedural art, the demo autopilot |
| `data/` | Levels, additions, demo scripts, themes, sound presets, music scores and strings, all JSON |
| `assets/` | Shipped static files: AI background pictures per season and time of day, sprite sheets, tiles, the text font |
| `tools/` | Checks, build, local server notes, and the dev-time art and level generators |
| `tests/` | Zero-dependency tests that run in Node and in the browser |
| `docs/` | The spec, architecture, milestones, design decisions, asset pipeline |

Every folder has a README.md describing its files and their status. Start with [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), then [src/engine/README.md](src/engine/README.md). The working rules for changes are in [CLAUDE.md](CLAUDE.md).
