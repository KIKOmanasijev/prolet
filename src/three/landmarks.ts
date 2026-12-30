/** Buildings and monuments that stand only once: the culture centre, Nikola Karev, the two busts, the mast of the telecom. */
import * as THREE from 'three';
import { OX, OY, type Pt } from '../../shared/world.js';
import { STEPS } from '../../shared/looks.js';
import { drawn } from './assets.js';
import { inset, pane, Side, sides, tidy, type Builder } from './facade.js';
import { Shape, type V3 } from './shape.js';

const WHITE = '#f2f1ec', VIOLET = '#8e8e95', PLINTH = '#7c7a86', STONE = '#c98f69', TOP = '#86b092', DEEP = '#2f7360';

/** Центар на културата „Бели мугри“: white walls in a grey-violet frame, a big box of glass over dark columns, stairs of travertine. */
export function culture(b: Builder, outline: Pt[]) {
  const p = tidy(outline), H = 8.6, all = sides(p), wall = (s: Side, s0: number, s1: number, holes: { s0: number; y0: number; s1: number; y1: number }[] = []) => b.wall(s, s0, s1, 0, H, holes, WHITE);
  for (const s of all) {
    const south = Math.abs(s.heading - 170) < 25 && s.l > 20, west = Math.abs(((s.heading - 270 + 540) % 360) - 180) < 30 && s.l > 30;
    s.box(b.trim.tint(PLINTH), 0, 0, s.l, 1.25, 0, 0.06, 'ft'); for (const y of [0.42, 0.84]) s.rect(b.trim.tint('#a4a3aa'), 0, y, s.l, y + 0.02, 0.065);
    if (south) front(b, s, H);
    else if (west) river(b, s, H);
    else { // fins with windows between them, as on the sides one can see
      const n = Math.max(1, Math.round(s.l / 2.3)), w = s.l / n, holes = [];
      for (let k = 0; k < n; k++) { const m = (k + 0.5) * w; if (s.l > 6 && k % 7 < 5) { for (const [y, h] of [[2, 1.5], [5, 1.8]]) { const q = { s0: m - 0.42, y0: y, s1: m + 0.42, y1: y + h }; holes.push(q); b.walls.tint(WHITE); b.window(s, q, 'tall', '#ffffff', WHITE, { sill: false }); } s.box(b.trim.tint(VIOLET), k * w - 0.12, 1.25, k * w + 0.12, 7.6, 0, 0.22, 'fst'); } }
      wall(s, 0, s.l, holes);
    }
    if (s.l > 4) b.metal.tint('#5b4138').pipe(s.p(0.3, 0.1, 0.12), s.p(0.3, H, 0.12), 0.06, 0.06, 6);
  }
  // A thin overhanging roof of light green sheet metal, dark green along the river, and the white tower over the stage under a hipped roof (seen from a drone)
  const e = inset(p, -0.6), r = inset(p, 2.6), V = (q: Pt, y: number): V3 => [q[0], y, q[1]];
  e.forEach((a, i) => { const j = (i + 1) % e.length; b.slab(Math.min(a[0], e[j][0]) < OX - 19 && Math.abs(a[1] - e[j][1]) > 30 ? DEEP : TOP).sheet(V(e[j], H + 0.28), V(a, H + 0.28), V(r[i], H + 1.5), V(r[j], H + 1.5), 3); b.trim.tint('#6f7278').sheet(V(e[j], H), V(a, H), V(a, H + 0.3), V(e[j], H + 0.3), 3); b.trim.tint('#d9d8d4').sheet(V(a, H), V(e[j], H), V(p[j], H), V(p[i], H), 3); });
  b.lid(r, H + 1.5, b.slab(TOP));
  const o = (x: number, y: number): Pt => [x + OX, y + OY], tower = [o(-20.5, -136), o(-7, -139.4), o(-9.4, -150.2), o(-23.4, -147)], hall = [o(-15.9, -101.6), o(-1, -105), o(-2.9, -114.6), o(-17.8, -111.2)];
  const hip = (q: Pt[], y: number, rise: number) => { const m: V3 = [q.reduce((s, k) => s + k[0], 0) / 4, y + rise, q.reduce((s, k) => s + k[1], 0) / 4]; q.forEach((k, i) => { b.slab(TOP).tri(V(k, y), V(q[(i + 1) % 4], y), m); }); };
  hip(hall, H + 1.5, 1.5);
  for (const s of sides(tower)) { b.walls.tint(WHITE); s.rect(b.walls, 0, H, s.l, 13.6); s.box(b.trim.tint('#6f7278'), -0.2, 13.6, s.l + 0.2, 13.85, 0, 0.3); }
  hip(inset(tower, -0.4), 13.86, 2.2);
}
function front(b: Builder, s: Side, H: number) {
  const m = s.l / 2, w = 8.4, top = H + 1.1, base = 1.25, deep = 1.5;
  b.wall(s, 0, m - w, 0, H, [], WHITE); b.wall(s, m + w, s.l, 0, H, [], WHITE);
  // The frame that stands out of the wall and leans forward a little
  for (const [a, c] of [[m - w, m - w + 1.15], [m + w - 1.15, m + w]]) s.box(b.trim.tint(VIOLET), a, 0, c, top, -0.2, deep, 'fs');
  s.box(b.trim.tint(VIOLET), m - w, top - 0.95, m + w, top, -0.2, deep, 'ftb'); s.box(b.trim.tint('#6f7278'), m - w - 0.15, top, m + w + 0.15, top + 0.16, -1, deep + 0.2);
  // Short dark beams under it, and the white wall behind
  for (let k = 0; k < 9; k++) { const x = m - w + 1.9 + k * ((2 * w - 3.8) / 8); s.box(b.trim.tint('#4e4d58'), x - 0.1, top - 1.6, x + 0.1, top - 0.95, 0, deep - 0.1, 'fsb'); }
  s.rect(b.trim.tint('#e9e6de'), m - w + 1.15, top - 1.7, m + w - 1.15, top - 0.95, 0.02); s.rect(b.trim.tint('#cfcac0'), m - w + 1.15, base, m + w - 1.15, base + 2.6, -1.4);
  // The glass box: 8 x 4 panes
  const g0 = m - w + 1.5, g1 = m + w - 1.5, y0 = base + 2.6, y1 = top - 1.7; s.box(b.trim.tint('#d9d8d4'), g0 - 0.2, y0 - 0.25, g1 + 0.2, y0, -1.4, deep + 0.35); s.box(b.trim.tint('#d9d8d4'), g0 - 0.2, y1, g1 + 0.2, y1 + 0.2, -0.2, deep + 0.35); for (const x of [g0 - 0.2, g1]) s.box(b.trim.tint('#d9d8d4'), x, y0, x + 0.2, y1, 0, deep + 0.35, 'fs');
  for (let k = 0; k < 2; k++) b.put(s, g0 + ((g1 - g0) * k) / 2, y0, g0 + ((g1 - g0) * (k + 1)) / 2, y1, deep + 0.28, pane('big'), '#c9ccd2', 0.75);
  for (let k = 0; k <= 8; k++) { const x = g0 + ((g1 - g0) * k) / 8; s.rect(b.trim.tint('#b9bcc2'), x - 0.035, y0, x + 0.035, y1, deep + 0.31); } for (const t of [0.25, 0.5, 0.75]) { const y = y0 + (y1 - y0) * t; s.rect(b.trim, g0, y - 0.03, g1, y + 0.03, deep + 0.312); }
  // Dark speckled columns before the doors
  for (let k = 0; k < 8; k++) { const x = g0 + 0.5 + k * ((g1 - g0 - 1) / 7); b.trim.tint('#55525a').pipe(s.p(x, base, 0.9), s.p(x, y0 - 0.2, 0.9), 0.24, 0.24, 12); }
  for (let k = 0; k < 7; k++) { const x = g0 + 0.5 + (k + 0.5) * ((g1 - g0 - 1) / 7); b.put(s, x - 0.7, base, x + 0.7, y0 - 0.3, -1.3, pane('glassdoor'), '#8f9298', 0.7); }
  s.box(b.trim.tint('#b98563'), m - w, 0, m + w, base, -1.4, deep, 'ft');
  // Travertine: walls with flower boxes left and right, the stairs between them
  const S = new Side([STEPS[3][0] + OX, STEPS[3][1] + OY], [STEPS[2][0] + OX, STEPS[2][1] + OY]), L = S.l;
  for (let k = 0; k < 7; k++) S.box(b.trim.tint(k % 2 ? '#d29a74' : STONE), 5.4, 0, L - 5.4, base - k * 0.178, -3.2, -2.3 + k * 0.33, 'ft');
  for (const [a, c] of [[0, 5.4], [L - 5.4, L]]) { S.box(b.trim.tint(STONE), a, 0, c, 0.72, -3.2, 0); S.box(b.trim.tint('#c08660'), a + (a ? 0 : 1.6), 0, c - (a ? 1.6 : 0), 1.5, -3.2, -1.2); S.box(b.trim.tint('#4a3a2a'), a + 0.25, 0.7, c - 0.25, 0.74, -1.05, -0.2, 't'); for (let k = 0; k < 6; k++) { const [x, , z] = S.p(a + 0.6 + k * 0.84, 0, -0.62); b.trim.tint(k % 3 ? '#3f6a30' : '#5d8a3a').lathe(x, 0.7, z, [[0, 0], [0.3, 0.05], [0.36, 0.2], [0.25, 0.36], [0, 0.42]], 9); } }
}
function river(b: Builder, s: Side, H: number) {
  // From the left (north) to the right (south): fins, the hall with its pierced screens over a colonnade, fins
  const a = s.l * 0.27, c = s.l * 0.72, holes: { s0: number; y0: number; s1: number; y1: number }[] = [], hole = (s0: number, y0: number, s1: number, y1: number, p: Parameters<typeof pane>[0], sill = false) => { const h = { s0, y0, s1, y1 }; holes.push(h); b.walls.tint(WHITE); b.window(s, h, p, '#ffffff', VIOLET, { sill }); };
  for (const [from, to] of [[0.8, a - 0.6], [c + 0.6, s.l - 1.2]]) { const n = 5, w = (to - from) / n; for (let k = 0; k <= n; k++) s.box(b.trim.tint(VIOLET), from + k * w - 0.16, 1.25, from + k * w + 0.16, 7.7, 0, 0.26, 'fst'); for (let k = 0; k < n; k++) { const x = from + (k + 0.5) * w; hole(x - 0.4, 2, x + 0.4, 3.4, 'tall'); if (k === 2 || k === 3) hole(x - 0.4, 4.1, x + 0.4, 7.3, 'tall'); else hole(x - 0.4, 5.9, x + 0.4, 7.3, 'tall'); s.box(b.trim.tint('#3f4148'), x - 0.4, 0.45, x + 0.4, 0.9, 0, 0.07, 'f'); } }
  const n = 8, w = (c - a) / n;
  for (let k = 0; k < n; k++) { const x = a + k * w; b.put(s, x + 0.1, 5.05, x + w - 0.1, 7.9, 0.34, pane('pierced')); s.box(b.trim.tint(VIOLET), x - 0.1, 4.6, x + 0.1, 8.1, 0, 0.5, 'fs'); s.box(b.trim, x - 0.13, 1.25, x + 0.13, 4.6, 0.75, 1, 'fs'); if (k === 2 || k === 6) hole(x + w / 2 - 0.6, 1.3, x + w / 2 + 0.6, 3.6, 'glassdoor'); else hole(x + w / 2 - 0.65, 2, x + w / 2 + 0.65, 3.5, 'curtain'); }
  s.box(b.trim.tint(VIOLET), a - 0.2, 4.45, c + 0.2, 5, 0, 1.05); s.box(b.trim, a - 0.2, 7.9, c + 0.2, 8.4, 0, 0.55); s.box(b.trim.tint(PLINTH), a - 0.2, 0, c + 0.2, 1.25, 0, 1.05);
  for (const k of [2, 6]) { const x = a + (k + 0.5) * w; for (let q = 0; q < 7; q++) s.box(b.trim.tint('#a9a6a2'), x - 0.8, 0, x + 0.8, 1.25 - q * 0.178, 1.05, 1.35 + q * 0.3, 'fts'); }
  b.railing(s, a, a + 2 * w, 1.25, 1, { rail: 'bars', railing: '#7f8790' } as never, false); b.railing(s, a + 3 * w, a + 6 * w, 1.25, 1, { rail: 'bars', railing: '#7f8790' } as never, false);
  b.wall(s, 0, s.l, 0, H, holes, WHITE);
  // The terrace over the river, with the turquoise bars of the bridges
  const t0 = a + 0.5, t1 = c - 0.5, out = 7.2, far = 9.6, P = (x: number, y: number, o: number) => s.p(x, y, o);
  s.box(b.trim.tint('#b9b6ac'), t0, -0.32, t1, 0.04, out, far, 'ftsb');
  const rail = (p: V3, q: V3) => { const l = Math.hypot(q[0] - p[0], q[2] - p[2]), m = Math.max(1, Math.round(l / 2.2)), at = (k: number, y: number): V3 => [p[0] + (q[0] - p[0]) * k, y, p[2] + (q[2] - p[2]) * k]; b.metal.tint('#6f7f96'); for (let k = 0; k <= m; k++) b.metal.pipe(at(k / m, 0), at(k / m, 1.12), 0.035, 0.035, 5); b.metal.tint('#a9d6d0'); for (let y = 0; y < 5; y++) b.metal.pipe(at(0, 0.28 + y * 0.19), at(1, 0.28 + y * 0.19), 0.022, 0.022, 4); };
  rail(P(t0, 0, far - 0.1), P(t1, 0, far - 0.1)); rail(P(t0, 0, out), P(t0, 0, far - 0.1)); rail(P(t1, 0, out), P(t1, 0, far - 0.1));
}

/** The lattice mast behind the post office, with its dishes. */
export function mast(b: Builder, x: number, z: number) {
  const q = b.metal.tint('#c9cbcc'), H = 27, y0 = 6, w = (y: number) => 1.5 - (y / H) * 0.85, P = (k: number, y: number): V3 => [x + (k % 3 ? 1 : -1) * w(y), y, z + (k > 1 ? 1 : -1) * w(y)];
  for (let y = y0; y < H; y += 1.75) { q.tint(Math.floor((y - y0) / 5.25) % 2 ? '#e9e9e6' : '#c23a34'); for (let k = 0; k < 4; k++) q.pipe(P(k, y), P(k, Math.min(H, y + 1.75)), 0.07, 0.07, 5); }
  for (let y = y0; y < H; y += 1.75) for (let k = 0; k < 4; k++) { q.tint(Math.floor((y - y0) / 5.25) % 2 ? '#e9e9e6' : '#c23a34'); const n = (k + 1) % 4, t = Math.min(H, y + 1.75); q.pipe(P(k, y), P(n, t), 0.03, 0.03, 4); q.pipe(P(n, y), P(k, t), 0.03, 0.03, 4); q.pipe(P(k, t), P(n, t), 0.03, 0.03, 4); }
  for (const [y, dx, dz, r] of [[17, 1.6, 1.2, 0.95], [21, -1.5, 1.3, 0.8], [23.5, 1.3, -1.2, 0.7], [13.5, 1.6, 1.5, 0.9]]) q.tint('#e4e4e2').lathe(x + dx, y, z + dz, [[0, 0], [r * 0.7, 0.05], [r, 0.3], [r, 0.42], [0, 0.42]], 14);
  q.tint('#c9cbcc').pipe([x, H, z], [x, H + 3.5, z], 0.05, 0.02, 5); b.trim.tint('#e2007a').box(x - 0.5, H - 4.2, z + 1.02, x + 0.5, H - 3.2, z + 1.1);
}

/** Nikola Karev in white stone, looking north over the square. at: the middle of his pedestal. */
export function karev(x: number, z: number) {
  const g = new THREE.Group(), base = new Shape(), m = new Shape(), rock = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), y = 1.12;
  base.tint('#d8d5cc').box(x - 0.95, 0, z - 0.7, x + 0.95, 0.78, z + 0.7, 2); base.tint('#e3e0d8').box(x - 0.72, 0.78, z - 0.5, x + 0.72, y, z + 0.5, 2);
  m.tint('#efeeea'); const R = (r: number, d: number, h: number): [number, number, number] => [r, d, h]; // half width, half depth, height
  // The long coat and the chest as rings with flat faces, the way the sculptor cut them
  const rings = [R(0.3, 0.27, 0.55), R(0.36, 0.3, 0.62), R(0.33, 0.27, 1.05), R(0.31, 0.24, 1.35), R(0.38, 0.27, 1.72), R(0.42, 0.26, 1.95), R(0.36, 0.22, 2.1), R(0.13, 0.13, 2.2), R(0.11, 0.12, 2.3)], N = 10, P = (k: number, i: number): V3 => { const [w, d, h] = rings[i], a = ((k + 0.5) / N) * Math.PI * 2; return [x + Math.cos(a) * w, y + h, z + Math.sin(a) * d]; };
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < N; k++) m.quad(P(k + 1, i - 1), P(k, i - 1), P(k, i), P(k + 1, i));
  for (let k = 0; k < N; k++) m.tri(P(k, 0), P(k + 1, 0), [x, y + 0.55, z]);
  for (const s of [-1, 1]) { m.pipe([x + s * 0.13, y + 0.04, z - 0.04], [x + s * 0.13, y + 0.7, z], 0.105, 0.13, 8); m.box(x + s * 0.13 - 0.09, y, z - 0.3, x + s * 0.13 + 0.09, y + 0.12, z + 0.08); }
  m.box(x - 0.5, y, z + 0.02, x + 0.5, y + 0.28, z + 0.42); // the block that holds him from behind
  m.pipe([x + 0.4, y + 1.95, z], [x + 0.46, y + 1.45, z - 0.04], 0.115, 0.095, 8); m.pipe([x + 0.46, y + 1.46, z - 0.02], [x + 0.18, y + 1.5, z - 0.34], 0.095, 0.07, 8, true); m.pipe([x - 0.4, y + 1.95, z], [x - 0.48, y + 1.4, z + 0.02], 0.115, 0.095, 8); m.pipe([x - 0.48, y + 1.42, z + 0.02], [x - 0.46, y + 0.9, z - 0.06], 0.095, 0.065, 8, true);
  m.lathe(x + 0.2, y + 1.46, z - 0.38, [[0, 0], [0.17, 0.02], [0.17, 0.05], [0.1, 0.07], [0.09, 0.17], [0, 0.18]], 10); // the hat in his hand
  m.lathe(x, y + 2.26, z - 0.02, [[0, 0], [0.09, 0.03], [0.125, 0.13], [0.135, 0.23], [0.115, 0.33], [0, 0.39]], 10); m.lathe(x, y + 2.27, z - 0.1, [[0, 0], [0.07, 0.02], [0.085, 0.09], [0, 0.13]], 8); m.box(x - 0.018, y + 2.44, z - 0.18, x + 0.018, y + 2.52, z - 0.12); m.box(x - 0.09, y + 2.53, z - 0.155, x + 0.09, y + 2.56, z - 0.1);
  g.add(base.mesh(rock), m.mesh(rock));
  const sign = drawn(512, 192, (c) => { c.fillStyle = '#d8d5cc'; c.fillRect(0, 0, 512, 192); c.fillStyle = '#6d6a62'; c.textAlign = 'center'; c.font = '700 66px Arial, sans-serif'; c.fillText('НИКОЛА КАРЕВ', 256, 82); c.fillText('1877-1905', 256, 158); });
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.656).rotateY(Math.PI).translate(x, 0.4, z - 0.705), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.85 })));
  return g;
}

/** The busts of Љупчо Сантов and Раде Кратовче beside the culture centre: white pillars, a dark slab between them, a marble step. */
export function busts(x: number, z: number, stone: Shape, bronze: Shape) {
  stone.tint('#e9e8e4').box(x - 2.3, 0, z - 0.55, x + 2.3, 0.24, z + 0.55, 2); stone.tint('#53585f').box(x - 1.05, 0.24, z - 0.16, x + 1.05, 0.95, z + 0.06, 2);
  for (const s of [-1.45, 1.45]) { stone.tint('#f0efeb').box(x + s - 0.32, 0.24, z - 0.3, x + s + 0.32, 1.62, z + 0.3, 2); stone.tint('#f6f5f2').box(x + s - 0.37, 1.62, z - 0.35, x + s + 0.37, 1.7, z + 0.35, 2); bronze.tint('#5a5a44'); bronze.lathe(x + s, 1.7, z, [[0.14, 0], [0.3, 0.12], [0.27, 0.24], [0.1, 0.34], [0.09, 0.42], [0.13, 0.5], [0.16, 0.62], [0.13, 0.78], [0, 0.85]], 12); }
}
