/**
 * Stand-ins for the drawn ground of the three columns in the west, made like those of art/strip.ts from the surfaces of the pieces
 * further east; then the small and the large map from all pieces: npx tsx art/west.ts, after it art/south.ts and npm run pack.
 */
import { createCanvas, loadImage } from '@napi-rs/canvas';
import clip from 'polygon-clipping';
import { writeFileSync } from 'node:fs';
import { CENTRE } from '../shared/centre.js';
import { lookOf } from '../shared/looks.js';
import { FROM_RING, TO_RING } from '../shared/vlahov.js';
import { layGround, OX, OY, T, TOWN, type Pt } from '../shared/world.js';

const { w: W, h: H } = TOWN, A = 'src/art', P = 32, S = 8, Q = 3, N = Q * P, NEW = 3, { tiles } = layGround(S);
const kind = (x: number, y: number) => tiles[Math.min(H * S - 1, Math.max(0, Math.floor(y * S))) * W * S + Math.min(W * S - 1, Math.max(0, Math.floor(x * S)))];
const found = new Map<number, { d: Uint8ClampedArray; mean: number; v: number }[]>();
for (let j = 8; j < 16; j++) for (let i = 6; i < 15; i++) {
  const c = createCanvas(1024, 960).getContext('2d'); c.drawImage(await loadImage(`${A}/ground-${i}-${j}.webp`), 0, 0);
  for (let y = 0; y + Q <= 30; y += Q) for (let x = 0; x + Q <= 32; x += Q) {
    const t = kind(i * 32 + x, j * 30 + y); let same = true; for (let b = -0.5; b <= Q + 0.5 && same; b += 0.5) for (let a = -0.5; a <= Q + 0.5; a += 0.5) if (kind(i * 32 + x + a, j * 30 + y + b) !== t) { same = false; break; }
    if (!same) continue; const d = c.getImageData(x * P, y * P, N, N).data; let s = 0, q = 0, n = 0; for (let k = 0; k < d.length; k += 16) { const l = d[k] + d[k + 1] + d[k + 2]; s += l; q += l * l; n++; } found.set(t, [...(found.get(t) ?? []), { d, mean: s / n, v: q / n - (s / n) ** 2 }]);
  }
}
const patch = new Map([...found].map(([t, l]) => { const mid = [...l].sort((a, b) => a.mean - b.mean)[l.length >> 1].mean; return [t, l.filter((p) => Math.abs(p.mean - mid) < mid * 0.04).sort((a, b) => a.v - b.v)[0].d]; }));
const surface = (t: number) => (t === T.Building ? undefined : patch.get(t)) ?? patch.get(t === T.Building ? T.Concrete : T.Grass)!, fold = (v: number) => { const m = v % (2 * N); return m < N ? m : 2 * N - 1 - m; };
// In the old column only the boulevard changed
const beside = [...TO_RING.slice(0, 4), ...FROM_RING.slice(-3)], y0 = Math.min(...beside.map((p) => p[1])) - 5, y1 = Math.max(...beside.map((p) => p[1])) + 3;
const houses = CENTRE.filter(([, , p]) => p.some(([x]) => x < NEW * 32 - OX)).sort((a, b) => a[2][0][1] - b[2][0][1]);
for (let j = 0; j < H / 30; j++) for (let i = 0; i <= NEW; i++) {
  if (i === NEW && ((j + 1) * 30 - OY < y0 || j * 30 - OY > y1)) continue;
  const file = `${A}/ground-${i}-${j}.webp`, cv = createCanvas(1024, 960), c = cv.getContext('2d'); if (i === NEW) c.drawImage(await loadImage(file), 0, 0);
  const im = c.getImageData(0, 0, 1024, 960), d = im.data;
  for (let y = 0; y < 960; y++) for (let x = 0; x < 1024; x++) { const X = i * 32 + x / P, Y = j * 30 + y / P; if (i === NEW && (X - OX > -248 || Y - OY < y0 || Y - OY > y1)) continue; const s = surface(kind(X, Y)), k = (fold(Math.floor(Y * P)) * N + fold(Math.floor(X * P))) * 4, o = (y * 1024 + x) * 4; d[o] = s[k]; d[o + 1] = s[k + 1]; d[o + 2] = s[k + 2]; d[o + 3] = 255; }
  c.putImageData(im, 0, 0);
  if (i < NEW) {
    const fill = (p: Pt[], color: string, up = 0, line = '') => { c.beginPath(); for (const [x, y] of p) c.lineTo((x + OX - i * 32) * P, (y + OY - j * 30) * P - up); c.closePath(); c.fillStyle = color; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 3; c.stroke(); } };
    for (const [style, , p, id] of houses) { const l = lookOf(id, style, p), h = (3.4 + Math.min(l.floors - 1, 5) * 1.3) * 0.84, base = clip.intersection([p], [p.map(([x, y]): Pt => [x, y + h])]).map((q) => q[0].slice(0, -1) as Pt[])[0] ?? p; fill(base.map(([x, y]) => [x + 0.8, y + 0.5]), 'rgba(20,18,40,.28)'); for (let u = 0; u <= h * P; u += 2) fill(base, l.wall, u); fill(base, l.tiles, h * P, '#3a3336'); }
  }
  writeFileSync(file, await cv.encode('webp', 84));
}
const mini = createCanvas(W * 2, H * 2), m = mini.getContext('2d'), big = createCanvas(W * 5, H * 5), b = big.getContext('2d'); m.imageSmoothingQuality = b.imageSmoothingQuality = 'high';
for (let j = 0; j < H / 30; j++) for (let i = 0; i < W / 32; i++) { const im = await loadImage(`${A}/ground-${i}-${j}.webp`); m.drawImage(im, i * 64, j * 60, 64, 60); b.drawImage(im, i * 160, j * 150, 160, 150); }
writeFileSync(`${A}/mini.webp`, await mini.encode('webp', 90)); writeFileSync(`${A}/atlas.webp`, await big.encode('webp', 80));
