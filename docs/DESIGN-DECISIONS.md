# Design decisions

> **Level numbering (M10, 2026-12-19):** Breaking Ground became the new Level 1, so the old Levels 1, 2 and 3 are now Levels 2, 3 and 4 (data ids `level-0N` and `lN-*` shifted one up). Text written before M10 uses the old numbers.

Settled Dec 18-19, 2026 across seven question tracks. The spec (docs/SPEC.md, "Value model and systems") is the canonical write-up; this is the short list.

## Values
- Hearts are discrete, in quarter steps; armor and defense subtract quarters; heart containers raise the max.
- Continuous 0..1 values with derived bands: wind, light, integrity (per structure), sway, precarity, stamina, haste, neighbor anger, board balance and charge. (Strength, steps 1-5 from tokens, was dropped 2026-12-23 for lag bolts.)
- Values couple: wind -> sway -> integrity, light -> raccoon boldness, night noise -> anger, haste -> build quality and stumbles.
- The HUD shows few values; the debug panel shows all. Felt when slight, shown near critical.

## Mechanics
- Luke builds and patches: weak spots, consumables (nails, bolts, rope), one repair control, toolbox restock, free roam back to the toolbox, saw (beam -> 2 planks) and lumber pile.
- Older additions wear under new load. Integrity 0 -> the addition collapses with physics and must be rebuilt.
- Stamina 0: no jump or climb, half speed. Big swings cost stamina. Socket build is a short interruptible hold.
- Spent on a ladder (Mike, 2026-12-19): Luke hangs on and gets his breath back there (slower than on the ground) instead of sliding down; S still climbs down. A bail off a ladder (K + direction) lands on a stair below, since a stair is a surface even though walking onto one is opt-in.
- Armor: hard hat and gloves. The board (one-wheel style, name TBD, avoid the brand): momentum, balance, charge, ground outlet; carrying it fills your hands and is too heavy for ladders. One-wheel physics (Mike QA, 2026-12-19): lean forward drives, lean back brakes, a pivot turns it round when slow, slopes pull downhill; K hops, K again in the air or W + K jumps off and the board rolls on.
- The yard (Mike, 2026-12-19): the house sits on the hill, with its lumber piles, curb, outlet and board beside it, about a third of the old walk from the stairs (beam pile x 340 -> 968, curb 40 -> 776; flights unchanged). The yard left of the house is walled off and out of frame (level `left`). The dip between the house and the trees is gone.
- Ramps are 15 degrees (changed from 30 on Dec 19: more true to life) and opt-in: hold W at the foot, otherwise walk past on level ground. The gentle grade means short ramps between more mezzanine landings rather than one long ramp.
- Run: Shift or double-tap. Haste -> stumbles (the item stays where dropped); rushed builds are faster but weaker.
- Dropped items and the board persist where set.
- A day clock drives light; night means bold raccoons and an angry neighbor.
- Workday (Mike, 2026-12-19): building ends at 11:00 PM, a hard stop. Luke sleeps and wakes the next day (7 AM) to resume; nothing wears overnight. New lumber arrives at 11 AM each new day. This is the seed of a later time and score element.
- The whole list (Mike, 2026-12-23): every objective shown in the top left must be done before a level ends, extras included, in play and in the demos. Levels may take several days.
- Bedtime (Mike, 2026-12-23): Luke goes to bed himself, with the 11 PM hard stop as a cutoff. From 8 PM, L at the house door ends the day: rested, and healed a heart if the neighbor had no reason to complain. Miss 11 PM and he nods off on the job, oversleeps to 9 AM, wakes tired, and the neighbor complains. The clock turns yellow at 8 PM and red at 10 PM, each with a sound.
- Early builds should be sturdy (Mike, 2026-12-19): ropes and decks must not fail quickly this early in the game. An untended raccoon now takes more than a full day to chew through the bridge anchor.
- Lag bolts (Mike, 2026-12-23, picked from three options): the screw-shaped tokens no longer add strength, they are lag bolts. S + J held on a built piece makes it good and stops it wearing for good, in every level. Bolts and bolted pieces are saved; 11 bolts over 8 levels, so each is a choice. A bolted piece still falls if what holds it up falls, and then the bolt comes back.
- Lives: hearts 0 -> -1 life, checkpoint, small cost; lives 0 -> game over. No score; functional rewards.
- Level 1 has an intermediate platform and no hidden path. In Level 2 Luke builds a crate pulley. Level 3 (electrification) is teased on the Level 2 complete screen.
- Levels build upward (Mike, 2026-12-19): each level should add height. Level 3 adds a loft above the main platform.
- Tougher pests (Mike, 2026-12-23: "pests do not have enough attack impact"). His calls: the coyote is hurt by the one-wheel and planks, and bites one notch harder (3 -> 4 quarters); crows dive at angles; acorns are a real threat at strategic points; a fall of a whole screen skips the hearts and takes a life; a heart container adds a heart; in the HUD the time keeps its size and the day is smaller; a better heart meter. Claude's calls in the build:
  - Every attack has a tell long enough to answer (0.4-0.55 s) and a counter: step aside, swing, or the board.
  - Coyote: a pounce from 104 px (was a 46 px lunge) that floors Luke 0.8 s; a miss leaves it skidding; it snaps at Luke up to 110 px above. Bites 4.5 s apart at least (was 5), misses 2 s. Only the hammer can be dodged now. In Level 7 it also hunts by day (`brave`), since that level is played in the morning.
  - Raccoon: scratches (1 quarter, a hat is no help) and steals 2 nails by day, clings to his back at night until J.
  - Squirrel: volleys of 3 aimed acorns. An acorn is 2 quarters (was 1, which the hat cancelled), 1 on the hat, and with the hat he keeps his grip.
  - Crow: a peck is 2 quarters (was only a theft), every 13 s or so (was 26), two passes.
  - Two birds (Mike, 2026-12-23, picked on a card over a hawk alone or the crow alone): the crow only steals and a red-tailed hawk, native to Cobb County, Georgia, does the dives. Hawk: 2 quarters, two passes, about every 15 s (the crow's dives came every 13), from the perch the crow dived from, so the dives reach the same places. It hovers low enough to be seen before a dive: diveUp 170 -> 92, diveOut 100-230 -> 66-130, hover 0.55 -> 0.7 s (same slant). Crow: a raid about every 20 s (was 13), from the second oak, no damage, not interested in an empty pouch.
  - Heart containers (Mike, 2026-12-23): three in the whole game, so 6 hearts at most (`hearts.max` 8 -> 6): the second oak's bridge (first in Level 3), the crow's nest (Level 6), the sycamore's landing at the top of the express lane (Level 7). They last across levels.
  - Claude's calls: `save.hearts` lists the places (`bridge`, `nest`, `sycamore`), so replaying can't farm hearts; one he has is gone from every level, one he missed still hangs in the later ones. Before that there were five, saved by level; old saves are converted.
- Plank thwack (Mike, 2026-12-19): with a plank in hand, J swings it; a hit raccoon or squirrel is knocked flying and hides longer. Luke keeps the plank.
- Second enemy (Mike asked, 2026-12-19): the squirrel. It chews cable (frays, shorts), drops acorns (the hard hat blocked them until Tougher pests), and is shooed or thwacked like the raccoon.
- Level 3 power: generator fuel, load against capacity (over it trips the breaker; L resets at the box), fray per cable run (sparks, extra load, shocks without rubber gloves; tape patches it). Electrical tape is the new toolbox supply.

## Controls
WASD move and climb, K or Space jump, J tool, L interact, Shift or double-tap run, Esc pause; alternates arrows and Z / X / C; all remappable.

## UI
Concept-art layout. Prompts are a key glyph plus one verb and fade after use. Weak spots get world markers and screen-edge arrows. Stamina ring under 0.4. Precarity is never shown. Wind panel above breezy. Supplies show only near tools, weak spots and sockets.

## Art
- Luke keeps blonde hair and a graying blond beard, glasses, black tee, jeans, boots.
- Nothing hangs from nothing (Mike, 2026-12-19; M9): every structure visibly attaches to a tree, a post or the house, and trees run above the top of the level. The stair tree is a tall tulip poplar (Q2.1: Mike took the default) standing in the scaffold; landings ledger into it or stand on posts; string lights hang from a cup hook on it to the house gutter. Limbs are authored as `limb` objects, `dormant` (art only) until later phases make them surfaces.
- Canvas 2D through the MVP. WebGL only later, as an optional post-process pass, if Level 3 needs it.
- Art pass 2 (Mike, 2026-12-23: closer to the concept images, "if Luke is 16 bit, increase to 32 bit", Luke and enemies a bit larger, boards, ramps and limbs thicker). The frame is 1280x720 image pixels over the same 640x360 game pixels (`VIEW.density` 2). Drawing only: collision, walk lines and levels are unchanged.
  - Drawn sizes, old -> new (game px): Luke about 60 -> 74 tall; raccoon, coyote and squirrel about 1.3-1.4x; crow 18 -> 25-38 wide; decks 9 -> 17 deep; stair flights 7 -> 14; posts 4-6 -> 8-10; ledgers 6 -> 10; braces 4 -> 8; bridge planks 5 -> 8; ladder rails 4 -> 6; handrails 3 -> 5; limbs 1.6x; beam 72x8 -> 76x12; plank 40x6 -> 44x9.
  - Action labels, speech bubbles and the action bar moved up to clear his taller head (`ui.labelRise` 31, was 18; `ui.bubbleRise` 40, was 26; `ui.meterRise` 47, was 34).
- Decks are drawn as real framing (Luke's input, approved by Mike 2026-12-23): thin flooring, square joist ends, a solid lengthwise beam, then posts on concrete footings, with a ledger where a deck meets a tree. On braced limbs the limbs are the beams. Stairs keep their stringer and treads.
- Structures are baked to offscreen canvases at level load. Text is Cabin, a smooth sans-serif bundled in the repo, and the HUD and menus draw at the display's own resolution over the pixel art (Mike, 2026-12-23: the pixel font was too 8-bit).
- Spec layers 1-4 (sky, far, town, near) are AI-generated pictures. Since art pass 2 the sprites and material textures also start from AI images. All of it ships as separate PNGs under assets/, never embedded in code.
- Backdrops by season and hour (Mike, 2026-12-23: higher resolution, "consider the different environments, times of day, and seasons"). Pictures went from 1 to 2 image pixels per game pixel. Night used to fade the plates to 25% over a gradient sky; now evening and night have their own skies and the land is tinted, with its windows lit. The town and valley no longer sink with their sideways parallax when the camera climbs (up and down: valley 0.1 -> 0.02, town 0.3 -> 0.12, street 0.5 unchanged), so height gives a view. The seasons run once round, spring to spring, as planned for each level (the story itself spans years). `afternoon` (a green summer street) stays for the test rooms.

- Pests say how they feel (Mike, 2026-12-23: "it's not clear when the enemies are threatening vs when they're spooked"): red is danger ("!"), amber flashes and sweat mean it is running away, white is a hit. A hammer swing that lands within 44 px is a hit, further off a scare; before, the hammer only ever scared.
- Hits and scares speak in comic-book word pictures, never in speech bubbles (Mike, 2026-12-23), so they don't get lost in the other text.
- What Luke wears shows on him: the hard hat, and gloves in every pose; rubber gloves go over work gloves. An injury to bare hands shows on the hands and names the missing gloves with a picture.

| Level | Theme | Season and place | Day -> evening -> night |
| --- | --- | --- | --- |
| 1 Breaking Ground | `spring` (was `afternoon`) | Early spring, blossom | Spring day -> sunset -> moonlit night |
| 2 Ground Work | `dusk` | Summer street | Sunset -> twilight -> moonlit night (next day: pink dawn, clear summer morning) |
| 3 Expansion Phase | `overcast` | Summer, windy and grey | Overcast -> stormy night |
| 4 Electrification | `dusk` | Summer street | Sunset -> twilight -> moonlit night (next day: pink dawn, clear summer morning) |
| 5 Going Up | `autumn` | Peak autumn colour | Clear morning -> windy sunset -> moonlit night |
| 6 Crow's Nest | `lateautumn` (was `autumn`) | Bare trees | Windy sunset -> twilight -> moonlit night (next day: cold dawn, pale November morning) |
| 7 Express Lane (M16) | `frost` | First frost, bare trees, white lawns and roofs | Pink sunrise -> clear cold day -> sunset -> moonlit night |
| 8 Storm Season (M17) | `winter` | Snow | Snow clouds -> stormy night |
| 9 Full House (M18) | `spring` | Spring again | Spring day -> sunset -> night |
| 10 Sound Check (M19) | `afternoon` | Summer | Clear summer day -> sunset -> night |
| 11 Pizza and a Movie (M20) | `dusk` | Late summer | Morning -> sunset -> night |
| 12 Final Inspection (M21) | `autumn` | Autumn | Morning -> afternoon |

## Story
Quirky, escalating in absurdity. One-liners only. Cinematic intermissions (the daughter growing up). The neighbor is comic relief; the HOA comes later.

## Breaking Ground (M10, 2026-12-19)

- Breaking Ground is the new Level 1: Luke builds the ramps and landings the old Level 1 started with. Old Levels 1-3 are now 2-4.
- No enemy characters in Breaking Ground (Mike). The raccoon arrives in Level 2.
- Q1.1: treads cost nails only (the default); the stringer is a beam.
- Q1.2: rushed flights wear when a heavy load (a beam) crosses them (the default).
- M11 (the board hauls): Q3.1 default, only planks ride the board (`board.haul`); Q3.2 default, it stays "the board" in text. Deliveries land at the curb in front of the house so the board pays off.
- String lights moved from Ground Work to Breaking Ground as an extra; Ground Work keeps the Keep Out sign.

## Taller world, live limbs (M13, 2026-12-19)

- Q2.2: grow level height level by level (the default): about 32 tiles in Level 5, 44 in Level 6. Levels 1-4 keep their height; the 44-tile limb room tests the systems.
- Limbs: active (stand on it), braced (a plank brace: much stronger, no wear), dead (weak at the tip, cracks fast). Pruning is a held J at a marked root with empty hands (the saw is a station, so the cut is by hand). A falling branch hurts once.
- Grip comes from leaf litter only for now; weather (rain, frost) can feed it in M17.

## Loads and stations (M12, 2026-12-19)

- Q5.1: one portable toolbox (the default). Mike (2026-12-22): set down anywhere it is a toolbox again (L restocks, only S + L lifts it); nails from it never run out, and a restock fills to 10 (was 8).
- M15 (2026-12-22): Q6.1 took the default, so the coyote arrives in Level 6. Calls made in the build (Mike hasn't confirmed them yet): the electric winch hauls from the main platform to the second storey. Its motor sits at the bottom, so L at either end runs it. It needs the power live and loads the breaker (0.3; a fridge surge on top trips it). The tower frame stands on the stair tree, and the crow's nest is decked round the trunk above the poplar's crown at y 512. The tower kit (3 beams, 2 planks) waits on the main platform, so the level is about the winch and the climb, not another yard haul. The coyote takes stairs but never ladders. It dodges half of all swings. The air horn always works but the neighbor hears it. The floodlight lights on motion at night. The lunch cooler gives a break once a day when Luke walks into it (touch, like the wearables). The weather vane makes the wind panel warn of a gust 5 s ahead.
- M21 (2026-12-23): built from the plan Mike approved, with its defaults: one county inspector who cares whether it stands, the HOA stays a joke, no new heart containers, no suspicion meter and nothing to hide. Calls made in the build (not yet confirmed): the winch is re-rigged rather than a second one built; the list counts what the inspector would tag right now instead of showing a meter; a red tag can be cleared until 5 PM the same day; the inspector takes the elevator, so an outage strands them until the breaker is reset; the neighbor climbs up at 2:30 PM if a chair waits for them; finished levels are replayed from a Levels menu on the title.
- M20 (2026-12-23): built from the plan Mike approved, with its defaults: the TV's bracket takes a lag bolt, and the workbench makes one a day, so it can never leave a player stuck; it is the daughter's last night before college. Calls made in the build (not yet confirmed): the hearth needs a plank brace first, because bricks are heavy; the movie on screen is a monster movie (a giant raccoon against a giant squirrel) instead of home video; the oven only throws sparks while a pizza is in it or the movie is on, so nobody has to guard it all day; the clock runs ahead to 8:30 PM once everything is built; a lost show costs a day and never hearts; a movie that starts at 8:30 is over before Luke has to be in bed.
- M19 (2026-12-23): Mike asked for objectives for Levels 10 and 11 with Level 12 as the final inspection, using lag bolts, the one-wheel, the fire pole, the ramp by the truck and the neighbor, and suggested a large television and a drum kit. He approved the plan and its defaults: M19 Sound Check, M20 Pizza and a Movie, M21 Final Inspection. The hot tub and pizza oven go up in the treehouse, never on the ground ("the absurdity is the point"). Defaults that came with it: the workshop makes lag bolts, one a day for a beam; the neighbor may switch off the generator, which costs time and never hearts. Calls made in the build (not yet confirmed): the chain hoist replaces the crate pulley instead of hanging beside it; the neighbor sits by the back fence, so distance matters, and the drums are the loudest thing in the yard; quilts and mattress are required, since without them the song always wakes the neighbor; failing the sound check only means playing it again; the hawk perches in the stair tree so the new rooms belong to the crow and the squirrel.
- M18 (2026-12-23): Mike dropped the planned inspection ("Up to Code"): Level 9 keeps building, denser and inside the frame that is there, not necessarily higher or wider, and it is not the finale, because more levels may follow. So no permit, ending or credits. Mike approved the plan "Full House": reinforce the old frame, the elevator, the loft as a bunk room, guard rails; a fire pole and flower boxes as extras. Calls made in the build (not yet confirmed): winter lowers what three old decks can carry (`frame.tired` in the level) and leaves three worn boards that must be fixed. An overloaded old deck drops the new rooms but never falls itself, since this level has no socket to build it again. The elevator stops at the ground, a stair landing halfway (y 896) and the crow's nest, and lifts 6 load units. For Level 10, Mike asked to consider a small workshop under the second oak's platform.
- M17 (2026-12-23): Q7 took the default (Levels 8 and 9 stay separate). Mike asked for a task that upgrades the power, since so much loads it: the battery bank by the breaker is required, not an extra. It raises the breaker's limit by 0.3, so the heater can run all evening; a first version only stored charge, and once flat the breaker tripped every second. Calls made in the build (not yet confirmed): the map is Level 7's exactly, and the level encloses the second storey instead of adding to it. The roof goes up in Luke's order (posts, beam, rafters, roofing). Losing the storm costs a checkpoint and never ends the level: an unfinished cabin gets another try the next day. The street stays dark for good after the strike, so Luke's lamp is the only light. The leaves in front of the cabin are cut back once the walls stand.
- M16 (2026-12-23): Mike asked for varied required tasks over a broader area and a happy path that uses the board for speed. Calls made in the build (not yet confirmed): the yard grows east instead of taller, but only 16 columns (Mike, 2026-12-23: a first 40-column cut was "WAY too far"; the treehouse is dense, not sprawling, so keep every level's footprint tight): a back lot with the sycamore standing in its mud, the back fence and the alley right behind. The timed delivery is a truck that leaves at 7:45 AM and loads only the lumber cart, so the race is about towing the cart out fast; missing it costs about 2.5 minutes of play (it comes back 3 game hours later), not a failure. The cart unloads top first. The zip line runs from the sycamore down to the second platform (lumber flows east to west, so it runs downhill that way), and a plank rides but a beam can't. The tower follows Luke's framing order (Mike passed it on from the art thread): posts, then a beam, then joists (one plank for the row, walkable slowly), then flooring. The beam addition has no ledger into the trunk: everything carries down on the two posts. The earlier plan's treehouse outlet moved to the shed, where the long runs need it.
- Mike (2026-12-22, after M14): no thought bubbles; wearables go on by touch (the hard hat now sits by the house wall, a few steps from the door); no integrity meter in the HUD (weak spots keep their markers); a bigger day and clock at the top right. Level 5 runs shorter: the tackle takes 9 load (3 beams; was 6), the second storey takes 2 planks (was 4), a toolbox on the main platform, and the demo rides the board on long yard runs (`boardHops` in a demo script). A board parked at a pile no longer hides the pile from L.
- M14 (2026-12-22): taller levels keep the earlier yard and add sky above (level `raise`); crows were a nuisance, not a damage enemy, until Tougher pests (they take 2 nails or 1 tape and drop them in the yard); the block and tackle is a second hoist, not a replacement for the crate. The daughter is thirteen when she moves into the loft, to match the ages the earlier intermissions give.
- Mike (2026-12-22): the board arrives in Level 2 (none in Breaking Ground). Things to pick up got a thought bubble with their picture (dropped later the same day: not attractive); the bottom HUD follows the HTML prototype (portrait, lives, pixel hearts, worn items, the carried item).
- Load weights for crates and racks are separate from carry weights, so carrying feels the same. The fridge counts 3 (not 5) so it still fits the 3-capacity crate in Electrification.
- Crate hoisting is scaled to one beam, so the M5 beam hoist is unchanged.
