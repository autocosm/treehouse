# assets/

Static files shipped as-is. Nothing here is generated at runtime; see [docs/ASSETS.md](../docs/ASSETS.md) for the pipeline.

| Folder | Contents |
| --- | --- |
| `plates/<theme>/` | AI background plates (sky, far, town, near) for dusk, overcast, afternoon, with `plates.json` positions |
| `sprites/` | One sheet and atlas per character (`luke`, `raccoon`, `coyote`, `squirrel`, `crow`) and `props` (items, stations, buildings, people as named rects). 2 image pixels per game pixel. Step frames carry `"event": "step"` for footstep sounds |
| `textures/` | `wood`, `bark`, `leaves` material textures and `textures.json` (regions); tinted to the theme at load |
| `fonts/` | Pixel fonts as glyph-row JSON |
