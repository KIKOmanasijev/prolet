/**
 * Stand-ins for the drawn ground east and south of the old edge, and for the open plan of the police station: npx tsx art/strip.ts [fresh: only the pieces beyond the old edge]
 * They are put together from the surfaces of the pieces that Blender made (art/town.py). Whoever has Blender makes the real
 * ones with art/export.ts and art/town.py; those simply take the place of these.
 */
import { createCanvas, loadImage, type SKRSContext2D } from '@napi-rs/canvas';
import clip from 'polygon-clipping';
import { existsSync, writeFileSync } from 'node:fs';
import { lookOf } from '../shared/looks.js';
import { BED, BEYOND, GREEN, spot } from '../shared/paunov.js';
import { SEAM_PLANTS } from '../shared/seams.js';
import { EDGE, TX, TY } from '../shared/size.js';
import { BOOTH, BUNKS, CELLS, CHAIRS, CONIFERS, COUNTER_AT, BARS, DEEP, DESK, FRONT, GLOBES, into, out, POLES, REAR, RAMP, ROOMS, STATION_ID, STEPS, TICKETS, WALLS, WING } from '../shared/station.js';
import { inside } from '../shared/looks.js';
import { SOUTH_BUILDINGS } from '../shared/south.js';
import { stripes } from '../shared/stripes.js';
import { FENCES, RING } from '../shared/walk.js';
import { BUILDINGS, layGround, OX, OY, T, type Pt, TOWN } from '../shared/world.js';

const { w: W, h: H } = TOWN, FRESH = process.argv[2] === 'fresh';

const P = 32, A = 'src/art', S = 8, cols = W / 32, rows = H / 30, oldCols = (TX + EDGE.x) / 32, oldRows = (TY + EDGE.y) / 30;
const { tiles } = layGround(S), kind = (x: number, y: number) => tiles[Math.min(H * S - 1, Math.floor(y * S)) * W * S + Math.min(W * S - 1, Math.floor(x * S))];

/* ---- a clean piece of every surface, three metres wide, from the pictures there are: the most even one of the usual brightness ---- */
const Q = 3, found = new Map<number, { d: Uint8ClampedArray; mean: number; v: number }[]>();
for (let j = 8; j < oldRows; j++) for (let i = 6; i < oldCols; i++) {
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
  const at = ([x, y]: Pt): Pt => [(x + TX - x0) * P, (y + TY - y0) * P], fill = (p: Pt[], color: string, up = 0, line = '') => { c.beginPath(); for (const q of p) { const [x, y] = at(q); c.lineTo(x, y - up); } c.closePath(); c.fillStyle = color; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 3; c.stroke(); } };
  const house = (p: Pt[], id: string) => { const l = lookOf(id, 'house', p), h = (3.4 + Math.min(l.floors - 1, 5) * 1.3) * 0.84, base = clip.intersection([p], [p.map(([x, y]): Pt => [x, y + h])]).map((q) => q[0].slice(0, -1) as Pt[])[0] ?? p; fill(base.map(([x, y]) => [x + 0.8, y + 0.5]), 'rgba(20,18,40,.28)'); for (let u = 0; u <= h * P; u += 2) fill(base, l.wall, u); for (let f = 1; f <= l.floors; f++) fill(base, 'rgba(0,0,0,0)', (h * P * f) / l.floors - 6, 'rgba(60,45,45,.35)'); fill(base, l.tiles, h * P, '#3a3336'); };
  const box = ([a, b, d, e]: readonly number[], color: string, up = 0, line = '') => { const p: Pt[] = [out(a, b), out(d, b), out(d, e), out(a, e)]; for (let u = 0; u < up; u += 2) fill(p, '#6b625c', u); fill(p, color, up, line); };
  const bed = (o: number): [Pt, Pt] => [spot(BED.from, BED.mid + o), spot(BED.to, BED.mid + o)], [a, b] = bed(-BED.half), [d, e] = bed(BED.half); if (x0 + 32 > TX + EDGE.x) { fill([a, b, e, d], '#a8a499', 0); const [f, g] = bed(-0.5), [h, i] = bed(0.5); fill([f, g, i, h], '#d0ccc0'); }
  // The station from above, without its roof
  fill(WING, '#b9b6ae'); box(STEPS, '#c9c5ba', 8); box(RAMP, '#c9c5ba', 6); box([ROOMS[0], 0, ROOMS[1], DEEP], '#cdb48f'); for (const [u, w] of [[0, 19.9], [24.9, 26.7], [28.9, FRONT]]) box([u, -3.4, w, -0.1], '#5f8c3e', 0, '#a59f93');
  box([ROOMS[0], COUNTER_AT[0], ROOMS[1], COUNTER_AT[1]], '#d9b77f', 14, '#5f4527'); box(DESK, '#d9b77f', 12, '#5f4527'); box(TICKETS, '#2b4f9a', 18); for (const [u, v, w, q] of CHAIRS) for (let k = u; k < w - 0.4; k += 0.6) box([k, v, k + 0.48, q], '#26282c', 6); for (const q of BUNKS) box(q, '#4b5a6e', 8, '#2b2d31');
  for (const r of CELLS) { box([r.from, BARS - 0.06, r.door[0], BARS + 0.06], '#3c4046', 20); box([r.door[1], BARS - 0.06, r.to, BARS + 0.06], '#3c4046', 20); }
  for (const q of WALLS) box(q, '#d9bfb0', 22, '#7d5a4e'); box(BOOTH, '#2456a8', 34, '#173b75'); for (const [u, v] of [...POLES, ...GLOBES]) box([u - 0.1, v - 0.1, u + 0.1, v + 0.1], '#e4e6e8', 40);
  for (const [u, v, h] of CONIFERS) { const [x, y] = at(out(u, v)); for (let k = 0; k < 5; k++) { c.fillStyle = ['#22391f', '#2b4727', '#34552f', '#3d6236', '#48703f'][k]; c.beginPath(); c.arc(x, y - k * h * 3, h * 7 * (1 - k * 0.19), 0, 7); c.fill(); } }
  house(REAR, STATION_ID);
  for (const [id, p] of [...BEYOND, ...[...SOUTH_BUILDINGS, ...BUILDINGS.map((b, i): [string, Pt[]] => [b[3] ?? `b${i}`, b[2]]).filter(([id, p]) => id !== STATION_ID && p.some(([x, y]) => x > EDGE.x || y > EDGE.y))].filter(([, p]) => { const xs = p.map((q) => q[0] + TX - x0), ys = p.map((q) => q[1] + TY - y0); return Math.max(...xs) > 0 && Math.min(...xs) < 32 && Math.max(...ys) > 0 && Math.min(...ys) < 40; })].sort(([, p], [, q]) => p[0][1] - q[0][1])) house(p, id);
  for (const g of [...GREEN, ...SEAM_PLANTS().map(([kind, x, y]) => ({ kind: kind === 'bush' ? 'bush' : 'tree', x: x + OX, y: y + OY })).filter((q) => q.x - OX > EDGE.x - 2 || q.y - OY > EDGE.y - 2).sort((a, b) => a.y - b.y)]) { const [x, y] = at([g.x - OX, g.y - OY]), r = g.kind === 'tree' ? 58 : 18, up = g.kind === 'tree' ? 74 : 8; if (g.x < OX + EDGE.x && g.y < OY + EDGE.y) continue; c.fillStyle = 'rgba(20,18,40,.25)'; c.beginPath(); c.ellipse(x + 12, y, r * 0.8, r * 0.4, 0, 0, 7); c.fill(); if (up > 20) { c.fillStyle = '#5b4632'; c.fillRect(x - 5, y - up, 10, up); } for (const [k, col] of ['#2f4f2a', '#41682f', '#578239'].entries()) { c.fillStyle = col; c.beginPath(); c.arc(x - k * r * 0.12, y - up - k * r * 0.16, r * (1 - k * 0.25), 0, 7); c.fill(); } }
}
/** The ground itself, where `mine` says so. */
function ground(c: SKRSContext2D, x0: number, y0: number, mine: (x: number, y: number) => boolean) {
  const im = c.getImageData(0, 0, 1024, 960), d = im.data;
  for (let y = 0; y < 960; y++) for (let x = 0; x < 1024; x++) { const X = x0 + x / P, Y = y0 + y / P; if (!mine(X - TX, Y - TY)) continue; const s = surface(kind(X, Y)), n = Q * P, fold = (v: number) => { const m = v % (2 * n); return m < n ? m : 2 * n - 1 - m; }, k = (fold(Math.floor(Y * P)) * n + fold(Math.floor(X * P))) * 4, i = (y * 1024 + x) * 4; d[i] = s[k]; d[i + 1] = s[k + 1]; d[i + 2] = s[k + 2]; d[i + 3] = 255; }
  c.putImageData(im, 0, 0);
}

const mini = createCanvas(W * 2, H * 2), m = mini.getContext('2d'), old = await loadImage(`${A}/mini.webp`); m.drawImage(old, 0, 0); let made = 0;
// The old pieces that show the station get its open plan; new pieces are new from edge to edge
/** The roundabout from above: cobbles, the wall, thujas and junipers. */
function ring(c: SKRSContext2D, x0: number, y0: number) {
  const X = (RING.x + TX - x0) * P, Y = (RING.y + TY - y0) * P, disc = (r: number, col: string, dx = 0, dy = 0, up = 0) => { c.fillStyle = col; c.beginPath(); c.arc(X + dx * P, Y + dy * P - up, r * P, 0, 7); c.fill(); };
  disc(RING.stones + 0.3, '#d8d6cc'); disc(RING.stones + 0.18, '#8b867c');
  c.strokeStyle = 'rgba(60,56,48,.45)'; c.lineWidth = 2; for (let r = RING.r; r < RING.stones; r += 0.25) { c.beginPath(); c.arc(X, Y, r * P, 0, 7); c.stroke(); }
  disc(RING.r + 0.05, '#5f564d', 0, 0.12); disc(RING.r + 0.05, '#9a9184', 0, 0, 10); disc(RING.r - 0.3, '#7f9a45', 0, 0, 10);
  for (const [x, y, r, cols] of [[-1.6, -3.4, 1.2, 1], [0.3, -3, 1.2, 0], [2.1, -3.1, 1.3, 1], [-3, -1.4, 1.15, 0], [3, -1.5, 1.05, 0], [-4.4, 0.1, 1.2, 1], [4.5, 0, 1.2, 1], [-3.2, 1.6, 1.1, 0], [3.2, 1.5, 1.2, 0], [0, 2.9, 1.25, 0], [-1.8, 3.3, 1.3, 1], [2, 3.2, 1.45, 1]] as const) for (let k = 0; k < 4; k++) disc(r * (1 - k * 0.2), (cols ? ['#3f6428', '#54802f', '#6b9638', '#7fa944'] : ['#22381a', '#2f4a22', '#3a5a28', '#456a30'])[k], x, y, 14 + k * 5);
  for (const [x, y, h] of [[-1.1, -1.2, 4.3], [0.4, -0.9, 5], [1.9, 0.2, 5.1], [-2.1, 0.3, 4.6], [-0.2, 0.7, 5.6]]) for (let k = 0; k < 12; k++) disc(0.8 * (1 - k / 13), ['#22381a', '#28401e', '#2f4a22', '#3a5a28'][k % 4], x, y, 16 + (k / 12) * h * 24);
}
const plot = (x: number, y: number) => { const [u, v] = into(x, y); return u > -9 && v > -4; };
for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
  const fresh = i >= oldCols || j >= oldRows, file = `${A}/ground-${i}-${j}.webp`; if (!fresh && (FRESH || !(i === oldCols - 1 && j === oldRows - 1))) continue;
  const cv = createCanvas(1024, 960), c = cv.getContext('2d'); if (!fresh && existsSync(file)) c.drawImage(await loadImage(file), 0, 0);
  const mine = fresh ? () => true : plot; ground(c, i * 32, j * 30, mine);
  if (!fresh) { c.beginPath(); const q = (x: number, y: number) => c.lineTo((x + TX - i * 32) * P, (y + TY - j * 30) * P); for (const [u, v] of [[-9, -4], [40, -4], [40, 40], [-9, 40]]) { const [x, y] = out(u, v); q(x, y); } c.clip(); }
  town(c, i * 32, j * 30); writeFileSync(file, await cv.encode('webp', 84)); m.drawImage(cv, i * 64, j * 60, 64, 60); made++;
}
// ул. 8ми Септември runs through here: the old picture had a gap in it
const GAP: Pt[] = [[93, -32], [103.6, -32], [104, -8], [108, 1], [103, 4], [96, -6]];
for (const j of [10, 11]) {
  const file = `${A}/ground-14-${j}.webp`, cv = createCanvas(1024, 960), c = cv.getContext('2d'); c.drawImage(await loadImage(file), 0, 0);
  ground(c, 14 * 32, j * 30, (x, y) => inside(x, y, GAP) && kind(x + TX, y + TY) === T.Road); writeFileSync(file, await cv.encode('webp', 90)); m.drawImage(cv, 14 * 64, j * 60, 64, 60); made++;
}
const FORK: Pt[] = [[69, 40], [74.5, 40], [79, 52], [88, 63], [86, 68], [66, 62]], bars = stripes((x, y) => kind(x + TX, y + TY) === T.Road);
if (!FRESH) for (const j of [12, 13, 14]) for (const i of [12, 13, 14]) {
  const file = `${A}/ground-${i}-${j}.webp`, cv = createCanvas(1024, 960), c = cv.getContext('2d'); c.drawImage(await loadImage(file), 0, 0);
  ground(c, i * 32, j * 30, (x, y) => (Math.hypot(x - RING.x, y - RING.y) < RING.road + 1.5 || inside(x, y, FORK) || (Math.hypot(x - 90, y - 88) < 9 && kind(x + TX, y + TY) === T.Concrete)) && kind(x + TX, y + TY) !== T.Building); ring(c, i * 32, j * 30);
  c.strokeStyle = '#f4f4f0'; c.lineWidth = 0.48 * P; for (const [a, b, d, e] of bars) if (inside(a, b, FORK) || Math.hypot(a - 45, b - 74) < 8) { c.beginPath(); c.moveTo((a + TX - i * 32) * P, (b + TY - j * 30) * P); c.lineTo((d + TX - i * 32) * P, (e + TY - j * 30) * P); c.stroke(); }
  writeFileSync(file, await cv.encode('webp', 84)); m.drawImage(cv, i * 64, j * 60, 64, 60); made++;
}
// La Cucina, the yard beside it, the playground
const YARD: Pt[] = [[22.9, -7], [34.4, -7], [50.5, -8.6], [50.5, 4.4], [37, 4.4], [37, 14.5], [24, 14.5], [24, 5], [22.9, 5]], PLAY: Pt[] = [[-16, -51], [-10, -51], [-2, -14], [-10, -13]];
if (!FRESH) for (const j of [9, 10, 11, 12]) for (const i of [10, 11, 12, 13]) {
  const file = `${A}/ground-${i}-${j}.webp`, cv = createCanvas(1024, 960), c = cv.getContext('2d'), at = (x: number, y: number): Pt => [(x + TX - i * 32) * P, (y + TY - j * 30) * P]; c.drawImage(await loadImage(file), 0, 0);
  const fill = (p: Pt[], col: string, up = 0, line = '') => { c.beginPath(); for (const [x, y] of p) { const [a, b] = at(x, y); c.lineTo(a, b - up); } c.closePath(); c.fillStyle = col; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 3; c.stroke(); } }, rect = (x0: number, y0: number, x1: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const solid = (p: Pt[], side: string, top: string, h: number) => { for (let u = 0; u < h; u += 2) fill(p, side, u); fill(p, top, h, '#3a3336'); };
  ground(c, i * 32, j * 30, (x, y) => inside(x, y, YARD)); ground(c, i * 32, j * 30, (x, y) => x > -19.5 && x < -11 && y > -45 && y < -37.5); fill([[-18, -56], [-14, -56], [-11.5, -58.5], [-11.5, -61], [-14, -59]], 'rgba(20,18,40,.28)'); fill(PLAY, '#4a4c50');
  const house = BUILDINGS.find((b) => b[3] === 'villa-north')![2]; fill(rect(24.8, 5.4, 37, 14.8), 'rgba(20,18,40,.28)'); solid(house, '#e3d8d0', '#85898f', 100);
  fill(rect(23, -6.4, 34.2, -4.4), '#77726a'); fill(rect(22.9, -6.6, 34.2, -6.4), '#dedad0'); solid(rect(22.9, -4.4, 34, -1.7), '#23262b', '#5d5348', 70); solid(rect(22.7, -0.6, 34.2, 4.8), '#b8ab98', '#b7bbbf', 130);
  for (const x of [24.3, 26.3, 31.4, 33.2]) { const [a, b] = at(x, -5.4); c.fillStyle = '#1f2226'; c.beginPath(); c.arc(a, b - 18, 11, 0, 7); c.fill(); for (const d of [-20, 20]) c.fillRect(a + d - 6, b - 14, 12, 12); } solid(rect(30, -6.3, 30.45, -5.9), '#a51d17', '#d32a22', 28);
  c.lineWidth = 5; for (const [kind, a, b] of FENCES) { const col = { bars: '#1f2226', pickets: '#8a8073', stones: '#a0978a' }[kind as string]; if (!col) continue; const [ax, ay] = at(...a), [bx, by] = at(...b); c.strokeStyle = 'rgba(20,18,40,.3)'; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.strokeStyle = col; c.beginPath(); c.moveTo(ax, ay - 26); c.lineTo(bx, by - 26); c.stroke(); }
  for (const [x, y] of [[-8, -24], [-11, -43]]) { solid(rect(x - 0.1, y - 0.2, x + 1.1, y + 1), '#9c5b2a', '#c9252b', 80); solid(rect(x + 1.1, y + 0.1, x + 3.1, y + 0.7), y < -30 ? '#c9a01a' : '#a51d22', y < -30 ? '#f0c51e' : '#c9252b', 10); }
  writeFileSync(file, await cv.encode('webp', 84)); m.drawImage(cv, i * 64, j * 60, 64, 60); made++;
}
writeFileSync(`${A}/mini.webp`, await mini.encode('webp', 90));
// The large map, five pixels a metre, from all the pieces: it has to grow with the town
const big = createCanvas(W * 5, H * 5), b = big.getContext('2d'); b.imageSmoothingQuality = 'high';
for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) b.drawImage(await loadImage(`${A}/ground-${i}-${j}.webp`), i * 160, j * 150, 160, 150);
writeFileSync(`${A}/atlas.webp`, await big.encode('webp', 80));
console.log(made, 'pieces; surfaces', [...patch.keys()].map((t) => T[t]).join(' '));
