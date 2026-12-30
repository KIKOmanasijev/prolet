/**
 * The houses beyond the edge of the map, from OpenStreetMap (© OpenStreetMap contributors, ODbL): npx tsx art/around.ts
 * Each becomes one turned rectangle in src/three/around-data.ts: middle x, y, length, width, angle in degrees, floors.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { OX, OY, type Pt, TOWN } from '../shared/world.js';
import { OUTER } from '../shared/town.js';

const { w: W, h: H } = TOWN;

const K = 111320 * Math.cos((41.916 * Math.PI) / 180), LAT = 41.9164899 - 127 / 111195, LON = 22.4124427 + 12 / K, FILE = '.art/around-640.json', SIZE = 640;
if (!existsSync(FILE)) {
  mkdirSync('.art', { recursive: true });
  const box = [LAT - SIZE / 111195, LON - SIZE / K, LAT + SIZE / 111195, LON + SIZE / K].join(','), r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'user-agent': 'osm-map-study/1.0' }, body: new URLSearchParams({ data: `[out:json][timeout:60];way[building](${box});out tags geom;` }) });
  if (!r.ok) throw new Error(`Overpass says ${r.status}`); writeFileSync(FILE, await r.text());
}
const out: number[][] = [], mid = (p: Pt[]): Pt => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length], done = OUTER.map(([, , p]) => mid(p));
for (const e of JSON.parse(readFileSync(FILE, 'utf8')).elements) {
  const p: Pt[] = e.geometry.slice(0, -1).map((g: { lat: number; lon: number }) => [(g.lon - LON) * K, -(g.lat - LAT) * 111195]), c = mid(p);
  if (p.every(([x, y]) => x > -OX && x < W - OX && y > -OY && y < H - OY) || done.some(([x, y]) => Math.hypot(x - c[0], y - c[1]) < 6)) continue;
  // The smallest rectangle around it, along one of its walls
  let best = { a: Infinity, r: [] as number[] };
  p.forEach(([x, y], i) => { const [X, Y] = p[(i + 1) % p.length], t = Math.atan2(Y - y, X - x), co = Math.cos(t), si = Math.sin(t), u = p.map(([a, b]) => a * co + b * si), v = p.map(([a, b]) => -a * si + b * co), u0 = Math.min(...u), u1 = Math.max(...u), v0 = Math.min(...v), v1 = Math.max(...v), a = (u1 - u0) * (v1 - v0); if (a < best.a) { const m = (u0 + u1) / 2, n = (v0 + v1) / 2; best = { a, r: [m * co - n * si, m * si + n * co, u1 - u0, v1 - v0, (t * 180) / Math.PI] }; } });
  let [x, y, l, w, a] = best.r; if (w > l) { [l, w] = [w, l]; a += 90; }
  if (l * w < 22) continue;
  // Nothing may reach onto the map: the walls there are not solid
  const reach = Math.hypot(l, w) / 2; if (x > -OX - reach && x < W - OX + reach && y > -OY - reach && y < H - OY + reach && [-1, -0.5, 0, 0.5, 1].some((s) => [-1, 0, 1].some((q) => { const t = (a * Math.PI) / 180, X = x + (Math.cos(t) * l * s - Math.sin(t) * w * q) / 2, Y = y + (Math.sin(t) * l * s + Math.cos(t) * w * q) / 2; return X > -OX - 0.5 && X < W - OX + 0.5 && Y > -OY - 0.5 && Y < H - OY + 0.5; }))) continue;
  // The tall slabs north-west of the post office are on the photo of 2008; their exact number of floors is a guess
  const slab = x < -95 && x > -330 && y < -170 && y > -420 && l * w > 330, floors = Number(e.tags['building:levels']) || (slab ? 9 : l * w > 700 ? 2 : l * w < 60 ? 1 : 2 + (Math.round(x * 7 + y) % 3 === 0 ? 1 : 0));
  out.push([x, y, l, w, ((a % 180) + 180) % 180, floors].map(Math.round));
}
writeFileSync('src/three/around-data.ts', `/** Made by art/around.ts from OpenStreetMap (© OpenStreetMap contributors, ODbL). x, y, length, width, angle, floors. */\nexport const AROUND = '${out.map((r) => r.join(' ')).join(',')}';\n`);
console.log(out.length, 'houses beyond the map;', out.filter((r) => r[5] > 5).map((r) => r.join(' ')));
