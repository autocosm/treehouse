// Raw keyboard state. Knows keys, not actions.

/** @param {EventTarget} target @param {Set<string>} captured codes whose default browser action we block */
export function createKeyboard(target = window, captured = new Set()) {
  const down = new Set();
  let capture = null; // one-shot listener for key remapping
  const onDown = (e) => {
    if (capture) { const cb = capture; capture = null; e.preventDefault(); cb(e.code); return; }
    down.add(e.code); if (captured.has(e.code)) e.preventDefault();
  };
  const onUp = (e) => { down.delete(e.code); };
  const onBlur = () => down.clear();
  target.addEventListener('keydown', onDown);
  target.addEventListener('keyup', onUp);
  window.addEventListener('blur', onBlur);
  return {
    isDown: (code) => down.has(code),
    /** The next key pressed goes to cb (and nowhere else). */
    captureNext(cb) { capture = cb; },
    dispose() {
      target.removeEventListener('keydown', onDown);
      target.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
