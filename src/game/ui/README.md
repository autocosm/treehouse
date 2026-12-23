# game/ui/

Game-specific UI on top of engine/ui.

| File | Job | Status |
| --- | --- | --- |
| [`hud-layout.js`](hud-layout.js) | `createGameHud`: the HUD in the concept-art layout in the shared text font and widgets, panels in fading slots (objectives; the clock in the larger clock font at the far right with the day small beside it (Mike, 2026-12-22: no integrity meter, the weak-spot markers stay); hearts and lives, supplies, carrying, wind, board, power (Level 4), banner; the level-complete screen takes over after it), edge arrows to weak spots and carry targets, stamina ring, haste, action bar, one-liners as speech bubbles; M17: the storm line, the battery meter, arrows to open leaks and a tripped breaker | done (M3, M4, M6) |
| [`hud-bottom.js`](hud-bottom.js) | The bottom HUD in the HTML prototype's layout (Mike, 2026-12-22): portrait, lives, the heart meter, WORN icons (hard hat, gloves, rubber gloves), lag bolts in hand, CARRYING with the item's picture and name | done |
| [`hud-movie.js`](hud-movie.js) | M20: arrows and labels for what is going wrong during the movie (`troubles` in systems/movie.js) | done (M20) |
| [`hud-inspection.js`](hud-inspection.js) | M21: arrows to what the inspector would tag next and to the inspector, what they say | done (M21) |
| [`heart-meter.js`](heart-meter.js) | The hearts from the drawn sheet, emptying by quarters; lost quarters flash, healed hearts swell, a new container bursts in, the last heart beats. Pixel hearts without the art | done (2026-12-23) |
| [`screens.js`](screens.js) | Shared menu-screen bits: card panel, menu sounds, `applySettings` / `updateSettings` (volumes, mute, key remaps from the save) | done (M8) |
| [`fonts.js`](fonts.js) | `FONTS`: the text styles (Cabin; small, body, big, clock, huge), importable anywhere; `loadFonts` waits for the files | done |
| [`strings.js`](strings.js) | Text lookup from data/strings/en.json | done (M3) |
| [`vignette.js`](vignette.js) | `addVignette`: the yard behind the title and intermission (dusk sky and plates, oak, a treehouse in 3 growth stages, playhouse, Luke idling) | done (M8) |
