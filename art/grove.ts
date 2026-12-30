/**
 * The ground of the small park on the quay in the map view, put together from the surfaces of the drawn pieces around it:
 * npx tsx art/grove.ts, then npm run pack. Run it once after the park changed; whoever renders the town with Blender does not need it.
 */
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import { GROVE } from '../shared/grove.js';
import { inside } from '../shared/looks.js';
import { layGround, OX, OY, T, TOWN } from '../shared/world.js';

const { w: W, h: H } = TOWN;

const P = 32, A = 'src/art', S = 8, Q = 3, { tiles } = layGround(S), kind = (x: number, y: number): T => tiles[Math.floor(y * S) * W * S + Math.floor(x * S)];
// The surface of every kind, from an even piece of it further south, where the drawn ground is right
const found = new Map<number, { d: Uint8ClampedArray; mean: number; v: number }[]>();
for (let j = 8; j < 12; j++) for (let i = 4; i < 11; i++) {
  const c = createCanvas(1024, 960).getContext('2d'); c.drawImage(await loadImage(`${A}/ground-${i}-${j}.webp`), 0, 0);
  for (let y = 0; y + Q <= 30; y += Q) for (let x = 0; x + Q <= 32; x += Q) {
    const t = kind(i * 32 + x, j * 30 + y); let same = true; for (let b = 0; b <= Q && same; b += 0.5) for (let a = 0; a <= Q; a += 0.5) if (kind(Math.min(W - 1, i * 32 + x + a), Math.min(H - 1, j * 30 + y + b)) !== t) { same = false; break; }
    if (!same) continue; const d = c.getImageData(x * P, y * P, Q * P, Q * P).data; let s = 0, q = 0, n = 0; for (let k = 0; k < d.length; k += 16) { const l = d[k] + d[k + 1] + d[k + 2]; s += l; q += l * l; n++; } found.set(t, [...(found.get(t) ?? []), { d, mean: s / n, v: q / n - (s / n) ** 2 }]);
  }
}
const patch = new Map([...found].map(([t, l]) => { const mid = [...l].sort((a, b) => a.mean - b.mean)[l.length >> 1].mean; return [t, l.filter((p) => Math.abs(p.mean - mid) < mid * 0.05).sort((a, b) => a.v - b.v)[0].d]; }));

const mini = createCanvas(W * 2, H * 2), m = mini.getContext('2d'); m.drawImage(await loadImage(`${A}/mini.webp`), 0, 0);
const big = createCanvas(W * 5, H * 5), b = big.getContext('2d'); b.imageSmoothingQuality = 'high'; b.drawImage(await loadImage(`${A}/atlas.webp`), 0, 0);
const n = Q * P, fold = (v: number) => { const k = v % (2 * n); return k < n ? k : 2 * n - 1 - k; }; let made = 0;
for (let j = 2; j < 7; j++) for (let i = 5; i < 10; i++) {
  const file = `${A}/ground-${i}-${j}.webp`, cv = createCanvas(1024, 960), c = cv.getContext('2d'); c.drawImage(await loadImage(file), 0, 0); const im = c.getImageData(0, 0, 1024, 960), d = im.data; let touched = false;
  for (let y = 0; y < 960; y++) for (let x = 0; x < 1024; x++) {
    const X = i * 32 + x / P, Y = j * 30 + y / P, t = kind(X, Y); if (Y - OY > -162 || !inside(X - OX, Y - OY, GROVE) || ![T.Grass, T.Plaza, T.Concrete].includes(t)) continue; // further south the roof of the culture centre is in the way
    const s = patch.get(t)!, k = (fold(Math.floor(Y * P)) * n + fold(Math.floor(X * P))) * 4, o = (y * 1024 + x) * 4; d[o] = s[k]; d[o + 1] = s[k + 1]; d[o + 2] = s[k + 2]; touched = true;
  }
  if (!touched) continue; c.putImageData(im, 0, 0); writeFileSync(file, await cv.encode('webp', 84)); m.drawImage(cv, i * 64, j * 60, 64, 60); b.drawImage(cv, i * 160, j * 150, 160, 150); made++;
}
writeFileSync(`${A}/mini.webp`, await mini.encode('webp', 90)); writeFileSync(`${A}/atlas.webp`, await big.encode('webp', 80)); console.log(made, 'pieces');
