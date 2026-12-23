# data/demo/

One autoplay script per level (src/game/demo/). Captions are string keys in `strings/en.json` (`demo.*`).

| Key | Meaning |
| --- | --- |
| `floors` | `{id: {y: [min, max], x: [min, max]}}`: where Luke's feet can stand (feet-height band and x span). Mid-stair, mid-ladder and mid-bridge are on no floor |
| `links` | `{from, to, kind, at, exit, hold, needs?, cost?}`: walk to `at` on `from`, hold the `hold` actions until standing on `to`. `kind` stair / ladder (closed to loads over `carry.ladderMaxWeight`) / bridge (`needs: "bridge"`: only once built); `needs: "<addition id>"` opens a link once that addition is applied (the loft ladder). `exit` is the x on arrival (route costs) |
| `steps` | In order. Each may have `caption`. Kinds: `{wait: s}`, `{goto: {x, floor}}`, `{wear: "hat"}`, `{restock: true}` (nearest toolbox, until full), `{take: kind}`, `{cut: true}` (a spare beam at the saw), `{build: socketId, once?, at?}` (fetches its material, restocks if short, uses the crate pulley when shorter; done when the socket is filled, or after one piece with `once`; `at` overrides where to stand; a `needsPower` socket first tapes a dead short and resets a tripped breaker), `{thwack: "raccoon", max?}` (take a plank, walk up to the raccoon and thwack it once), M11: `{ride: {x, floor, tol?}}` (get on the board with what's in hand, ride stair links to x on that floor, step off) |

| File | Path |
| --- | --- |
| `level-01.json` | Breaking Ground (M10): hard hat, nails, landing 1 framed from the ground, flight A's stringer and treads, landing 2, a beam up flight A for flight B, a beam up A and B for flight C, the spare beam sawn into planks that go up the old ladder to deck the scaffold top, the handrail and the string lights. Stair links carry `needs` (the flight's addition) so routes open as flights are laid |
| `level-02.json` | Hard hat, nails, gloves, 3 beams up the switchback stairs, a spare beam cut for the sign (about 2 minutes) |
| `level-03.json` | Rope and nails, anchor ropes, 2 planks up the ladder, gloves and rope at the far toolbox, the railing across the bridge, the crate pulley, 2 beams hoisted to frame the second platform (about 1.5 minutes, day 1) |
| `level-04.json` | Nails, rope and tape, the hard hat (acorns), a plank for the loft frame, a plank thwack on the raccoon, the second loft plank, the loft ladder, gas can into the generator, rubber gloves, pull start, 3 cable runs (ground, up the second oak, along the bridge), the breaker, the work lamp in the loft, switch on (about 2.5 minutes, day 1) |
| `level-05.json` | Restock (rope), hard hat, flight 1's beam up the old stairs, its treads, rig the tackle, then every beam and plank up on the hook: flights 2-4 and their treads, prune the dead limb from E1, brace both oak limbs, deck the second storey (2 planks). Three beams on one lift, all four planks on the next (`haul`), long yard runs on the board (`boardHops`). Swings shoo crows |
| `level-06.json` | Restock, hard hat, the stair gate, the air horn on the way up, cable and winch on the main platform, the tower's beams up on the winch (`hoistCost` 100 so it beats the spiral), the nest's planks up the tower ladder, the telescope. About 125 s | done (M15) |
| `level-07.json` | Hitch the cart at the house, ride the board out to the truck before 7:45 AM (`load` waits while the driver fills the cart), ride back and park it by the sycamore. Restock, wire the shed outlet and build the kicker extra (every objective), then unload top first: the beams (posts, beam), the trolley (set down), the planks (both berms, joists, flooring), string the zip, and take a plank up the sycamore and down the zip to build the brake board. `boardHops`; a `zip` link from the sycamore deck to the second platform. About 130 s |
