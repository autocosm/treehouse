# assets/

Static files shipped as-is. Nothing here is generated at runtime; see [docs/ASSETS.md](../docs/ASSETS.md) for the pipeline.

| Folder | Contents |
| --- | --- |
| `plates/<season>/` | Land for one season (afternoon, dusk, overcast, autumn, lateautumn, frost, winter, spring): `far`, `town`, `near` pictures, `town_lit` and `near_lit` (the windows after dark) and `plates.json` positions. 2 image pixels per game pixel |
| `plates/skies/` | One sky per season (`morning` is the frost sunrise), and the shared `twilight`, `night` and `stormnight` |
| `sprites/` | One sheet and atlas per character (`luke`, `raccoon`, `coyote`, `squirrel`, `crow`) and `props` (items, stations, buildings, people as named rects). 2 image pixels per game pixel. Step frames carry `"event": "step"` for footstep sounds |
| `textures/` | `wood`, `bark`, `leaves` material textures and `textures.json` (regions); tinted to the theme at load |
| `fonts/` | Cabin medium and bold (woff2, Latin) for all game text, with its license (SIL Open Font License, `OFL.txt`) |
