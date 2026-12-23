// Pixel-perfect output: the game draws into a fixed-size offscreen canvas, which is copied to the
// visible canvas at the largest whole-number scale that fits the window x devicePixelRatio, less any
// side insets (debug panels). The buffer can hold `density` buffer pixels per game pixel: game code
// keeps drawing in game pixels (the renderer scales the context), and finer art shows its detail.
// UI is drawn after that copy, straight onto the visible canvas (`uiCtx`), so text is as sharp as the
// display allows.

/**
 * @param {HTMLCanvasElement} visible
 * @param {{width: number, height: number, density?: number}} size game resolution (640x360) and buffer pixels per game pixel
 */
export function createScreen(visible, { width, height, density = 1 }) {
  const buffer = document.createElement('canvas');
  buffer.width = width * density; buffer.height = height * density;
  const ctx = buffer.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const out = visible.getContext('2d');
  const insets = { left: 0, right: 0 };
  const screen = { width, height, density, ctx, uiCtx: out, buffer, scale: 1, resize, present, setInsets };

  /** Keep side panels (debug readout left, tunables right) clear of the game: shrink and re-centre. */
  function setInsets(left = 0, right = 0) {
    if (insets.left === left && insets.right === right) return;
    insets.left = left; insets.right = right;
    const frame = visible.parentElement;
    if (frame) { frame.style.paddingLeft = `${left}px`; frame.style.paddingRight = `${right}px`; }
    resize();
  }
  function resize() {
    const dpr = window.devicePixelRatio || 1, w = Math.max(width / dpr, innerWidth - insets.left - insets.right);
    const fit = Math.max(1, Math.floor(Math.min((w * dpr) / width, (innerHeight * dpr) / height)));
    screen.scale = fit;
    visible.width = width * fit; visible.height = height * fit;
    visible.style.width = `${(width * fit) / dpr}px`;
    visible.style.height = `${(height * fit) / dpr}px`;
  }
  /** Copy the buffer to the screen: one scaled drawImage per frame. */
  function present() {
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.imageSmoothingEnabled = screen.scale % density !== 0; // an uneven step (1.5x) would drop or double pixel rows
    out.imageSmoothingQuality = 'high';
    out.drawImage(buffer, 0, 0, visible.width, visible.height);
  }

  addEventListener('resize', resize);
  resize();
  return screen;
}
