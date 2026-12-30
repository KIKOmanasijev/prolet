/** The fence, the castle and the tables of the small park in the map view. The 3D view has its own: three/grove.ts. */
import { BARS, BOARDS, HOUSE, LEDGES, LODGE, PICKETS, SEESAW, SLIDE } from '../shared/grove.js';
import { OX, OY, type Pt } from '../shared/world.js';

const TILE = 32; // as in render.ts
type Item = { x: number; y: number; draw: (c: CanvasRenderingContext2D) => void };
export function groveItems(RISE: number): Item[] {
  const out: Item[] = [], X = (x: number) => (x + OX) * TILE, Y = (y: number, up = 0) => (y + OY - up * RISE) * TILE;
  const box = ([x, y]: Pt, w: number, d: number, from: number, to: number, top: string, side: string) => out.push({ x: x + OX, y: y + d / 2 + OY + from * 0.01, draw: (c) => { c.fillStyle = side; c.fillRect(X(x - w / 2), Y(y + d / 2, to), w * TILE, (to - from) * RISE * TILE); c.fillStyle = top; c.fillRect(X(x - w / 2), Y(y - d / 2, to), w * TILE, d * TILE); } });
  // In short pieces, so that people pass in front and behind
  const along = (list: [Pt, Pt][], step: number, draw: (c: CanvasRenderingContext2D, a: Pt, b: Pt) => void) => { for (const [a, b] of list) { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)), P = (i: number): Pt => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]; for (let i = 0; i < n; i++) { const p = P(i), q = P(i + 1); out.push({ x: (p[0] + q[0]) / 2 + OX, y: Math.max(p[1], q[1]) + OY, draw: (c) => draw(c, p, q) }); } } };
  along(PICKETS, 1.5, (c, a, b) => { c.strokeStyle = '#6d3f20'; c.lineWidth = 2; for (const h of [0.35, 0.8]) { c.beginPath(); c.moveTo(X(a[0]), Y(a[1], h)); c.lineTo(X(b[0]), Y(b[1], h)); c.stroke(); } c.fillStyle = '#8a5229'; for (let i = 0; i < 5; i++) { const x = a[0] + ((b[0] - a[0]) * i) / 5, y = a[1] + ((b[1] - a[1]) * i) / 5; c.fillRect(X(x) - 1, Y(y, 1.05), 3, 1.05 * RISE * TILE); } });
  along(LEDGES, 2, (c, a, b) => { c.strokeStyle = '#8f8c85'; c.lineWidth = 0.45 * RISE * TILE; c.beginPath(); c.moveTo(X(a[0]), Y(a[1], 0.2)); c.lineTo(X(b[0]), Y(b[1], 0.2)); c.stroke(); c.strokeStyle = '#c3c0b8'; c.lineWidth = 4; c.beginPath(); c.moveTo(X(a[0]), Y(a[1], 0.45)); c.lineTo(X(b[0]), Y(b[1], 0.45)); c.stroke(); });
  for (const [x, y] of BOARDS) { box([x, y - 0.55], 1.7, 0.25, 0, 0.45, '#b8713c', '#2b2d31'); box([x, y], 1.7, 0.55, 0.05, 0.75, '#c27c46', '#2b2d31'); box([x, y + 0.6], 1.7, 0.25, 0, 0.45, '#b8713c', '#2b2d31'); }
  const mid: Pt = [(HOUSE[0] + LODGE[0]) / 2, (HOUSE[1] + LODGE[1]) / 2];
  box(mid, 0.9, 3, 0.9, 1.3, '#c98a4a', '#9a602c'); box(HOUSE, 2.5, 2.3, 0, 2, '#c98a4a', '#a8682f'); box(HOUSE, 3, 2.7, 2.9, 3.4, '#a4483c', '#8a3a30'); box(LODGE, 1.4, 1.4, 0, 2, '#c98a4a', '#a8682f'); box(LODGE, 1.8, 1.8, 2.7, 3.2, '#b0673a', '#93522b');
  box([LODGE[0] + 2.1, LODGE[1]], 2.6, 0.6, 0.2, 0.7, '#efe6d2', '#cbbf9f'); box([SLIDE[0] + 0.4, SLIDE[1]], 2.6, 0.55, 0.3, 0.9, '#f0c65a', '#c99a34'); box([SLIDE[0] - 1.1, SLIDE[1]], 0.4, 0.6, 0, 1.7, '#3a78c8', '#2a5fa8'); box(SEESAW, 2.6, 0.25, 0.4, 0.6, '#3a78c8', '#2a5fa8');
  for (const [a, b] of BARS) { for (const p of [a, b]) box(p, 0.16, 1.6, 0, 2.3, '#2f6cc0', '#2458a0'); box([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 0.18, b[1] - a[1], 2.2, 2.35, '#e8a23c', '#c4832a'); }
  return out;
}
