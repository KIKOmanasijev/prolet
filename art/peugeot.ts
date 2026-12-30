/**
 * Makes the Peugeots of the map view from the ones of the 3D view, no Blender needed: npx tsx art/peugeot.ts, then npm run pack
 * They are added below the other things in src/art/things.png as auto96 to auto127, sixteen directions each.
 */
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { createServer } from 'vite';
import type { Model } from '../src/three/peugeot.js';

// The 3D view's files want Vite around them
const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' });
const { soften } = (await vite.ssrLoadModule('/src/three/cars.ts')) as typeof import('../src/three/cars.js'), { paint, peugeot, SHEET } = (await vite.ssrLoadModule('/src/three/peugeot.ts')) as typeof import('../src/three/peugeot.js');

const PPM = 32, SS = 4, SUN = new THREE.Vector3(-0.75, 0.95, 0.35).normalize();
type Cam = { right: THREE.Vector3; up: THREE.Vector3; eye: THREE.Vector3 };
const MAP: Cam = { right: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, Math.tan((40 * Math.PI) / 180), -1), eye: new THREE.Vector3(0, Math.cos((40 * Math.PI) / 180), Math.sin((40 * Math.PI) / 180)) };
const load = (m: Model) => { const cv = createCanvas(SHEET.w, SHEET.h), c = cv.getContext('2d'); paint(c as never, m); const s = peugeot(m); return { cv, sheet: c.getImageData(0, 0, SHEET.w, SHEET.h).data, list: ([['paint', 1], ['matte', 1], ['glass', 1], ['black', 0], ['shine', 1], ['lamps', 0]] as const).filter(([k]) => !s[k].empty).map(([k, tex]) => ({ g: soften(s[k].geometry(), 0.7), tex, gloss: k === 'glass' ? 0.5 : k === 'paint' ? 0.25 : 0 })) }; };
/** W x H pixels, standing on (ax, ay), scale pixels per metre. */
function shot(car: ReturnType<typeof load>, a: number, W: number, H: number, ax: number, ay: number, scale: number, cam: Cam) {
  const out = new Uint8ClampedArray(W * H * 4), depth = new Float32Array(W * H).fill(-1e9), turn = new THREE.Matrix4().makeRotationY(-a), v = new THREE.Vector3(), half = SUN.clone().add(cam.eye).normalize(), srgb = (x: number) => x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055, lin = (x: number) => (x / 255) ** 2.2;
  for (const { g, tex, gloss } of car.list) {
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, col = g.attributes.color, idx = g.index!.array, n = pos.count, at = new Float32Array(n * 3), lit = new Float32Array(n), shine = new Float32Array(n);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(turn); at.set([ax + v.dot(cam.right) * scale, ay - v.dot(cam.up) * scale, v.dot(cam.eye)], i * 3); v.fromBufferAttribute(nor, i).transformDirection(turn); if (!tex && v.dot(cam.eye) < 0) v.negate(); lit[i] = 0.42 + 0.5 * Math.max(0, v.dot(SUN)) + 0.14 * v.y; shine[i] = gloss * Math.max(0, v.dot(half)) ** 24; }
    for (let t = 0; t < idx.length; t += 3) {
      const q = [idx[t], idx[t + 1], idx[t + 2]], X = q.map((i) => at[i * 3]), Y = q.map((i) => at[i * 3 + 1]), area = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (Math.abs(area) < 1e-6 || (tex && area > 0)) continue;
      for (let y = Math.max(0, Math.floor(Math.min(...Y))); y <= Math.min(H - 1, Math.max(...Y)); y++) for (let x = Math.max(0, Math.floor(Math.min(...X))); x <= Math.min(W - 1, Math.max(...X)); x++) {
        const px = x + 0.5, py = y + 0.5, u = ((X[1] - px) * (Y[2] - py) - (X[2] - px) * (Y[1] - py)) / area, w = ((X[2] - px) * (Y[0] - py) - (X[0] - px) * (Y[2] - py)) / area, r = 1 - u - w; if (u < 0 || w < 0 || r < 0) continue;
        const k = [u, w, r], sum = (f: (i: number) => number) => k[0] * f(q[0]) + k[1] * f(q[1]) + k[2] * f(q[2]), z = sum((i) => at[i * 3 + 2]), o = y * W + x; if (z <= depth[o]) continue; depth[o] = z;
        const c = [sum((i) => col.getX(i)), sum((i) => col.getY(i)), sum((i) => col.getZ(i))]; if (tex) { const s = (Math.min(SHEET.h - 1, Math.max(0, Math.floor((1 - sum((i) => uv.getY(i))) * SHEET.h))) * SHEET.w + Math.min(SHEET.w - 1, Math.max(0, Math.floor(sum((i) => uv.getX(i)) * SHEET.w)))) * 4; for (let j = 0; j < 3; j++) c[j] = lin(car.sheet[s + j]); }
        const l = sum((i) => lit[i]), h = sum((i) => shine[i]); for (let j = 0; j < 3; j++) out[o * 4 + j] = 255 * srgb(Math.min(1, c[j] * l + h)); out[o * 4 + 3] = 255;
      }
    }
  }
  return out;
}
const smaller = (src: Uint8ClampedArray, W: number, H: number) => { const w = W / SS, h = H / SS, out = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let r = 0, g = 0, b = 0, a = 0; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const o = ((y * SS + j) * W + x * SS + i) * 4; if (src[o + 3]) { r += src[o]; g += src[o + 1]; b += src[o + 2]; a++; } } if (a) out.set([r / a, g / a, b / a, (255 * a) / SS / SS], (y * w + x) * 4); } return out; };

const cars = (['police', 'gt'] as Model[]).map(load);
if (process.argv[2] === 'look') {
  // To look at: from the front corner, the side, the back corner, the front, the back, above
  const W = 780, H = 440, views: [number, number][] = [[-0.7, 0.3], [-Math.PI / 2, 0.08], [2.45, 0.35], [0, 0.12], [Math.PI, 0.15], [Math.PI / 2 + 0.25, 0.9]], cv = createCanvas(W * 4, H * 3), c = cv.getContext('2d'); c.fillStyle = '#7d868c'; c.fillRect(0, 0, W * 4, H * 3);
  cars.forEach((car, k) => views.forEach(([a, tilt], i) => { const eye = new THREE.Vector3(0, Math.sin(tilt), -Math.cos(tilt)), p = createCanvas(W, H), q = p.getContext('2d'), im = q.createImageData(W, H); im.data.set(shot(car, a, W, H, W / 2, H * 0.72, 160, { right: new THREE.Vector3(-1, 0, 0), up: new THREE.Vector3(0, Math.cos(tilt), Math.sin(tilt)), eye })); q.putImageData(im, 0, 0); c.drawImage(p, (k * 2 + (i % 2)) * W, Math.floor(i / 2) * H); }));
  writeFileSync('snapshots/peugeot.png', cv.toBuffer('image/png')); cars.forEach((car, k) => writeFileSync(`snapshots/peugeot-sheet${k}.png`, car.cv.toBuffer('image/png')));
} else {
  const things = JSON.parse(readFileSync('src/art/things.json', 'utf8')) as Record<string, number[]>; for (let i = 96; i < 128; i++) delete things[`auto${i}`];
  const old = await loadImage('src/art/things.png'), from = Math.max(...Object.values(things).map(([, y, , h]) => y + h)), C = 176, AX = 88, AY = 104, W = C * SS, wide = old.width; let x = 0, y = from, row = 0;
  const cells = cars.flatMap((car, k) => Array.from({ length: 16 }, (_, h) => {
    const im = smaller(shot(car, (h * Math.PI) / 8, W, W, AX * SS, AY * SS, PPM * SS, MAP), W, W); let l = C, t = C, r = 0, b = 0; for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) if (im[(j * C + i) * 4 + 3] > 20) { l = Math.min(l, i); r = Math.max(r, i + 1); t = Math.min(t, j); b = Math.max(b, j + 1); }
    const w = r - l, hh = b - t; if (x + w > wide) { x = 0; y += row; row = 0; } things[`auto${96 + k * 16 + h}`] = [x, y, w, hh, AX - l, AY - t]; const cell = { im, l, t, w, h: hh, x, y }; x += w; row = Math.max(row, hh); return cell;
  }));
  const cv = createCanvas(wide, y + row), c = cv.getContext('2d'); c.drawImage(old, 0, 0, wide, from, 0, 0, wide, from);
  for (const s of cells) { const p = createCanvas(C, C), q = p.getContext('2d'), im = q.createImageData(C, C); im.data.set(s.im); q.putImageData(im, 0, 0); c.drawImage(p, s.l, s.t, s.w, s.h, s.x, s.y, s.w, s.h); }
  writeFileSync('src/art/things.png', cv.toBuffer('image/png')); writeFileSync('src/art/things.json', JSON.stringify(things));
}
await vite.close();
