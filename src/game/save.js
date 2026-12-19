// localStorage save with a version number: unlocked levels and the additions applied per level (so
// Level 2 starts on top of what was built in Level 1). Storage is injectable for tests. Bad or
// missing data falls back to a fresh save. Milestone: M5 (levels + additions); M8 adds settings,
// key remaps, upgrades, strength tokens and migrations.

export const SAVE_VERSION = 1;
const KEY = 'treehouse.save';

/** @returns {{version: number, unlocked: string[], additions: Record<string, string[]>}} */
export const freshSave = () => ({ version: SAVE_VERSION, unlocked: ['level-01'], additions: {} });

const store = (s) => s ?? (typeof localStorage !== 'undefined' ? localStorage : null);

/** @param {Storage} [storage] */
export function loadSave(storage) {
  const st = store(storage);
  try {
    const raw = st?.getItem(KEY);
    if (!raw) return freshSave();
    const s = JSON.parse(raw);
    if (s?.version !== SAVE_VERSION) return freshSave(); // M8: migrate instead
    return { ...freshSave(), ...s };
  } catch { return freshSave(); }
}

/** @param {object} save @param {Storage} [storage] */
export function writeSave(save, storage) {
  try { store(storage)?.setItem(KEY, JSON.stringify(save)); } catch (e) { console.warn('[save] not saved', e); }
}

/** @param {Storage} [storage] */
export function resetSave(storage) {
  try { store(storage)?.removeItem(KEY); } catch { /* storage blocked */ }
  return freshSave();
}

/** Record a finished level: its applied additions, and unlock the next one. */
export function recordLevel(save, levelId, applied, next) {
  save.additions[levelId] = [...applied];
  if (next && !save.unlocked.includes(next)) save.unlocked.push(next);
  return save;
}
