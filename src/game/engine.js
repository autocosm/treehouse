// The game's single door into engine/: re-exports every engine's public API, so game code never
// imports an engine's internal files.
export * from '../engine/core/index.js';
export * from '../engine/input/index.js';
export * from '../engine/assets/index.js';
export * from '../engine/world/index.js';
export * from '../engine/ecs/index.js';
export * from '../engine/structure/index.js';
export * from '../engine/render/index.js';
export * from '../engine/audio/index.js';
export * from '../engine/ui/index.js';
export * from '../engine/debug/index.js';
