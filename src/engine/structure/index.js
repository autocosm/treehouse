// Engine 10 · Structure: socket graph, load, integrity, wear, repair, collapse. Public API.
export { createStructure } from './graph.js';
export { updateIntegrity, repair, damage as damageNode } from './integrity.js';
export { collapseNode, stepDebris } from './collapse.js';
export { solveAnchors, nodeContains } from './anchors.js';
