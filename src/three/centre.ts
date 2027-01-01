/** The pedestrian zone in the centre: the fountain with the ears of rice, its lamps, the terraces of the cafés, the stairs to the shopping centre, kiosks. Where they are: shared/centre.ts and centre-looks.ts. */
import { Chairs } from '../../shared/chairs.js';
import { keepCopies, looseChairs } from './chairs.js';
import * as THREE from 'three';
import { BOARD, CORNER_SIGN, SIDE_STEPS, STUMPS, CHESTS, CONTAINERS, HUTS, LAWN, PASSAGE, PASSAGE_POSTS, RICE_LAMPS, RUBBER, STAIRS, SWINGS, TOWERS } from '../../shared/centre.js';
import { TERRACES } from '../../shared/centre-looks.js';
import { OX, OY, type World } from '../../shared/world.js';
import { heightAt } from '../../shared/heights.js';
import { GALLERY } from '../../shared/steps.js';
import { bend, levelled } from './land.js';
import { many, Shape, type V3 } from './shape.js';
import type { Lit } from './town.js';

export function centre(world: World, lit: Lit[]) {
  const g = new THREE.Group(), steel = new Shape(), solid = new Shape(), cloth = new Shape(), gold = new Shape(), lights: THREE.Vector3[] = [];
  const amber = new THREE.MeshStandardMaterial({ color: '#f0b45a', emissive: '#ffb040', emissiveIntensity: 0, roughness: 0.4 }); lit.push({ material: amber, day: 0.15, night: 5 });

  /* ---- the fountain: a dark, still pool in a rim of slots, steel ears bowing over it from north to south, a golden grain between them ---- */
  const cx = OX - 164, cz = OY - 246, E = (t: number, k: number): [number, number] => [cx + Math.cos(t) * 3.5 * k, cz + Math.sin(t) * 7.5 * k], N = 56;
  const pool = new Shape(); for (let q = 0; q < 6; q++) for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2, P = (t: number, k: number): V3 => { const [x, z] = E(t, (k / 6) * 0.91); return [x, 0.05, z]; }; pool.quad(P(b, q), P(a, q), P(a, q + 1), P(b, q + 1)); }
  g.add(pool.mesh(new THREE.MeshStandardMaterial({ color: '#10161a', roughness: 0.06, metalness: 0.5, envMapIntensity: 1.5, side: THREE.DoubleSide }), false));
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2, [x0, z0] = E(a, 0.9), [x1, z1] = E(b, 0.9), [x2, z2] = E(b, 1.02), [x3, z3] = E(a, 1.02); solid.tint(i % 2 ? '#3b3b40' : '#a9a29a').quad([x0, 0.07, z0], [x1, 0.07, z1], [x2, 0.07, z2], [x3, 0.07, z3]); solid.quad([x3, 0.07, z3], [x2, 0.07, z2], [x1, 0.07, z1], [x0, 0.07, z0]); }
  for (let i = 0; i < 8; i++) {
    const z = cz - 5.4 + i * 1.54, h = 3.6 - Math.abs(i - 3.5) * 0.36, r = 2.5 - Math.abs(i - 3.5) * 0.28, lean = (i - 3.5) * 0.12, P = (t: number): V3 => [cx - Math.cos(t) * r, Math.sin(t) * h, z + lean * Math.sin(t)];
    steel.tint('#d3d6d9'); for (let k = 0; k < 18; k++) steel.pipe(P((k / 18) * Math.PI), P(((k + 1) / 18) * Math.PI), 0.15, 0.15, 10);
  }
  gold.tint('#e0a93a').lathe(cx, 0.35, cz, [[0, 0], [0.16, 0.12], [0.3, 0.45], [0.32, 0.7], [0.2, 1.1], [0, 1.35]], 16); steel.pipe([cx, 0, cz], [cx, 0.4, cz], 0.04);

  /* ---- lamps like grains of rice: two tubes that lean together, with a disc of amber glass ---- */
  const lamp = new Shape().tint('#9da2a7'), disc = new Shape(); for (const s of [-1, 1]) { const Q: V3[] = [[s * 0.22, 0, 0], [s * 0.34, 1.2, 0], [s * 0.36, 2.2, 0], [s * 0.24, 2.9, 0], [0, 3.25, 0]]; for (let i = 1; i < Q.length; i++) lamp.pipe(Q[i - 1], Q[i], 0.03, 0.03, 7); } disc.pipe([0, 2.45, -0.04], [0, 2.45, 0.04], 0.28, 0.28, 18, true);
  const at = RICE_LAMPS.map(([x, y], i) => ({ x: x + OX, z: y + OY, turn: i % 2 ? 0 : Math.PI / 2 })); for (const p of at) lights.push(new THREE.Vector3(p.x, 2.6, p.z));

  /* ---- terraces: wooden tables, wicker chairs, large square shades over every second table ---- */
  const ids = new Chairs(world);
  const looks = new Map(TERRACES.map((t) => [t.cafe, t])), chairs = new Map<string, { x: number; z: number; turn: number; id?: number }[]>(), shades = new Map<string, { x: number; z: number; turn: number }[]>(), top = new Shape(); let n = 0;
  for (const t of world.tables) {
    if (!t.cafe || t.bench || t.turn !== undefined) continue;
    const look = looks.get(t.cafe)!, x = t.x + t.w / 2, z = t.y + 0.5; top.tint('#7a5a3e').box(t.x + 0.1, 0.72, t.y + 0.06, t.x + t.w - 0.1, 0.756, t.y + 0.94, 1.5); top.tint('#2a2c30'); for (const s of [-0.55, 0.55]) { top.box(x + s - 0.03, 0.02, z - 0.03, x + s + 0.03, 0.72, z + 0.03); top.box(x + s - 0.04, 0, z - 0.32, x + s + 0.04, 0.03, z + 0.32); }
    top.tint('#e9e6df').lathe(x, 0.756, z, [[0, 0], [0.05, 0], [0.055, 0.03], [0.04, 0.03], [0, 0.01]], 10);
    const list = chairs.get(look.chair) ?? []; t.seats.forEach((s, i) => list.push({ x: s.x, z: s.y, turn: [0, -Math.PI / 2, Math.PI / 2, Math.PI][s.dir], id: ids.idOf(t.id, i) })); chairs.set(look.chair, list);
    if (look.shade === 'parasol' || look.shade === 'awning') { const l = shades.get(look.cloth) ?? []; l.push({ x: x + 1.55, z: z + 0.02, turn: 0 }); shades.set(look.cloth, l); } n++;
  }
  const soft = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), hard = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  // Somebody who sits here looks towards +z, so the back of the chair is at -z
  for (const [c, list] of chairs) { const q = new Shape().tint(c); q.box(-0.27, 0.36, -0.25, 0.27, 0.44, 0.25); for (const [i, j] of [[-0.24, -0.22], [0.24, -0.22], [-0.24, 0.22], [0.24, 0.22]]) q.box(i - 0.025, 0, j - 0.025, i + 0.025, 0.36, j + 0.025, 1, 'nsew'); q.box(-0.28, 0.44, -0.3, 0.28, 0.86, -0.24); for (const s of [-1, 1]) q.box(s * 0.29 - 0.03, 0.44, -0.28, s * 0.29 + 0.03, 0.62, 0.2); q.tint('#d9d2c2').box(-0.23, 0.44, -0.22, 0.23, 0.475, 0.22); const all = many(q.mesh(hard), list); keepCopies(list.map((s) => s.id), all); g.add(all); }
  g.add(looseChairs);
  for (const [c, list] of shades) {
    const q = new Shape(), R = 1.95, P = (k: number, y: number, r: number): V3 => { const t = ((k + 0.5) / 4) * Math.PI * 2; return [Math.cos(t) * r * 1.414, y, Math.sin(t) * r * 1.414]; };
    q.tint('#5a5d62').box(-0.4, 0, -0.4, 0.4, 0.08, 0.4); q.pipe([0, 0, 0], [0, 2.95, 0], 0.04, 0.04, 7); q.tint(c); for (let k = 0; k < 4; k++) { q.tri(P(k + 1, 2.45, R), P(k, 2.45, R), [0, 3, 0]); q.quad(P(k + 1, 2.25, R), P(k, 2.25, R), P(k, 2.45, R), P(k + 1, 2.45, R)); }
    g.add(many(q.mesh(soft), list));
  }

  /* ---- the painted stairs up to the terrace of the shopping centre ---- */
  { const [[x0, y0], [x1, y1]] = STAIRS, a = x1 + OX, b = x0 + OX, z0 = y0 + OY, z1 = y1 + OY, K = 20, w = (a - b) / K; for (let k = 0; k < K; k++) solid.tint(k % 2 ? '#8a6a55' : '#94735c').box(a - (k + 1) * w, 0, z0, a - k * w, ((k + 1) / K) * 4.4, z1, 1, 'uens');
    const PAINT = ['#f2f0ea', '#e88a2c', '#f0c232', '#2f7fc0', '#f2f0ea', '#e8562c']; for (const z of [z0 - 0.12, z1 + 0.12]) for (let k = 0; k < K; k++) solid.tint(z < z0 ? '#eceae4' : PAINT[(k * 7 + 2) % PAINT.length]).box(a - (k + 1) * w, 0, z - 0.12, a - k * w, ((k + 1) / K) * 4.4 + 0.95, z + 0.12, 1); }

  /* ---- before the mall: the canopy over its shops, the steps to the side door, stumps along the kerb, two blue signs at the corner ---- */
  { const [[x0, y0], [x1, y1]] = SIDE_STEPS;
    const Y = y0 + 1.9, N = 4, w = (y1 - Y) / N, H = 0.62; solid.tint('#b5afa2').box(x0 + OX, 0, y0 + OY, x1 + OX, H, Y + OY, 1, 'unse'); for (let k = 0; k < N; k++) solid.tint(k % 2 ? '#b5afa2' : '#aaa498').box(x0 + OX, 0, y1 - (k + 1) * w + OY, x1 + OX, ((k + 1) * H) / (N + 1), y1 - k * w + OY, 1, 'use');
    solid.tint('#c3c6c8'); for (const h of [0.45, 0.7, 0.95]) { solid.pipe([x1 - 0.06 + OX, h, y1 + OY], [x1 - 0.06 + OX, H + h, Y + OY], 0.03, 0.03, 5); solid.pipe([x1 - 0.06 + OX, H + h, Y + OY], [x1 - 0.06 + OX, H + h, y0 + 0.1 + OY], 0.03, 0.03, 5); solid.pipe([x1 - 0.06 + OX, H + h, y0 + 0.1 + OY], [x0 + OX, H + h, y0 + 0.1 + OY], 0.03, 0.03, 5); } for (const [y, b] of [[y1, 0], [Y, H], [y0 + 0.1, H]]) solid.box(x1 - 0.09 + OX, b, y - 0.03 + OY, x1 - 0.03 + OX, b + 0.97, y + 0.03 + OY, 1);
    for (const [x, y] of STUMPS) { solid.tint('#a39d8f').lathe(x + OX, 0, y + OY, [[0.2, 0], [0.17, 0.42], [0.21, 0.44], [0.2, 0.55], [0, 0.57]], 7); }
    const [x, y] = [CORNER_SIGN[0] + OX, CORNER_SIGN[1] + OY]; solid.tint('#9a9da0').pipe([x, 0, y], [x, 3, y], 0.035, 0.035, 6); solid.tint('#1f58b0').box(x - 0.3, 1.72, y - 0.06, x + 0.3, 2.32, y - 0.03, 1); solid.box(x - 0.3, 2.36, y - 0.06, x + 0.3, 2.96, y - 0.03, 1); solid.tint('#f4f2ee').box(x - 0.04, 2.42, y - 0.07, x + 0.04, 2.78, y - 0.06, 1, 'n'); const F = y - 0.066; solid.tri([x + 0.13, 2.72, F], [x - 0.13, 2.72, F], [x, 2.9, F]); solid.tri([x + 0.24, 1.8, F], [x - 0.24, 1.8, F], [x, 2.24, F]); solid.tint('#15171a').box(x - 0.03, 1.86, y - 0.075, x + 0.03, 2.08, y - 0.07, 1, 'n'); }
  /* ---- the covered way to the car park: a flat roof between the walls, posts at its mouths ---- */
  // Level like the roofs beside it, so it is not bent over the ground with the rest
  const roof = new Shape(), top0 = 6.85;
  // Heights above the sea here, not above the ground
  levelled([roof], 0, () => {
  { const L = 4.05 + 3.62; for (const [a, b, c, d] of [[-122.2, -286.6, -120.3, -262.3], [-134.2, -286.9, -122.2, -285]]) { roof.tint('#6a4a38').box(a + OX, L, b + OY, c + OX, L + 0.1, d + OY, 4, 'd'); roof.tint('#d5d7d8').box(a + OX, L, b + OY, c + OX, L + 0.3, d + OY, 4, 'unse'); } }
  for (const [[x0, y0], [x1, y1]] of PASSAGE) roof.tint('#d9d6cd').box(x0 + OX, top0, y0 + OY, x1 + OX, top0 + 0.4, y1 + OY, 1, 'udew');
  for (const [x, y] of PASSAGE_POSTS) roof.tint('#3c3f44').box(x + OX - 0.2, heightAt(x + OX, y + OY) - 0.1, y + OY - 0.2, x + OX + 0.2, top0, y + OY + 0.2, 1, 'nsew');

  /* ---- the gallery of the arcade: the stairs through the gap in the low row, the ones at its south end, their metal railings ---- */
  { const g = GALLERY, N = 11, [a, b] = [g.well[0] + OY, g.well[1] + OY], w = (g.east - g.top) / N, r = (g.high - g.low) / N, X = (x: number) => x + OX, GREY = ['#b5afa2', '#aaa498'];
    for (let k = 0; k < N; k++) roof.tint(GREY[k % 2]).box(X(g.east - (k + 1) * w), g.low - 0.3, a + 0.06, X(g.east - k * w), g.low + (k + 1) * r, b - 0.06, 1, 'uens');
    for (const [n, e] of [[g.down[0], g.well[0]], [g.well[1], g.south]]) roof.tint('#a9a59b').box(X(g.west), g.high, n + OY, X(g.front - 0.08), g.high + 0.025, e + OY, 1, 'u');
    roof.tint('#b5afa2').box(X(g.west - 0.05), g.high - 0.2, a - 0.1, X(g.top), g.high, b + 0.1, 1, 'ud');
    // In the north five steps down, and the walk before the shops there on its plain wall
    const S = (g.down[0] - g.down[1]) / 5; for (let k = 0; k < 5; k++) roof.tint(GREY[k % 2]).box(X(g.west), g.low - 0.5, g.down[0] - (k + 1) * S + OY, X(g.front), g.high - ((k + 1) * (g.high - g.walk)) / 5, g.down[0] - k * S + OY, 1, 'une');
    roof.tint('#a9a59b').box(X(g.west), g.walk - 0.1, g.shops + OY, X(g.front), g.walk, g.down[1] + OY, 1, 'u'); roof.box(X(g.front), g.walk - 0.1, g.north + OY, X(g.kerb), g.walk, g.down[1] + OY, 1, 'uesn'); roof.tint('#8a857b').box(X(g.front), g.low - 0.6, g.north + OY, X(g.kerb - 0.06), g.walk - 0.1, g.down[1] + OY, 1, 'esn');
    // Railings: thin pipes on posts. Both ends are at the height of the floor
    const fence = (p: V3, q: V3) => { const l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(l / 2.6)), at = (t: number, h: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + h, p[2] + (q[2] - p[2]) * t]; roof.tint('#c3c6c8'); for (const h of [0.5, 0.95]) roof.pipe(at(0, h), at(1, h), 0.03, 0.03, 5); for (let k = 0; k <= n; k++) { const [x, y, z] = at(k / n, 0); roof.box(x - 0.025, y - 0.1, z - 0.025, x + 0.025, y + 0.95, z + 0.025, 1, 'uewns'); } };
    const cheek = (p: V3, q: V3) => { roof.tint('#d9d6cd'); const up = (v: V3, h: number, o: number): V3 => [v[0], v[1] + h, v[2] + o]; for (const o of [-0.06, 0.06]) { roof.quad(up(p, -0.3, o), up(q, -0.3, o), up(q, 0.1, o), up(p, 0.1, o)); roof.quad(up(q, -0.3, o), up(p, -0.3, o), up(p, 0.1, o), up(q, 0.1, o)); } roof.quad(up(p, 0.1, -0.06), up(p, 0.1, 0.06), up(q, 0.1, 0.06), up(q, 0.1, -0.06)); roof.quad(up(q, 0.1, -0.06), up(q, 0.1, 0.06), up(p, 0.1, 0.06), up(p, 0.1, -0.06)); fence(p, q); };
    const F = X(g.front - 0.1), N0 = g.down[0] + OY, [p, q, e] = g.way, z0 = g.south + OY, z1 = g.edge + OY, M = 11, u = (e - q) / M, h = (g.high - g.low) / M;
    fence([F, g.high, N0], [F, g.high, a]); fence([F, g.high, b], [F, g.high, z0]); fence([F, g.walk, g.down[1] + OY], [F, g.high, N0]); for (const z of [a, b]) fence([X(g.top + 0.1), g.high, z], [F, g.high, z]);
    for (const z of [a + 0.05, b - 0.05]) cheek([X(g.east), g.low, z], [X(g.front), g.low + ((g.east - g.front) / (g.east - g.top)) * (g.high - g.low), z]);
    for (let k = 0; k < M; k++) roof.tint(GREY[k % 2]).box(X(e - (k + 1) * u), g.low - 0.3, z0, X(e - k * u), g.low + (k + 1) * h, z1, 1, 'uens'); roof.tint('#b9b4a8').box(X(p), g.low - 0.3, z0, X(q), g.high + 0.02, z1, 1, 'uswn');
    fence([X(p), g.high, z1 - 0.1], [X(q), g.high, z1 - 0.1]); fence([X(q), g.high, z0], [F, g.high, z0]); for (const z of [z1 - 0.05, z0 + 0.05]) cheek([X(e), g.low, z], [X(q), g.high, z]);
    // The lane beside it: six low steps at its top with a railing on the left
    const [x0, x1, y0, y1, lo, hi] = g.lane, K = 6, d = (x0 - x1) / K; for (let k = 0; k < K; k++) roof.tint(GREY[k % 2]).box(X(x0 - (k + 1) * d), lo - 0.4, y0 + OY, X(x0 - k * d), lo + ((k + 1) * (hi - lo)) / K, y1 + OY, 1, 'uens'); fence([X(x0), lo, y1 + OY - 0.1], [X(x1), hi, y1 + OY - 0.1]);
    // Four globes on poles beside the stairs through the gap
    for (const [x, z] of [[g.front - 0.35, g.well[1] + 0.35], [g.front - 0.35, g.well[0] - 0.35], [g.top - 0.1, g.well[1] + 0.3], [g.top - 0.1, g.well[0] - 0.3]]) { roof.tint('#5a5d62').pipe([X(x), g.high, z + OY], [X(x), g.high + 2.2, z + OY], 0.035, 0.035, 5); roof.tint('#fbf6e6').lathe(X(x), g.high + 2.15, z + OY, [[0.08, 0], [0.19, 0.1], [0.21, 0.21], [0.15, 0.34], [0, 0.4]], 8); } }
  /* ---- the car park: a billboard on blue posts, P and TAXI at the way in, two green bays with a charger, the cage for paper and plastic ---- */
  { const [[x0, y0], [x1]] = BOARD, Z = y0 + OY; for (const x of [x0, x1]) solid.tint('#24418a').pipe([x + OX, 0, Z], [x + OX, 7.4, Z], 0.14, 0.14, 8); solid.tint('#cdd7da').box(x0 + 0.1 + OX, 3.2, Z - 0.07, x1 - 0.1 + OX, 7.2, Z + 0.07, 1); solid.tint('#24418a'); for (const h of [3.12, 7.2]) solid.box(x0 + OX, h, Z - 0.09, x1 + OX, h + 0.1, Z + 0.09, 1);
    const X = -94.3 + OX, Y = -234.3 + OY; solid.tint('#9a9da0').pipe([X, 0, Y], [X, 3, Y], 0.035, 0.035, 6); for (const [lo, hi] of [[1.5, 2.3], [2.32, 2.95]]) solid.tint('#1f58b0').box(X - 0.3, lo, Y - 0.06, X + 0.3, hi, Y - 0.03, 1);
    solid.tint('#f4f2ee').box(X - 0.2, 1.75, Y - 0.07, X + 0.2, 2.22, Y - 0.06, 1, 'n'); for (const [u0, v0, u1, v1] of [[-0.14, 2.4, -0.06, 2.87], [-0.06, 2.79, 0.12, 2.87], [-0.06, 2.6, 0.12, 2.68], [0.05, 2.68, 0.13, 2.79]]) solid.box(X - u1, v0, Y - 0.07, X - u0, v1, Y - 0.06, 1, 'n'); solid.tint('#15171a').box(X - 0.14, 1.82, Y - 0.08, X + 0.14, 1.92, Y - 0.07, 1, 'n'); solid.box(X - 0.08, 1.92, Y - 0.08, X + 0.08, 2, Y - 0.07, 1, 'n'); solid.box(X - 0.16, 2.07, Y - 0.08, X + 0.16, 2.15, Y - 0.07, 1, 'n');
    for (const y of [-180.1, -177.7]) solid.tint('#5f9c6e').box(-92.9 + OX, 0.015, y + OY, -88.7 + OX, 0.03, y + 2.2 + OY, 1, 'u'); solid.tint('#2b2e31').box(-88.35 + OX, 0, -178 + OY, -88 + OX, 1.7, -177.5 + OY, 1);
    const a = -87.2 + OX, b = -197.3 + OY; solid.tint('#3a3d40'); for (const u of [-0.9, 0.9]) for (const v of [-0.4, 0.4]) solid.box(a + v - 0.03, 0, b + u - 0.03, a + v + 0.03, 1.9, b + u + 0.03, 1); ['#2f7a45', '#e2bf2e', '#2f5f9e'].forEach((c, i) => solid.tint(c).box(a + 0.41, 0.5 + (i % 2) * 0.1, b - 0.88 + i * 0.6, a + 0.44, 1.8, b - 0.32 + i * 0.6, 1)); solid.tint('#8b9093').box(a - 0.38, 0.1, b - 0.86, a + 0.38, 0.5, b + 0.86, 1); }
  /* ---- the mouth of the lane for people only, with its blue sign; the chimney of the grill ---- */
  { const post = (x: number, y: number, h: number) => solid.tint('#9a9da0').pipe([x + OX, 0, y + OY], [x + OX, h, y + OY], 0.035, 0.035, 6);
    post(-106.6, -165.1, 2.9); solid.tint('#f4f2ee').box(-106.56 + OX, 2.1, -165.5 + OY, -106.54 + OX, 2.9, -164.7 + OY, 1); solid.tint('#1f58b0').box(-106.54 + OX, 2.16, -165.44 + OY, -106.53 + OX, 2.84, -164.76 + OY, 1, 'e'); solid.tint('#f4f2ee'); for (const [o, t] of [[-0.1, 2.56], [0.13, 2.42]]) for (const [w, lo, hi] of [[0.05, 2.24, t], [0.08, t - 0.2, t - 0.04], [0.035, t + 0.02, t + 0.1]]) solid.box(-106.53 + OX, lo, -165.1 + o - w + OY, -106.52 + OX, hi, -165.1 + o + w + OY, 1, 'e');
    solid.tint('#3c3a39').pipe([-95.8 + OX, 2.9, -158 + OY], [-95.8 + OX, 8, -158 + OY], 0.17, 0.17, 8); solid.box(-96.08 + OX, 7.9, -158.28 + OY, -95.52 + OX, 8.25, -157.72 + OY, 1); }

  /* ---- the terrace in front of the towers: a black flat roof on thin posts, small cypresses along the edge ---- */
  { const [x0, y0, x1, y1] = [-185.3, -277.8, -177.7, -253.5], G = Math.max(heightAt(x1 + OX, y0 + OY), heightAt(x1 + OX, (y0 + y1) / 2 + OY)), f = G + 3.6, t = f + 2.55; roof.tint('#33373c').box(x0 + OX, t, y0 + OY, x1 + OX, t + 0.22, y1 + OY, 1);
    for (let y = y0 + 0.1; y <= y1; y += (y1 - y0 - 0.2) / 8) roof.box(x1 + OX - 0.14, f, y + OY - 0.06, x1 + OX - 0.02, t, y + OY + 0.06, 1, 'nsew'); for (const x of [x0 + 0.1, (x0 + x1) / 2]) roof.box(x + OX - 0.06, f, y0 + OY + 0.02, x + OX + 0.06, t, y0 + OY + 0.14, 1, 'nsew');
    roof.tint('#3f6b38'); for (let y = y0 + 1.4; y < y1; y += 1.9) roof.lathe(x1 + OX - 0.5, f + 0.1, y + OY, [[0.2, 0], [0.24, 0.3], [0, 1.15]], 6); }
  });

  /* ---- kiosks with a pitched roof, waste containers, the low fence of the small lawn ---- */
  for (const [x, y, w, d, wall, roof] of HUTS) { const X = x + OX, Z = y + OY; solid.tint(wall).box(X - w / 2, 0, Z - d / 2, X + w / 2, 2.5, Z + d / 2, 1.5); solid.tint('#23262a').box(X - w / 2 + 0.3, 1, Z + d / 2, X + w / 2 - 0.3, 2.05, Z + d / 2 + 0.03); if (w > 5) { const N = Z - d / 2; solid.box(X - w / 2 + 2, 0.9, N - 0.03, X + w / 2 - 0.9, 2.2, N); solid.tint('#e8c22e').box(X - 1.4, 0, N - 0.75, X + 0.4, 0.85, N - 0.1); solid.tint('#7a3a2c').box(X + 0.5, 0, N - 0.75, X + 2.4, 0.85, N - 0.1); solid.tint('#2f6fc0').box(X - w / 2 + 0.1, 0, N - 0.7, X - w / 2 + 0.9, 2, N - 0.05); solid.tint('#1a2136').box(X - 2, 2.9, N + 0.5, X + 2, 3.6, N + 0.75); } const L = (sx: number, sz: number): V3 => [X + sx * (w / 2 + 0.35), 2.48, Z + sz * (d / 2 + 0.45)], t: V3 = [X, 3.4, Z]; cloth.tint(roof).tri(L(-1, 1), L(1, 1), t); cloth.tri(L(1, 1), L(1, -1), t); cloth.tri(L(1, -1), L(-1, -1), t); cloth.tri(L(-1, -1), L(-1, 1), t); }
  CHESTS.forEach(([x, y, w, d, h, c]) => { const X = x + OX, Z = y + OY; solid.tint(c).box(X - w, 0.05, Z - d, X + w, h, Z + d); solid.tint(h > 1 ? '#d8d02c' : '#f0efea').box(X - w - 0.01, h * 0.45, Z - d - 0.01, X + w + 0.01, h * 0.7, Z + d + 0.01); });
  CONTAINERS.forEach(([x, y, c]) => { const X = x + OX, Z = y + OY; solid.tint(c).box(X - 0.62, 0.15, Z - 0.5, X + 0.62, 1.15, Z + 0.5); solid.tint('#2a2c30').box(X - 0.66, 1.15, Z - 0.54, X + 0.66, 1.25, Z + 0.54); for (const s of [-0.5, 0.5]) solid.box(X + s - 0.06, 0, Z - 0.4, X + s + 0.06, 0.16, Z + 0.4); });
  LAWN.forEach(([x, y], i) => { const [u, v] = LAWN[(i + 1) % LAWN.length], l = Math.hypot(u - x, v - y); steel.tint('#1f2124'); for (const h of [0.25, 0.6]) steel.beam(x + OX, y + OY, u + OX, v + OY, 0.03, h - 0.02, h + 0.02); for (let s = 0; s < l; s += 0.5) { const X = x + ((u - x) * s) / l + OX, Z = y + ((v - y) * s) / l + OY; steel.box(X - 0.015, 0, Z - 0.015, X + 0.015, 0.66, Z + 0.015); } });

  /* ---- the new playground: a floor of dark red rubber, two towers with a yellow slide, four swings ---- */
  { const [[x0, y0], [x1, y1]] = RUBBER; for (let x = x0; x < x1; x += 1) solid.tint('#74403a').box(x + OX, 0.02, y0 + OY, Math.min(x1, x + 1) + OX, 0.06, y1 + OY, 1, 'u');
    TOWERS.forEach(([x, y], n) => { const X = x + OX, Z = y + OY, s = n ? -1 : 1; for (const i of [-0.85, 0.85]) for (const j of [-0.85, 0.85]) solid.tint('#d8782c').box(X + i - 0.06, 0, Z + j - 0.06, X + i + 0.06, 2.9, Z + j + 0.06); solid.tint('#5a5d62').box(X - 0.9, 1.25, Z - 0.9, X + 0.9, 1.35, Z + 0.9); solid.tint('#e0a02c').box(X - 0.9, 1.35, Z - 0.92, X + 0.9, 2, Z - 0.86); solid.box(X - 0.9, 1.35, Z + 0.86, X + 0.9, 2, Z + 0.92);
      cloth.tint('#5fae3c'); const t: V3 = [X, 3.7, Z], L = (i: number, j: number): V3 => [X + i * 1.15, 2.85, Z + j * 1.15]; cloth.tri(L(-1, 1), L(1, 1), t); cloth.tri(L(1, 1), L(1, -1), t); cloth.tri(L(1, -1), L(-1, -1), t); cloth.tri(L(-1, -1), L(-1, 1), t);
      cloth.tint('#e6bf2e').quad([X + s * 0.9, 1.35, Z + 0.4], [X + s * 0.9, 1.35, Z - 0.4], [X + s * 3.6, 0.25, Z - 0.4], [X + s * 3.6, 0.25, Z + 0.4]); });
    const [[a, c], [b]] = SWINGS, K = 4, w = (b - a) / K; for (let k = 0; k <= K; k++) for (const s of [-1, 1]) solid.tint('#e9e9e6').pipe([a + k * w + OX, 0, c + s * 0.9 + OY], [a + k * w + OX, 2.3, c + OY], 0.05, 0.05, 6); solid.pipe([a + OX, 2.3, c + OY], [b + OX, 2.3, c + OY], 0.05, 0.05, 6);
    for (let k = 0; k < K; k++) { const m = a + (k + 0.5) * w + OX; for (const s of [-0.25, 0.25]) solid.tint('#5a5d62').pipe([m + s, 0.5, c + OY], [m + s, 2.3, c + OY], 0.012, 0.012, 4); solid.tint(k % 2 ? '#5fae3c' : '#e6bf2e').box(m - 0.28, 0.46, c + OY - 0.12, m + 0.28, 0.5, c + OY + 0.12); } }

  for (const q of [solid, steel, cloth]) bend(q);
  const shiny = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.9 });
  g.add(many(lamp.mesh(shiny), at), many(disc.mesh(amber, false), at, false), steel.mesh(shiny), solid.mesh(hard), roof.mesh(hard), cloth.mesh(soft), gold.mesh(shiny)); if (n) g.add(top.mesh(hard));
  return { group: g, lights };
}
