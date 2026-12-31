/**
 * What stands on ул. Димитар Влахов between InnoVerse and its roundabout, and on the roundabout itself, after street pictures of
 * June 2026 (looked at only, see art/town-notes.md). Places are in shared/vlahov.ts, houses in shared/centre-looks.ts.
 */
import * as THREE from 'three';
import { heightAt } from '../../shared/heights.js';
import { along, INNO_POLES } from '../../shared/innoverse.js';
import { CREAM, HEDGE, MEDIAN, PICKET, STALLS, STONES, WEST_CROSSINGS, WEST_POLES, WEST_SIGNS } from '../../shared/vlahov.js';
import { OX, OY, type Pt } from '../../shared/world.js';
import { drawn } from './assets.js';
import { Side } from './facade.js';
import { bend, levelled } from './land.js';
import { Shape, type V3 } from './shape.js';

/** The same dice every time. */
function dice(s: number) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const M = ([x, y]: Pt): Pt => [x + OX, y + OY];
const PIC = ['yield', 'zebra', 'round', 'right'] as const;

const plates = () => drawn(512, 128, (c) => {
  c.clearRect(0, 0, 512, 128); const disc = (x: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(x, 64, r, 0, 7); c.fill(); }, tri = (f: string, ...p: number[]) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); };
  tri('#c9242b', 2, 10, 126, 10, 64, 120); tri('#f2f1ec', 24, 23, 104, 23, 64, 94);
  c.fillStyle = '#1f57b4'; c.fillRect(134, 6, 116, 116); tri('#f6f5f0', 192, 18, 240, 108, 144, 108); disc(193, 6, '#17181b'); c.fillStyle = '#17181b'; c.fillRect(188, 70, 8, 22); for (let k = 0; k < 5; k++) c.fillRect(158 + k * 15, 98, 8, 8);
  disc(320, 60, '#f2f1ec'); disc(320, 57, '#1f57b4'); c.strokeStyle = '#f6f5f0'; c.lineWidth = 10; for (let k = 0; k < 3; k++) { const a = k * 2.094; c.beginPath(); c.arc(320, 64, 30, a, a + 1.35); c.stroke(); }
  disc(448, 60, '#f2f1ec'); disc(448, 57, '#1f57b4'); c.fillStyle = '#f6f5f0'; c.fillRect(414, 57, 40, 14); tri('#f6f5f0', 450, 38, 486, 64, 450, 90);
});

export function vlahov() {
  const g = new THREE.Group(), hard = new Shape(), iron = new Shape(), leaf = new Shape(), signs = new Shape(), paint = new Shape(), wires = new Shape(), all = [hard, iron, leaf, signs];
  const stand = (p: Pt, make: (x: number, z: number) => void) => { const [x, z] = M(p); levelled(all, heightAt(x, z), () => make(x, z)); };
  /** Points along a line, at most `step` metres apart. */
  const walk = (line: Pt[], step: number): Pt[] => line.slice(1).flatMap((q, i) => { const p = line[i], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step); return Array.from({ length: n + (i === line.length - 2 ? 1 : 0) }, (_, k): Pt => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); });
  const pairs = (p: Pt[], make: (a: Pt, b: Pt, i: number) => void) => { const q = p.map(M); for (let i = 1; i < q.length; i++) make(q[i - 1], q[i], i); };
  const tuft = (r: () => number, x: number, y: number, z: number, colors: string[], s = 0.1) => { const a = r() * 6.28, b = r() * 6.28; leaf.tint(colors[Math.floor(r() * colors.length)]).tri([x - Math.cos(a) * s, y - s * 0.5, z - Math.sin(a) * s], [x + Math.cos(a) * s, y, z + Math.sin(a) * s], [x + Math.cos(b) * s * 0.7, y + s * 1.2, z + Math.sin(b) * s * 0.7]); };

  /* ---- the bed between the carriageways: an edge of stone blocks, gravel, a yellow-green hedge ---- */
  pairs(walk([...MEDIAN, MEDIAN[0]], 1.2), (a, b, i) => hard.tint(['#b4aea0', '#a29c8e', '#bdb7aa'][i % 3]).beam(a[0], a[1], b[0], b[1], 0.26, -0.1, 0.3));
  { const r = dice(23), low = ['#8a9c3e', '#9cab48', '#75893a', '#667c34']; for (const [x, z] of walk(HEDGE, 0.5).map(M)) { hard.tint('#4d5a2b').box(x - 0.24, 0, z - 0.2, x + 0.24, 0.62, z + 0.2); for (let k = 0; k < 90; k++) tuft(r, x + (r() - 0.5) * 0.62, 0.1 + r() * 0.6, z + (r() - 0.5) * 0.56, low, 0.055); } }

  /* ---- fences: brown pickets in the west; the plastered stone wall and the low cream one in the east ---- */
  pairs(walk(PICKET, 0.16), (a, _, i) => iron.tint(i % 2 ? '#6b4a34' : '#765239').box(a[0] - 0.045, 0.12, a[1] - 0.045, a[0] + 0.045, 1.12, a[1] + 0.045)); pairs(walk(PICKET, 1.5), (a, b) => { for (const h of [0.35, 0.9]) iron.tint('#5c3f2c').pipe([a[0], h, a[1]], [b[0], h, b[1]], 0.03, 0.03, 4); });
  pairs(walk(STONES, 0.6), (a, b, i) => { hard.tint(['#99917f', '#8a8272', '#a69e8c', '#7f786a'][(i * 7) % 4]).beam(a[0], a[1], b[0], b[1], 0.32, -0.3, 0.86); if (i % 5 === 1) hard.tint('#cfc8b6').box(a[0] - 0.2, -0.3, a[1] - 0.2, a[0] + 0.2, 1.25, a[1] + 0.2); });
  { const r = dice(31); for (const [x, z] of walk(STONES, 0.4).map(M)) for (let k = 0; k < 16; k++) tuft(r, x + (r() - 0.3) * 0.7, 0.75 + r() * 0.75, z + (r() - 0.5) * 0.6, ['#3f6a34', '#4f7d3c', '#35592d'], 0.13); }
  pairs(walk(CREAM, 1.5), (a, b) => { hard.tint('#e2d8bc').beam(a[0], a[1], b[0], b[1], 0.24, -0.3, 0.6); hard.tint('#b8ae98').beam(a[0], a[1], b[0], b[1], 0.32, 0.6, 0.66); });
  // Two cypresses in pots at the door of no. 88
  for (const t of [138, 141.6]) stand(along(t, 5.4), (x, z) => { hard.tint('#a5583e').lathe(x, 0, z, [[0.2, 0], [0.27, 0.42], [0.22, 0.44]], 12); leaf.tint('#35572f').lathe(x, 0.4, z, [[0.08, 0], [0.24, 0.3], [0.17, 1], [0.01, 1.6]], 9); });

  /* ---- greengrocers: crates on a slope under a striped awning ---- */
  STALLS.forEach(([x, y, l, deg, one, two], n) => stand([x, y], (X, Z) => {
    const a = (deg * Math.PI) / 180, ux = -Math.cos(a) * l / 2, uz = -Math.sin(a) * l / 2, w = new Side([X - ux, Z - uz], [X + ux, Z + uz]), r = dice(40 + n);
    for (const s of [0.05, l - 0.05]) for (const o of [-0.7, 0.95]) iron.tint('#c9ccce').pipe(w.p(s, 0, o), w.p(s, o < 0 ? 2.65 : 2.2, o), 0.025, 0.025, 6);
    for (let k = 0, m = Math.round(l / 0.5); k < m; k++) { const s = (k * l) / m, e = ((k + 1) * l) / m; leaf.tint(k % 2 ? one : two).quad(w.p(s, 2.15, 1.05), w.p(e, 2.15, 1.05), w.p(e, 2.7, -0.75), w.p(s, 2.7, -0.75)); leaf.quad(w.p(s, 1.95, 1.06), w.p(e, 1.95, 1.06), w.p(e, 2.15, 1.05), w.p(s, 2.15, 1.05)); }
    for (let s = 0.2; s < l - 0.6; s += 0.62) for (const [o, h] of [[0.35, 0.55], [-0.15, 0.78]]) {
      hard.tint(['#b98a52', '#2f6a45', '#a97a48'][Math.floor(r() * 3)]); w.box(hard, s, 0, s + 0.56, h, o - 0.22, o + 0.24);
      const f = ['#d63a2a', '#e8862a', '#e9c83a', '#5f9a3c', '#8a3550', '#c9d36a', '#7a4a2c'][Math.floor(r() * 7)]; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const q = w.p(s + 0.08 + i * 0.13, h - 0.02, o - 0.13 + j * 0.14); leaf.tint(f).lathe(q[0], q[1], q[2], [[0.03, 0], [0.065, 0.05], [0.02, 0.11]], 6); }
    }
  }));

  /* ---- the two hardware shops in the west: garden machines, buckets, sacks, a ladder ---- */
  for (const [a, b, seed] of [[[-301.3, -57.3], [-305.8, -50.5], 51], [[-314, -21.1], [-317.3, -12.2], 57]] as [Pt, Pt, number][]) stand([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], () => {
    const w = new Side(M(b), M(a)), r = dice(seed);
    for (let s = 0.4; s < w.l - 0.8; s += 0.62) { const o = 0.45 + r() * 0.25, k = r(); if (k < 0.4) { const q = w.p(s, 0, o); hard.tint(['#d8602a', '#2f7a45', '#c23a2a', '#e0a030'][Math.floor(r() * 4)]).lathe(q[0], 0, q[2], [[0.12, 0], [0.17, 0.3], [0.15, 0.3], [0.1, 0.06]], 12); } else if (k < 0.7) { hard.tint(r() < 0.5 ? '#4f8a4a' : '#d9d2bd'); w.box(hard, s, 0, s + 0.5, 0.22 + r() * 0.4, o - 0.22, o + 0.2); } else { hard.tint(r() < 0.5 ? '#d2481f' : '#c22a26'); w.box(hard, s, 0.22, s + 0.42, 0.52, o - 0.2, o + 0.2); iron.tint('#26272a'); for (const d of [0.06, 0.36]) { const p = w.p(s + d, 0.13, o - 0.22), q = w.p(s + d, 0.13, o + 0.22); iron.pipe(p, q, 0.13, 0.13, 10, true); iron.pipe(w.p(s + d, 0.4, o), w.p(s + d, 1, o + 0.5), 0.014, 0.014, 5); } } }
    iron.tint('#b98a52'); for (const d of [0, 0.4]) iron.pipe(w.p(w.l - 0.7 + d, 0, 0.6), w.p(w.l - 0.7 + d, 2.5, 0.08), 0.03, 0.03, 5); for (let h = 0.25; h < 2.4; h += 0.3) { const o = 0.6 - (h / 2.5) * 0.52; iron.pipe(w.p(w.l - 0.7, h, o), w.p(w.l - 0.3, h, o), 0.018, 0.018, 5); }
  });

  /* ---- posts along the western kerb: dark with yellow and red, black and yellow before the roundabout ---- */
  for (const [from, to, step] of [[101, 122, 2.1], [205, 219, 1.9]]) for (let t = from; t < to; t += step) stand(along(t, -3.05), (x, z) => { iron.tint(from > 200 ? '#d9b02a' : '#2a2b2e').pipe([x, 0, z], [x, 0.72, z], 0.04, 0.04, 8, true); iron.tint(from > 200 ? '#1c1c1e' : '#d9b02a').pipe([x, 0.4, z], [x, 0.54, z], 0.043, 0.043, 8); });
  for (const [x, y] of [[-331.2, 65.2], [-329, 65.8], [-326.6, 65.7]]) stand([x, y], (X, Z) => { for (let k = 0; k < 4; k++) iron.tint(k % 2 ? '#c2302a' : '#ecebe6').pipe([X, k * 0.22, Z], [X, (k + 1) * 0.22, Z], 0.045, 0.045, 8, k === 3); });
  // The red billboard beside the slip road, seen; what is on it is left out
  stand([-341.2, 46.6], (x, z) => { iron.tint('#6a6e72'); for (const d of [-1, 1]) iron.pipe([x + d, 0, z], [x + d, 4, z], 0.06, 0.06, 7); hard.tint('#b32a2c').box(x - 1.6, 2.2, z - 0.08, x + 1.6, 4.1, z + 0.08); hard.tint('#e9e6de').box(x - 1.3, 2.9, z - 0.09, x + 0.5, 3.2, z + 0.09); });

  /* ---- signs, and an amber light over the one at the boulevard ---- */
  WEST_SIGNS.forEach(([x, y, deg, list], n) => stand([x, y], (X, Z) => {
    const a = (deg * Math.PI) / 180, nx = Math.sin(a), nz = -Math.cos(a), top = 2.75, P = (u: number, v: number, o: number): V3 => [X + nz * u + nx * o, v, Z - nx * u + nz * o]; iron.tint('#8f959b').pipe([X, 0, Z], [X, top + (n === 1 ? 0.9 : 0.1), Z], 0.032, 0.032, 6, true);
    list.forEach((k, i) => { const h = top - 0.33 - i * 0.7, s = 0.34, i0 = PIC.indexOf(k); signs.quad(P(-s, h - s, 0.05), P(s, h - s, 0.05), P(s, h + s, 0.05), P(-s, h + s, 0.05), [i0 / 4 + 0.002, 0.004, (i0 + 1) / 4 - 0.002, 0.996]); iron.tint('#7d8287').pipe(P(0, h, 0.035), P(0, h, 0.045), k === 'yield' ? 0.13 : 0.28, k === 'yield' ? 0.13 : 0.28, 14, true); });
    if (n === 1) { hard.tint('#1f2124').box(X - 0.15, top + 0.3, Z - 0.15, X + 0.15, top + 0.85, Z + 0.15); hard.tint('#e8a01f').pipe(P(0, top + 0.58, 0.14), P(0, top + 0.58, 0.18), 0.1, 0.1, 12, true); }
  }));

  /* ---- concrete poles and their wires, starting at the last one beside InnoVerse ---- */
  const tops = [...INNO_POLES.concrete.slice(-1), ...WEST_POLES].map((p, i): V3 => { const [x, z] = M(p); if (i) stand(p, () => { hard.tint('#a9a69c').pipe([x, -0.3, z], [x, 8.8, z], 0.19, 0.11, 10, true); iron.tint('#54585b').box(x - 0.6, 8.3, z - 0.04, x + 0.6, 8.38, z + 0.04); if (i === 5) for (const h of [4.4, 4.9]) iron.tint('#1c1e20').pipe([x, h, z + 0.16], [x, h, z + 0.24], 0.24, 0.24, 14, true); }); return [x, heightAt(x, z) + 8.4, z]; });
  wires.tint('#1c1e20'); levelled([wires], 0, () => { for (let i = 1; i < tops.length; i++) for (let k = 0; k < 4; k++) { const [a, b] = [tops[i - 1], tops[i]], d = (k - 1.5) * 0.3, Q = (t: number): V3 => [a[0] + d + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * (0.6 + (k % 3) * 0.3), a[2] + (b[2] - a[2]) * t]; for (let j = 0; j < 8; j++) wires.pipe(Q(j / 8), Q((j + 1) / 8), 0.013, 0.013, 4); } });

  /* ---- paint: zebra crossings, the line to give way at, hatching beside the exit to the boulevard ---- */
  const bar = (x0: number, y0: number, x1: number, y1: number, wide: number) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = (-(y1 - y0) / l) * wide / 2, nz = ((x1 - x0) / l) * wide / 2, P = (x: number, y: number): V3 => [x + OX, 0.015, y + OY]; paint.quad(P(x0 + nx, y0 + nz), P(x1 + nx, y1 + nz), P(x1 - nx, y1 - nz), P(x0 - nx, y0 - nz)); };
  for (const [x, y, deg, wide] of WEST_CROSSINGS) { const a = (deg * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a), n = Math.round(wide / 0.95); for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * 0.95, cx = x - dy * o, cy = y + dx * o; bar(cx - dx * 1.4, cy - dy * 1.4, cx + dx * 1.4, cy + dy * 1.4, 0.48); } }
  for (const [x, y, deg, wide] of [[-335.9, 64.6, 188, 5], [-326.2, 70, 264, 3.8], [-347.8, 73.6, 135, 3.8], [-335.1, 87.6, 0, 3]]) { const a = (deg * Math.PI) / 180, dx = -Math.cos(a), dy = -Math.sin(a), n = Math.round(wide / 0.7); for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * 0.7; bar(x + dx * (o - 0.22), y + dy * (o - 0.22), x + dx * (o + 0.22), y + dy * (o + 0.22), 0.35); } }
  { const t0: Pt = [-326.4, 82.3], t1: Pt = [-321.4, 79.2]; for (let k = 0; k < 4; k++) { const x = t0[0] + ((t1[0] - t0[0]) * k) / 4, y = t0[1] + ((t1[1] - t0[1]) * k) / 4; bar(x, y, x + 0.9, y - 1.3 + k * 0.15, 0.22); } }

  bend(paint, 2); bend(hard, 3); bend(iron, 3); bend(leaf, 3); bend(signs);
  const plain = (roughness: number, metalness = 0, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness, ...more });
  g.add(hard.mesh(plain(0.9)), iron.mesh(plain(0.5, 0.3)), leaf.mesh(plain(0.95, 0, { side: THREE.DoubleSide })), wires.mesh(plain(0.6), false), signs.mesh(new THREE.MeshStandardMaterial({ map: plates(), alphaTest: 0.5, roughness: 0.4 }), false),
    paint.mesh(new THREE.MeshStandardMaterial({ color: '#dcdad0', roughness: 0.8, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), false));
  return g;
}
