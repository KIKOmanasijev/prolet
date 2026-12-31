/**
 * The two places that were rebuilt from pictures of June 2026 (looked at only, see art/town-notes.md): the foot of ул. АСНОМ
 * beside Тошо Комерц, and ул. Маршал Тито from NLB to the roundabout. Streets and kerbs come from shared/; this is what stands
 * and lies on them. Metres from Prolet.
 */
import * as THREE from 'three';
import { heightAt } from '../../shared/heights.js';
import { WEST_RING } from '../../shared/vlahov.js';
import { BILLBOARD, bay, kerbAt, RING, ROUND, SLANT } from '../../shared/walk.js';
import { OX, OY, type Pt } from '../../shared/world.js';
import { drawn, surface } from './assets.js';
import { bend, levelled } from './land.js';
import { Shape, type V3 } from './shape.js';

const UP = 0.016;
/** The middle of ул. АСНОМ, and a spot so many metres to its south side. */
const asnom = (x: number, o = 0): Pt => [x, -117 - (x - 35) * 0.0508 + o];

export function corners() {
  const g = new THREE.Group(), iron = new Shape(), stone = new Shape(), wood = new Shape(), leaf = new Shape(), paint = new Shape(), signs = new Shape();
  const at = ([x, y]: Pt, h = 0): V3 => [x + OX, h, y + OY];
  const wall = (q: Shape, a: Pt, b: Pt, w: number, y0: number, y1: number) => q.beam(a[0] + OX, a[1] + OY, b[0] + OX, b[1] + OY, w, y0, y1, 2);
  /** Level pieces along a slope. */
  const steps = (q: Shape, from: number, to: number, long: number, make: (x: number, e: number) => void) => { for (let x = from; x < to; x += long) levelled([q], heightAt(x + long + OX, asnom(x)[1] + OY), () => make(x, x + long)); };

  /* ---- ул. АСНОМ, north side: a stair with a rail, a garden behind a low wall, fences and vines ---- */
  steps(stone, 36.2, 55.4, 0.8, (x, e) => { stone.tint(Math.round(x * 5) % 3 ? '#aaa495' : '#9d9788'); const [, y] = asnom(x, -3.35); stone.box(x + OX, -0.6, y - 1.5 + OY, e + 0.04 + OX, 0.02, y + OY, 2); });
  iron.tint('#8f969c'); for (let x = 36.4; x < 55; x += 1.9) { const a = at(asnom(x, -3.5)), b = at(asnom(Math.min(55.3, x + 1.9), -3.5)); iron.pipe(a, [a[0], 1.02, a[2]], 0.026, 0.026, 6); for (const h of [0.55, 1.02]) iron.pipe([a[0], h, a[2]], [b[0], h, b[2]], 0.024, 0.024, 6); }
  stone.tint('#9b9484'); for (let x = 40; x < 56; x += 2) wall(stone, asnom(x, -5), asnom(x + 2, -5), 0.22, -0.4, 0.5 + (x % 4 ? 0.12 : 0));
  stone.tint('#b0a58f'); wall(stone, [47.5, -124.4], [60, -125], 0.25, -0.5, 1.35); wall(stone, [47.5, -124.4], [47.6, -128], 0.25, -1.5, 1.35);
  for (let x = 47.7; x < 54.4; x += 0.17) wood.tint(['#a3532e', '#984a28', '#ad5c34'][Math.floor(x * 7) % 3]).box(x + OX, 1.35, -124.46 - (x - 47.5) * 0.048 + OY, x + 0.12 + OX, 2.3, -124.42 - (x - 47.5) * 0.048 + OY);
  leaf.tint('#3f7a3a'); wall(leaf, [54.6, -124.75], [60, -125], 0.05, 1.35, 2.7); wall(leaf, [62, -124.4], [90, -125.6], 0.06, 0.1, 1.8);
  // A gate of pallets and rusty sheets at the bottom
  for (let x = 35.4; x < 38.6; x += 0.26) wood.tint(Math.floor(x * 9) % 2 ? '#8d7a60' : '#7b6a53').box(x + OX, 0.05, -123.32 + OY, x + 0.19 + OX, 1.25 + ((x * 7) % 1) * 0.12, -123.28 + OY); wood.tint('#4d5a66').box(38.7 + OX, 0, -123.4 + OY, 41.2 + OX, 1.5, -123.35 + OY); wood.tint('#5a4a3e').box(41.3 + OX, 0, -123.6 + OY, 43.4 + OX, 1.6, -123.55 + OY);
  // A vine on a frame over the garden
  for (const x of [43.5, 46.5]) for (const y of [-125.2, -123.4]) iron.tint('#6f6a60').pipe(at([x, y]), at([x, y], 2.5), 0.03, 0.03, 5);

  /* ---- south side: a low wall with a red post, the tin lean-to of the little shop ---- */
  stone.tint('#8f897b'); for (let x = 43; x < 61; x += 2) wall(stone, asnom(x, 3.75), asnom(x + 2, 3.75), 0.24, -0.5, 0.95);
  wood.tint('#8e2b22').box(42.6 + OX, -0.2, asnom(42.8, 3.75)[1] - 0.16 + OY, 43.05 + OX, 1.45, asnom(42.8, 3.75)[1] + 0.16 + OY);
  iron.tint('#b9bdc0'); for (let x = 43.4; x < 60; x += 2.1) { const a = at(asnom(x, 3.75)), b = at(asnom(x + 2.1, 3.75)); iron.pipe([a[0], 0.9, a[2]], [a[0], 1.75, a[2]], 0.022, 0.022, 5); for (const h of [1.3, 1.7]) iron.pipe([a[0], h, a[2]], [b[0], h, b[2]], 0.014, 0.014, 4); }
  levelled([wood], heightAt(40 + OX, -109 + OY), () => { for (let k = 0; k < 9; k++) { const x = 41.9 + k * 0.95; wood.tint(k % 2 ? '#8b2f28' : '#7d2a24').quad(at([x, -110.6], 2.6), at([x + 0.95, -110.75], 2.6), at([x + 0.95, -113.2], 2.05), at([x, -113.05], 2.05)); wood.quad(at([x + 0.95, -110.75], 2.58), at([x, -110.6], 2.58), at([x, -113.05], 2.03), at([x + 0.95, -113.2], 2.03)); } });

  /* ---- the road itself: a drain across, manholes, stop lines, tar in the joints ---- */
  const quad = (a: Pt, b: Pt, c: Pt, d: Pt, y = UP) => paint.quad(at(a, y), at(b, y), at(c, y), at(d, y));
  const line = (a: Pt, b: Pt, w: number, y = UP) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * w / 2, ny = ((b[0] - a[0]) / l) * w / 2; quad([a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny], y); };
  paint.tint('#2a2a28'); line(asnom(43.6, -3), asnom(43.6, 3), 0.42); paint.tint('#8d8f90'); for (let o = -2.95; o < 3; o += 0.13) line(asnom(43.42, o), asnom(43.78, o), 0.05, UP + 0.004);
  paint.tint('#cfccc2'); line(asnom(38.7, -2.8), asnom(38.7, 2.6), 0.42); line([30.5, -99.2], [35.4, -100.1], 0.4);
  const cover = (x: number, y: number, r = 0.36) => { for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2, b = ((k + 1) / 18) * Math.PI * 2, P = (t: number, q: number): Pt => [x + Math.cos(t) * q, y + Math.sin(t) * q]; for (const [q, c, h] of [[r + 0.06, '#7f7a70', UP], [r, '#4c4744', UP + 0.004], [r * 0.7, '#5a5450', UP + 0.007]] as const) { paint.tint(c); paint.tri(at([x, y], h), at(P(b, q), h), at(P(a, q), h)); } } };
  cover(...asnom(41.6, 0.9)); cover(34.2, -112.4); cover(-44.6, 33); cover(-43.8, 12); cover(-52.2, 62.5); cover(-61, 91);
  paint.tint('#6a6862'); for (const [a, b] of [[[-42.2, 18], [-45.4, 23.5]], [[-45, 22.6], [-46.2, 24.6]], [[-41.6, 22], [-46.9, 23]], [[31.6, -108.6], [35.2, -101]], [[29.6, -112], [33.4, -100.4]], [[-46.8, -14], [-41, -13]]] as [Pt, Pt][]) line(a, b, 0.13, UP - 0.004);

  /* ---- ул. Маршал Тито: hatched corner, slanted bays, two lanes with arrows, what is left of a yellow zigzag ---- */
  const dir: Pt = [Math.sin(SLANT.a), -Math.cos(SLANT.a)], white = '#dddbd2', edge = (y: number): Pt => [kerbAt(y) - 4.35, y];
  paint.tint(white);
  for (let i = 0; i <= SLANT.bays; i++) { const y = SLANT.from + i * SLANT.step, k: Pt = [kerbAt(y) - 0.12, y]; line(k, [k[0] - dir[0] * SLANT.long, k[1] - dir[1] * SLANT.long], 0.12); }
  for (let y = 24.4; y < 44; y += 1.5) line(edge(y), edge(y + 0.9), 0.11);
  { const a: Pt = [-37, 13.4], b = edge(23.5); line(a, b, 0.16); line(b, edge(24.4), 0.16); for (let k = 1; k < 9; k++) { const t = k / 9, p: Pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; let q = p, n = 0; while (q[0] < kerbAt(q[1]) - 0.2 && n++ < 60) q = [q[0] + 0.1, q[1] + 0.035]; line(p, q, 0.34); } }
  const mid = (y: number): Pt => [-44.35 - (y - 26) * 0.108, y]; for (let y = 12; y < 52; y += 4.2) line(mid(y), mid(y + 2), 0.12);
  const arrow = (x: number, y: number, side: number) => { line([x, y - 1.6], [x - 0.1, y + 0.5], 0.16); line([x - 0.1, y + 0.45], [x - 0.1 - side * 0.75, y + 0.95], 0.16); const e: Pt = [x - 0.1 - side * 0.7, y + 0.92]; paint.tri(at([e[0], e[1] - 0.38], UP), at([e[0] - side * 0.75, e[1] + 0.3], UP), at([e[0], e[1] + 0.42], UP)); paint.tri(at([e[0], e[1] + 0.42], UP), at([e[0] - side * 0.75, e[1] + 0.3], UP), at([e[0], e[1] - 0.38], UP)); };
  arrow(-44, 41.5, -1); arrow(-47.4, 41.5, 1); arrow(-44.6, 48.6, -1); arrow(-48.2, 48.6, 1);
  paint.tint('#d2a63a'); line([-46.35, 27.9], [-47.95, 25.3], 0.2); line([-47.95, 25.3], [-45.9, 24.4], 0.2); line([-46.35, 27.9], [-48.3, 30.6], 0.2); line([-48.3, 30.6], [-46.7, 33.2], 0.2);

  /* ---- the roundabout: white stones, a kerb in black and orange one can drive over, shrubs in pots, one tall lamp ---- */
  const pebbles = new Shape(); for (const { x: rx, y: ry, r } of [ROUND, WEST_RING]) { const N = 54, P = (a: number, q: number, h: number): V3 => [rx + OX + Math.cos(a) * q, h, ry + OY + Math.sin(a) * q];
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2, b = ((k + 1) / N) * Math.PI * 2; stone.tint(k % 2 ? '#d98a50' : '#3f3e3d'); stone.quad(P(b, r + 0.05, 0.0), P(a, r + 0.05, 0.0), P(a, r - 0.12, 0.1), P(b, r - 0.12, 0.1)); stone.quad(P(b, r - 0.12, 0.1), P(a, r - 0.12, 0.1), P(a, r - 1, 0.2), P(b, r - 1, 0.2)); stone.tint('#6a6864').quad(P(b, r - 1, 0.2), P(a, r - 1, 0.2), P(a, r - 1.12, 0.26), P(b, r - 1.12, 0.26));
    for (const [q0, q1, h0, h1] of [[r - 1.12, 3.6, 0.22, 0.36], [3.6, 1.6, 0.36, 0.42], [1.6, 0, 0.42, 0.44]]) { const i = pebbles.uv.length; pebbles.quad(P(b, q0, h0), P(a, q0, h0), P(a, q1, h1), P(b, q1, h1)); [P(b, q0, h0), P(a, q0, h0), P(a, q1, h1), P(b, q1, h1)].forEach((p, j) => { pebbles.uv[i + j * 2] = p[0]; pebbles.uv[i + j * 2 + 1] = p[2]; }); }
  }
  for (let k = 0; k < 13; k++) {
    const a = k * 2.4, q = 1.6 + (k % 4) * 1.05, [x, , z] = P(a, q, 0), h = 0.4, s = 0.3 + (k % 3) * 0.05; stone.tint(k % 2 ? '#a8623f' : '#4f4f50').lathe(x, h - 0.05, z, [[s * 0.75, 0], [s, 0.34], [s * 1.08, 0.36], [s * 0.9, 0.38], [0, 0.33]], 14);
    const c = k % 5 === 1 ? '#6b2f3c' : ['#4c7a34', '#5d8a3a', '#3f6a30'][k % 3]; if (k % 3 === 1) wood.tint('#6b543c').pipe([x, h + 0.2, z], [x, h + 0.95, z], 0.025, 0.02, 5);
    for (let j = 0; j < 80; j++) { const u = Math.sin(j * 12.9 + k * 7.1) * 0.5 + 0.5, v = Math.sin(j * 78.2 + k * 3.3) * 0.5 + 0.5, t = j * 2.4, up = k % 3 === 1 ? 0.85 : 0.28, R = (0.16 + 0.3 * v) * Math.sqrt(u + 0.15), X = x + Math.cos(t) * R, Z = z + Math.sin(t) * R, Y = h + up + v * 0.55, d = 0.055 + u * 0.035; leaf.tint(c); leaf.tri([X - Math.sin(t) * d, Y, Z + Math.cos(t) * d], [X + Math.sin(t) * d, Y + d * 0.4, Z - Math.cos(t) * d], [X + Math.cos(t) * d, Y + d * 1.5, Z + Math.sin(t) * d]); }
  }
  { const [x, , z] = P(0, 0, 0); iron.tint('#9ba6ae').lathe(x, 0.3, z, [[0.26, 0], [0.24, 0.5], [0.13, 0.8]], 12); iron.pipe([x, 0.9, z], [x, 10.6, z], 0.12, 0.06, 9); for (let k = 0; k < 5; k++) { const a = k * 1.2566, Q = (q: number, h: number): V3 => [x + Math.cos(a) * q, h, z + Math.sin(a) * q]; iron.tint('#9ba6ae'); const arc: [number, number][] = [[0, 9.7], [0.55, 10.4], [1.15, 10.85], [1.75, 10.95], [2.3, 10.75]]; for (let j = 1; j < arc.length; j++) iron.pipe(Q(...arc[j - 1]), Q(...arc[j]), 0.035, 0.03, 6); iron.pipe(Q(0.06, 8.7), Q(0.9, 10.6), 0.018, 0.018, 4); iron.tint('#d9dcdc').pipe(Q(2.05, 10.78), Q(2.75, 10.62), 0.1, 0.14, 8, true); } }
  }

  /* ---- the roundabout at Тодосија Паунов: a worn wall of small stones around a lawn, thujas and junipers, cobbles one can drive over ---- */
  const lawn = new Shape(), sett = new Shape(), green = new Shape(), rnd = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  {
    const { x: cx, y: cy, r: R, stones } = RING, M = 72, Q = (a: number, q: number, h: number): V3 => [cx + OX + Math.cos(a) * q, h, cy + OY + Math.sin(a) * q];
    const lay = (s: Shape, p: V3[], uv: number[]) => { const i = s.uv.length; s.quad(p[0], p[1], p[2], p[3]); uv.forEach((v, k) => { s.uv[i + k] = v; }); };
    for (let k = 0; k < M; k++) {
      const a = (k / M) * Math.PI * 2, b = ((k + 1) / M) * Math.PI * 2, u = k * 0.75, w = (k + 1) * 0.75;
      for (let c = 0; c < 3; c++) for (let j = 0; j < 3; j++) { const p = a + ((b - a) * j) / 3, q = a + ((b - a) * (j + 1)) / 3; stone.tint(['#5f564d', '#6d6257', '#544c45', '#776b5e'][Math.floor(rnd(k * 9 + c * 3 + j) * 4)]).quad(Q(q, R, c * 0.125), Q(p, R, c * 0.125), Q(p, R, c * 0.125 + 0.125), Q(q, R, c * 0.125 + 0.125)); }
      stone.tint(['#9a9184', '#a39a8c', '#90877b'][k % 3]).quad(Q(b, R + 0.05, 0.36), Q(a, R + 0.05, 0.36), Q(a, R + 0.05, 0.47), Q(b, R + 0.05, 0.47)); stone.quad(Q(b, R + 0.05, 0.47), Q(a, R + 0.05, 0.47), Q(a, R - 0.33, 0.47), Q(b, R - 0.33, 0.47));
      for (const [q0, q1, h0, h1] of [[R - 0.33, 4, 0.45, 0.66], [4, 0, 0.66, 0.78]]) { const p = [Q(b, q0, h0), Q(a, q0, h0), Q(a, q1, h1), Q(b, q1, h1)]; lay(lawn, p, p.flatMap((v) => [v[0] / 2.6, v[2] / 2.6])); }
      for (let q = R; q < stones - 0.1; q += 0.8) lay(sett, [Q(b, q + 0.8, 0.02), Q(a, q + 0.8, 0.02), Q(a, q, 0.02), Q(b, q, 0.02)], [w, q + 0.8, u, q + 0.8, u, q, w, q]);
      paint.tint(white).quad(Q(b, stones + 0.32, UP), Q(a, stones + 0.32, UP), Q(a, stones + 0.18, UP), Q(b, stones + 0.18, UP));
    }
    /** Small sprays all over a round or pointed body; the dark core keeps the light out. */
    const shrub = (dx: number, dy: number, r: number, tall: number, tip: number, n: number, tones: string[], base = 0.6) => {
      const x = cx + dx + OX, z = cy + dy + OY, wide = (t: number) => r * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)) ** 0.7 * (1 - t * tip);
      green.tint('#1c2a16').lathe(x, base, z, Array.from({ length: 9 }, (_, i): [number, number] => [wide(i / 8) * 0.86, (i / 8) * tall * 0.96]), 12);
      for (let i = 0; i < n; i++) { const t = Math.sqrt(rnd(i + dx * 7)) * 0.98, h = tip > 0.5 ? 1 - Math.sqrt(1 - t * t * 0.96) * 0.999 : t, y = rnd(i * 3.7 + dy) * 0.97, a = i * 2.39996, q = wide(y) * (0.86 + h * 0.2), s = 0.09 + rnd(i * 5.1) * 0.12, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, Y = base + y * tall, sx = -Math.sin(a) * s, sz = Math.cos(a) * s, out = tip > 0.5 ? 0.08 : 0.2; green.tint(tones[Math.floor(rnd(i * 1.9) * tones.length)]).tri([X - sx, Y - s * 0.5, Z - sz], [X + Math.cos(a) * out, Y + s * (tip > 0.5 ? 2.6 : 1.1), Z + Math.sin(a) * out], [X + sx, Y - s * 0.5, Z + sz]); }
    };
    const dark = ['#2f4a22', '#3a5a28', '#28401e', '#456a30'], fresh = ['#5e8a34', '#6f9c3a', '#4c7630', '#82ad45'];
    for (const [x, y, r, h] of [[-2.1, 0.3, 0.75, 4.6], [-0.2, 0.7, 0.95, 5.6], [0.4, -0.9, 0.8, 5.0], [1.9, 0.2, 0.85, 5.1], [-1.1, -1.2, 0.7, 4.3]]) shrub(x, y, r, h, 0.72, 1500, dark, 0.7);
    for (const [x, y, r, h] of [[0, 2.9, 1.25, 1.35], [-3.2, 1.6, 1.1, 1.1], [3.2, 1.5, 1.2, 1.15], [-3, -1.4, 1.15, 1.15], [3, -1.5, 1.05, 1.05], [0.3, -3, 1.2, 1.2]]) shrub(x, y, r, h, 0.25, 900, dark);
    for (const [x, y, r, h] of [[-1.8, 3.3, 1.3, 0.7], [2, 3.2, 1.45, 0.72], [4.5, 0, 1.2, 0.65], [-4.4, 0.1, 1.2, 0.6], [-1.6, -3.4, 1.2, 0.62], [2.1, -3.1, 1.3, 0.66]]) shrub(x, y, r, h, 0.2, 800, fresh, 0.55);
  }

  /* ---- road signs: no entry, zebra, priority, roundabout; turned towards whoever comes along ---- */
  const face = (x: number, y: number, z: number, a: number) => (u: number, v: number, o: number): V3 => [x + Math.cos(a) * u + Math.sin(a) * o, y + v, z - Math.sin(a) * u + Math.cos(a) * o];
  const PIC = ['stop', 'zebra', 'main', 'round', 'halt'] as const, pics = drawn(640, 128, (c) => {
    c.clearRect(0, 0, 640, 128); const disc = (x: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(x, 64, r, 0, 7); c.fill(); };
    disc(64, 60, '#f2f1ec'); disc(64, 57, '#c9242b'); c.fillStyle = '#f6f5f0'; c.fillRect(20, 51, 88, 26);
    c.fillStyle = '#f2f1ec'; c.fillRect(132, 4, 120, 120); c.fillStyle = '#1f57b4'; c.fillRect(136, 8, 112, 112); c.fillStyle = '#f6f5f0'; c.beginPath(); c.moveTo(192, 18); c.lineTo(240, 108); c.lineTo(144, 108); c.fill(); c.fillStyle = '#17181b'; c.beginPath(); c.arc(193, 47, 6, 0, 7); c.fill(); c.lineWidth = 7; c.strokeStyle = '#17181b'; c.beginPath(); c.moveTo(192, 55); c.lineTo(190, 76); c.lineTo(180, 94); c.moveTo(190, 76); c.lineTo(203, 94); c.moveTo(180, 72); c.lineTo(191, 60); c.lineTo(204, 71); c.stroke(); for (let k = 0; k < 5; k++) c.fillRect(158 + k * 15, 98, 8, 8);
    c.save(); c.translate(320, 64); c.rotate(Math.PI / 4); c.fillStyle = '#f2f1ec'; c.fillRect(-43, -43, 86, 86); c.fillStyle = '#e8a21f'; c.fillRect(-29, -29, 58, 58); c.restore();
    disc(448, 60, '#f2f1ec'); disc(448, 57, '#1f57b4'); c.strokeStyle = c.fillStyle = '#f6f5f0'; c.lineWidth = 10; for (let k = 0; k < 3; k++) { const a = k * 2.094; c.beginPath(); c.arc(448, 64, 30, a, a + 1.35); c.stroke(); c.save(); c.translate(448 + Math.cos(a + 1.5) * 30, 64 + Math.sin(a + 1.5) * 30); c.rotate(a + 1.5 + Math.PI / 2); c.beginPath(); c.moveTo(13, 0); c.lineTo(-6, -13); c.lineTo(-6, 13); c.fill(); c.restore(); }
    disc(576, 60, '#c9242b'); disc(576, 46, '#1f57b4'); c.strokeStyle = '#c9242b'; c.lineWidth = 12; c.beginPath(); c.moveTo(544, 32); c.lineTo(608, 96); c.moveTo(608, 32); c.lineTo(544, 96); c.stroke();
  });
  /** to: the way it looks, 0 south, π/2 east. */
  const sign = (x: number, y: number, to: number, list: (typeof PIC)[number][], h = 2.9) => {
    const X = x + OX, Z = y + OY; iron.tint('#8f959b').pipe([X, 0, Z], [X, h, Z], 0.032, 0.032, 6);
    list.forEach((k, i) => { const i0 = PIC.indexOf(k), P = face(X, h - 0.32 - i * 0.68, Z, to), s = k === 'main' ? 0.42 : 0.33; signs.quad(P(-s, -s, 0.045), P(s, -s, 0.045), P(s, s, 0.045), P(-s, s, 0.045), [i0 / PIC.length + 0.002, 0.004, (i0 + 1) / PIC.length - 0.002, 0.996]); iron.tint('#7d8287'); if (k === 'zebra') iron.quad(P(s, -s, 0.04), P(-s, -s, 0.04), P(-s, s, 0.04), P(s, s, 0.04)); else for (let j = 0; j < 14; j++) { const a = (j / 14) * Math.PI * 2, b = ((j + 1) / 14) * Math.PI * 2, q = k === 'main' ? 0.28 : 0.3; iron.tri(P(0, 0, 0.04), P(Math.cos(b) * q, Math.sin(b) * q, 0.04), P(Math.cos(a) * q, Math.sin(a) * q, 0.04)); } });
  };
  const S = 0, E = Math.PI / 2, No = Math.PI, We = -Math.PI / 2;
  sign(-49.6, -5.2, 2.2, ['stop'], 3.1); sign(-51.1, 42.5, No, ['round', 'zebra']); sign(-52.6, 57.2, S, ['stop']); sign(-41.6, 58.4, S, ['stop']); sign(36.2, -101.4, S, ['main', 'zebra'], 3.1); sign(23.5, -135, S, ['zebra']); sign(39.2, -120.9, We, ['zebra']); void E;
  // No stopping: a stand on the ground beside the crossing south of the roundabout
  sign(98.3, 100.6, -2.36, ['halt'], 1.48); { const [ax, ay, bx, by] = [98.3 + OX, 100.6 + OY, 97.8 + OX, 101.6 + OY]; iron.tint('#a9926a').pipe([bx, 0, by], [bx, 0.8, by], 0.025, 0.025, 6); iron.pipe([ax, 0.75, ay], [bx, 0.75, by], 0.02, 0.02, 6); for (const [x, y] of [[ax, ay], [bx, by]]) iron.pipe([x - 0.3, 0.03, y - 0.18], [x + 0.3, 0.03, y + 0.18], 0.025, 0.025, 6); }

  /* ---- poles and the many wires over the street ---- */
  const pole: [number, number, number][] = [[22.8, -111.5, 9], [35.6, -122.7, 8.4], [46.9, -113.2, 8.4], [57.5, -122.6, 8], [19.1, -128, 8.6], [39.6, -88, 8.4], [71, -122.8, 8]];
  for (const [x, y, h] of pole) { wood.tint('#6d5c4a').pipe(at([x, y]), at([x, y], h), 0.15, 0.1, 8); iron.tint('#5d6064').box(x + OX - 0.7, h - 0.5, y + OY - 0.04, x + OX + 0.7, h - 0.42, y + OY + 0.04); }
  { const [x, y] = pole[0]; iron.tint('#b9b5ab').box(x + OX - 0.22, 2.6, y + OY + 0.14, x + OX + 0.22, 3.2, y + OY + 0.34); }
  const wire = (i: number, j: number, n: number) => { const [ax, ay, ah] = pole[i], [bx, by, bh] = pole[j], ha = heightAt(ax + OX, ay + OY), hb = heightAt(bx + OX, by + OY); iron.tint('#1f2124'); for (let q = 0; q < n; q++) { const o = (q % 3) * 0.55 - 0.55, d = Math.floor(q / 3) * 0.35, K = 8, W = (t: number): V3 => { const x = ax + (bx - ax) * t + o + OX, z = ay + (by - ay) * t + OY; return [x, ah + ha + (bh + hb - ah - ha) * t - 0.42 - d - Math.sin(Math.PI * t) * (0.5 + 0.12 * q) - heightAt(x, z), z]; }; for (let k = 0; k < K; k++) iron.pipe(W(k / K), W((k + 1) / K), 0.011, 0.011, 3); } };
  wire(0, 1, 6); wire(1, 2, 4); wire(2, 3, 5); wire(3, 6, 4); wire(0, 4, 5); wire(0, 5, 5); wire(0, 2, 3);

  /* ---- the advertisement on the billboard at the corner of the culture centre ---- */
  const ad = drawn(768, 400, (c) => { const f = c.createLinearGradient(0, 0, 768, 400); f.addColorStop(0, '#e0262b'); f.addColorStop(1, '#b3151c'); c.fillStyle = f; c.fillRect(0, 0, 768, 400); c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(560, 260, 210, 0, 7); c.fill(); c.fillStyle = '#17181b'; c.beginPath(); c.ellipse(560, 345, 190, 34, 0, 0, 7); c.fill(); c.fillRect(490, 70, 76, 250); c.fillStyle = '#2f3338'; c.fillRect(498, 80, 60, 220); c.fillStyle = '#f7f6f2'; c.font = '700 54px Arial, sans-serif'; ['СЕКОГАШ', 'ПОВЕЌЕ', 'ЗА ТЕБЕ'].forEach((t, i) => c.fillText(t, 44, 96 + i * 60)); c.font = '900 92px Arial, sans-serif'; c.fillText('999', 590, 210); c.font = '700 30px Arial, sans-serif'; c.fillText('ден.', 700, 244); });
  const poster = new Shape(); { const x = BILLBOARD[0] + OX, z = BILLBOARD[1] + OY; for (const s of [-1, 1]) { const o = 0.16 * s, q = (u: number, y: number): V3 => [x + 1.5 * u + o * 0.78, y, z - 1.875 * u + o * 0.62]; if (s > 0) poster.quad(q(-1, 3.14), q(1, 3.14), q(1, 5.56), q(-1, 5.56)); else poster.quad(q(1, 3.14), q(-1, 3.14), q(-1, 5.56), q(1, 5.56)); } }

  const rough = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }), steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.45 });
  const worn = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  const chips = drawn(256, 256, (c) => { c.fillStyle = '#b9b8b2'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { const f = (k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, x = f(1) * 256, y = f(2) * 256, s = 3 + f(3) * 5, l = 172 + f(4) * 83; for (const dx of [0, 256, -256]) for (const dy of [0, 256, -256]) { if (x + dx < -9 || x + dx > 265 || y + dy < -9 || y + dy > 265) continue; c.fillStyle = 'rgba(70,68,64,.55)'; c.beginPath(); c.ellipse(x + dx + 1, y + dy + 1.4, s, s * 0.72, f(5) * 3, 0, 7); c.fill(); c.fillStyle = `rgb(${l},${l},${l - 5})`; c.beginPath(); c.ellipse(x + dx, y + dy, s, s * 0.7, f(5) * 3, 0, 7); c.fill(); } } });
  chips.wrapS = chips.wrapT = THREE.RepeatWrapping; chips.repeat.set(0.55, 0.55);
  bend(paint, 2.5); bend(stone); bend(iron); bend(leaf); void bay;
  const cobbles = drawn(256, 256, (c) => { c.fillStyle = '#5d584c'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) for (const dx of [0, 256]) { const l = 118 + rnd(x + y * 8 + 3) * 50, w = 28 + rnd(x * 3 + y) * 2; c.fillStyle = `rgb(${l},${l - 5},${l - 12})`; c.beginPath(); c.roundRect(x * 32 + (y % 2) * 16 + 2 - dx, y * 32 + 2, w, w, 7); c.fill(); c.fillStyle = 'rgba(255,250,235,.10)'; c.beginPath(); c.roundRect(x * 32 + (y % 2) * 16 + 5 - dx, y * 32 + 4, w - 9, w - 14, 5); c.fill(); } });
  cobbles.wrapS = cobbles.wrapT = THREE.RepeatWrapping; bend(sett, 2);
  const turf = surface('leafy_grass'); turf.map.wrapS = turf.map.wrapT = THREE.RepeatWrapping;
  g.add(lawn.mesh(new THREE.MeshStandardMaterial({ map: turf.map, color: new THREE.Color(0.62, 0.92, 0.4), roughness: 1 })), sett.mesh(new THREE.MeshStandardMaterial({ map: cobbles, roughness: 0.92 }), false), green.mesh(rough));
  const under = paint.mesh(worn, false); under.renderOrder = 1;
  g.add(iron.mesh(steel), stone.mesh(rough), wood.mesh(rough), leaf.mesh(rough), under, pebbles.mesh(new THREE.MeshStandardMaterial({ map: chips, roughness: 0.9, side: THREE.DoubleSide }), false), signs.mesh(new THREE.MeshStandardMaterial({ map: pics, alphaTest: 0.5, roughness: 0.4 }), false), poster.mesh(new THREE.MeshStandardMaterial({ map: ad, roughness: 0.5 }), false));
  return g;
}
