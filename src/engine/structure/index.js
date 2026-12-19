// Engine 10 · Structure: socket graph, load, integrity, wear, repair, collapse. Public API.
export { createStructure } from './graph.js';
export { updateIntegrity, repair } from './integrity.js';
export { collapseNode, stepDebris } from './collapse.js';
