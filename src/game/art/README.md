# game/art/

Procedural art baked into offscreen canvases at level load, ported from Sandbox v4 (art_core / art_env / art_props). Nothing is drawn procedurally per frame.

| File | Job | Status |
| --- | --- | --- |
| [`palette.js`](palette.js) | Shared palette and hue-shifted ramps | stub (M7) |
| [`pixelbuffer.js`](pixelbuffer.js) | Typed-array pixel buffer for baking | stub (M7) |
| [`bake-env.js`](bake-env.js) | Sky, sun / moon, clouds, oaks, ground, foreground, night plates | stub (M7) |
| [`bake-props.js`](bake-props.js) | Structures, props, raccoon, neighbor | stub (M7) |
| [`themes.js`](themes.js) | Theme loader (data/themes + assets/plates/<theme>/), sky blended toward night by light, plate alpha by light, plate parallax | done (M6) |
