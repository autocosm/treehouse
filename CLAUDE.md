# Working rules (Luke's Treehouse)

The canonical spec is docs/SPEC.md; settled design answers are in docs/DESIGN-DECISIONS.md. Architecture and layering are in docs/ARCHITECTURE.md.

- Work one milestone at a time (docs/MILESTONES.md); propose the file list before writing code for a new milestone.
- Never add a dependency, CDN script, bundler or package.json. If something seems to need one, write the small version or ask.
- `src/engine/` never imports `src/game/` and never mentions treehouse things. `src/game/` imports engines only through `src/game/engine.js`. `node tools/check.mjs` enforces both.
- Every feel value lives in `src/game/tunables.js` and shows in the tunables panel; no magic numbers in game code. Read tunables each step, never cache them.
- Simulation is fixed 60 Hz and deterministic: use `createRng`, never the global random, in simulation code.
- Every new system gets a debug view (boxes, values or a graph) in the same change.
- Files stay under about 300 lines; JSDoc on public functions; plain objects for components.
- Keep a README.md in every folder under src/ (and data/, assets/, tools/, tests/, docs/) current: what each file does and its status. Update the engine status table in src/engine/README.md and the milestone status in docs/MILESTONES.md and the root README in the same change. The check fails on a missing README.
- Before calling a change done: `node tools/check.mjs` passes, and the game runs in a browser with a clean console.
- When changing feel, state the old and new values and why in the commit message.
