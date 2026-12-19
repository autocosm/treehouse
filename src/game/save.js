// localStorage save with a version number and migration: settings, unlocked levels, applied additions
// per level, upgrades (heart containers, defense, battery), strength tokens.
// Milestone: M8. See docs/MILESTONES.md.

// TODO(M8): implement.
export const SAVE_VERSION = Object.freeze({});

/**
 * TODO(M8): implement.
 * @returns {object}
 */
export function loadSave() {
  throw new Error('loadSave: not implemented (M8)');
}

/**
 * TODO(M8): implement.
 * @param {object} save
 */
export function writeSave(save) {
  void [save];
  // not implemented (M8)
}

/**
 * TODO(M8): implement.
 * @returns {object}
 */
export function resetSave() {
  throw new Error('resetSave: not implemented (M8)');
}
