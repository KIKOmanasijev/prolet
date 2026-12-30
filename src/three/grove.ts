/** The small park beside the culture centre: slabs, low walls, long tables, the picket fence and the wooden playground. Where: shared/grove.ts. */
import * as THREE from 'three';
import { BARS, BOARDS, HOUSE, LEDGES, LODGE, PICKETS, SEESAW, SLIDE, SQUARES, STROLL } from '../../shared/grove.js';
import { OX, OY, type Pt } from '../../shared/world.js';
import { surface } from './assets.js';
import { bend } from './land.js';
import { many, Shape, type V3 } from './shape.js';

/** The planks in the photo are dark; this makes them pine. */
const LIGHT = new THREE.Color(2.5, 3.1, 3);

export function grove() {
  const g = new THREE.Group(), wood = new Shape(), solid = new Shape(), steel = new Shape(), stone = new Shape();
  const PINE = ['#c98644', '#bf7b3b', '#d2914f'], BROWN = ['#7d4523', '#73401f', '#874c28'];

  /* ---- dark bands that divide the pale slabs of the walkway ---- */
  const across = (y: number) => { const xs: number[] = []; for (let i = 0, j = STROLL.length - 1; i < STROLL.length; j = i++) { const [ax, ay] = STROLL[j], [bx, by] = STROLL[i]; if (ay > y !== by > y) xs.push(ax + ((bx - ax) * (y - ay)) / (by - ay)); } return [Math.min(...xs), Math.max(...xs)]; };
  stone.tint('#c9c2b6'); for (let y = -160; y > -232; y -= 6.6) { const [a, b] = across(y); if (SQUARES.some((q) => Math.abs(q[1] - y - 1) < 2.6)) continue; for (let x = a + 0.3; x < b - 0.2; x += 1.5) { const e = Math.min(b - 0.1, x + 1.5), s = 0.27; stone.sheet([x + OX, 0.022, y + (x - a) * s + 1.1 + OY], [e + OX, 0.022, y + (e - a) * s + 1.1 + OY], [e + OX, 0.022, y + (e - a) * s + OY], [x + OX, 0.022, y + (x - a) * s + OY], 1.5); } }

  /* ---- low walls of concrete ---- */
  for (const [a, b] of LEDGES) { stone.tint('#a9a59c').beam(a[0] + OX, a[1] + OY, b[0] + OX, b[1] + OY, 0.3, 0, 0.42, 1.5); stone.tint('#bdb9b0').beam(a[0] + OX, a[1] + OY, b[0] + OX, b[1] + OY, 0.42, 0.42, 0.5, 1.5); }

  /* ---- long tables between two benches: thin black frames, slats of warm wood ---- */
  { const q = new Shape(), f = new Shape(); const top = (z: number, w: number, h: number, n: number) => { for (let k = 0; k < n; k++) q.tint(PINE[k % 3]).box(-0.85, h - 0.04, z - w / 2 + (k * w) / n + 0.008, 0.85, h, z - w / 2 + ((k + 1) * w) / n - 0.008, 0.8); f.tint('#26282c'); for (const x of [-0.78, 0.78]) for (const s of [-1, 1]) f.box(x - 0.02, 0, z + s * (w / 2 - 0.04) - 0.02, x + 0.02, h - 0.04, z + s * (w / 2 - 0.04) + 0.02, 1, 'nsew'); f.box(-0.8, h - 0.08, z - 0.02, 0.8, h - 0.04, z + 0.02); };
    top(0, 0.6, 0.76, 5); top(-0.62, 0.28, 0.46, 3); top(0.62, 0.28, 0.46, 3); const at = BOARDS.map(([x, y], i) => ({ x: x + OX, z: y + OY, turn: (i % 3 - 1) * 0.05 })); g.add(many(q.mesh(new THREE.MeshStandardMaterial({ ...surface('wood_planks'), color: LIGHT, vertexColors: true, roughness: 0.75 })), at), many(f.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.5 })), at)); }

  /* ---- pickets with a point, two rails, a thicker post every two metres ---- */
  for (const [a, b] of PICKETS) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, P = (s: number, o: number, h: number): V3 => [a[0] + OX + ux * s - uz * o, h, a[1] + OY + uz * s + ux * o];
    wood.tint('#6a3a1c'); for (const h of [0.3, 0.78]) wood.beam(a[0] + OX, a[1] + OY, b[0] + OX, b[1] + OY, 0.04, h, h + 0.08);
    for (let s = 0; s <= l; s += 2) { const [x, , z] = P(s, 0, 0); wood.tint('#5f3318').box(x - 0.06, 0, z - 0.06, x + 0.06, 1.12, z + 0.06, 1, 'unsew'); }
    for (let s = 0.12, k = 0; s < l - 0.08; s += 0.2, k++) { const w = 0.05, h = 0.98 + ((k * 7) % 5) * 0.012; wood.tint(BROWN[(k * 5) % 3]); for (const o of [0.045, 0.02]) { const f = o > 0.03 ? 1 : -1, L = P(s - w * f, o, 0.07), R = P(s + w * f, o, 0.07), up = (p: V3, y: number): V3 => [p[0], y, p[2]]; wood.quad(L, R, up(R, h), up(L, h)); wood.tri(up(L, h), up(R, h), P(s, o, h + 0.09)); } }
  }

  /* ---- the castle: a big house and a small one on legs, a bridge between them ---- */
  const deck = 1.2, house = ([cx, cz]: Pt, w: number, d: number, eaves: number, ridge: number, roof: string, open: string) => {
    const X = cx + OX, Z = cz + OY; for (const i of [-1, 0, 1]) for (const j of [-1, 1]) if (i || w > 2) wood.tint('#b06e33').box(X + i * w / 2 - 0.06, 0, Z + j * d / 2 - 0.06, X + i * w / 2 + 0.06, eaves, Z + j * d / 2 + 0.06, 0.8);
    for (let k = 0; k < w / 0.15; k++) wood.tint(PINE[k % 3]).box(X - w / 2 + k * 0.15, deck - 0.05, Z - d / 2, X - w / 2 + k * 0.15 + 0.14, deck, Z + d / 2, 0.8);
    for (let k = 0; k < 5; k++) { const y = deck + 0.08 + k * 0.17; wood.tint(PINE[(k * 2) % 3]); if (!open.includes('n')) wood.box(X - w / 2, y, Z - d / 2 - 0.02, X + w / 2, y + 0.13, Z - d / 2 + 0.02, 0.8); if (!open.includes('s')) wood.box(X - w / 2, y, Z + d / 2 - 0.02, X + w / 2, y + 0.13, Z + d / 2 + 0.02, 0.8); if (!open.includes('w')) wood.box(X - w / 2 - 0.02, y, Z - d / 2, X - w / 2 + 0.02, y + 0.13, Z + d / 2, 0.8); if (!open.includes('e')) wood.box(X + w / 2 - 0.02, y, Z - d / 2, X + w / 2 + 0.02, y + 0.13, Z + d / 2, 0.8); }
    // A roof of shingles, its ridge from north to south; both sides can be seen from below
    const a = w / 2 + 0.28, b = d / 2 + 0.25, R = (s: number, z: number, y = eaves - 0.1): V3 => [X + s * a, y, Z + z * b], T = (z: number): V3 => [X, ridge, Z + z * b]; solid.tint(roof); solid.sheet(R(-1, -1), R(-1, 1), T(1), T(-1), 1); solid.sheet(R(1, 1), R(1, -1), T(-1), T(1), 1); wood.tint('#a5652e'); wood.quad(R(-1, 1, eaves - 0.14), R(-1, -1, eaves - 0.14), [X, ridge - 0.05, Z - b], [X, ridge - 0.05, Z + b]); wood.quad(R(1, -1, eaves - 0.14), R(1, 1, eaves - 0.14), [X, ridge - 0.05, Z + b], [X, ridge - 0.05, Z - b]);
    for (const z of [-1, 1]) { const q = Z + z * d / 2; wood.tint(PINE[1]); const L: V3 = [X - w / 2, eaves - 0.05, q], M: V3 = [X + w / 2, eaves - 0.05, q], N: V3 = [X, ridge - 0.12, q]; wood.tri(L, M, N, 0.8); wood.tri(M, L, N, 0.8); }
  };
  house(HOUSE, 2.5, 2.3, 2.75, 3.5, '#a4483c', 'e'); house(LODGE, 1.4, 1.4, 2.6, 3.4, '#b5663a', 'e');
  { const [ax, az] = HOUSE, [bx, bz] = LODGE, x0 = ax + 0.3 + OX, z0 = az + 1.15 + OY, x1 = bx - 0.1 + OX, z1 = bz - 0.7 + OY, n = 16; for (let k = 0; k < n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; wood.tint(PINE[k % 3]).box(x - 0.45, deck - 0.05, z, x + 0.45, deck, z + (z1 - z0) / n - 0.02, 0.8); } for (const s of [-0.46, 0.46]) for (let k = 0; k < 5; k++) wood.tint(PINE[(k + 1) % 3]).beam(x0 + s, z0, x1 + s, z1, 0.04, deck + 0.08 + k * 0.17, deck + 0.21 + k * 0.17, 0.8); }
  // Stairs up to the big house from the east, with a rail of slats on both sides
  { const x = HOUSE[0] + 1.25 + OX, z = HOUSE[1] + OY, N = 8, run = 2.6; for (let k = 0; k < N; k++) wood.tint(PINE[k % 3]).box(x + (k * run) / N, deck - ((k + 1) * deck) / (N + 1) - 0.05, z - 0.5, x + ((k + 1) * run) / N, deck - ((k + 1) * deck) / (N + 1), z + 0.5, 0.8); for (const s of [-0.52, 0.52]) for (let k = 0; k < 4; k++) { const y = 0.1 + k * 0.2, f = (o: number): V3[] => [[x, deck + y, z + s + o], [x + run, y, z + s + o], [x + run, y + 0.13, z + s + o], [x, deck + y + 0.13, z + s + o]]; wood.tint(PINE[k % 3]); const [a, b, c, d] = f(0.02), [p, q, r, t] = f(-0.02); wood.quad(a, b, c, d); wood.quad(q, p, t, r); } }

  /* ---- slides: a trough with raised edges ---- */
  const slide = (x: number, z: number, dx: number, dz: number, top: number, run: number, c: string) => { const N = 10, H = (t: number) => 0.22 + (top - 0.22) * (1 - t) ** 1.15, p = (t: number, o: number, h: number): V3 => [x + OX + dx * run * t - dz * o, H(t) + h, z + OY + dz * run * t + dx * o]; solid.tint(c); for (let k = 0; k < N; k++) { const a = k / N, b = (k + 1) / N; for (const [o, h, q, i] of [[-0.24, 0, 0.24, 0], [-0.3, 0.17, -0.24, 0], [0.24, 0, 0.3, 0.17]] as const) { solid.quad(p(a, q, i), p(a, o, h), p(b, o, h), p(b, q, i)); solid.quad(p(b, q, i - 0.02), p(b, o, h - 0.02), p(a, o, h - 0.02), p(a, q, i - 0.02)); } } };
  slide(LODGE[0] + 0.7, LODGE[1], 1, 0, deck, 2.7, '#f1ead8'); slide(HOUSE[0], HOUSE[1] - 1.15, 0, -1, deck, 2.5, '#ee8a2a');
  { const [x, z] = SLIDE; slide(x - 0.7, z, 1, 0, 1.6, 2.8, '#f3c24a'); steel.tint('#2f6cc0'); for (const s of [-0.28, 0.28]) { const X = x + OX, Z = z + OY + s; steel.pipe([X - 1.7, 0, Z], [X - 0.9, 1.6, Z], 0.03, 0.03, 7); steel.pipe([X - 0.7, 0, Z], [X - 0.7, 1.6, Z], 0.03, 0.03, 7); let q: V3 = [X - 0.9, 1.6, Z]; for (let k = 1; k <= 8; k++) { const a = Math.PI * (1 - k / 8), e: V3 = [X - 0.7 + Math.cos(a) * 0.2, 1.6 + Math.sin(a) * 0.45, Z]; steel.pipe(q, e, 0.026, 0.026, 6); q = e; } } for (let k = 1; k < 7; k++) { const t = k / 7; steel.pipe([x - 1.7 + 0.8 * t + OX, 1.6 * t, z - 0.28 + OY], [x - 1.7 + 0.8 * t + OX, 1.6 * t, z + 0.28 + OY], 0.02, 0.02, 6); } }

  /* ---- swings: blue frames with an orange bar, one with a seat for the smallest; a blue seesaw with yellow handles ---- */
  BARS.forEach(([a, b], n) => { const x = a[0] + OX, z0 = a[1] + OY, z1 = b[1] + OY; for (const z of [z0, (z0 + z1) / 2, z1]) { steel.tint('#2f6cc0'); for (const s of [-0.75, 0.75]) steel.pipe([x + s, 0, z], [x + s * 0.75, 2.35, z], 0.055, 0.055, 8); steel.pipe([x - 0.58, 2.35, z], [x + 0.58, 2.35, z], 0.055, 0.055, 8, true); } steel.tint('#e8a23c').pipe([x, 2.35, z0 - 0.15], [x, 2.35, z1 + 0.15], 0.06, 0.06, 8, true);
    [0.25, 0.75].forEach((t, i) => { const z = z0 + (z1 - z0) * t, c = n ? '#2a9d5a' : ['#2f6cc0', '#f0c22e'][i]; for (const s of [-0.22, 0.22]) steel.tint('#8b9096').pipe([x, 2.32, z + s], [x, 0.5, z + s], 0.01, 0.01, 4); solid.tint(c).box(x - 0.13, 0.45, z - 0.25, x + 0.13, 0.5, z + 0.25); if (i) { solid.box(x + 0.11, 0.5, z - 0.25, x + 0.14, 0.78, z + 0.25); solid.box(x - 0.14, 0.64, z - 0.25, x - 0.11, 0.72, z + 0.25); for (const s of [-0.25, 0.22]) solid.box(x - 0.14, 0.64, z + s, x + 0.14, 0.72, z + s + 0.03); } }); });
  { const x = SEESAW[0] + OX, z = SEESAW[1] + OY; steel.tint('#2f6cc0').pipe([x - 1.4, 0.24, z], [x + 1.4, 0.72, z], 0.055, 0.055, 8, true); steel.pipe([x, 0, z - 0.25], [x, 0.48, z], 0.05, 0.05, 7); steel.pipe([x, 0, z + 0.25], [x, 0.48, z], 0.05, 0.05, 7); for (const s of [-1, 1]) { const y = 0.48 + s * 0.22; solid.tint('#f0c22e').box(x + s * 1.3 - 0.15, y + 0.04, z - 0.13, x + s * 1.3 + 0.15, y + 0.09, z + 0.13); steel.tint('#f0c22e').pipe([x + s * 0.95, y - 0.04, z], [x + s * 0.95, y + 0.32, z], 0.02, 0.02, 6); steel.pipe([x + s * 0.95, y + 0.32, z - 0.17], [x + s * 0.95, y + 0.32, z + 0.17], 0.02, 0.02, 6); } }

  for (const q of [wood, solid, steel, stone]) bend(q);
  g.add(wood.mesh(new THREE.MeshStandardMaterial({ ...surface('wood_planks'), color: LIGHT, vertexColors: true, roughness: 0.75 })), solid.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 })), steel.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 })), stone.mesh(new THREE.MeshStandardMaterial({ ...surface('concrete_wall_008'), vertexColors: true, roughness: 0.95 })));
  return g;
}
