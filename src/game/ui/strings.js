// One-liners and UI text from data/strings/en.json. A value that is an array picks a line with the
// seeded rng (render-side variety only). Missing keys show the key, so gaps are visible. Milestone: M3.

/** @param {Record<string, string|string[]>} table @param {{next: () => number}} rng */
export function createStrings(table, rng) {
  return {
    get(key) {
      const v = table?.[key];
      if (v == null) return key;
      return Array.isArray(v) ? v[Math.floor(rng.next() * v.length)] : v;
    },
    all(key) { const v = table?.[key]; return v == null ? [key] : Array.isArray(v) ? v : [v]; },
  };
}
