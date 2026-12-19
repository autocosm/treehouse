// When a node hits 0 integrity: turns its geometry into falling debris bodies (simple rigid pieces with
// spin, no rigid-body solver), removes its tiles and reports the reopened socket.
// Milestone: M4. See docs/MILESTONES.md.

/**
 * TODO(M4): implement.
 * @param {object} structure
 * @param {string} id
 * @param {{x:number,y:number,w:number,h:number}[]} pieces
 * @param {object} rng
 * @returns {{debris: object[], removedTiles: object[]}}
 */
export function collapseNode(structure, id, pieces, rng) {
  void [structure, id, pieces, rng];
  throw new Error('collapseNode: not implemented (M4)');
}

/**
 * TODO(M4): implement.
 * @param {object[]} debris
 * @param {number} gravity
 * @param {number} dt
 */
export function stepDebris(debris, gravity, dt) {
  void [debris, gravity, dt];
  // not implemented (M4)
}
