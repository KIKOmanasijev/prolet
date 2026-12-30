/**
 * Stand-ins for the drawn ground east and south of the old edge, and for the open plan of the police station: npx tsx art/strip.ts
 * They are put together from the surfaces of the pieces that Blender made (art/town.py). Whoever has Blender makes the real
 * ones with art/export.ts and art/town.py; those simply take the place of these.
 */
import { createCanvas, loadImage, type SKRSContext2D } from '@napi-rs/canvas';
import clip from 'polygon-clipping';
import { existsSync, writeFileSync } from 'node:fs';
import { lookOf } from '../shared/looks.js';
import { BED, BEYOND, GREEN, ROWS, spot } from '../shared/paunov.js';
import { EDGE } from '../shared/size.js';
import { BOOTH, BUNKS, CELLS, CHAIRS, CONIFERS, COUNTER_AT, BARS, DEEP, DESK, FRONT, GLOBES, into, out, POLES, REAR, RAMP, ROOMS, STATION_ID, STEPS, TICKETS, WALLS, WING } from '../shared/station.js';
import { inside } from '../shared/looks.js';
import { stripes } from '../shared/stripes.js';
import { RING } from '../shared/walk.js';
import { H, layGround, OX, OY, T, W, type Pt } from '../shared/world.js';

const P = 32, A = 'src/art', S = 8, cols = W / 32, rows = H / 30, oldCols = (OX + EDGE.x) / 32, oldRows = (OY + EDGE.y) / 30;
const { tiles } = layGround(S), kind = (x: number, y: number) => tiles[Math.min(H * S - 1, Math.floor(y * S)) * W * S + Math.min(W * S - 1, Math.floor(x * S))];

/* ---- a clean piece of every surface, three metres wide, from the pictures there are: the most even one of the usual brightness ---- */
const Q = 3, found = new Map<number, { d: Uint8ClampedArray; mean: number; v: number }[]>();
for (let j = 8; j < oldRows; j++) for (let i = 3; i < oldCols; i++) {
  const c = createCanvas(1024, 960).getContext('2d'); c.drawImage(await loadImage(`${A}/ground-${i}-${j}.webp`), 0, 0);
  for (let y = 0; y + Q <= 30; y += Q) for (let x = 0; x + Q <= 32; x += Q) {
    const t = kind(i * 32 + x, j * 30 + y); let same = true; for (let b = -0.5; b <= Q + 0.5 && same; b += 0.5) for (let a = -0.5; a <= Q + 0.5; a += 0.5) if (kind(Math.max(0, i * 32 + x + a), Math.max(0, j * 30 + y + b)) !== t) { same = false; break; }
    if (!same) continue; const d = c.getImageData(x * P, y * P, Q * P, Q * P).data; let s = 0, q = 0, n = 0; for (let k = 0; k < d.length; k += 16) { const l = d[k] + d[k + 1] + d[k + 2]; s += l; q += l * l; n++; } found.set(t, [...(found.get(t) ?? []), { d, mean: s / n, v: q / n - (s / n) ** 2 }]);
  }
}
const patch = new Map([...found].map(([t, l]) => { const mid = [...l].sort((a, b) => a.mean - b.mean)[l.length >> 1].mean; return [t, l.filter((p) => Math.abs(p.mean - mid) < mid * 0.04).sort((a, b) => a.v - b.v)[0].d]; }));
patch.delete(T.Building);
const surface = (t: number) => patch.get(t) ?? patch.get(t === T.Building || t === T.Floor || t === T.Bank || t === T.Water ? T.Concrete : T.Grass)!;

/** Everything that stands there, on a canvas that begins at tile x0, y0. */
function town(c: SKRSContext2D, x0: number, y0: number) {
  const at = ([x, y]: Pt): Pt => [(x + OX - x0) * P, (y + OY - y0) * P], fill = (p: Pt[], color: string, up = 0, line = '') => { c.beginPath(); for (const q of p) { const [x, y] = at(q); c.lineTo(x, y - up); } c.closePath(); c.fillStyle = color; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 3; c.stroke(); } };
  const house = (p: Pt[], id: string) => { const l = lookOf(id, 'house', p), h = (3.4 + Math.min(l.floors - 1, 5) * 1.3) * 0.84, base = clip.intersection([p], [p.map(([x, y]): Pt => [x, y + h])]).map((q) => q[0].slice(0, -1) as Pt[])[0] ?? p; fill(base.map(([x, y]) => [x + 0.8, y + 0.5]), 'rgba(20,18,40,.28)'); for (let u = 0; u <= h * P; u += 2) fill(base, l.wall, u); for (let f = 1; f <= l.floors; f++) fill(base, 'rgba(0,0,0,0)', (h * P * f) / l.floors - 6, 'rgba(60,45,45,.35)'); fill(base, l.tiles, h * P, '#3a3336'); };
  const box = ([a, b, d, e]: readonly number[], color: string, up = 0, line = '') => { const p: Pt[] = [out(a, b), out(d, b), out(d, e), out(a, e)]; for (let u = 0; u < up; u += 2) fill(p, '#6b625c', u); fill(p, color, up, line); };
  const bed = (o: number): [Pt, Pt] => [spot(BED.from, BED.mid + o), spot(BED.to, BED.mid + o)], [a, b] = bed(-BED.half), [d, e] = bed(BED.half); if (x0 + 32 > OX + EDGE.x) { fill([a, b, e, d], '#a8a499', 0); const [f, g] = bed(-0.5), [h, i] = bed(0.5); fill([f, g, i, h], '#d0ccc0'); }
  ROWS.slice(0, 1).forEach(([s, o], i) => { const q = (u: number, v: number) => spot(s + u, o + v); fill([q(-2.1, -0.95), q(2.1, -0.95), q(2.1, 0.95), q(-2.1, 0.95)], i < 2 ? '#f1f1ee' : ['#b9bcc0', '#a7191b', '#23364f', '#e6e5e0', '#4a7d92'][i % 5], 0, '#24262a'); fill([q(-1.3, -0.75), q(1, -0.75), q(1, 0.75), q(-1.3, 0.75)], '#2b333b'); fill([q(-0.8, -0.7), q(0.5, -0.7), q(0.5, 0.7), q(-0.8, 0.7)], i < 1 ? '#1d4fd0' : '#8f9296'); });
  // The station from above, without its roof
  fill(WING, '#b9b6ae'); box(STEPS, '#c9c5ba', 8); box(RAMP, '#c9c5ba', 6); box([ROOMS[0], 0, ROOMS[1], DEEP], '#cdb48f'); for (const [u, w] of [[0, 19.9], [24.9, 26.7], [28.9, FRONT]]) box([u, -3.4, w, -0.1], '#5f8c3e', 0, '#a59f93');
  box([ROOMS[0], COUNTER_AT[0], ROOMS[1], COUNTER_AT[1]], '#d9b77f', 14, '#5f4527'); box(DESK, '#d9b77f', 12, '#5f4527'); box(TICKETS, '#2b4f9a', 18); for (const [u, v, w, q] of CHAIRS) for (let k = u; k < w - 0.4; k += 0.6) box([k, v, k + 0.48, q], '#26282c', 6); for (const q of BUNKS) box(q, '#4b5a6e', 8, '#2b2d31');
  for (const r of CELLS) { box([r.from, BARS - 0.06, r.door[0], BARS + 0.06], '#3c4046', 20); box([r.door[1], BARS - 0.06, r.to, BARS + 0.06], '#3c4046', 20); }
  for (const q of WALLS) box(q, '#d9bfb0', 22, '#7d5a4e'); box(BOOTH, '#2456a8', 34, '#173b75'); for (const [u, v] of [...POLES, ...GLOBES]) box([u - 0.1, v - 0.1, u + 0.1, v + 0.1], '#e4e6e8', 40);
  for (const [u, v, h] of CONIFERS) { const [x, y] = at(out(u, v)); for (let k = 0; k < 5; k++) { c.fillStyle = ['#22391f', '#2b4727', '#34552f', '#3d6236', '#48703f'][k]; c.beginPath(); c.arc(x, y - k * h * 3, h * 7 * (1 - k * 0.19), 0, 7); c.fill(); } }
  house(REAR, STATION_ID);
  for (const [id, p] of [...BEYOND].sort(([, p], [, q]) => p[0][1] - q[0][1])) house(p, id);
  for (const g of GREEN) { const [x, y] = at([g.x - OX, g.y - OY]), r = g.kind === 'tree' ? 58 : 18, up = g.kind === 'tree' ? 74 : 8; if (g.x < OX + EDGE.x && g.y < OY + EDGE.y) continue; c.fillStyle = 'rgba(20,18,40,.25)'; c.beginPath(); c.ellipse(x + 12, y, r * 0.8, r * 0.4, 0, 0, 7); c.fill(); if (up > 20) { c.fillStyle = '#5b4632'; c.fillRect(x - 5, y - up, 10, up); } for (const [k, col] of ['#2f4f2a', '#41682f', '#578239'].entries()) { c.fillStyle = col; c.beginPath(); c.arc(x - k * r * 0.12, y - up - k * r * 0.16, r * (1 - k * 0.25), 0, 7); c.fill(); } }
}
/** The ground itself, where `mine` says so. */
function ground(c: SKRSContext2D, x0: number, y0: number, mine: (x: number, y: number) => boolean) {
  const im = c.getImageData(0, 0, 1024, 960), d = im.data;
  for (let y = 0; y < 960; y++) for (let x = 0; x < 1024; x++) { const X = x0 + x / P, Y = y0 + y / P; if (!mine(X - OX, Y - OY)) continue; const s = surface(kind(X, Y)), n = Q * P, fold = (v: number) => { const m = v % (2 * n); return m < n ? m : 2 * n - 1 - m; }, k = (fold(Math.floor(Y * P)) * n + fold(Math.floor(X * P))) * 4, i = (y * 1024 + x) * 4; d[i] = s[k]; d[i + 1] = s[k + 1]; d[i + 2] = s[k + 2]; d[i + 3] = 255; }
  c.putImageData(im, 0, 0);
}

const mini = createCanvas(W * 2, H * 2), m = mini.getContext('2d'), old = await loadImage(`${A}/mini.webp`); m.drawImage(old, 0, 0); let made = 0;
// The old pieces that show the station get its open plan; new pieces are new from edge to edge
/** The roundabout from above: cobbles, the wall, thujas and junipers. */
function ring(c: SKRSContext2D, x0: number, y0: number) {
  const X = (RING.x + OX - x0) * P, Y = (RING.y + OY - y0) * P, disc = (r: number, col: string, dx = 0, dy = 0, up = 0) => { c.fillStyle = col; c.beginPath(); c.arc(X + dx * P, Y + dy * P - up, r * P, 0, 7); c.fill(); };
  disc(RING.stones + 0.3, '#d8d6cc'); disc(RING.stones + 0.18, '#8b867c');
  c.strokeStyle = 'rgba(60,56,48,.45)'; c.lineWidth = 2; for (let r = RING.r; r < RING.stones; r += 0.25) { c.beginPath(); c.arc(X, Y, r * P, 0, 7); c.stroke(); }
  disc(RING.r + 0.05, '#5f564d', 0, 0.12); disc(RING.r + 0.05, '#9a9184', 0, 0, 10); disc(RING.r - 0.3, '#7f9a45', 0, 0, 10);
  for (const [x, y, r, cols] of [[-1.6, -3.4, 1.2, 1], [0.3, -3, 1.2, 0], [2.1, -3.1, 1.3, 1], [-3, -1.4, 1.15, 0], [3, -1.5, 1.05, 0], [-4.4, 0.1, 1.2, 1], [4.5, 0, 1.2, 1], [-3.2, 1.6, 1.1, 0], [3.2, 1.5, 1.2, 0], [0, 2.9, 1.25, 0], [-1.8, 3.3, 1.3, 1], [2, 3.2, 1.45, 1]] as const) for (let k = 0; k < 4; k++) disc(r * (1 - k * 0.2), (cols ? ['#3f6428', '#54802f', '#6b9638', '#7fa944'] : ['#22381a', '#2f4a22', '#3a5a28', '#456a30'])[k], x, y, 14 + k * 5);
  for (const [x, y, h] of [[-1.1, -1.2, 4.3], [0.4, -0.9, 5], [1.9, 0.2, 5.1], [-2.1, 0.3, 4.6], [-0.2, 0.7, 5.6]]) for (let k = 0; k < 12; k++) disc(0.8 * (1 - k / 13), ['#22381a', '#28401e', '#2f4a22', '#3a5a28'][k % 4], x, y, 16 + (k / 12) * h * 24);
}
const plot = (x: number, y: number) => { const [u, v] = into(x, y); return u > -9 && v > -4; };
for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
  const fresh = i >= oldCols || j >= oldRows, file = `${A}/ground-${i}-${j}.webp`; if (!fresh && !(i === oldCols - 1 && j === oldRows - 1)) continue;
  const cv = createCanvas(1024, 960), c = cv.getContext('2d'); if (!fresh && existsSync(file)) c.drawImage(await loadImage(file), 0, 0);
  const mine = fresh ? () => true : plot; ground(c, i * 32, j * 30, mine);
  if (!fresh) { c.beginPath(); const q = (x: number, y: number) => c.lineTo((x + OX - i * 32) * P, (y + OY - j * 30) * P); for (const [u, v] of [[-9, -4], [40, -4], [40, 40], [-9, 40]]) { const [x, y] = out(u, v); q(x, y); } c.clip(); }
  town(c, i * 32, j * 30); writeFileSync(file, await cv.encode('webp', 84)); m.drawImage(cv, i * 64, j * 60, 64, 60); made++;
}
const FORK: Pt[] = [[69, 40], [74.5, 40], [79, 52], [88, 63], [86, 68], [66, 62]], bars = stripes((x, y) => kind(x + OX, y + OY) === T.Road);
for (const j of [12, 13, 14]) for (const i of [9, 10, 11]) {
  const file = `${A}/ground-${i}-${j}.webp`, cv = createCanvas(1024, 960), c = cv.getContext('2d'); c.drawImage(await loadImage(file), 0, 0);
  ground(c, i * 32, j * 30, (x, y) => (Math.hypot(x - RING.x, y - RING.y) < RING.road + 1.5 || inside(x, y, FORK) || (Math.hypot(x - 90, y - 88) < 9 && kind(x + OX, y + OY) === T.Concrete)) && kind(x + OX, y + OY) !== T.Building); ring(c, i * 32, j * 30);
  c.strokeStyle = '#f4f4f0'; c.lineWidth = 0.48 * P; for (const [a, b, d, e] of bars) if (inside(a, b, FORK) || Math.hypot(a - 45, b - 74) < 8) { c.beginPath(); c.moveTo((a + OX - i * 32) * P, (b + OY - j * 30) * P); c.lineTo((d + OX - i * 32) * P, (e + OY - j * 30) * P); c.stroke(); }
  writeFileSync(file, await cv.encode('webp', 84)); m.drawImage(cv, i * 64, j * 60, 64, 60); made++;
}
writeFileSync(`${A}/mini.webp`, await mini.encode('webp', 90));
// The large map, five pixels a metre, from all the pieces: it has to grow with the town
const big = createCanvas(W * 5, H * 5), b = big.getContext('2d'); b.imageSmoothingQuality = 'high';
for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) b.drawImage(await loadImage(`${A}/ground-${i}-${j}.webp`), i * 160, j * 150, 160, 150);
writeFileSync(`${A}/atlas.webp`, await big.encode('webp', 80));
console.log(made, 'pieces; surfaces', [...patch.keys()].map((t) => T[t]).join(' '));
