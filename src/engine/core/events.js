// Tiny pub/sub bus. Engines talk to the game through events and plain data, never imports.

/** @returns {{on: (type: string, fn: Function) => () => void, off: (type: string, fn: Function) => void, emit: (type: string, payload?: any) => void, clear: () => void}} */
export function createEvents() {
  const map = new Map();
  const off = (type, fn) => map.get(type)?.delete(fn);
  return {
    on(type, fn) {
      if (!map.has(type)) map.set(type, new Set());
      map.get(type).add(fn);
      return () => off(type, fn);
    },
    off,
    emit(type, payload) {
      const set = map.get(type);
      if (set) for (const fn of [...set]) fn(payload);
    },
    clear: () => map.clear(),
  };
}
