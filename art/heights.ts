/**
 * How high the ground is: npx tsx art/heights.ts
 * Reads the free terrain tiles of Mapzen/AWS (SRTM and others, see README) and writes two small tables:
 * shared/heights-data.ts, the town in steps of 16 metres, and src/three/hills-data.ts, the hills and the valley up to 9 km away.
 */
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const LAT0 = 41.9164899 - 127 / 111195, K = 111320 * Math.cos((41.916 * Math.PI) / 180), LON0 = 22.4124427 + 12 / K, DIR = '.art/geo';
mkdirSync(DIR, { recursive: true });
const tiles = new Map<string, Uint8ClampedArray>();
async function tile(z: number, x: number, y: number) {
  const file = `${DIR}/t${z}_${x}_${y}.png`;
  if (!existsSync(file)) { const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`); if (!r.ok) throw new Error(`${file}: ${r.status}`); writeFileSync(file, Buffer.from(await r.arrayBuffer())); }
  const c = createCanvas(256, 256).getContext('2d'); c.drawImage(await loadImage(file), 0, 0); tiles.set(`${z}/${x}/${y}`, c.getImageData(0, 0, 256, 256).data);
}
const at = (x: number, y: number, z: number): [number, number] => { const lat = LAT0 - y / 111195, lon = LON0 + x / K, n = 2 ** z * 256; return [((lon + 180) / 360) * n - 0.5, ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n - 0.5]; };
async function area(z: number, r: number, east = r, north = r) { const [x0, y0] = at(-r, -north, z), [x1, y1] = at(east, r, z), all: Promise<void>[] = []; for (let x = Math.floor(x0 / 256); x <= Math.floor((x1 + 1) / 256); x++) for (let y = Math.floor(y0 / 256); y <= Math.floor((y1 + 1) / 256); y++) all.push(tile(z, x, y)); await Promise.all(all); }
const px = (z: number, X: number, Y: number) => { const t = tiles.get(`${z}/${X >> 8}/${Y >> 8}`)!, k = ((Y & 255) * 256 + (X & 255)) * 4; return t[k] * 256 + t[k + 1] + t[k + 2] / 256 - 32768; };
/** Metres above the sea at a spot, x east and y south of Prolet. */
function height(x: number, y: number, z: number) { const [u, v] = at(x, y, z), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; return (px(z, i, j) * (1 - a) + px(z, i + 1, j) * a) * (1 - b) + (px(z, i, j + 1) * (1 - a) + px(z, i + 1, j + 1) * a) * b; }
const pack = (n: number[]) => Buffer.from(new Int16Array(n.map(Math.round)).buffer).toString('base64');

await area(15, 760, 2560, 1300); // to the east as far as the school at the end of ул. Тодосија Паунов, to the north behind the market
await area(13, 9400);
const bar = height(9, 4, 15), N = 190, M = 118, STEP = 16, X0 = -16 - 576, Y0 = -20 - 576 - 640, near: number[] = [];
for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { let s = 0, n = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const w = Math.exp(-(a * a + b * b) / 4); s += w * height(X0 + i * STEP + a * 4, Y0 + j * STEP + b * 4, 15); n += w; } near.push((s / n - bar) * 100); }
writeFileSync('shared/heights-data.ts', `/** Made by art/heights.ts: centimetres above the floor of Prolet, ${N} by ${M} spots ${STEP} metres apart, from the north-west. */\nexport const GRID = { n: ${N}, m: ${M}, step: ${STEP}, x: ${X0}, y: ${Y0} };\nexport const HEIGHTS = '${pack(near)}';\n`);
const RINGS = 44, SPOKES = 180, far: number[] = [];
for (let j = 0; j < RINGS; j++) for (let i = 0; i < SPOKES; i++) { const r = 560 * (9000 / 560) ** (j / (RINGS - 1)), a = (i / SPOKES) * Math.PI * 2; far.push((height(-16 + Math.sin(a) * r, -20 + Math.cos(a) * r, 13) - bar) * 10); }
writeFileSync('src/three/hills-data.ts', `/** Made by art/heights.ts: decimetres above the floor of Prolet, on ${RINGS} rings of ${SPOKES} spots, from 560 metres to 9 kilometres around the town. */\nexport const FAR = { rings: ${RINGS}, spokes: ${SPOKES}, from: 560, to: 9000, x: -16, y: -20 };\nexport const HILLS = '${pack(far)}';\n`);
console.log('Prolet lies', bar.toFixed(0), 'm above the sea; near', (Math.min(...near) / 100).toFixed(1), (Math.max(...near) / 100).toFixed(1), 'far', Math.min(...far) / 10, Math.max(...far) / 10);
