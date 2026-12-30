/** The dishes of the map view and the menu, drawn dot by dot. `left` thirds of it are still on the plate; x and y are its middle, k how big a dot is. */
import type { Ctx } from './canvas.js';

export function dish(c: Ctx, food: number, left: number, x: number, y: number, k = 1) {
  const box = (a: number, b: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(Math.round(x + a * k), Math.round(y + b * k), w * k, h * k); };
  const oval = (rx: number, ry: number, col: string, to = rx, dy = 0) => { for (let j = -ry; j < ry; j++) { const w = Math.round(rx * Math.sqrt(1 - ((j + 0.5) / ry) ** 2)), r = Math.min(w, to); if (r > -w) box(-w, j + dy, w + r, 1, col); } };
  if (food === 0) {
    box(-9, -3, 18, 7, '#1c1420'); box(-8, -2, 16, 5, '#8a5a32'); if (!left) return; const w = left * 5;
    box(-8, -1, w + 1, 3, '#a8662a'); box(-7, -2, w - 1, 1, '#c98a3c'); box(-7, 2, w - 1, 1, '#8a4f1f'); box(-6, 0, w - 2, 1, '#f0c55a'); for (let i = 0; i < w - 3; i += 3) box(-5 + i, i % 2, 1, 1, '#7a4326');
    return;
  }
  oval(9, 6, '#1c1420'); oval(8, 5, '#f4f1ea'); oval(6, 4, '#dcd6ca'); if (!left) return;
  if (food === 1) { const to = [0, -3, 2, 8][left]; oval(7, 4, '#a8662a', to); oval(6, 3, '#f0c55a', to - (left === 3 ? 1 : 0)); for (const [a, b] of [[-4, -1], [-3, 1], [-1, -2], [0, 1], [2, -1], [4, 0]]) if (a < to) box(a, b, 1, 1, a % 2 ? '#4c8a3a' : '#a02c20'); return; }
  box(-6, -1, 2 + left, 3, '#fffdf4'); box(-5, -2, 1 + left, 1, '#fffdf4'); box(-5, 2, left, 1, '#cfc8b4');
  for (let i = 0; i < left; i++) { box(1, -2 + i * 2, 5 - (i % 2), 1, '#d9a55e'); box(2, -1 + i * 2, 3, 1, '#6b3d1a'); } if (left > 1) box(-3, -2, 1, 1, '#4c8a3a');
}
