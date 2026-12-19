// localStorage save with a version number: unlocked levels and the additions applied per level (so
// Level 3 starts on top of what was built in Level 2). Storage is injectable for tests. Bad or
// missing data falls back to a fresh save. Milestone: M5 (levels + additions); M8: settings (volume,
// mute, key remaps), the level to continue from, and migrations from older versions.

export const SAVE_VERSION = 2;
const KEY = 'treehouse.save';

/** @returns {{master: number, sfx: number, muted: boolean, bindings: Record<string, string[]>}} */
export const freshSettings = () => ({ master: 0.8, sfx: 1, muted: false, bindings: {} });
/** @returns {{version: number, unlocked: string[], additions: Record<string, string[]>, current: string|null, settings: ReturnType<typeof freshSettings>}} */
export const freshSave = () => ({ version: SAVE_VERSION, unlocked: ['level-02'], additions: {}, current: null, settings: freshSettings() });

/** Old saves are upgraded, never wiped. v1 had levels and additions only. */
export function migrate(s) {
  if (!s || typeof s !== 'object') return freshSave();
  let out = { ...s };
  if ((out.version ?? 1) < 2) out = { ...out, version: 2, current: out.unlocked?.at(-1) ?? null, settings: freshSettings() };
  if (out.version !== SAVE_VERSION) return freshSave(); // from the future: start clean
  return { ...freshSave(), ...out, settings: { ...freshSettings(), ...(out.settings ?? {}) } };
}
/** True when there is something to continue (a level was started or finished). */
export const hasProgress = (s) => !!s.current || Object.keys(s.additions ?? {}).length > 0;

const store = (s) => s ?? (typeof localStorage !== 'undefined' ? localStorage : null);

/** @param {Storage} [storage] */
export function loadSave(storage) {
  const st = store(storage);
  try {
    const raw = st?.getItem(KEY);
    if (!raw) return freshSave();
    return migrate(JSON.parse(raw));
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
  save.current = next ?? levelId;
  return save;
}

/** New game: forget progress, keep settings. */
export function newGame(save) { return { ...freshSave(), settings: save.settings ?? freshSettings() }; }
