/**
 * River, the café in a dark container at the wall of the river, its neighbour by the bridge and the terrace between them and the playground,
 * from photos of 2024 to 2026 and street pictures from the other bank. Where they stand: shared/walk.ts; what was seen and what is a guess: art/town-notes.md.
 */
import * as THREE from 'three';
import { beside, BISTROS, LONG_TABLES, NEIGHBOUR, POLE, QUAY_TURN, RIVER_HOUSE, RIVER_SHADES } from '../../shared/walk.js';
import { OX, OY } from '../../shared/world.js';
import { drawn } from './assets.js';
import { floorOf, levelled } from './land.js';
import { many, Shape, type V3 } from './shape.js';
import type { Lit } from './town.js';

const DARK = '#2c3238', FRAME = '#3a4249', STEEL = '#a9aeb3', WOOD = '#8f5a36';

/** One picture for everything that is painted: the big letters, the poster with the cups, the bottle. */
function painted() {
  return drawn(1024, 512, (c) => {
    c.fillStyle = '#17191c'; c.fillRect(0, 0, 1024, 512); c.textAlign = 'center';
    c.fillStyle = '#d6272b'; c.save(); c.translate(280, 496); c.scale(1, 2.45); c.font = '900 226px Impact, "Arial Narrow", "Arial Black", sans-serif'; c.fillText('RIVER', 0, 0, 548); c.restore();
    // The poster, 284 wide: the name in light blue under a small wave, three cups on top of each other
    c.save(); c.translate(576, 0); c.beginPath(); c.rect(0, 0, 284, 512); c.clip(); c.fillStyle = '#211d20'; c.fillRect(0, 0, 284, 512);
    const wave = (x: number, y: number, w: number, col: string, l: number) => { c.strokeStyle = col; c.lineWidth = l; c.beginPath(); c.moveTo(x - w, y + w * 0.25); c.bezierCurveTo(x - w * 0.4, y - w * 0.7, x + w * 0.4, y + w * 0.8, x + w, y - w * 0.25); c.stroke(); };
    const name = (x: number, y: number, s: number, col: string) => { c.save(); c.translate(x, y); c.transform(1, 0, -0.12, 1, 0, 0); c.fillStyle = col; c.font = `900 ${s}px Impact, "Arial Narrow", sans-serif`; c.fillText('RIVER', 0, 0); c.restore(); };
    wave(142, 26, 16, '#5fb4d8', 5); name(142, 104, 66, '#5fb4d8'); c.fillStyle = '#5fb4d8'; c.font = 'italic 700 13px Arial, sans-serif'; c.fillText('ESPRESSO STUDIO', 146, 124);
    ([[140, 206, 0.13, '#c73a5a', '#2a1c22'], [158, 326, -0.2, '#f3ece6', '#1d1c22'], [134, 446, 0.22, '#d9668a', '#7a2c4c']] as const).forEach(([x, y, a, col, ink], i) => {
      c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(-78, -62); c.lineTo(78, -62); c.lineTo(58, 66); c.lineTo(-58, 66); c.closePath(); c.fillStyle = col; c.fill(); c.save(); c.clip();
      if (i === 1) for (let k = 0; k < 5; k++) { c.strokeStyle = ['#1d1c22', '#e8866f', '#6fb3c9', '#1d1c22', '#e8866f'][k]; c.lineWidth = 17; c.beginPath(); c.moveTo(-72 + k * 36, -70); c.bezierCurveTo(-34 + k * 36, -20, -100 + k * 36, 20, -56 + k * 34, 74); c.stroke(); } else { name(0, 24, 46, ink); wave(0, -30, 11, ink, 4); }
      const g = c.createLinearGradient(-78, 0, 78, 0); g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(0.4, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.34)'); c.fillStyle = g; c.fillRect(-90, -70, 180, 150); c.restore();
      c.fillStyle = '#e9e3dc'; c.beginPath(); c.ellipse(0, -62, 80, 7, 0, 0, 7); c.fill(); c.restore(); });
    c.restore();
    // The bottle, drawn in chalk
    c.strokeStyle = '#eceae4'; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(944 + s * 13, 60); c.lineTo(944 + s * 14, 120); c.bezierCurveTo(944 + s * 18, 170, 944 + s * 46, 190, 944 + s * 44, 250); c.bezierCurveTo(944 + s * 42, 300, 944 + s * 30, 320, 944 + s * 36, 370); c.lineTo(944 + s * 38, 450); } c.moveTo(928, 60); c.lineTo(960, 60); c.moveTo(906, 450); c.quadraticCurveTo(944, 466, 982, 450); c.stroke();
    c.fillStyle = '#eceae4'; c.font = 'italic 700 34px "Brush Script MT", "Snell Roundhand", Georgia, serif'; c.fillText('Coca-Cola', 944, 268, 130);
  });
}
const LETTERS = [0, 0, 560 / 1024, 1] as const, POSTER = [577 / 1024, 0, 859 / 1024, 1] as const, BOTTLE = [866 / 1024, 0, 1, 1] as const;

export function river(lit: Lit[]) {
  const g = new THREE.Group(), body = new Shape(), steel = new Shape(), wood = new Shape(), glass = new Shape(), art = new Shape(), leaf = new Shape(), lamp = new Shape(), all = [body, steel, wood, glass, art, leaf, lamp];
  const cos = Math.cos(QUAY_TURN), sin = Math.sin(QUAY_TURN);
  /** Whatever `make` adds is built square, x away from the river and z along the wall to the south, then turned and set down at that spot of the wall. */
  const place = (house: typeof RIVER_HOUSE, make: () => void) => levelled(all, floorOf([[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => { const [x, y] = beside(house.at, house.e[i], house.s[j]); return [x + OX, y + OY]; })), () => {
    const from = all.map((q) => q.pos.length); make();
    all.forEach((q, k) => { for (let i = from[k]; i < q.pos.length; i += 3) { const [x, z, u, w] = [q.pos[i], q.pos[i + 2], q.nor[i], q.nor[i + 2]]; q.pos[i] = OX + house.at[0] + x * cos + z * sin; q.pos[i + 2] = OY + house.at[1] - x * sin + z * cos; q.nor[i] = u * cos + w * sin; q.nor[i + 2] = -u * sin + w * cos; } });
  });
  const pipe = (a: V3, b: V3, r = 0.02) => steel.pipe(a, b, r, r, 6);
  /** A railing: posts and thin bars between two spots, both may be on a slope. */
  const railing = (a: V3, b: V3, bars = 4) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.5)), P = (t: number, h: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + h, a[2] + (b[2] - a[2]) * t]; steel.tint(STEEL); for (let i = 0; i <= n; i++) pipe(P(i / n, 0), P(i / n, 1), 0.026); pipe(P(0, 1), P(1, 1), 0.03); for (let k = 1; k <= bars; k++) pipe(P(0, k / (bars + 1)), P(1, k / (bars + 1)), 0.011); };
  /** Stairs of steel at the river side of a house, x0 to x1, from the ground at z0 up to z1. */
  const stairs = (x0: number, x1: number, z0: number, z1: number, h: number) => {
    const n = 14, d = (z1 - z0) / n; steel.tint('#8d9297'); for (let k = 0; k < n; k++) { const a = z0 + d * k, y = (h * (k + 1)) / n; steel.box(x0, y - 0.04, Math.min(a, a + d), x1, y, Math.max(a, a + d)); }
    for (const x of [x0, x1]) for (let k = 0; k < n; k++) { const a = z0 + d * k, b = a + d, y = (h * k) / n, w = (h * (k + 1)) / n; for (const s of [-0.02, 0.02]) { const q: V3[] = [[x + s, y, a], [x + s, w, b], [x + s, w + 0.2, b], [x + s, y + 0.2, a]]; if ((s < 0) === (d > 0)) steel.quad(q[0], q[1], q[2], q[3]); else steel.quad(q[1], q[0], q[3], q[2]); } }
    railing([x0, 0.1, z0], [x0, h, z1]); railing([x1, 0.1, z0], [x1, h, z1]);
  };
  /** A container: dark sheets, and the thicker steel at its edges. */
  const container = (x0: number, z0: number, x1: number, z1: number, h: number, c = DARK) => {
    body.tint(c).box(x0, -0.7, z0, x1, h, z1, 2); body.tint(FRAME); const e = 0.03, t = 0.16;
    for (const x of [x0, x1 - t]) for (const z of [z0, z1 - t]) body.box(x - e, -0.7, z - e, x + t + e, h, z + t + e);
    for (const y of [0, h - 0.2]) { for (const x of [x0, x1 - t]) body.box(x - e, y, z0, x + t + e, y + 0.2, z1); for (const z of [z0, z1 - t]) body.box(x0, y, z - e, x1, y + 0.2, z + t + e); }
  };
  /** Glass in a wall that looks south ('s'), to the river ('w') or to the park ('e'), with a dark frame. */
  const pane = (side: 's' | 'w' | 'e', at: number, a: number, b: number, y0: number, y1: number) => { const o = side === 'w' ? -1 : 1, B = (q: Shape, u: number, w: number, lo: number, hi: number, d: number) => (side === 's' ? q.box(u, lo, at, w, hi, at + d) : q.box(Math.min(at, at + o * d), lo, u, Math.max(at, at + o * d), hi, w)); B(glass, a, b, y0, y1, 0.045); body.tint('#15181b'); for (const [u, w, lo, hi] of [[a, a + 0.07, y0, y1], [b - 0.07, b, y0, y1], [a, b, y0, y0 + 0.08], [a, b, y1 - 0.08, y1]]) B(body, u, w, lo, hi, 0.08); };
  /** A slatted bench with a high back on black legs; it looks along z, d is 1 or -1. */
  const bench = (x: number, y: number, z: number, d: number, l = 1.5) => {
    wood.tint(WOOD); for (let k = 0; k < 4; k++) { const a = z + d * (k * 0.12), b = a + d * 0.095; wood.box(x - l / 2, y + 0.42, Math.min(a, b), x + l / 2, y + 0.455, Math.max(a, b)); } for (let k = 0; k < 5; k++) { const a = z - d * (0.05 + k * 0.015); wood.box(x - l / 2, y + 0.52 + k * 0.11, a - 0.015, x + l / 2, y + 0.605 + k * 0.11, a + 0.015); }
    steel.tint('#1c1e20'); for (const s of [-1, 1]) { const q = x + s * (l / 2 - 0.12); steel.box(q - 0.02, y, z - 0.03, q + 0.02, y + 1.05, z + 0.03); const f = z + d * 0.43; steel.box(q - 0.02, y, f - 0.02, q + 0.02, y + 0.42, f + 0.02); steel.box(q - 0.02, y + 0.38, Math.min(z, f), q + 0.02, y + 0.42, Math.max(z, f)); }
  };
  const table = (x: number, y: number, z: number, h = 0.74, l = 1.3, w = 0.62) => { wood.tint(WOOD); for (let k = 0; k < 5; k++) wood.box(x - l / 2, y + h - 0.035, z - w / 2 + (k * w) / 5, x + l / 2, y + h, z - w / 2 + ((k + 0.86) * w) / 5); steel.tint('#1c1e20'); for (const s of [-1, 1]) for (const t of [-1, 1]) steel.box(x + s * (l / 2 - 0.06) - 0.02, y, z + t * (w / 2 - 0.06) - 0.02, x + s * (l / 2 - 0.06) + 0.02, y + h - 0.035, z + t * (w / 2 - 0.06) + 0.02); };
  /** A flat roof on four posts over a terrace. */
  const pergola = (x0: number, z0: number, x1: number, z1: number, y: number, h: number, c: string, post: string) => { steel.tint(post); for (const x of [x0, x1]) for (const z of [z0, (z0 + z1) / 2, z1]) steel.box(x - 0.045, y, z - 0.045, x + 0.045, y + h, z + 0.045); body.tint(c).box(x0 - 0.15, y + h, z0 - 0.15, x1 + 0.15, y + h + 0.16, z1 + 0.15, 2); };

  /* ---- River: the stairs run up to the south across the red letters, plants grow under them ---- */
  place(RIVER_HOUSE, () => {
    const W = 1.6, E = 5, N = -3.4, S = 3.4, H = 2.6, R = 2.82, top = 1.5;
    container(W, N, E, S, H); body.tint(FRAME).box(W - 0.05, H, N - 0.05, E + 0.7, R - 0.04, S + 0.1, 2); wood.tint('#8c8a84').box(W, R - 0.04, N, E + 0.65, R, S, 1);
    art.quad([W - 0.05, 0.72, N + 0.05], [W - 0.05, 0.72, 0.9], [W - 0.05, 2.46, 0.9], [W - 0.05, 2.46, N + 0.05], [...LETTERS]);
    stairs(0.68, 1.5, N + 0.1, top, R); steel.tint('#8d9297').box(0.68, R - 0.08, top, W, R, top + 1); railing([0.68, R, top], [0.68, R, top + 1]); railing([0.68, R, top + 1], [W, R, top + 1]); for (const z of [top + 0.05, top + 0.95]) steel.box(0.7, 0, z - 0.04, 0.78, R - 0.08, z + 0.04);
    // The green wall
    const under = (z: number) => (R * (z - N - 0.1)) / (top - N - 0.1) - 0.12; let k = 0; leaf.tint('#1f4a22').quad([1.44, 0, -0.9], [1.44, 0, top], [1.44, under(top), top], [1.44, under(-0.9), -0.9]);
    for (let z = -0.95; z < top + 0.02; z += 0.085) for (let y = 0.05; y < under(z); y += 0.085, k++) { const r = 0.06 + ((k * 7) % 5) * 0.012, a = k * 2.4, x = 1.37 - ((k * 13) % 7) * 0.02, P = (i: number): V3 => [x + (i % 2) * 0.04, y + Math.sin(a + i * 1.571) * r, z + Math.cos(a + i * 1.571) * r]; leaf.tint(['#3f8a36', '#2f6f2c', '#57a544', '#27602a', '#6bb04c'][(k * 3) % 5]).quad(P(0), P(1), P(2), P(3)); }
    pane('w', W - 0.03, 2.05, 2.95, 0.12, 2.3);
    // Red crates beside the stairs
    for (let i = 0; i < 6; i++) { body.tint(i % 2 ? '#c9252b' : '#b81f25').box(0.95, i * 0.29, 2.72, 1.42, i * 0.29 + 0.27, 3.3); body.tint('#f0ede6').box(0.94, i * 0.29 + 0.09, 2.88, 0.95, i * 0.29 + 0.18, 3.14); }
    // To the terrace: the poster and the door; to the park: windows
    art.quad([W + 0.22, 0.14, S + 0.05], [W + 1.62, 0.14, S + 0.05], [W + 1.62, 2.44, S + 0.05], [W + 0.22, 2.44, S + 0.05], [...POSTER]);
    pane('s', S + 0.02, 3.5, 4.78, 0.06, 2.34); steel.tint('#c6cacd'); pipe([4.62, 0.9, S + 0.16], [4.62, 1.5, S + 0.16], 0.016); for (const z of [-2.9, -0.95, 1]) pane('e', E + 0.02, z, z + 1.8, 0.3, 2.34);
    lamp.tint('#fff1d6').lathe(E + 0.36, H - 0.05, 2.4, [[0, 0], [0.16, 0.01], [0.18, 0.05]], 20);
    // The terrace on the roof
    const X0 = W, X1 = E + 0.6, Z0 = N + 0.05, Z1 = S - 0.05; railing([X0, R, Z0], [X1, R, Z0]); railing([X1, R, Z0], [X1, R, Z1]); railing([X0, R, Z1], [X1, R, Z1]); railing([X0, R, Z0], [X0, R, top]); railing([X0, R, top + 1], [X0, R, Z1]); pergola(X0 + 0.1, Z0 + 0.1, X1 - 0.1, Z1 - 0.1, R, 2.35, '#2a2d31', '#23262a');
    for (const [x, z] of [[2.7, -1.9], [4.7, -1.9], [4.7, 1.5]]) { table(x, R, z); bench(x, R, z - 0.85, 1); bench(x, R, z + 0.85, -1); }
  });

  /* ---- the house by the bridge: a low container with the bottle, then one with stairs up to the north and a white roof over its terrace ---- */
  place(NEIGHBOUR, () => {
    const M = -1.25, S = 4.2, W = 1.55, E = 3.7, H = 2.6, R = 2.78; container(0.7, -4.2, E, M - 0.04, 2.3, '#1b1d20'); art.quad([0.64, 0.24, -3.6], [0.64, 0.24, -2.4], [0.64, 2.06, -2.4], [0.64, 2.06, -3.6], [...BOTTLE]);
    container(W, M, E, S, H, '#24282c'); body.tint(FRAME).box(W - 0.05, H, M, E + 0.05, R, S + 0.05, 2); stairs(0.65, 1.45, S - 0.1, 0, R); steel.tint('#8d9297').box(0.65, R - 0.08, -1, W, R, 0); railing([0.65, R, -1], [0.65, R, 0]); railing([0.65, R, -1], [W, R, -1]); for (const z of [-0.95, -0.05]) steel.box(0.67, 0, z - 0.04, 0.75, R - 0.08, z + 0.04);
    body.tint('#e4e3dd').box(W - 0.36, 1.35, -0.85, W - 0.04, 1.95, -0.05); body.tint('#3a3d42').pipe([W - 0.355, 1.65, -0.55], [W - 0.375, 1.65, -0.55], 0.23, 0.23, 14, true);
    const X0 = W + 0.02, X1 = E, Z0 = M + 0.05, Z1 = S - 0.02; railing([X0, R, Z0], [X1, R, Z0]); railing([X1, R, Z0], [X1, R, Z1]); railing([X0, R, Z1], [X1, R, Z1]); railing([X0, R, 0], [X0, R, Z1]); pergola(X0 + 0.1, Z0 + 0.1, X1 - 0.1, Z1 - 0.1, R, 2.2, '#ecebe6', '#9a9fa4');
    for (const z of [0.6, 2.9]) { table(2.75, R, z, 0.74, 1.2); bench(2.75, R, z - 0.8, 1, 1.3); bench(2.75, R, z + 0.8, -1, 1.3); }
    for (let k = 0; k < 11; k++) body.tint(k % 2 ? '#5c6166' : '#697076').box(E + 0.03, 0.9 + k * 0.12, 0.2, E + 0.07, 1.01 + k * 0.12, 3); // a shutter to the park
  });

  /* ---- the terrace: big cream shades, folding tables with cushions, long high tables along the wall ---- */
  const cloth = new Shape(), pole = new Shape(), D = 1.85, C = (i: number, r: number, y: number): V3 => [[-r, y, r], [r, y, r], [r, y, -r], [-r, y, -r]][i % 4] as V3;
  cloth.tint('#efe7d3'); for (let i = 0; i < 4; i++) { cloth.quad(C(i, D, 2.45), C(i + 1, D, 2.45), C(i + 1, 0.2, 3.02), C(i, 0.2, 3.02)); cloth.quad(C(i, D, 2.24), C(i + 1, D, 2.24), C(i + 1, D, 2.45), C(i, D, 2.45)); cloth.quad(C(i, 0.34, 3.04), C(i + 1, 0.34, 3.04), C(i + 1, 0.02, 3.18), C(i, 0.02, 3.18)); }
  pole.tint('#6b6f75').box(-0.34, 0, -0.34, 0.34, 0.1, 0.34); pole.tint('#9a7a55').pipe([0, 0, 0], [0, 3.05, 0], 0.035, 0.035, 8); for (let i = 0; i < 4; i++) pole.pipe([0, 2.35, 0], C(i, D * 0.6, 2.62), 0.014, 0.014, 5);

  const set = new Shape(), WHITE = '#eceae3', SLAT = '#75806c', bar = (a: V3, b: V3) => set.pipe(a, b, 0.012, 0.012, 5);
  set.tint(SLAT); for (let k = 0; k < 7; k++) set.box(-0.35 + k * 0.1, 0.7, -0.35, -0.35 + k * 0.1 + 0.085, 0.72, 0.35); set.tint(WHITE); for (const z of [-0.3, 0.3]) { bar([-0.3, 0, z], [0.3, 0.7, z]); bar([0.3, 0, z], [-0.3, 0.7, z]); }
  set.tint('#f4f3ef').lathe(0.08, 0.72, 0.05, [[0.05, 0], [0.065, 0.1], [0.055, 0.1]], 12); for (let k = 0; k < 26; k++) { const a = k * 2.4, r = 0.03 + (k % 4) * 0.022, h = 0.12 + ((k * 5) % 7) * 0.02, x = 0.08, z = 0.05; set.tint(k % 2 ? '#3f7a34' : '#5b9a45').tri([x + Math.cos(a) * 0.02 - Math.sin(a) * 0.012, 0.8, z + Math.sin(a) * 0.02 + Math.cos(a) * 0.012], [x + Math.cos(a) * 0.02 + Math.sin(a) * 0.012, 0.8, z + Math.sin(a) * 0.02 - Math.cos(a) * 0.012], [x + Math.cos(a) * r, 0.8 + h, z + Math.sin(a) * r]); }
  for (let i = 0; i < 4; i++) { // four chairs, their backs outwards
    const a = i * (Math.PI / 2), P = (o: number, y: number, w: number): V3 => [Math.cos(a) * (0.78 + o) - Math.sin(a) * w, y, Math.sin(a) * (0.78 + o) + Math.cos(a) * w], flat = (o0: number, o1: number, y0: number, y1: number, w: number) => { const p = P(o0, 0, 0), q = P(o1, 0, 0); set.beam(p[0], p[2], q[0], q[2], w, y0, y1); };
    set.tint(WHITE); for (const w of [-0.19, 0.19]) { bar(P(0.2, 0, w), P(-0.18, 0.45, w)); bar(P(-0.2, 0, w), P(0.25, 0.84, w)); } set.tint(SLAT); for (let k = 0; k < 4; k++) flat(-0.2 + k * 0.1, -0.12 + k * 0.1, 0.45, 0.465, 0.4); for (const [o, y] of [[0.19, 0.66], [0.235, 0.78]]) flat(o, o + 0.018, y, y + 0.07, 0.42);
    set.tint('#c9a57c'); flat(-0.17, 0.17, 0.468, 0.53, 0.36); set.tint('#b8936a'); for (const o of [-0.08, 0.08]) for (const w of [-0.09, 0.09]) { const [x, , z] = P(o, 0, w); set.box(x - 0.012, 0.53, z - 0.012, x + 0.012, 0.533, z + 0.012, 1, 'u'); }
  }
  const long = new Shape(); long.tint('#b08455').box(-0.3, 1.02, -1.35, 0.3, 1.08, 1.35, 1); for (const x of [-0.62, 0.62]) long.box(x - 0.16, 0.7, -1.3, x + 0.16, 0.75, 1.3, 1); long.tint('#24272a'); for (const z of [-1.15, 1.15]) { long.box(-0.04, 0, z - 0.04, 0.04, 1.02, z + 0.04); long.box(-0.66, 0.02, z - 0.03, 0.66, 0.08, z + 0.03); for (const x of [-0.62, 0.62]) long.box(x - 0.03, 0, z - 0.03, x + 0.03, 0.7, z + 0.03); }

  const mat = (o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, ...o }), spots = (l: readonly (readonly number[])[], turn = QUAY_TURN) => l.map(([x, y, a]) => ({ x: x + OX, z: y + OY, turn: a ?? turn })), matt = mat({ side: THREE.DoubleSide });
  g.add(many(cloth.mesh(mat({ roughness: 0.9, side: THREE.DoubleSide })), spots(RIVER_SHADES)), many(pole.mesh(matt), spots(RIVER_SHADES)), many(set.mesh(matt), spots(BISTROS)), many(long.mesh(matt), spots(LONG_TABLES)));

  /* ---- between the houses a concrete pole with a street lamp; a steel railing on the wall at the second café further south ---- */
  const post = new Shape(), [px, pz] = [POLE[0] + OX, POLE[1] + OY]; post.tint('#a8a59c').pipe([px, 0, pz], [px, 8.6, pz], 0.17, 0.11, 10, true); post.tint('#7d8287').pipe([px, 8.2, pz], [px - 1.1, 8.6, pz], 0.03, 0.03, 6); post.box(px - 1.6, 8.54, pz - 0.12, px - 1, 8.66, pz + 0.12);
  { const at = (s: number): V3 => { const [x, y] = beside([-12.37, -10], 0.17, s); return [x + OX, 0.86, y + OY]; }; for (let s = -5; s < 6; s += 2) railing(at(s), at(s + 2), 3); }
  /* ---- in the old wall: weeds, a few broken steps down to the grass, a square drain ---- */
  { const F = (o: number, y: number, s: number): V3 => { const [x, z] = beside(RIVER_HOUSE.at, o, s); return [x + OX, y, z + OY]; };
    for (let k = 0; k < 1500; k++) { const c = [-13, -8, -5.5, 0.5, 6, 9, 12.5, 17, 22, 27][k % 10], v = ((k * 11) % 47) / 47, s = c + Math.sin(k * 3.7) * (0.75 + (k % 30) * 0.02) * (1 - v * 0.7), y = 0.15 - v * v * (1.1 + ((k % 10) % 3) * 0.5), r = 0.035 + (k % 4) * 0.014, a = k * 1.9, P = (i: number): V3 => F(-0.09 - (i % 2) * 0.09, y + Math.sin(a + i * 1.571) * r, s + Math.cos(a + i * 1.571) * r); leaf.tint(['#4d7a34', '#5f8f3c', '#3f682f', '#7a9a48'][k % 4]).quad(P(0), P(1), P(2), P(3)); }
    post.tint('#8f8778'); for (let k = 0; k < 6; k++) { const p = F(-0.22, 0, 10.6 + k * 0.42), q = F(-0.22, 0, 11.02 + k * 0.42), y = -0.35 - k * 0.3; post.beam(p[0], p[2], q[0], q[2], 0.5, y - 0.16, y); }
    body.tint('#121211').quad(F(-0.03, -1.75, 19.6), F(-0.03, -1.75, 20.2), F(-0.03, -1.25, 20.2), F(-0.03, -1.25, 19.6)); }

  const poster = painted(), sheet = new THREE.MeshStandardMaterial({ map: poster, emissiveMap: poster, emissive: '#fff', emissiveIntensity: 0, roughness: 0.7 }), shine = mat({ emissive: '#ffe2b0', emissiveIntensity: 1 }), window = new THREE.MeshStandardMaterial({ color: '#33424b', roughness: 0.08, metalness: 0.4, envMapIntensity: 1.6, emissive: '#ffc983', emissiveIntensity: 0 });
  lit.push({ material: sheet, day: 0, night: 0.55 }, { material: shine, day: 0.2, night: 3 }, { material: window, day: 0, night: 0.45 });
  g.add(body.mesh(mat({ roughness: 0.55, metalness: 0.15 })), steel.mesh(mat({ roughness: 0.4, metalness: 0.55 })), wood.mesh(mat({ roughness: 0.8 })), glass.mesh(window, false), art.mesh(sheet, false), leaf.mesh(mat({ side: THREE.DoubleSide, roughness: 0.9 })), lamp.mesh(shine, false), post.mesh(mat({ roughness: 0.9 })));
  return g;
}
