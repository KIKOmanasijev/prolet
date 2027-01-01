/** The surfaces and the big map of ул. Тодосија Паунов behind the police station, for src/south2d.ts: npx tsx art/south.ts */
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import { setCanvasFactory, type Canvas, type Ctx } from '../src/canvas.js';
import { MAPS, paintSouth, SURFACES } from '../src/south2d.js';
import { SOUTH_TREES } from '../shared/south.js';
import { inside } from '../shared/looks.js';
import { WOODS } from '../shared/mends.js';
import { buildWorld, layGround, OX, OY, TOWN } from '../shared/world.js';

setCanvasFactory((w, h) => createCanvas(w, h) as unknown as Canvas);
const A = 'src/art', S = 8, P = 32, Q = 3, { tiles } = layGround(S, TOWN), kind = (x: number, y: number) => tiles[Math.min(TOWN.h * S - 1, Math.max(0, Math.floor(y * S))) * TOWN.w * S + Math.min(TOWN.w * S - 1, Math.max(0, Math.floor(x * S)))];
// As in art/strip.ts: the most even three metres of every surface that are as bright as usual
const found = new Map<number, { d: Uint8ClampedArray; mean: number; v: number }[]>();
for (let j = 8; j < 17; j++) for (let i = 6; i < 17; i++) {
  const c = createCanvas(1024, 960).getContext('2d'); c.drawImage(await loadImage(`${A}/ground-${i}-${j}.webp`), 0, 0);
  for (let y = 0; y + Q <= 30; y += Q) for (let x = 0; x + Q <= 32; x += Q) {
    const t = kind(i * 32 + x, j * 30 + y); let same = SURFACES.some(([k]) => k === t); for (let b = -0.5; b <= Q + 0.5 && same; b += 0.5) for (let a = -0.5; a <= Q + 0.5; a += 0.5) if (kind(i * 32 + x + a, j * 30 + y + b) !== t) { same = false; break; }
    if (!same) continue; const d = c.getImageData(x * P, y * P, Q * P, Q * P).data; let s = 0, q = 0, n = 0; for (let k = 0; k < d.length; k += 16) { const l = d[k] + d[k + 1] + d[k + 2]; s += l; q += l * l; n++; } found.set(t, [...(found.get(t) ?? []), { d, mean: s / n, v: q / n - (s / n) ** 2 }]);
  }
}
const sheet = createCanvas(96 * SURFACES.length, 96), g = sheet.getContext('2d'), colors = new Map<number, string>();
for (const [i, [t, color]] of SURFACES.entries()) {
  const l = found.get(t); g.fillStyle = color; g.fillRect(i * 96, 0, 96, 96); colors.set(t, color);
  if (!l) { for (let k = 0; k < 900; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,.07)' : 'rgba(30,20,10,.08)'; g.fillRect(i * 96 + ((k * 37) % 95), (k * 61 + Math.floor(k / 95) * 13) % 95, 2, 2); } console.log('no picture of surface', t); continue; }
  const mid = [...l].sort((a, b) => a.mean - b.mean)[l.length >> 1].mean, best = l.filter((p) => Math.abs(p.mean - mid) < mid * 0.04).sort((a, b) => a.v - b.v)[0].d, im = g.createImageData(96, 96); im.data.set(best); g.putImageData(im, i * 96, 0);
  const s = [0, 0, 0]; for (let k = 0; k < best.length; k += 4) for (let q = 0; q < 3; q++) s[q] += best[k + q]; colors.set(t, `rgb(${s.map((v) => Math.round((v * 4) / best.length)).join(',')})`);
}
writeFileSync(`${A}/south-ground.webp`, await sheet.encode('webp', 90));
const wood = buildWorld().props.filter((p) => (p.kind === 'tree' || p.kind === 'pine') && WOODS.some((o) => inside(p.x - OX, p.y - OY, o))).map((p) => [p.kind, p.x - OX, p.y - OY] as const);
for (const [file, { x, y, w, h, k }] of MAPS) {
const map = createCanvas(w * k, h * k), c = map.getContext('2d'); paintSouth(c as unknown as Ctx, x, y, w, h, k, (t) => colors.get(t) ?? colors.get(0)!);
for (const [kindOf, a, b] of [...SOUTH_TREES, ...wood]) { const r = kindOf === 'bush' ? 0.8 : 2.1, X = (a + OX - x) * k, Y = (b + OY - y) * k; for (const [n, col] of ['#2f4f2a', '#41682f', '#578239'].entries()) { c.fillStyle = col; c.beginPath(); c.arc(X - n * 0.4, Y - r * k - n * 0.5, r * k * (1 - n * 0.28), 0, 7); c.fill(); } }
writeFileSync(`${A}/${file}.webp`, await map.encode('webp', 78));
}
console.log([...colors].join(' '));
if (process.argv[2]) { // look at one piece: npx tsx art/south.ts x y (metres) out.png
  const [, , mx, my, out] = process.argv, X = +mx + OX, Y = +my + OY, one = createCanvas(1600, 1100), d = one.getContext('2d'), p = new Map(SURFACES.map(([t], i) => { const s = createCanvas(192, 192), q = s.getContext('2d'); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { q.save(); q.translate(a * 192, b * 192); q.scale(a ? -1 : 1, b ? -1 : 1); q.drawImage(sheet, i * 96, 0, 96, 96, 0, 0, 96, 96); q.restore(); } return [t, d.createPattern(s, 'repeat')]; }));
  const t0 = performance.now(); paintSouth(d as unknown as Ctx, X - 25, Y - 17, 50, 34.4, 32, (t) => (p.get(t) ?? p.get(0)) as unknown as CanvasPattern); console.log(Math.round(performance.now() - t0), 'ms'); writeFileSync(out, await one.encode('png'));
}
