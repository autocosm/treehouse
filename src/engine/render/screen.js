// Pixel-perfect output: the game draws into a fixed-size offscreen canvas, which is copied to the
// visible canvas at the largest whole-number scale that fits the window x devicePixelRatio.

/**
 * @param {HTMLCanvasElement} visible
 * @param {{width: number, height: number}} size internal resolution (640x360)
 */
export function createScreen(visible, { width, height }) {
  const buffer = document.createElement('canvas');
  buffer.width = width; buffer.height = height;
  const ctx = buffer.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const out = visible.getContext('2d');
  const screen = { width, height, ctx, buffer, scale: 1, resize, present };

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const fit = Math.max(1, Math.floor(Math.min((innerWidth * dpr) / width, (innerHeight * dpr) / height)));
    screen.scale = fit;
    visible.width = width * fit; visible.height = height * fit;
    visible.style.width = `${(width * fit) / dpr}px`;
    visible.style.height = `${(height * fit) / dpr}px`;
    out.imageSmoothingEnabled = false;
  }
  /** Copy the buffer to the screen: one scaled drawImage per frame. */
  function present() { out.drawImage(buffer, 0, 0, visible.width, visible.height); }

  addEventListener('resize', resize);
  resize();
  return screen;
}
