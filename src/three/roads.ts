/** What lies on the ground: the dark bands between the granite slabs, kerbs, crossings and parking bays. */
import * as THREE from 'three';
import { parkedCars } from '../../shared/cars.js';
import { ALLEY, CROSSINGS } from '../../shared/looks.js';
import { PARKINGS, STREETS } from '../../shared/town.js';
import { H, OX, OY, ROADS, T, W, type Pt } from '../../shared/world.js';
import { outline, simple } from './ground.js';
import { Shape } from './shape.js';

const TURN = (10 * Math.PI) / 180, C = Math.cos(TURN), S = Math.sin(TURN);
function along(p: Pt[], x: number, y: number) {
  let best = { d: 1e9, at: 0 }, run = 0;
  for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], l = Math.hypot(bx - ax, by - ay), t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (l * l))), d = Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y); if (d < best.d) best = { d, at: run + t * l }; run += l; }
  return best;
}
/** Is there a dark slab here? The square is a grid, in line with the culture centre; the alley has borders and cross bands. */
export function slate(x: number, y: number) {
  if (y < -62 && y > -104 && x > -26 && x < 33) {
    const dx = x - 0.5, dy = y + 78.9, u = dx * C + dy * S, v = -dx * S + dy * C, a = Math.abs(u), b = Math.abs(v);
    if (a < 6.6 && b < 6.5) return a > 5.5 || b > 5.4; // a frame around the fountain
    const m = (q: number, n: number) => ((q % n) + n) % n; return m(u + 0.55, 7.4) < 1.1 || m(v + 0.55, 7.4) < 1.1;
  }
  if (x < -4 || x > 24 || y > -26 || y < -74) return false;
  const { d, at } = along(ALLEY, x, y); if (d < 3) return d > 2.1 || at % 7 < 1;
  const r = Math.hypot(x - 17, y + 34); return r < 7.2 && (r > 6.3 || (r > 2.6 && r < 3.3));
}

/** Kerbs, zebra crossings, parking bays. id: the ground with Z cells per metre. */
export function makeRoads(id: Uint8Array, Z: number) {
  const g = new THREE.Group(), road = (x: number, z: number) => x >= 0 && z >= 0 && x < W && z < H && id[Math.floor(z * Z) * W * Z + Math.floor(x * Z)] === T.Road;
  const w = W * 2, h = H * 2, field = new Float32Array(w * h);
  { const F = Z / 2, raw = new Float32Array(w * h), row = W * Z; for (let y = 0; y < H * Z; y++) for (let x = 0; x < row; x++) if (id[y * row + x] === T.Road) raw[Math.floor(y / F) * w + Math.floor(x / F)] += 1 / (F * F * 9);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n += raw[(y + j) * w + x + i]; field[y * w + x] = n; } }
  const kerb = new Shape(), cross = CROSSINGS.map(([x, y]): Pt => [x + OX, y + OY]); let part = 0;
  for (const l of outline(field, w, h)) {
    if (l.length < 8) continue;
    const p = simple(l, 0.14);
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1].map((v) => (v + 0.5) / 2), b = p[i].map((v) => (v + 0.5) / 2), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 3));
      if (Math.min(a[0], b[0]) < 1.5 || Math.max(a[0], b[0]) > W - 1.5 || Math.min(a[1], b[1]) < 1.5 || Math.max(a[1], b[1]) > H - 1.5) continue;
      let from = 0; const at = (t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], put = (s: number, e: number) => { if (e <= s) return; const [x0, z0] = at(s), [x1, z1] = at(e); kerb.tint(['#b9b5aa', '#aca89d', '#c2beb3'][part++ % 3]).beam(x0, z0, x1, z1, 0.15, -0.02, 0.09, 1); };
      for (let k = 0; k < n; k++) { const [x, z] = at((k + 0.5) / n); if (cross.some(([cx, cz]) => Math.hypot(cx - x, cz - z) < 5.2)) { put(from, k / n); from = (k + 1) / n; } }
      put(from, 1);
    }
  }
  const paint = new Shape(), bar = (x0: number, z0: number, x1: number, z1: number, wide: number) => { const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (-(z1 - z0) / l) * wide / 2, nz = ((x1 - x0) / l) * wide / 2; paint.quad([x0 + nx, 0.014, z0 + nz], [x1 + nx, 0.014, z1 + nz], [x1 - nx, 0.014, z1 - nz], [x0 - nx, 0.014, z0 - nz]); };
  for (const [cx, cz] of cross) {
    let best = { d: 1e9, x: 0, z: 0, ux: 0, uz: 0, w: 6 };
    for (const [wide, p] of [...ROADS, ...STREETS]) for (let i = 1; i < p.length; i++) { const ax = p[i - 1][0] + OX, az = p[i - 1][1] + OY, bx = p[i][0] + OX, bz = p[i][1] + OY, l = Math.hypot(bx - ax, bz - az), t = Math.max(0, Math.min(1, ((cx - ax) * (bx - ax) + (cz - az) * (bz - az)) / (l * l))), x = ax + (bx - ax) * t, z = az + (bz - az) * t, d = Math.hypot(x - cx, z - cz); if (d < best.d) best = { d, x, z, ux: (bx - ax) / l, uz: (bz - az) / l, w: wide }; }
    if (best.d > 5) continue;
    for (let s = -best.w / 2 - 1; s <= best.w / 2 + 1; s += 0.95) { const x = best.x - best.uz * s, z = best.z + best.ux * s, e = 1.5; if ([-e, 0, e].every((q) => road(x + best.ux * q, z + best.uz * q))) bar(x - best.ux * e, z - best.uz * e, x + best.ux * e, z + best.uz * e, 0.48); }
  }
  for (const p of PARKINGS) { // bays along the long sides
    const mx = p.reduce((s, q) => s + q[0], 0) / p.length, my = p.reduce((s, q) => s + q[1], 0) / p.length;
    p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 14) return; const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, s = (mx - a[0]) * -uy + (my - a[1]) * ux > 0 ? 1 : -1; for (let t = 2; t < l - 1; t += 2.6) { const x = a[0] + ux * t + OX, z = a[1] + uy * t + OY, X = x - uy * s * 4.8, Z = z + ux * s * 4.8; if (road(x, z) && road(X, Z)) bar(x, z, X, Z, 0.1); } });
  }
  for (const c of parkedCars().slice(0, 8)) { const x0 = c.x - 1.15, x1 = c.x + 1.15; for (const z of [c.y - 2.95, c.y + 2.95]) if (road(x1, z)) bar(x0, z, x1, z, 0.1); if (road(x1, c.y)) bar(x1, c.y - 2.95, x1, c.y + 2.95, 0.1); }
  g.add(kerb.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), false), paint.mesh(new THREE.MeshStandardMaterial({ color: '#dcdad0', roughness: 0.8, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), false));
  return g;
}
