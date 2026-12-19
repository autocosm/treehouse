// Coloured-box stand-ins for missing art, so the game is playable in greybox before any art loads.
// Milestone: M1.

const cache = new Map();

/**
 * @param {number} w @param {number} h @param {string} [color] @param {string} [label]
 * @returns {HTMLCanvasElement}
 */
export function fallbackImage(w, h, color = '#ff00ff', label = '') {
  const key = `${w}x${h}:${color}:${label}`;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(0,0,0,0.6)'; g.strokeRect(0.5, 0.5, w - 1, h - 1);
  if (label) { g.fillStyle = '#000'; g.font = '8px monospace'; g.fillText(label, 2, 9); }
  cache.set(key, c);
  return c;
}
