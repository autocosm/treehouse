// Raw keyboard state. Knows keys, not actions.

/** @param {EventTarget} target @param {Set<string>} captured codes whose default browser action we block */
export function createKeyboard(target = window, captured = new Set()) {
  const down = new Set();
  const onDown = (e) => { down.add(e.code); if (captured.has(e.code)) e.preventDefault(); };
  const onUp = (e) => { down.delete(e.code); };
  const onBlur = () => down.clear();
  target.addEventListener('keydown', onDown);
  target.addEventListener('keyup', onUp);
  window.addEventListener('blur', onBlur);
  return {
    isDown: (code) => down.has(code),
    dispose() {
      target.removeEventListener('keydown', onDown);
      target.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
