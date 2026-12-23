# assets/

Static files shipped as-is. Nothing here is generated at runtime; see [docs/ASSETS.md](../docs/ASSETS.md) for the pipeline.

| Folder | Contents |
| --- | --- |
| `plates/<season>/` | Land for one season (afternoon, dusk, overcast, autumn, lateautumn, frost, winter, spring): `far`, `town`, `near` pictures, `town_lit` and `near_lit` (the windows after dark), in `dusk` and `lateautumn` the same land in morning light (`*_morning`), and `plates.json` positions. 2 image pixels per game pixel |
| `plates/skies/` | One sky per season (`morning` is the frost sunrise and Levels 2 and 4's dawn; `summerday`, `novdawn` and `novday` are the mornings of the sunset sets), and the shared `twilight`, `night` and `stormnight` |
| `sprites/` | One sheet and atlas per character (`luke`, `raccoon`, `coyote`, `squirrel`, `crow`, `hawk`) `luke_hands` (gloves and sore hands for every frame, in three looks), `props` (items, stations, buildings, people as named rects), `gear` (the truck, cart, yard and storm gear of Levels 6 to 8) and `words` (comic words, the impact star, the "!"), `hearts` (hearts for the HUD, the heart container, acorns; 4 image pixels per game pixel). The rest have 2 image pixels per game pixel. Step frames carry `"event": "step"` for footstep sounds. Level 10 uses `neighbor` (in the yard), `luke_show` (with `luke_show_hands`: Luke at the drums) and `soundcheck` (the kit, bench, hoist, quilts). Level 11 uses `movienight` (the TV and its film, the oven's stages, bench, antenna, pizza) and `family` (the daughter on the bench). Level 12 uses `inspector` (the county inspector, in the tub too) and `inspection` (tub, notice, tags, permit, rake), and the ending the rest of `family`. |
| `textures/` | `wood`, `bark`, `leaves` material textures and `textures.json` (regions); tinted to the theme at load |
| `fonts/` | Cabin medium and bold (woff2, Latin) for all game text, with its license (SIL Open Font License, `OFL.txt`) |
