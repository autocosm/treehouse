// Live tunables panel (F2, ?debug): a DOM panel with a slider per numeric value in any nested object,
// save/load a preset to localStorage, copy the whole object as JSON to paste back into source.
// Milestone: M2. See docs/MILESTONES.md.

/**
 * TODO(M2): implement.
 * @param {HTMLElement} root
 * @param {object} tunables
 * @param {{storageKey?: string, ranges?: Record<string, [number, number, number]>}} [opts]
 * @returns {{visible: boolean, toggle(): void, refresh(): void}}
 */
export function createTunablesPanel(root, tunables, opts) {
  void [root, tunables, opts];
  throw new Error('createTunablesPanel: not implemented (M2)');
}
