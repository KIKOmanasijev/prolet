/**
 * Пониква, the mountain above Кочани: npx tsx art/ponikva.ts
 * Reads the free terrain tiles of Mapzen/AWS and the map of OpenStreetMap (© its contributors, ODbL), and writes shared/ponikva-data.ts:
 * the heights of the centre and the ski slope, the mountains around, the roads and the houses. Metres from the crossing's name on the map, y to the south.
 */
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const LAT = 42.0348398, LON = 22.3557992, K = 111320 * Math.cos((LAT * Math.PI) / 180), DIR = '.art/geo'; mkdirSync(DIR, { recursive: true });
const tiles = new Map<string, Promise<Uint8ClampedArray>>();
const tile = (z: number, x: number, y: number) => { const k = `${z}_${x}_${y}`; let t = tiles.get(k); if (!t) tiles.set(k, (t = (async () => {
  const file = `${DIR}/t${k}.png`; if (!existsSync(file)) { const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`); if (!r.ok) throw new Error(`${file}: ${r.status}`); writeFileSync(file, Buffer.from(await r.arrayBuffer())); }
  const c = createCanvas(256, 256).getContext('2d'); c.drawImage(await loadImage(file), 0, 0); return c.getImageData(0, 0, 256, 256).data; })())); return t; };
async function height(x: number, y: number, z: number) {
  const n = 2 ** z * 256, u = ((LON + x / K + 180) / 360) * n - 0.5, v = ((1 - Math.asinh(Math.tan(((LAT - y / 110574) * Math.PI) / 180)) / Math.PI) / 2) * n - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  const px = async (X: number, Y: number) => { const t = await tile(z, X >> 8, Y >> 8), k = ((Y & 255) * 256 + (X & 255)) * 4; return t[k] * 256 + t[k + 1] + t[k + 2] / 256 - 32768; };
  return ((await px(i, j)) * (1 - a) + (await px(i + 1, j)) * a) * (1 - b) + ((await px(i, j + 1)) * (1 - a) + (await px(i + 1, j + 1)) * a) * b;
}
const pack = (n: number[]) => Buffer.from(new Int16Array(n.map(Math.round)).buffer).toString('base64');
const STEP = 8, X0 = -240, Y0 = -80, N = 59, M = 75, base = await height(-80, 125, 14), near: number[] = [];
// The satellites see the tops of the trees and noise: a soft picture of the hill is closer to the real one
for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { let s = 0, n = 0; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const w = Math.exp(-(a * a + b * b) / 5); s += w * (await height(X0 + i * STEP + a * 7, Y0 + j * STEP + b * 7, 14)); n += w; } near.push((s / n - base) * 100); }
const RINGS = 34, SPOKES = 96, FROM = 210, TO = 9000, far: number[] = [];
for (let j = 0; j < RINGS; j++) for (let i = 0; i < SPOKES; i++) { const r = FROM * (TO / FROM) ** (j / (RINGS - 1)), a = (i / SPOKES) * Math.PI * 2; far.push(((await height(-15 + Math.sin(a) * r, 210 + Math.cos(a) * r, r < 1500 ? 14 : 12)) - base) * 10); }

const FILE = `${DIR}/ponikva.json`; if (!existsSync(FILE)) { const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'user-agent': 'town-map-script', accept: '*/*' }, body: new URLSearchParams({ data: '[out:json][timeout:60];(way(42.0275,22.352,42.0365,22.3590););out geom tags;' }) }); if (!r.ok) throw new Error(`map: ${r.status}`); writeFileSync(FILE, await r.text()); }
const ways: { id: number; tags?: Record<string, string>; geometry?: { lat: number; lon: number }[] }[] = JSON.parse(readFileSync(FILE, 'utf8')).elements;
const at = (g: { lat: number; lon: number }[]) => g.map((q) => [Math.round((q.lon - LON) * K * 2) / 2, Math.round((LAT - q.lat) * 110574 * 2) / 2]), inn = (p: number[][], m: number) => p.some(([x, y]) => x > X0 + m && x < X0 + (N - 1) * STEP - m && y > Y0 + m && y < Y0 + (M - 1) * STEP - m);
const houses = ways.filter((w) => w.tags?.building && w.geometry).map((w) => at(w.geometry!).slice(0, -1)).filter((p) => inn(p, 24)), roads = ways.filter((w) => w.tags?.highway && !/track|path/.test(w.tags.highway) && w.geometry).map((w): [number, number[][]] => [{ secondary: 7, unclassified: 5.5, residential: 4.5 }[w.tags!.highway] ?? 4, at(w.geometry!)]).filter(([, p]) => inn(p, 0));
// Only the pieces of long roads that are here
const cut = roads.flatMap(([w, p]) => { const out: [number, number[][]][] = []; let l: number[][] = []; const here = ([x, y]: number[]) => x > X0 - 60 && x < X0 + N * STEP + 60 && y > Y0 - 60 && y < Y0 + M * STEP + 60; p.forEach((q, i) => { if (here(q) || (p[i - 1] && here(p[i - 1])) || (p[i + 1] && here(p[i + 1]))) l.push(q); else { if (l.length > 1) out.push([w, l]); l = []; } }); if (l.length > 1) out.push([w, l]); return out; });
writeFileSync('shared/ponikva-data.ts', `/** Made by art/ponikva.ts from free terrain data and OpenStreetMap (© its contributors, ODbL). Centimetres above the car park, and metres. */\nexport const HILL = { n: ${N}, m: ${M}, step: ${STEP}, x: ${X0}, y: ${Y0} };\nexport const HILL_DATA = '${pack(near)}';\nexport const ROUND = { rings: ${RINGS}, spokes: ${SPOKES}, from: ${FROM}, to: ${TO}, x: -15, y: 210 };\nexport const ROUND_DATA = '${pack(far)}';\nexport const HOUSES: [number, number][][] = ${JSON.stringify(houses)};\nexport const ROADS: [number, [number, number][]][] = ${JSON.stringify(cut)};\n`);
console.log('base', base, 'houses', houses.length, 'roads', cut.length); for (let j = 0; j < M; j += 6) console.log(String(Y0 + j * STEP).padStart(5), Array.from({ length: 10 }, (_, i) => (near[j * N + i * 6] / 100).toFixed(1).padStart(6)).join(''));
