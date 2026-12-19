# engine/ui/ · UI (engine 14a)

**Status:** prompts done; the rest at M6 and M8.

| File | Job | Status |
| --- | --- | --- |
| [`prompts.js`](prompts.js) | Key glyph + one verb near an anchor; fades after a few uses; pixel font when given one | done (M3, M6) |
| [`widgets.js`](widgets.js) | Bevelled panel, meter, ring, key glyph, icon + count | done (M6) |
| [`hud.js`](hud.js) | Named HUD slots whose alpha eases toward shown / hidden | done (M6) |
| [`bubbles.js`](bubbles.js) | Speech bubbles anchored to world positions: timer, rise, tail, screen clamp | done (M6) |
| [`menu.js`](menu.js) | `createMenu`: action-driven canvas menus (up/down wrap and skip disabled rows, left/right adjust values, ok / back), drawn centred on the pixel font | done (M8) |

Import from [`index.js`](index.js) (game code goes through `src/game/engine.js`).
