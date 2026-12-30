/** The police station's wing along the street, as it stands there (Street View, June 2026, and Wikimedia Commons, 2023; looked at only), and its rooms, which are a guess. The wing behind is in town.ts. */
import * as THREE from 'three';
import { ROWS, spot } from '../../shared/paunov.js';
import { BARS, BOOTH, BUNKS, CELLS, CHAIRS, CONIFERS, COUNTER_AT, DEEP, DESK, DOOR, FRONT, GLOBES, INNER, out, POLES, PORCHES, RAMP, RISE, ROOMS, shut, SIDE_DOOR, STEPS, SUNK, TICKETS } from '../../shared/station.js';
import { OX, OY } from '../../shared/world.js';
import { drawn, surface } from './assets.js';
import { CEILING } from './bar.js';
import { Shape, type V3 } from './shape.js';
import type { Lit } from './town.js';

const OUT = '#d9bfb0', BROWN = '#a9796a', DARK = '#7f4c40', IN = '#e6e4de', FRAME = '#efeeea', PIPE = '#4d312c', CONCRETE = '#bdb8ac';
/** Metres above the lawn: the floor upstairs, the brown band under the roof, the edge of the roof. */
const UP = 4, BAND = 7.65, EAVE = 8.3;
type Gap = [number, number, number, number]; // from, to, sill, head

export function makeStation(lit: Lit[]) {
  const group = new THREE.Group(), base = out(0, 0); group.position.set(base[0] + OX, 0, base[1] + OY); group.rotation.y = -Math.PI / 4;
  /** Everything inside: its zero is the floor. */
  const room = new THREE.Group(); room.position.y = RISE; group.add(room);
  const plaster = surface('painted_plaster_wall'), planks = surface('wood_floor'), tiles = surface('large_floor_tiles_02');
  const mat = (o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
  const wall = new Shape(), plain = new Shape(), steel = new Shape(), panes = new Shape(), wood = new Shape(), stone = new Shape(), glow = new Shape();
  const skin = new Shape(), trim = new Shape(), metal = new Shape(), glass = new Shape(), clear = new Shape(), slab = new Shape(), lawn = new Shape(), roof = new Shape(), green = new Shape();
  const C = CEILING, b0v = BOOTH[1];

  /* ---- outside ---- */
  /** A leaf of wall along the front (dir 0) or into the house (dir 1), from k0 to k1, with holes. */
  const leaf = (s: Shape, dir: 0 | 1, k0: number, k1: number, a: number, b: number, lo: number, hi: number, gaps: Gap[]) => {
    const put = (p: number, q: number, y0: number, y1: number) => { if (q - p < 0.01 || y1 - y0 < 0.01) return; if (dir) s.box(k0, y0, p, k1, y1, q, 2); else s.box(p, y0, k0, q, y1, k1, 2); }; let from = a;
    for (const [p, q, y0, y1] of [...gaps].sort((m, n) => m[0] - n[0])) { put(from, p, lo, hi); put(p, q, lo, y0); put(p, q, y1, hi); from = q; } put(from, b, lo, hi);
  };
  /** Three panes in white plastic with a brown sill, seen from the street. */
  const window3 = ([p, q, lo, hi]: Gap, v = 0.1, curtain = '', n = 3, bars = false) => {
    trim.tint(FRAME); for (let i = 0; i <= n; i++) { const x = p + ((q - p) * i) / n; trim.box(Math.max(p, x - 0.045), lo, v - 0.03, Math.min(q, x + 0.045), hi, v + 0.03); } trim.box(p, lo, v - 0.03, q, lo + 0.07, v + 0.03); trim.box(p, hi - 0.07, v - 0.03, q, hi, v + 0.03);
    trim.tint(DARK).box(p - 0.05, lo - 0.06, -0.07, q + 0.05, lo, v);
    if (curtain) { glass.tint(curtain).quad([q, lo, v + 0.02], [p, lo, v + 0.02], [p, hi, v + 0.02], [q, hi, v + 0.02]); } else clear.quad([q, lo, v], [p, lo, v], [p, hi, v], [q, hi, v]);
    if (bars) { metal.tint('#e9e7e1'); for (let x = p - 0.08; x <= q + 0.09; x += (q - p + 0.16) / 15) metal.pipe([x, lo - 0.1, -0.13], [x, hi + 0.1, -0.13], 0.012, 0.012, 5); for (let k = 0; k < 6; k++) { const y = lo - 0.08 + ((hi - lo + 0.16) * k) / 5; metal.pipe([p - 0.08, y, -0.13], [q + 0.08, y, -0.13], 0.012, 0.012, 5); } for (const x of [p - 0.06, q + 0.06]) for (const y of [lo, hi]) metal.pipe([x, y, -0.13], [x, y, 0], 0.012, 0.012, 5); }
  };
  const cooler = (u: number, y: number, v = -0.42) => { trim.tint('#e4e2dc').box(u - 0.42, y, v, u + 0.42, y + 0.58, v + 0.32); metal.tint('#55585c'); for (let k = 0; k < 4; k++) { const r = 0.05 + k * 0.06, N = 14; for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, e = ((i + 1) / N) * Math.PI * 2; metal.quad([u - 0.1 + Math.cos(e) * r, y + 0.29 + Math.sin(e) * r, v - 0.006], [u - 0.1 + Math.cos(a) * r, y + 0.29 + Math.sin(a) * r, v - 0.006], [u - 0.1 + Math.cos(a) * (r + 0.03), y + 0.29 + Math.sin(a) * (r + 0.03), v - 0.006], [u - 0.1 + Math.cos(e) * (r + 0.03), y + 0.29 + Math.sin(e) * (r + 0.03), v - 0.006]); } } };
  const low = (a: number, b: number): Gap => [a, b, 1.8, 3.3], top = (a: number, b: number): Gap => [a, b, 5.2, 6.65];
  const right: [number, number][] = [[0.4, 3.4], [3.9, 6.9], [7.4, 10.4]], left: [number, number][] = [[16.8, 19.2], [22.95, 25.15]];
  const lowGaps = [...right, ...left].map(([a, b]) => low(a, b)), topGaps = [...right, ...left].map(([a, b]) => top(a, b));
  const porch = (y0: number, y1: number): Gap[] => PORCHES.map(([a, b]) => [a, b, y0, y1]);
  skin.tint(OUT); leaf(skin, 0, 0, 0.15, 0, FRONT, 0, UP, [...lowGaps, [PORCHES[0][0], PORCHES[0][1], 1.9, 3.75], [PORCHES[1][0], PORCHES[1][1], 0, 3.75], [DOOR[0], DOOR[1], RISE, RISE + 2.3]]);
  leaf(skin, 0, 0, 0.15, 0, FRONT, UP, BAND, [...topGaps, ...porch(5, 7.1)]);
  for (const [k0, k1] of [[0, 0.15], [FRONT - 0.15, FRONT]]) leaf(skin, 1, k0, k1, 0.15, DEEP, 0, BAND, k0 ? [] : [[5.4, 6, 1.6, 6.9]]);
  leaf(skin, 0, DEEP - 0.15, DEEP, 0, FRONT, 0, BAND, []);
  // The brown band under the roof all around
  trim.tint(BROWN).box(-0.03, BAND, -0.03, FRONT + 0.03, EAVE, DEEP + 0.03, 1, 'nsew');
  // The narrow window of the stairs in the northern end, brown
  trim.tint(DARK).box(0.02, 1.6, 5.4, 0.1, 6.9, 6); glass.tint('#4a5a66'); for (const y of [2, 3.6, 5.2]) glass.quad([-0.005, y, 5.48], [-0.005, y, 5.92], [-0.005, y + 1.2, 5.92], [-0.005, y + 1.2, 5.48]);
  // The southern two thirds are made of concrete slabs; their joints show
  trim.tint('#b89e90'); const free = (u: number, y: number) => ![...lowGaps, ...topGaps, ...porch(0.4, 7.2), [11.4, 12.7, 1.6, 7], [29.1, 30.5, 1.6, 7], [DOOR[0], DOOR[1], 0, 3.3] as Gap].some(([a, b, lo, hi]) => u > a - 0.02 && u < b + 0.02 && y > lo - 0.08 && y < hi + 0.02);
  for (let u = 12.3; u < FRONT; u += 1.12) for (let y = 0.3; y < BAND - 0.1; y += 0.2) if (free(u, y + 0.1)) trim.box(u - 0.009, y, -0.006, u + 0.009, y + 0.2, 0.01, 1, 'n');
  for (let y = 0.9; y < BAND - 0.2; y += 1.12) for (let u = 11.4; u < FRONT - 0.1; u += 0.2) if (free(u + 0.1, y)) trim.box(u, y - 0.009, -0.006, u + 0.2, y + 0.009, 0.01, 1, 'n');
  // Windows; the three at the northern end have blue curtains, two of them bars
  right.forEach(([a, b], i) => { window3(low(a, b), 0.1, i ? '#4669a8' : '#2f4f94', 3, i > 0); window3(top(a, b), 0.1, ['#aebfca', '#c3ccd0', '#5b78b4'][i]); });
  for (const [a, b] of left) { window3(low(a, b)); window3(top(a, b), 0.1, '#7f8f9c'); } trim.tint('#e3e0d8').box(16.85, 2.45, 0.06, 18, 3.25, 0.09);
  for (const [u, y] of [[0.6, 4.55], [7, 4.55], [0.5, 1.05], [4.2, 1.05], [16.2, 0.75], [25.85, 2.75]]) cooler(u, y);
  // Louvres next to the porches, on both floors
  for (const [a, b] of [[11.42, 12.65], [29.12, 30.45]]) for (const y of [1.65, 5.05]) { glass.tint('#1d1b1a').quad([b, y, -0.004], [a, y, -0.004], [a, y + 1.8, -0.004], [b, y + 1.8, -0.004]); skin.tint(OUT); for (let k = 0; k < 10; k++) skin.box(a - 0.03, y + k * 0.19, -0.07, b + 0.03, y + k * 0.19 + 0.1, 0.02, 2); }
  // Porches and balconies: sunk into the wall, dark brown inside, with a heavy brown front
  PORCHES.forEach(([a, b], i) => {
    const lined = (y0: number, y1: number, c: string) => { skin.tint(c); skin.box(a - 0.15, y0, 0.15, a, y1, SUNK, 2, 'e'); skin.box(b, y0, 0.15, b + 0.15, y1, SUNK, 2, 'w'); skin.box(a, y1, 0, b, y1 + 0.1, SUNK, 2, 'd'); };
    lined(UP, 7.1, DARK); skin.tint(DARK).box(a, UP, SUNK, b, 7.1, SUNK + 0.1, 2, 'n'); trim.tint(CONCRETE).box(a, UP + 0.02, 0, b, UP + 0.12, SUNK, 1, 'u');
    const door: Gap = [a + 0.12, a + 1.5, UP + 0.15, UP + 2.4]; trim.tint(FRAME).box(door[0], door[2], SUNK - 0.05, door[1], door[3], SUNK); glass.tint('#9fb0ba'); for (const k of [0, 1]) glass.quad([door[0] + 0.62 + k * 0.7, door[2] + 0.1, SUNK - 0.055], [door[0] + 0.07 + k * 0.7, door[2] + 0.1, SUNK - 0.055], [door[0] + 0.07 + k * 0.7, door[3] - 0.08, SUNK - 0.055], [door[0] + 0.62 + k * 0.7, door[3] - 0.08, SUNK - 0.055]);
    cooler(b - 0.65, 6.25, SUNK - 0.36);
    // The front of the balcony leans out and has a thick edge
    const v = -0.72, y0 = 3.85, y1 = 5.05, B = b + 0.35, A = a - 0.1; trim.tint(BROWN); trim.quad([B, y0, v + 0.14], [A, y0, v + 0.14], [A, y1, v], [B, y1, v]); trim.quad([A, y0, v + 0.14], [A, y0, 0], [A, y1, 0], [A, y1, v]); trim.quad([B, y0, 0], [B, y0, v + 0.14], [B, y1, v], [B, y1, 0]); trim.box(A, y0, v + 0.14, B, y0 + 0.02, 0, 1, 'd');
    trim.tint('#b58878').box(A - 0.05, y1 - 0.16, v - 0.05, B + 0.05, y1 + 0.03, v + 0.16); for (const x of [A - 0.05, B - 0.11]) trim.box(x, y1 - 0.16, v + 0.16, x + 0.16, y1 + 0.03, 0);
    for (let k = 0; k < 16; k++) { const u = a + 0.1 + ((b - a) * k) / 16, r = 0.09 + ((k * 7) % 5) * 0.015; green.tint(['#5d7040', '#7a7a4a', '#4c6236'][k % 3]).lathe(u, y1, v + 0.08, [[r, 0], [r * 1.1, r * 0.6], [r * 0.5, r * 1.3], [0, r * 1.5]], 6); }
    lined(i ? 0 : RISE, 3.75, i ? DARK : OUT);
    if (i) { // the southern one is an entrance, between two blocks with caps
      for (const [p, q] of [[a - 0.05, a + 0.38], [b - 0.3, b + 0.25]]) { trim.tint(BROWN).box(p, 0, -0.4, q, 1.85, 0.12); trim.tint('#b58878').box(p - 0.05, 1.85, -0.46, q + 0.05, 2, 0.16); }
    } else { trim.tint(BROWN).box(a - 0.15, 0.25, -0.35, b + 0.25, 1.75, 0.1); trim.tint('#b58878').box(a - 0.2, 1.75, -0.42, b + 0.3, 1.92, 0.14); trim.tint(FRAME).box(a + 0.15, RISE, SUNK - 0.05, a + 1.75, 3.2, SUNK); glass.tint('#3a4246'); for (const k of [0, 1]) glass.quad([a + 0.88 + k * 0.78, RISE + 0.1, SUNK - 0.055], [a + 0.24 + k * 0.78, RISE + 0.1, SUNK - 0.055], [a + 0.24 + k * 0.78, 3.1, SUNK - 0.055], [a + 0.88 + k * 0.78, 3.1, SUNK - 0.055]); skin.tint(OUT).box(a, RISE, SUNK, b, 3.75, SUNK + 0.08, 2, 'n'); }
  });
  { const [a, b] = PORCHES[1]; skin.tint(DARK); leaf(skin, 0, SUNK, SUNK + 0.07, a, b, RISE, 3.75, [[SIDE_DOOR[0], SIDE_DOOR[1], RISE, RISE + 2.2]]); trim.tint(FRAME).box(a + 0.005, RISE, 0.45, a + 0.04, RISE + 2.1, 1.15); glass.tint('#8fa0a8').quad([a + 0.045, RISE + 0.9, 1.05], [a + 0.045, RISE + 0.9, 0.55], [a + 0.045, RISE + 2, 0.55], [a + 0.045, RISE + 2, 1.05]); }
  // Frames of the two open doors, and the leaves, folded inwards
  metal.tint(FRAME); for (const [[p, q], v, h] of [[DOOR, 0.1, 2.3], [SIDE_DOOR, SUNK + 0.03, 2.2]] as [readonly [number, number], number, number][]) { for (const x of [p, q - 0.06]) metal.box(x, RISE, v - 0.04, x + 0.06, RISE + h, v + 0.04); metal.box(p, RISE + h - 0.06, v - 0.04, q, RISE + h, v + 0.04); const L = Math.min(0.95, q - p - 0.1), x = q - 0.03; metal.box(x - 0.02, RISE + 0.05, v + 0.2, x + 0.02, RISE + 0.35, v + 0.2 + L); metal.box(x - 0.02, RISE + 2, v + 0.2, x + 0.02, RISE + 2.12, v + 0.2 + L); for (const z of [v + 0.2, v + 0.12 + L]) metal.box(x - 0.02, RISE + 0.05, z, x + 0.02, RISE + 2.12, z + 0.08); clear.quad([x, RISE + 0.35, v + 0.2], [x, RISE + 0.35, v + 0.2 + L], [x, RISE + 2, v + 0.2 + L], [x, RISE + 2, v + 0.2]); }
  // The flue in the wall, downpipes, cellar windows just above the grass
  metal.tint('#2c2a29').pipe([21.5, 6.55, -0.22], [21.5, 6.55, 0.02], 0.17, 0.17, 14, true); metal.tint('#8b8a86').pipe([21.5, 6.55, -0.23], [21.5, 6.55, -0.18], 0.19, 0.19, 14);
  metal.tint(PIPE); for (const u of [0.1, 11.2, FRONT - 0.1]) { metal.pipe([u, 0.1, -0.1], [u, EAVE - 0.35, -0.1], 0.06, 0.06, 8); metal.pipe([u, EAVE - 0.35, -0.1], [u, EAVE, -0.5], 0.06, 0.06, 8); }
  for (const [a, b] of right) { trim.tint(FRAME).box(a + 0.3, 0.14, -0.03, b - 0.3, 0.56, 0.02); glass.tint('#23282c'); for (let k = 0; k < 3; k++) { const w = (b - a - 0.6) / 3, x = a + 0.3 + k * w; glass.quad([x + w - 0.04, 0.19, -0.035], [x + 0.04, 0.19, -0.035], [x + 0.04, 0.51, -0.035], [x + w - 0.04, 0.51, -0.035]); } }

  /* ---- the roof of terracotta sheet metal, a chimney with the siren, an aerial ---- */
  const o = 0.6, y = EAVE + 0.06, ridge = 10.9, mid = DEEP / 2, E: V3[] = [[-o, y, -o], [FRONT + o, y, -o], [FRONT + o, y, DEEP + o], [-o, y, DEEP + o]], R1: V3 = [mid, ridge, mid], R2: V3 = [FRONT - mid, ridge, mid];
  roof.tint('#ffffff'); roof.sheet(E[1], E[0], R1, R2, 1.1); roof.sheet(E[3], E[2], R2, R1, 1.1); roof.tri(E[0], E[3], R1, 1.1); roof.tri(E[2], E[1], R2, 1.1);
  trim.tint(DARK).box(-o, EAVE - 0.02, -o, FRONT + o, EAVE, DEEP + o, 1, 'd'); metal.tint('#6b4238'); for (let i = 0; i < 4; i++) { const a = E[i], b = E[(i + 1) % 4]; metal.beam(a[0], a[2], b[0], b[2], 0.13, EAVE - 0.05, EAVE + 0.09); } metal.tint('#a4644f').pipe(R1, R2, 0.09, 0.09, 6); for (const [a, b] of [[E[0], R1], [E[3], R1], [E[1], R2], [E[2], R2]]) metal.pipe(a, b, 0.07, 0.07, 6);
  const slope = (v: number) => y + ((ridge - y) * (v + o)) / (mid + o); metal.tint('#7d4a3c'); for (const [v, d] of [[0.5, 0], [1.3, 0.9]]) for (let u = 1.6 + d + v; u < FRONT - 2 - v; u += 1.85) for (const k of [0, 0.14]) metal.box(u, slope(v + k) + 0.03, v + k, u + 0.75, slope(v + k) + 0.09, v + k + 0.05);
  trim.tint('#8b7a6e').box(18.6, 10.3, 5.6, 21, 11.35, 6.4); trim.tint('#5d534d').box(18.5, 11.35, 5.5, 21.1, 11.45, 6.5); metal.tint('#4a4a48').pipe([19.8, 11.45, 6], [19.8, 11.95, 6], 0.06, 0.06, 6); metal.lathe(19.8, 11.75, 6, [[0.15, 0], [0.42, 0.1], [0.46, 0.18], [0.16, 0.26], [0.12, 0.4], [0.02, 0.44]], 14);
  metal.tint('#9a9c9e').pipe([15.6, 10.8, 5.2], [15.6, 13.9, 5.2], 0.025, 0.02, 6); for (const [yy, l] of [[13.7, 0.5], [13.2, 0.7]]) { metal.pipe([15.6 - l, yy, 5.2], [15.6 + l, yy, 5.2], 0.012, 0.012, 4); for (let k = 0; k < 7; k++) { const x = 15.6 - l + (k * l) / 3; metal.pipe([x, yy, 4.95], [x, yy, 5.45], 0.007, 0.007, 4); } }

  /* ---- in front: steps with a sloping cheek, the ramp with rails, the booth, poles, lawn behind a kerb of upright stones ---- */
  const [s0, sv, s1] = STEPS, N = 6; slab.tint(CONCRETE); for (let k = 0; k < N; k++) { const v = sv + ((-0.4 - sv) * k) / N; slab.box(s0, 0, v, s1, (RISE * (k + 1)) / N, 0.02, 1.4, 'un'); } slab.box(s0, RISE - 0.02, -0.4, s1, RISE, 0.3, 1.4, 'u'); trim.tint('#a5523c').box(DOOR[0], RISE, 0, DOOR[1], RISE + 0.012, 0.3, 1, 'u');
  const cheek = (a: number, b: number) => { const P = (u: number, t: number): [V3, V3] => [[u, 0, sv + (0 - sv) * t], [u, 0.35 + 1.25 * t, sv + (0 - sv) * t]], [a0, a1] = P(a, 0), [a2, a3] = P(a, 1), [q0, q1] = P(b, 0), [q2, q3] = P(b, 1); trim.quad(q0, a0, a1, q1); trim.quad(a0, a2, a3, a1); trim.quad(q2, q0, q1, q3); trim.quad(q1, a1, a3, q3); }; trim.tint('#cdbfb0'); cheek(s0 - 0.25, s0); cheek(s1, s1 + 0.2);
  const [r0, rv, r1] = RAMP; slab.tint(CONCRETE); slab.quad([r1, 0.01, rv], [r0, 0.01, rv], [r0, RISE, -0.4], [r1, RISE, -0.4]); slab.box(r0, RISE - 0.02, -0.4, r1, RISE, 0, 1.4, 'u'); slab.box(PORCHES[1][0], RISE - 0.02, 0, PORCHES[1][1], RISE, SUNK + 0.3, 1.4, 'u'); for (const u of [r0, r1]) { const q: [V3, V3, V3, V3] = [[u, 0, rv], [u, 0, 0], [u, RISE, -0.4], [u, 0.01, rv]]; slab.quad(...q); slab.quad(q[1], q[0], q[3], q[2]); }
  metal.tint('#c9ccce'); for (const u of [r0 - 0.05, r1 + 0.05]) { const h = (v: number) => RISE * Math.min(1, (v - rv) / (-rv - 0.4)); for (const up of [0.45, 0.92]) metal.pipe([u, h(rv + 0.1) + up, rv + 0.1], [u, RISE + up, -0.45], 0.024, 0.024, 7); for (const v of [rv + 0.1, -2, -0.45]) metal.pipe([u, 0, v], [u, h(v) + 0.92, v], 0.026, 0.026, 7); }
  { const [a, v0, b, v1] = BOOTH; trim.tint(OUT).box(a + 0.04, 0.08, v0 + 0.04, b - 0.04, 1.02, v1 - 0.04); trim.tint('#1f57b0'); for (const x of [a, b - 0.12]) for (const v of [v0, v1 - 0.12]) trim.box(x, 0, v, x + 0.12, 2.35, v + 0.12); for (const h of [0, 1.02, 2.2]) trim.box(a, h, v0, b, h + 0.1, v1, 1, 'udnsew');
    trim.box(b - 0.05, 0.05, v0 + 0.3, b + 0.02, 1.1, v0 + 1.2); for (const v of [v0 + 0.3, v0 + 1.14]) trim.box(b - 0.03, 1, v, b + 0.03, 2.2, v + 0.08); // the door, on the southern side
    const e = 0.3, y0 = 2.32, y1 = 2.62, y2 = 2.8, D: V3[] = [[a - e, y0, v0 - e], [b + e, y0, v0 - e], [b + e, y0, v1 + e], [a - e, y0, v1 + e]]; trim.tint('#2b66bf').box(a - e, y0, v0 - e, b + e, y1, v1 + e); trim.tint('#4a83d0'); for (let i = 0; i < 4; i++) { const p = D[i], q = D[(i + 1) % 4], c: V3 = [(a + b) / 2, y2, (v0 + v1) / 2]; trim.tri([q[0], y1, q[2]], [p[0], y1, p[2]], c); }
    clear.box(a + 0.05, 1.1, v0 + 0.05, b - 0.05, 2.2, v1 - 0.05, 1, 'nsew'); trim.tint('#8a6a4a').box(a + 0.15, 1, v0 + 0.15, b - 0.7, 1.05, v0 + 0.6); }
  for (const [u, v] of POLES) { metal.tint('#c3c8cc').pipe([u, 0, v], [u, 4.2, v], 0.06, 0.05, 9); metal.pipe([u, 4.2, v], [u, 9.2, v], 0.042, 0.03, 8); }
  for (const [u, v] of GLOBES) metal.tint('#7c8084').pipe([u, 0, v], [u, 0.75, v], 0.04, 0.04, 7);
  for (const [a, b] of [[-0.4, 20.1], [25, 26.7], [28.9, FRONT + 0.4]]) { lawn.tint('#76804a').box(a, -0.3, -3.5, b, 0.05, 0, 2.6); for (let u = a; u < b; u += 0.21) stone2(slab, u, -3.62, ((u * 53) % 1) * 0.05); for (const u of [a, b]) for (let v = -3.5; v < -0.1; v += 0.21) stone2(slab, u, v, ((v * -37) % 1) * 0.05); }
  slab.tint('#b5b0a6').box(20.1, -0.2, -3.7, 25, 0.02, 0, 1.4, 'un');
  for (const [u, v, h] of CONIFERS) { metal.tint('#6a5a4a').pipe([u, 0, v], [u, h * 0.8, v], h * 0.022, h * 0.008, 7); const n = h > 8 ? 13 : 9, from = h > 8 ? 2.6 : 0.35; for (let k = 0; k < n; k++) { const t = k / n, y0 = from + (h - from) * t, r = (h > 8 ? 2.5 : h * 0.24) * (1 - t) * (0.85 + ((k * 13) % 5) * 0.06) + 0.12, th = ((h - from) / n) * 1.9, spikes = 14; green.tint(['#2c4427', '#35502d', '#3f5c34'][(k + Math.floor(h)) % 3]); for (let i = 0; i < spikes; i++) { const a = ((i + (k % 2) / 2) / spikes) * Math.PI * 2, e = a + (Math.PI * 2) / spikes, m = (a + e) / 2, q = r * (0.86 + ((i * 7 + k) % 4) * 0.07); green.tri([u + Math.cos(e) * r * 0.5, y0 + th * 0.35, v + Math.sin(e) * r * 0.5], [u + Math.cos(m) * q, y0 - r * 0.12, v + Math.sin(m) * q], [u, y0 + th, v]); green.tri([u + Math.cos(m) * q, y0 - r * 0.12, v + Math.sin(m) * q], [u + Math.cos(a) * r * 0.5, y0 + th * 0.35, v + Math.sin(a) * r * 0.5], [u, y0 + th, v]); } } }
  for (const [u, v, r] of [[10.6, -1.4, 0.55], [1.2, -2.6, 0.4], [30, -1.6, 0.5], [26, -0.6, 0.35]]) green.tint('#5f7a36').lathe(u, 0.02, v, [[r * 0.6, 0], [r, r * 0.4], [r * 0.9, r * 0.9], [r * 0.45, r * 1.3], [0, r * 1.4]], 10);
  trim.tint('#c0322a').box(19.1, 0.05, -1, 19.75, 1.05, -0.45); // the red box at the steps
  // White balustrade at the way down to the cellar
  trim.tint('#e4e2dc').box(7.6, 0.72, -1.75, 10.1, 0.82, -1.6); trim.box(7.6, 0.05, -1.75, 10.1, 0.13, -1.6); for (let u = 7.7; u < 10.1; u += 0.26) trim.lathe(u, 0.13, -1.675, [[0.05, 0], [0.03, 0.08], [0.065, 0.25], [0.03, 0.48], [0.05, 0.59]], 7);

  /* ---- inside: white leaves behind the outer walls, floors, the ceiling with its light panels ---- */
  const g2 = ([a, b, lo, hi]: Gap): Gap => [a, b, lo - RISE, Math.min(C, hi - RISE)]; wall.tint(IN);
  leaf(wall, 0, 0.15, 0.3, 0.15, PORCHES[0][0] - 0.15, 0, C, right.map(([a, b]) => g2(low(a, b)))); leaf(wall, 0, 0.15, 0.3, PORCHES[0][1] + 0.15, PORCHES[1][0] - 0.15, 0, C, [...left.map(([a, b]) => g2(low(a, b))), [DOOR[0], DOOR[1], 0, 2.3]]); leaf(wall, 0, 0.15, 0.3, PORCHES[1][1] + 0.15, FRONT - 0.15, 0, C, []);
  leaf(wall, 0, SUNK + 0.08, SUNK + 0.15, PORCHES[0][0] - 0.15, PORCHES[0][1] + 0.15, 0, C, []); leaf(wall, 0, SUNK + 0.07, SUNK + 0.15, PORCHES[1][0] - 0.15, PORCHES[1][1] + 0.15, 0, C, [[SIDE_DOOR[0], SIDE_DOOR[1], 0, 2.2]]);
  for (const [a, b] of PORCHES) { leaf(wall, 1, a - 0.15, a - 0.02, 0.15, SUNK + 0.1, 0, C, []); leaf(wall, 1, b + 0.02, b + 0.15, 0.15, SUNK + 0.1, 0, C, []); }
  leaf(wall, 0, DEEP - 0.3, DEEP - 0.15, 0.15, FRONT - 0.15, 0, C, []); for (const [k0, k1] of [[0.15, 0.3], [FRONT - 0.3, FRONT - 0.15]]) leaf(wall, 1, k0, k1, 0.3, DEEP - 0.3, 0, C, []);
  for (const u of ROOMS) leaf(wall, 1, u - 0.1, u + 0.1, 0.3, DEEP - 0.3, 0, C, [[INNER[0], INNER[1], 0, 2.15]]); leaf(wall, 1, 5.6, 5.8, BARS, DEEP - 0.3, 0, C, []);
  plain.tint('#cfccc4'); for (const u of ROOMS) for (const s of [-0.13, 0.1]) { plain.box(u + s, 0, INNER[0] - 0.08, u + s + 0.03, 2.23, INNER[0]); plain.box(u + s, 0, INNER[1], u + s + 0.03, 2.23, INNER[1] + 0.08); plain.box(u + s, 2.15, INNER[0], u + s + 0.03, 2.23, INNER[1]); }
  stone.tint('#b9b6ae').box(0.15, -0.05, 0.15, ROOMS[0], 0.01, DEEP - 0.15, 2.4, 'u'); stone.box(ROOMS[1], -0.05, SUNK + 0.07, FRONT - 0.15, 0.01, DEEP - 0.15, 2.4, 'u'); stone.box(ROOMS[1], -0.05, 0.15, PORCHES[1][0], 0.01, SUNK + 0.07, 2.4, 'u'); stone.box(PORCHES[1][1], -0.05, 0.15, FRONT - 0.15, 0.01, SUNK + 0.07, 2.4, 'u');
  wood.tint('#cdb48f').box(ROOMS[0], -0.05, 0.15, ROOMS[1], 0.011, DEEP - 0.15, 2, 'u'); wall.tint('#dedcd6').box(0.15, C, 0.15, FRONT - 0.15, C + 0.05, DEEP - 0.15, 2, 'd');
  const lamps: THREE.Vector3[] = [], lamp = (u: number, v: number) => { glow.box(u - 0.6, C - 0.03, v - 0.3, u + 0.6, C, v + 0.3, 1, 'dnsew'); const [a, b] = out(u, v); lamps.push(new THREE.Vector3(a + OX, RISE + C - 0.35, b + OY)); }; glow.tint('#ffffff');
  for (const [u, v] of [[25, 3.4], [28.5, 3.4], [26.7, 8.4], [13.5, 3.4], [17.3, 3], [21, 3], [17, 8], [3, 2.6], [8.4, 2.6], [3, 7.5], [8.4, 7.5]]) lamp(u, v);

  /* ---- the hall: a counter with glass, the duty room behind it, chairs to wait on ---- */
  const [front, back] = COUNTER_AT; wood.tint('#c09a68').box(11.3, 0, front + 0.05, 22.6, 1.02, back - 0.05, 1.6); wood.tint('#e0c79c').box(11.3, 1.02, front - 0.05, 22.6, 1.08, back, 1.6); plain.tint('#1f3d7a').box(11.3, 0.72, front + 0.03, 22.6, 0.84, front + 0.05, 1, 'n');
  for (let u = 11.34; u <= 22.7; u += 1.876) if (Math.abs(u - 17) > 0.9) steel.tint('#9ea2a6').box(u - 0.02, 1.08, 5.56, u + 0.02, 2.1, 5.6); steel.box(11.3, 2.08, 5.55, 22.6, 2.12, 5.61);
  for (const [a, b] of [[11.3, 16.2], [17.8, 22.6]]) panes.quad([a, 1.08, 5.58], [b, 1.08, 5.58], [b, 2.08, 5.58], [a, 2.08, 5.58]);
  steel.tint('#c9a24a').lathe(17, 1.08, 5.35, [[0.07, 0], [0.07, 0.015], [0.055, 0.04], [0.02, 0.055], [0.008, 0.06], [0.008, 0.075], [0, 0.08]], 16); // the bell
  const chair = (u: number, v: number, turn: 1 | -1, c = '#1d1f22') => { plain.tint(c).box(u - 0.23, 0.42, v - 0.22, u + 0.23, 0.47, v + 0.22); plain.box(u - 0.22, 0.52, v - 0.23 * turn - 0.02, u + 0.22, 0.92, v - 0.23 * turn + 0.02); steel.tint('#8d9195'); for (const a of [-0.2, 0.2]) { for (const b of [-0.18, 0.18]) steel.pipe([u + a, 0.02, v + b], [u + a, 0.42, v + b], 0.012, 0.012, 5); steel.pipe([u + a, 0.42, v - 0.21 * turn], [u + a, 0.9, v - 0.23 * turn], 0.012, 0.012, 5); } };
  for (const [a, , b] of CHAIRS) for (let u = a + 0.32; u < b; u += 0.6) chair(u, 0.65, 1);
  // The duty room is empty: two screens, a keyboard, binders, a radio set, and a door
  const screen = (u: number, v: number, y: number, s: 1 | -1) => { plain.tint('#17181b').box(u - 0.27, y + 0.12, v - 0.02, u + 0.27, y + 0.45, v + 0.02); plain.box(u - 0.03, y, v - 0.03, u + 0.03, y + 0.14, v + 0.03); plain.box(u - 0.12, y, v - 0.09, u + 0.12, y + 0.015, v + 0.09); glow.tint('#5f8fc4'); const z = v + 0.022 * s, q: V3[] = [[u - 0.25 * s, y + 0.14, z], [u + 0.25 * s, y + 0.14, z], [u + 0.25 * s, y + 0.43, z], [u - 0.25 * s, y + 0.43, z]]; glow.quad(q[0], q[1], q[2], q[3]); glow.tint('#ffffff'); };
  glow.tint('#ffffff');
  for (const u of [14.2, 19.6]) { screen(u, 6.45, 0.76, 1); plain.tint('#2a2c30').box(u - 0.2, 0.76, 6.68, u + 0.2, 0.78, 6.82); chair(u, 7.4, -1, '#262a33'); } wood.tint('#c9ac7e').box(12.6, 0.72, 6.05, 21.4, 0.76, 6.95, 1.6); for (const u of [12.7, 17, 21.3]) wood.box(u - 0.03, 0, 6.1, u + 0.03, 0.72, 6.9, 1.6);
  wood.tint('#b8925f').box(11.6, 0, 9.75, 15.4, 1.9, 10.15, 1.6); for (let i = 0; i < 44; i++) { const y = [0.12, 0.72, 1.3][i % 3], u = 11.7 + Math.floor(i / 3) * 0.245; plain.tint(['#1f3d7a', '#28292c', '#8a2a26', '#3d5a3f', '#1f3d7a'][(i * 7) % 5]).box(u, y, 9.68, u + 0.2, y + 0.42, 9.76); }
  plain.tint('#7d5a3c').box(19.6, 0, 10.14, 20.6, 2.1, 10.19); steel.tint('#c8c8c4').box(19.7, 1, 10.08, 19.85, 1.03, 10.14);

  /* ---- the office for documents ---- */
  const [d0, v0, d1, v1] = DESK; wood.tint('#c09a68').box(d0, 0, v0 + 0.05, d1, 0.98, v1 - 0.05, 1.6); wood.tint('#e0c79c').box(d0, 0.98, v0, d1, 1.03, v1, 1.6);
  for (const u of [24.4, 27, 29.6]) { screen(u, v1 - 0.15, 1.03, 1); chair(u, 7.6, -1, '#262a33'); } for (const u of [25.7, 28.3]) { steel.tint('#9ea2a6').box(u - 0.02, 1.03, v0 + 0.2, u + 0.02, 1.75, v1 - 0.1); }
  for (const v of [9.7]) for (let u = 23.1; u < 29.6; u += 1.05) { plain.tint('#aab0b4').box(u, 0, v, u + 1, 1.85, v + 0.45); plain.tint('#7f868b'); for (const y of [0.45, 0.9, 1.35]) plain.box(u + 0.4, y, v - 0.02, u + 0.6, y + 0.03, v); }
  const [t0, , t1] = TICKETS; steel.tint('#2b4f9a').box(t0, 0, 3.5, t1, 1.35, 4); plain.tint('#e9e8e4').box(t1, 0.9, 3.6, t1 + 0.012, 1.25, 3.9); plain.tint('#d23b30').box(t1, 1.02, 3.68, t1 + 0.03, 1.12, 3.82);

  /* ---- two cells ---- */
  const bar = (a: number, b: number, s: Shape, v = BARS) => { s.tint('#3c4046'); for (let u = a + 0.05; u < b; u += 0.12) s.pipe([u, 0.02, v], [u, C, v], 0.013, 0.013, 6); for (const y of [0.1, 1.05, 2.2]) s.box(a, y, v - 0.02, b, y + 0.05, v + 0.02); };
  for (const { from, to, door } of CELLS) { bar(from, door[0], steel); bar(door[1], to, steel); steel.tint('#3c4046'); for (const u of door) steel.box(u - 0.035, 0, BARS - 0.035, u + 0.035, C, BARS + 0.035); }
  const gates = CELLS.map(({ door }) => { const s = new Shape(); s.tint('#4a4f57'); for (let u = 0.08; u < door[1] - door[0]; u += 0.12) s.pipe([u, 0.05, 0], [u, 2.2, 0], 0.013, 0.013, 6); for (const y of [0.05, 1.05, 2.15]) s.box(0.03, y, -0.02, door[1] - door[0] - 0.03, y + 0.05, 0.02); s.tint('#2b2d31').box(door[1] - door[0] - 0.2, 0.95, -0.05, door[1] - door[0] - 0.05, 1.2, 0.05); const g = new THREE.Group(); g.position.set(door[0], 0, BARS); g.add(s.mesh(mat({ metalness: 0.6, roughness: 0.4 }))); g.rotation.y = -1.5; room.add(g); return g; });
  for (const [a, b, c, d] of BUNKS) { wood.tint('#a98a60').box(a, 0.4, b, c, 0.46, d, 1.6); steel.tint('#3c4046').box(a, 0, b, a + 0.05, 0.4, d); steel.box(c - 0.05, 0, b, c, 0.4, d); plain.tint('#4b5a6e').box(a + 0.05, 0.46, b + 0.05, c - 0.05, 0.56, d - 0.03); plain.tint('#e3e1da').box(c - 0.55, 0.56, b + 0.12, c - 0.1, 0.65, d - 0.1); }

  /* ---- signs, papers and flags ---- */
  const face = (cw: number, ch: number, draw: (c: CanvasRenderingContext2D) => void) => { const map = drawn(cw, ch, draw); return new THREE.MeshStandardMaterial({ map, roughness: 0.6, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.04 }); };
  /** On a wall; turn 0 looks out to the street, PI into the house, PI/2 and -PI/2 along it. */
  const hang = (m: THREE.Material, wide: number, tall: number, u: number, y: number, v: number, turn: number, into: THREE.Object3D = room) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), m); o.position.set(u, y, v); o.rotation.y = Math.PI - turn; o.receiveShadow = true; into.add(o); };
  const text = (lines: string[], cw: number, ch: number, bg: string, fg = '#ffffff', size = 0.6) => face(cw, ch, (c) => { c.fillStyle = bg; c.fillRect(0, 0, cw, ch); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; lines.forEach((t, i) => { const h = ch / lines.length; c.font = `700 ${h * size}px Arial, sans-serif`; c.fillText(t, cw / 2, h * (i + 0.53), cw * 0.92); }); });
  const duty = text(['ДЕЖУРНА СЛУЖБА'], 1024, 96, '#1c3f86'); lit.push({ material: duty, day: 0.25, night: 0.4 });
  hang(duty, 4.2, 0.36, 17, 2.42, 5.54, 0);
  hang(text(['ЗАДРЖУВАЊЕ'], 512, 96, '#1c3f86'), 1.3, 0.24, 11.32, 2.45, 2.4, -Math.PI / 2); hang(text(['ДОКУМЕНТИ'], 512, 96, '#1c3f86'), 1.3, 0.24, 22.58, 2.45, 2.4, Math.PI / 2);
  hang(text(['ЗЕМЕТЕ', 'БРОЈ'], 256, 160, '#f2f1ec', '#1c3f86'), 0.42, 0.26, 23.32, 1.52, 3.75, -Math.PI / 2);
  // Who sits in the first cell: the name, on a card at the bars and scratched into the wall over the bunk
  const card = text(['CUNATA'], 512, 128, '#f2f1ec', '#22252b', 0.6); card.side = THREE.FrontSide;
  hang(card, 0.62, 0.16, 1.3, 1.62, BARS - 0.05, 0);
  const scratched = face(512, 128, (c) => { c.clearRect(0, 0, 512, 128); c.strokeStyle = '#4a4a4c'; c.lineWidth = 4; c.font = 'italic 700 92px "Comic Sans MS", "Marker Felt", cursive'; c.textAlign = 'center'; for (const d of [0, 2]) c.strokeText('Cunata', 256 + d, 94 + d); }); scratched.transparent = true; scratched.emissiveIntensity = 0;
  hang(scratched, 1.5, 0.38, 2.1, 1.6, DEEP - 0.31, 0);
  // Outside there is no big sign: a badge high on the wall, black plates at the door, papers in the booth, two white globes
  const shield = face(256, 300, (c) => { const path = (k: number) => { c.beginPath(); const X = (v: number) => 128 + (v - 128) * k, Y = (v: number) => 146 + (v - 146) * k; c.moveTo(X(128), Y(8)); c.quadraticCurveTo(X(190), Y(44), X(244), Y(34)); c.quadraticCurveTo(X(256), Y(210), X(128), Y(292)); c.quadraticCurveTo(X(0), Y(210), X(12), Y(34)); c.quadraticCurveTo(X(66), Y(44), X(128), Y(8)); }; path(1); c.fillStyle = '#c9a03c'; c.fill(); path(0.92); c.fillStyle = '#1d2a55'; c.fill(); c.fillStyle = '#e8c766'; c.textAlign = 'center'; c.font = '700 34px Arial, sans-serif'; c.fillText('ПОЛИЦИЈА', 128, 88, 190); c.beginPath(); c.arc(128, 172, 44, 0, 7); c.fill(); c.fillStyle = '#b3322b'; c.beginPath(); c.arc(128, 172, 30, 0, 7); c.fill(); c.fillStyle = '#e8c766'; for (let i = 0; i < 8; i++) { c.save(); c.translate(128, 172); c.rotate((i * Math.PI) / 4); c.fillRect(-3, -30, 6, 60); c.restore(); } }); shield.transparent = true; shield.alphaTest = 0.5;
  hang(shield, 0.62, 0.73, 21.3, 4.75, -0.05, 0, group);
  const plate = text(['РЕПУБЛИКА СЕВЕРНА МАКЕДОНИЈА', 'МИНИСТЕРСТВО ЗА ВНАТРЕШНИ РАБОТИ', 'ПОЛИЦИСКА СТАНИЦА КОЧАНИ'], 512, 256, '#17181b', '#d9d6cc', 0.34); hang(plate, 0.62, 0.42, 20.1, 2.62, -0.03, 0, group);
  const paper = text(['ПРИЈАВНИЦА'], 512, 256, '#f3f1ea', '#22252b', 0.3); hang(paper, 0.34, 0.2, 23.6, 1.62, b0v - 0.02, 0, group);
  // Papers with lines and a phone list, and nobody's picture on any of them
  hang(face(1024, 640, (c) => { c.fillStyle = '#a77f4e'; c.fillRect(0, 0, 1024, 640); c.strokeStyle = '#5f4527'; c.lineWidth = 22; c.strokeRect(0, 0, 1024, 640); const sheet = (x: number, y: number, a: number, b: number, title: string, rows: string[], ink = '#1c3f86') => { c.fillStyle = '#f7f5ee'; c.fillRect(x, y, a, b); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 34px Arial, sans-serif'; c.fillText(title, x + a / 2, y + 40, a - 20); c.fillStyle = '#33363c'; c.textAlign = 'left'; c.font = '600 32px Arial, sans-serif'; rows.forEach((t, i) => c.fillText(t, x + 24, y + 98 + i * 52, a - 48)); c.fillStyle = '#c23a30'; c.beginPath(); c.arc(x + a / 2, y + 9, 8, 0, 7); c.fill(); };
    sheet(50, 50, 400, 330, 'ВАЖНИ БРОЕВИ', ['192  Полиција', '193  Пожарна', '194  Брза помош', '112  Итни случаи']); sheet(490, 60, 230, 250, 'ИЗВЕСТУВАЊЕ', ['–––––––––', '––––––––', '–––––––––']); sheet(760, 50, 220, 300, 'РАБОТНО ВРЕМЕ', ['–––––––', '–––––––', '––––––']); sheet(490, 360, 480, 220, 'ИЗГУБЕНО – НАЈДЕНО', ['Клучеви, чадор', 'Прашајте на шалтер'], '#8a2a26'); sheet(60, 420, 380, 160, 'НЕ ПИЕТЕ И ВОЗЕТЕ', ['–––––––––––––––'], '#8a2a26'); }), 1.7, 1.07, 11.315, 1.6, 4.15, -Math.PI / 2);
  // The flags hang down along their poles, as on every picture
  const flag = (draw: (c: CanvasRenderingContext2D) => void, [u, v]: [number, number], s: number) => {
    const g = new THREE.PlaneGeometry(0.62, 1.9, 10, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 0.31, y = 0.95 - p.getY(i); p.setXYZ(i, 0.05 + x * (0.62 + 0.25 * Math.sin(y * 1.7 + s)), 8.95 - y - x * 0.55, Math.sin(x * 17 + s) * 0.07 * Math.min(1, y + 0.3)); } g.computeVertexNormals();
    const m = face(144, 256, (c) => { c.translate(0, 256); c.rotate(-Math.PI / 2); draw(c); }), o = new THREE.Mesh(g, m); o.position.set(u, 0, v); o.rotation.y = Math.PI; o.castShadow = true; group.add(o); };
  const sun = (c: CanvasRenderingContext2D) => { c.fillStyle = '#d20000'; c.fillRect(0, 0, 256, 144); c.fillStyle = '#ffe600'; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, L = 170; c.beginPath(); c.moveTo(128 + Math.cos(a) * 26, 72 + Math.sin(a) * 26); c.lineTo(128 + Math.cos(a - 0.11) * L, 72 + Math.sin(a - 0.11) * L); c.lineTo(128 + Math.cos(a + 0.11) * L, 72 + Math.sin(a + 0.11) * L); c.fill(); } c.beginPath(); c.arc(128, 72, 22, 0, 7); c.fill(); c.strokeStyle = '#d20000'; c.lineWidth = 4; c.stroke(); };
  flag(sun, POLES[0], 0.4); flag(sun, POLES[2], 2.9);
  flag((c) => { c.fillStyle = '#17318f'; c.fillRect(0, 0, 256, 144); c.fillStyle = '#ffd617'; for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 3.4 : 8.5, b = (k * Math.PI) / 5 - Math.PI / 2; c.lineTo(128 + Math.cos(a) * 46 + Math.cos(b) * r, 72 + Math.sin(a) * 46 + Math.sin(b) * r); } c.fill(); } }, POLES[1], 1.7);
  const ball = face(1024, 512, (c) => { c.fillStyle = '#eceae4'; c.fillRect(0, 0, 1024, 512); c.fillStyle = '#1c3f86'; c.font = '700 58px Arial, sans-serif'; c.textAlign = 'center'; for (const x of [256, 768]) { c.fillRect(x - 165, 226, 330, 5); c.fillText('ПОЛИЦИЈА', x, 282); c.fillRect(x - 165, 298, 330, 5); } }); lit.push({ material: ball, day: 0.08, night: 1 });
  for (const [u, v] of GLOBES) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 16), ball); o.position.set(u, 1.05, v); o.rotation.y = Math.PI / 2; o.castShadow = true; group.add(o); }

  const lightM = mat({ color: '#ffffff', emissive: '#fff6e6', emissiveIntensity: 0.9 }), pane = () => new THREE.MeshPhysicalMaterial({ color: '#a8c0c4', roughness: 0.03, transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 });
  room.add(wall.mesh(mat({ normalMap: plaster.normalMap, roughness: 0.92 })), plain.mesh(mat({ roughness: 0.6 })), steel.mesh(mat({ roughness: 0.38, metalness: 0.55 })), wood.mesh(mat({ ...planks, roughness: 0.55 })), stone.mesh(mat({ ...tiles, roughness: 0.5 })), glow.mesh(lightM, false, false), panes.mesh(pane(), false, false));
  // Sheet metal: a rib every few hands, running down the slope
  const ribs = drawn(128, 32, (c) => { const g = c.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, '#c98a72'); g.addColorStop(0.72, '#c08069'); g.addColorStop(0.8, '#8d5343'); g.addColorStop(0.9, '#d79c85'); g.addColorStop(1, '#c98a72'); for (const x of [0, 64]) { c.save(); c.translate(x, 0); c.fillStyle = g; c.fillRect(0, 0, 64, 32); c.restore(); } }); ribs.wrapS = ribs.wrapT = THREE.RepeatWrapping;
  group.add(skin.mesh(mat({ normalMap: plaster.normalMap, roughness: 0.95 })), trim.mesh(mat({ roughness: 0.75 })), metal.mesh(mat({ roughness: 0.5, metalness: 0.3 })), glass.mesh(mat({ roughness: 0.12, metalness: 0.1, envMapIntensity: 1.3 })), slab.mesh(mat({ normalMap: plaster.normalMap, roughness: 0.95 })), lawn.mesh(mat({ ...surface('leafy_grass'), roughness: 1 })), roof.mesh(mat({ map: ribs, roughness: 0.6, metalness: 0.15 })), green.mesh(mat({ roughness: 1, side: THREE.DoubleSide, flatShading: true })), clear.mesh(pane(), false, false));

  /* ---- the car of the police among the parked ones: letters, and the lights on the roof ---- */
  const all = new THREE.Group(); all.add(group);
  const badge = text(['ПОЛИЦИЈА'], 512, 100, '#f1f1ee', '#1c49a8', 0.85);
  { const [s, o] = ROWS[0], [x, y] = spot(s, o), car = new THREE.Group(), q = new Shape(); car.position.set(x + OX, 0, y + OY); car.rotation.y = Math.atan2(0.685, 0.7285);
    q.tint('#2a2c31').box(-0.5, 1.45, -0.12, 0.5, 1.49, 0.12); q.tint('#1d4fd0').box(-0.5, 1.49, -0.11, 0.5, 1.59, 0.11); car.add(q.mesh(mat({ roughness: 0.25 })));
    for (const d of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.26), badge); p.position.set(d * 0.93, 0.66, 0); p.rotation.y = (d * Math.PI) / 2; car.add(p); } all.add(car); }
  return { group: all, lamps, tick: (dt: number) => gates.forEach((g, i) => { const to = shut.has(i) ? 0 : -1.5; g.rotation.y += (to - g.rotation.y) * (1 - Math.exp(-dt * 9)); g.updateMatrix(); }) };
}
/** One upright stone of the kerb. */
function stone2(s: Shape, u: number, v: number, d: number) { s.tint(['#a8a194', '#989184', '#b3ad9f'][Math.floor(Math.abs(u * 31 + v * 17)) % 3]).box(u, -0.2, v, u + 0.18, 0.24 + d, v + 0.13, 1, 'unsew'); }
