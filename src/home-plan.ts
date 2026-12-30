/** Furniture seen from above: for the plan one moves it on with a finger, and for the flat map. One unit is a metre. */
import { GRID, PLANS, sizeOf, THINGS, WALLS, type Item } from '../shared/homes.js';

type C = CanvasRenderingContext2D;
/** One thing with its corner at 0, 0 and its front to the south. */
function top(c: C, k: number) {
  const t = THINGS[k], w = t.w * GRID, d = t.d * GRID, box = (x: number, y: number, a: number, b: number, col: string, r = 0.06) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, a, b, r); c.fill(); }, disc = (x: number, y: number, r: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const chair = (x: number, y: number, back: -1 | 1) => { box(x - 0.2, y - 0.2, 0.4, 0.4, '#9a6d42'); box(x - 0.2, y + (back < 0 ? -0.24 : 0.17), 0.4, 0.08, '#6b4a2c', 0.02); };
  switch (k) {
    case 0: case 14: { const col = k ? '#8a3a48' : '#4f77a6'; box(0.05, 0.03, w - 0.1, d - 0.06, '#7a5534'); box(0.1, 0.1, w - 0.2, d - 0.2, '#f4efe4'); box(0.1, 0.72, w - 0.2, d - 0.82, col); for (const x of [0, 1]) box(0.18 + x * (w / 2 - 0.08), 0.16, w / 2 - 0.28, 0.42, '#ffffff', 0.1); break; }
    case 1: case 2: { const col = k === 1 ? '#5f7f63' : '#b5634a'; box(0.04, 0.05, w - 0.08, d - 0.12, col, 0.12); const n = k === 1 ? 3 : 1, one = (w - 0.4) / n; for (let i = 0; i < n; i++) box(0.2 + i * one + 0.02, 0.34, one - 0.04, 0.52, 'rgba(255,255,255,.22)', 0.08); break; }
    case 3: box(0.06, 0.06, w - 0.12, d - 0.12, '#9a6d42'); disc(0.35, 0.25, 0.08, '#f4efe4'); box(0.6, 0.15, 0.22, 0.16, '#c23b3b', 0.02); break;
    case 4: for (const x of [0.72, 1.28]) { chair(x, 0.36, -1); chair(x, 1.64, 1); } box(0.4, 0.55, 1.2, 0.9, '#c99a64'); disc(1, 1, 0.13, '#d8453a'); break;
    case 5: chair(0.75, 1, 1); box(0.06, 0.03, 1.38, 0.68, '#8a6644'); box(0.55, 0.1, 0.4, 0.1, '#2b2d31', 0.02); box(1.12, 0.12, 0.2, 0.3, '#f4efe4', 0.01); break;
    case 6: box(0.02, 0.03, w - 0.04, d - 0.06, '#7a5534', 0.03); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(w / 2 - 0.01, 0.05, 0.02, d - 0.1); break;
    case 7: box(0.02, 0.05, w - 0.04, d - 0.1, '#6b4a2c', 0.02); for (let i = 0; i < 8; i++) box(0.08 + i * 0.105, 0.14, 0.08, 0.24, ['#a8282a', '#2c6a45', '#e0b02e', '#2f5488'][i % 4], 0.01); break;
    case 8: box(0.03, 0.03, w - 0.06, d - 0.06, '#a8413a', 0.02); c.lineWidth = 0.05; c.strokeStyle = '#f0d9a8'; c.strokeRect(0.16, 0.16, w - 0.32, d - 0.32); c.fillStyle = '#e0b45a'; for (let i = 0; i < 3; i++) { const x = w / 2 + (i - 1) * 0.5; c.beginPath(); c.moveTo(x, d / 2 - 0.22); c.lineTo(x + 0.17, d / 2); c.lineTo(x, d / 2 + 0.22); c.lineTo(x - 0.17, d / 2); c.fill(); } break;
    case 9: disc(0.25, 0.25, 0.2, '#ffe9a8'); disc(0.25, 0.25, 0.08, '#fffbe8'); break;
    case 10: disc(0.25, 0.25, 0.16, '#a5573c'); for (let i = 0; i < 6; i++) disc(0.25 + Math.cos(i * 1.05) * 0.12, 0.25 + Math.sin(i * 1.05) * 0.12, 0.1, i % 2 ? '#3f8f4e' : '#2f6a3c'); break;
    case 11: box(0.04, 0.04, w - 0.08, d - 0.1, '#6b4a2c', 0.03); box(0.12, 0.2, w - 0.24, 0.09, '#17181b', 0.01); break;
    case 12: chair(0.75, 1, 1); box(0.03, 0.03, w - 0.06, 0.6, '#1d1a1c', 0.03); box(0.12, 0.44, w - 0.24, 0.16, '#fbf8f0', 0.01); for (let i = 0; i < 12; i++) box(0.18 + i * 0.096, 0.44, 0.04, 0.09, '#1d1a1c', 0); break;
    case 13: box(0.04, 0.05, w - 0.08, d - 0.1, '#2b2d31', 0.03); box(0.08, 0.1, w - 0.16, d - 0.2, '#4fb3cf', 0.02); disc(0.35, 0.22, 0.05, '#ff9d3c'); disc(0.65, 0.3, 0.04, '#ffe14d'); break;
    case 15: disc(w / 2, d / 2, w / 2 - 0.04, '#41698c'); disc(w / 2, d / 2, w / 2 - 0.22, '#e9e2d2'); disc(w / 2, d / 2, w / 2 - 0.42, '#c98d5a'); break;
    case 16: box(0.02, 0.02, w - 0.04, d - 0.04, '#b9b0a6', 0.02); box(0.4, 0.2, w - 0.8, 0.26, '#2b1a14', 0.02); disc(w / 2, 0.36, 0.1, '#ff8a2c'); disc(w / 2, 0.38, 0.05, '#ffe14d'); break;
    case 17: box(0.05, 0.05, w - 0.1, d - 0.1, '#6b4630', 0.06); box(0.2, 0.2, w - 0.4, d - 0.4, '#2c7a4c', 0.03); for (const x of [0.2, w / 2, w - 0.2]) for (const y of [0.2, d - 0.2]) disc(x, y, 0.07, '#17181b'); for (const [x, y, q] of [[1.6, 0.7, '#e0b02e'], [1.75, 0.8, '#c23b3b'], [1.75, 0.62, '#2f5fae'], [0.7, 0.75, '#ffffff']] as const) disc(x, y, 0.04, q); break;
    case 18: box(0.04, 0.05, w - 0.08, d - 0.1, '#7a5534', 0.03); disc(0.42, 0.25, 0.16, '#17181b'); disc(0.42, 0.25, 0.05, '#c23b3b'); disc(0.8, 0.22, 0.12, '#d9a93e'); break;
    default: box(0.06, 0.06, w - 0.12, d - 0.12, '#8a8d92'); disc(w / 2, d / 2, 0.14, '#f2c62f');
  }
}
/** A thing where it stands in its room. */
export function paintItem(c: C, i: Item) {
  const [w, d] = sizeOf(i); c.save(); c.translate(i[1] * GRID + (w * GRID) / 2, i[2] * GRID + (d * GRID) / 2); c.rotate((i[3] * Math.PI) / 2); const t = THINGS[i[0]]; c.translate((-t.w * GRID) / 2, (-t.d * GRID) / 2); top(c, i[0]); c.restore();
}
/** One thing as a small picture, for the catalogue. */
export function icon(k: number, px: number) { const cv = document.createElement('canvas'), t = THINGS[k], c = cv.getContext('2d')!, s = px / (Math.max(t.w, t.d, 2) * GRID); cv.width = cv.height = px; c.translate((px - t.w * GRID * s) / 2, (px - t.d * GRID * s) / 2); c.scale(s, s); top(c, k); return cv; }
/** Floor, walls, windows and the door; carpets first, then everything else. */
export function paintRoom(c: C, plan: number, wall: number, list: Item[], without = -1) {
  const p = PLANS[plan], [, col, dark] = WALLS[wall] ?? WALLS[0], t = 0.22; c.fillStyle = col; c.fillRect(-t, -t, p.w + 2 * t, p.h + 2 * t); c.fillStyle = '#b98d5e'; c.fillRect(0, 0, p.w, p.h);
  c.fillStyle = 'rgba(70,40,20,.16)'; for (let y = 0; y < p.h; y += 0.25) { c.fillRect(0, y, p.w, 0.02); for (let x = (y * 7.3) % 1.6; x < p.w; x += 1.6) c.fillRect(x, y, 0.02, 0.25); }
  c.fillStyle = '#9fd3f0'; for (const [a, b] of p.north) c.fillRect(a, -t, b - a, t * 0.7); c.fillRect(p.w + t * 0.3, p.east[0], t * 0.7, p.east[1] - p.east[0]); c.fillStyle = dark; c.fillRect(p.door - 0.5, p.h, 1, t); c.fillStyle = 'rgba(40,30,40,.25)'; c.fillRect(p.door - 0.45, p.h - 0.55, 0.9, 0.5);
  const flat = (i: Item) => THINGS[i[0]].hard === null; list.forEach((i, n) => { if (n !== without && flat(i)) paintItem(c, i); }); list.forEach((i, n) => { if (n !== without && !flat(i)) paintItem(c, i); });
}
