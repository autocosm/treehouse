// localStorage save with a version number: unlocked levels and the additions applied per level (so
// Level 3 starts on top of what was built in Level 2). Storage is injectable for tests. Bad or
// missing data falls back to a fresh save. Milestone: M5 (levels + additions); M8: settings (volume,
// mute, key remaps), the level to continue from, and migrations from older versions. M10: v3, with
// Breaking Ground as Level 1 and every older level and addition id moved one up.

export const SAVE_VERSION = 3;
const KEY = 'treehouse.save';

/** @returns {{master: number, sfx: number, music: number, muted: boolean, bindings: Record<string, string[]>}} */
export const freshSettings = () => ({ master: 0.8, sfx: 1, music: 0.6, muted: false, bindings: {} });
/** @returns {{version: number, unlocked: string[], additions: Record<string, string[]>, hearts: string[], bolts: {found: string[], set: string[]}, current: string|null, settings: ReturnType<typeof freshSettings>}} */
export const freshSave = () => ({ version: SAVE_VERSION, unlocked: ['level-01'], additions: {}, hearts: [], bolts: { found: [], set: [] }, current: null, settings: freshSettings() });

/** Old saves are upgraded, never wiped. v1 had levels and additions only. */
export function migrate(s) {
  if (!s || typeof s !== 'object') return freshSave();
  let out = { ...s };
  if ((out.version ?? 1) < 2) out = { ...out, version: 2, current: out.unlocked?.at(-1) ?? null, settings: freshSettings() };
  if (out.version === 2) out = renumberV2(out);
  if (out.version !== SAVE_VERSION) return freshSave(); // from the future: start clean
  return { ...freshSave(), ...out, hearts: heartIds(out.hearts), settings: { ...freshSettings(), ...(out.settings ?? {}) } };
}
// For a few hours on 2026-12-23 hearts were saved by level, five of them; now there are three, by place.
const HEARTS = { 'level-04': 'bridge', 'level-06': 'nest', 'level-07': 'sycamore', 'level-08': 'nest', bridge: 'bridge', nest: 'nest', sycamore: 'sycamore' };
const heartIds = (list) => [...new Set((Array.isArray(list) ? list : []).map((h) => HEARTS[h]).filter(Boolean))];
const upLevel = (id) => id?.replace(/^level-0([1-3])$/, (_, n) => `level-0${+n + 1}`) ?? null;
const upAddition = (id) => id.replace(/^l([1-3])-/, (_, n) => `l${+n + 1}-`);

/**
 * v2 -> v3 (M10): Breaking Ground became Level 1, so every level id and addition id moves one up.
 * Level 1 has no saved builds, so the levels after it start on its default build (the finished
 * stairs). The old Level 1 string lights moved into Breaking Ground and come with that default.
 */
function renumberV2(s) {
  const additions = {};
  for (const [lvl, ids] of Object.entries(s.additions ?? {})) additions[upLevel(lvl)] = ids.map(upAddition).filter((id) => id !== 'l2-string-lights');
  const unlocked = ['level-01', ...(s.unlocked ?? []).map(upLevel)].filter((v, i, a) => a.indexOf(v) === i);
  return { ...s, version: 3, additions, unlocked, current: upLevel(s.current) };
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

/** Luke took a heart container (`bridge`, `nest` or `sycamore`): it is his from now on. */
export function recordHeart(save, id) {
  if (!save.hearts.includes(id)) save.hearts.push(id);
  return save;
}

/** A lag bolt was found (its pickup id), set (the addition it holds) or came back. @param {'found'|'set'|'back'} what */
export function recordBolt(save, what, id) {
  const list = what === 'found' ? save.bolts.found : save.bolts.set;
  if (what === 'back') save.bolts.set = list.filter((a) => a !== id);
  else if (!list.includes(id)) list.push(id);
  return save;
}

/** New game: forget progress, keep settings. */
export function newGame(save) { return { ...freshSave(), settings: save.settings ?? freshSettings() }; }
