# game/ui/

Game-specific UI on top of engine/ui.

| File | Job | Status |
| --- | --- | --- |
| [`hud-layout.js`](hud-layout.js) | `createGameHud`: the HUD in the concept-art layout on the pixel font and widgets, panels in fading slots (objectives + clock, integrity, hearts and lives, supplies, carrying, wind, board, power (Level 4), banner; the level-complete screen takes over after it), edge arrows to weak spots and carry targets, stamina ring, haste, action bar, one-liners as speech bubbles | done (M3, M4, M6) |
| [`screens.js`](screens.js) | Shared menu-screen bits: pixel fonts (1x/2x/3x), card panel, menu sounds, `applySettings` / `updateSettings` (volume, mute, key remaps from the save) | done (M8) |
| [`strings.js`](strings.js) | Text lookup from data/strings/en.json | done (M3) |
| [`vignette.js`](vignette.js) | `addVignette`: the yard behind the title and intermission (dusk sky and plates, oak, a treehouse in 3 growth stages, playhouse, Luke idling) | done (M8) |
