/** The upper floors of the two houses in shared/gsp.ts: a long balcony under a roof of ribbed tin, and bare brick with balconies of concrete. */
import * as THREE from 'three';
import { BRICKS, WALL, WALL_BENCHES, WHITE, ZINC, type Front } from '../../shared/gsp.js';
import { heightAt } from '../../shared/heights.js';
import { OX, OY } from '../../shared/world.js';
import { brick, pane, type Builder, type Pane, type Side } from './facade.js';
import { Shape, type V3 } from './shape.js';

interface Hole { s0: number; y0: number; s1: number; y1: number }
const IRON = '#3d4044', TIN = '#5d6165';

/** Iron fans between the posts, the kind a locksmith made in the seventies. */
function fans(b: Builder, side: Side, s0: number, s1: number, y: number, o: number) {
  const m = b.metal.tint(IRON), line = (a: V3, e: V3, w = 0.011) => m.pipe(a, e, w, w, 4), n = Math.round((s1 - s0) / 0.95), w = (s1 - s0) / n;
  for (const h of [0.08, 0.98]) line(side.p(s0, y + h, o), side.p(s1, y + h, o), 0.02);
  for (let k = 0; k <= n; k++) line(side.p(s0 + k * w, y, o), side.p(s0 + k * w, y + 1.02, o), 0.018);
  for (let k = 0; k < n; k++) for (let i = 0; i < 7; i++) { const a = ((i + 0.5) / 7) * Math.PI, c = s0 + (k + 0.5) * w; line(side.p(c, y + 0.08, o), side.p(c - Math.cos(a) * w * 0.46, y + 0.08 + Math.min(0.9, 0.5 + Math.sin(a) * 0.42), o)); }
  for (const s of [s0, s1]) { for (const h of [0.08, 0.98]) line(side.p(s, y + h, 0), side.p(s, y + h, o), 0.02); for (let k = 1; k < 7; k++) line(side.p(s, y + 0.08, (o * k) / 7), side.p(s, y + 0.98, (o * k) / 7)); }
}

function white(b: Builder, side: Side, y0: number, y1: number) {
  const holes: Hole[] = [], open = (s0: number, y: number, s1: number, t: number, p: Pane, tint = '#f1f1ee', sill = false) => { const h = { s0, y0: y0 + y, s1, y1: y0 + t }; holes.push(h); b.window(side, h, p, tint, WHITE.trim!, { sill, depth: 0.14 }); };
  b.walls.tint(WHITE.wall);
  open(0.55, 0.95, 1.75, 2.35, 'half', undefined, true); open(2.2, 0.06, 2.95, 2.3, 'tall', '#6a6e72'); open(3.85, 0.95, 5.05, 2.35, 'shut', '#eadfc8', true); open(6.1, 0.06, 6.95, 2.3, 'tall', '#6a6e72');
  b.wall(side, 0, side.l, y0, y1, holes, WHITE.wall);
  // The balcony, with a red box somebody keeps there, and the tin over it on brackets
  const s0 = 0.25, s1 = 7.3, o = 1.2; side.box(b.trim.tint('#9b9da0'), s0, y0 - 0.16, s1, y0 + 0.03, 0, o); fans(b, side, s0 + 0.03, s1 - 0.03, y0 + 0.02, o - 0.05);
  side.box(b.trim.tint('#c2312d'), 0.6, y0 + 0.03, 1.25, y0 + 0.5, 0.55, 0.95); side.box(b.trim.tint('#e9e7e0'), 4.1, y0 + 0.03, 4.9, y0 + 0.72, 0.35, 0.8);
  const back = y0 + 2.92, edge = y0 + 2.58, far = 1.5, n = 34; for (let k = 0; k < n; k++) { const a = s0 - 0.1 + ((s1 - s0 + 0.2) * k) / n, e = a + (s1 - s0 + 0.2) / n, q = b.trim.tint(k % 2 ? TIN : '#4b4f53'); q.sheet(side.p(a, edge, far), side.p(e, edge, far), side.p(e, back, 0.02), side.p(a, back, 0.02), 3); q.sheet(side.p(e, edge - 0.03, far), side.p(a, edge - 0.03, far), side.p(a, back - 0.03, 0.02), side.p(e, back - 0.03, 0.02), 3); }
  side.box(b.trim.tint('#3f4347'), s0 - 0.12, edge - 0.14, s1 + 0.12, edge + 0.02, far - 0.03, far + 0.02);
  for (const s of [s0 + 0.1, 2.6, 5, s1 - 0.1]) b.metal.tint(IRON).pipe(side.p(s, y0 + 2.05, 0.02), side.p(s, edge, far - 0.1), 0.022, 0.022, 5);
  for (const [s, y] of [[3, 1.85], [5.2, 1.75], [7.55, 0.9]]) b.cooler(side, s, y0 + y); b.cooler(side, 7.45, y0 - 0.75);
}

function bricks(b: Builder, side: Side, k: number, y0: number, y1: number, last: boolean) {
  const holes: Hole[] = [], open = (s0: number, y: number, s1: number, t: number, p: Pane) => { const h = { s0, y0: y0 + y, s1, y1: y0 + t }; holes.push(h); b.window(side, h, p, '#f6f6f3', '#c9c4b8', { sill: false, depth: 0.12 }); };
  b.walls.tint('#a98a74'); open(0.55, 0.06, 1.3, 2.3, 'tall'); open(1.3, 0.85, 3.25, 2.3, k === 1 ? 'wide' : 'wideshut');
  let s = 0; for (const h of holes) { brick(b, side, s, y0, h.s0, y1); brick(b, side, h.s0, y0, h.s1, h.y0); brick(b, side, h.s0, h.y1, h.s1, y1); s = h.s1; } brick(b, side, s, y0, side.l, y1);
  // A parapet of concrete, stained by the rain, with a bar on top
  const o = 1.05, S0 = 0.12, S1 = side.l - 0.05, t = b.trim; side.box(t.tint('#a89f8f'), S0, y0 - 0.18, S1, y0 + 0.03, 0, o); side.box(t.tint('#b7ad9b'), S0, y0 + 0.03, S1, y0 + 0.72, o - 0.1, o); for (const e of [S0, S1 - 0.1]) side.box(t, e, y0 + 0.03, e + 0.1, y0 + 0.72, 0, o);
  const m = b.metal.tint(IRON); m.pipe(side.p(S0, y0 + 0.95, o - 0.05), side.p(S1, y0 + 0.95, o - 0.05), 0.022, 0.022, 5); for (let i = 0; i <= 5; i++) { const x = S0 + 0.05 + ((S1 - S0 - 0.1) * i) / 5; m.pipe(side.p(x, y0 + 0.7, o - 0.05), side.p(x, y0 + 0.95, o - 0.05), 0.016, 0.016, 4); }
  b.cooler(side, 3.85, y0 + 1.75); if (last) side.box(t.tint('#a89f8f'), 0, y1 - 0.05, side.l, y1 + 0.1, 0, 0.9);
}

/** Draws one floor of the street side, if the house is one of the two. */
export function gspFloor(b: Builder, side: Side, look: Front, k: number, y0: number, y1: number) {
  if (look === WHITE) { white(b, side, y0, y1); return true; } if (look === BRICKS) { bricks(b, side, k, y0, y1, k === look.floors - 1); return true; } return false;
}
/** In front of the shops: the short awning with red scallops over the first Lollipop, the panel over the white door. */
export function gspShops(b: Builder, side: Side, look: Front) {
  if (look === WHITE) { const q = b.trim, a = 0.15, e = 3.2, n = 12, w = (e - a) / n; for (let i = 0; i < n; i++) { q.tint(i % 2 ? '#f3f1ec' : '#d3353a'); const x = a + i * w; q.sheet(side.p(x, 2.52, 0.55), side.p(x + w, 2.52, 0.55), side.p(x + w, 2.76, 0.04), side.p(x, 2.76, 0.04), 3); q.sheet(side.p(x + w, 2.5, 0.55), side.p(x, 2.5, 0.55), side.p(x, 2.74, 0.04), side.p(x + w, 2.74, 0.04), 3); q.sheet(side.p(x, 2.36, 0.55), side.p(x + w, 2.36, 0.55), side.p(x + w, 2.52, 0.55), side.p(x, 2.52, 0.55), 3); } }
  if (look === BRICKS) { // the white door with its panels and a pane over it
    const q = b.trim, a = 0.3, e = 1.4; side.box(q.tint('#e9e9e6'), a, 0.06, e, 2.95, 0.02, 0.07, 'fts'); b.put(side, a + 0.08, 2.4, e - 0.08, 2.87, 0.08, pane('dark'), '#f4f4f1');
    for (const [l, h] of [[0.2, 0.75], [0.9, 2.25]]) for (const [u, v] of [[a + 0.1, 0.83], [0.87, e - 0.1]]) { side.rect(q.tint('#c3c3bf'), u, l, v, h, 0.074); side.rect(q.tint('#f6f6f3'), u + 0.035, l + 0.035, v - 0.035, h - 0.035, 0.078); }
    b.metal.tint('#b9bcc0').pipe(side.p(e - 0.13, 1.12, 0.12), side.p(e - 0.25, 1.12, 0.12), 0.012, 0.012, 5); side.box(q.tint('#a8a294'), a - 0.1, 0, e + 0.1, 0.1, 0, 0.35, 'fts');
  }
}

/** The benches on the wall of the park and the container. */
export function gspCorner() {
  const wood = new Shape(), steel = new Shape(), zinc = new Shape(), [a, e] = WALL, l = Math.hypot(e[0] - a[0], e[1] - a[1]), ux = (e[0] - a[0]) / l, uz = (e[1] - a[1]) / l;
  for (const m of WALL_BENCHES) { // o: metres from the middle of the wall towards the street
    const x = a[0] + ux * m + OX, z = a[1] + uz * m + OY, g = heightAt(x, z), P = (s: number, y: number, o: number): V3 => [x + ux * s + uz * o, g + y, z + uz * s - ux * o], L = 0.95;
    const plank = (o: number, y: number, c: string, up = false) => { const w = up ? 0.02 : 0.055, h = up ? 0.055 : 0.02, q = (s: number, v: number, u: number) => P(s, y + v * h, o + u * w); wood.tint(c); wood.quad(q(L, -1, 1), q(-L, -1, 1), q(-L, 1, 1), q(L, 1, 1)); wood.quad(q(-L, -1, -1), q(L, -1, -1), q(L, 1, -1), q(-L, 1, -1)); wood.quad(q(L, 1, 1), q(-L, 1, 1), q(-L, 1, -1), q(L, 1, -1)); wood.quad(q(L, -1, -1), q(-L, -1, -1), q(-L, -1, 1), q(L, -1, 1)); for (const s of [1, -1]) wood.quad(q(L * s, -1, s), q(L * s, -1, -s), q(L * s, 1, -s), q(L * s, 1, s)); };
    for (let k = 0; k < 4; k++) plank(0.12 + k * 0.135, 0.72, ['#6b4634', '#5d3b2c', '#704a36', '#5a392b'][k]); plank(-0.04, 0.98, '#7a4a30', true); plank(-0.1, 1.2, '#b0562c', true);
    for (const s of [-0.72, 0.72]) { steel.tint('#4a2f28').pipe(P(s, 0.69, 0.58), P(s, 0.69, -0.02), 0.022, 0.022, 5); steel.pipe(P(s, 0.55, 0), P(s, 1.28, -0.15), 0.022, 0.022, 5); steel.pipe(P(s, 0.69, 0.5), P(s, 0.1, 0.22), 0.02, 0.02, 5); }
  }
  // Ribs on its belly, a lid like half a barrel, four small wheels
  const X = ZINC[0] + OX, Z = ZINC[1] + OY, g = heightAt(X, Z), W = 0.62, D = 0.46, q = zinc.tint('#aeb3b5');
  q.box(X - W, g + 0.22, Z - D, X + W, g + 0.98, Z + D); for (let k = 0; k < 6; k++) for (const s of [1, -1]) zinc.tint('#9ba0a3').box(X - W + 0.08 + k * 0.2, g + 0.26, Z + s * D - 0.025, X - W + 0.14 + k * 0.2, g + 0.94, Z + s * D + 0.025);
  zinc.tint('#bcc1c3').box(X - W - 0.05, g + 0.95, Z - D - 0.05, X + W + 0.05, g + 1.0, Z + D + 0.05);
  const at = (k: number, x: number): V3 => { const t = (k / 10) * Math.PI; return [X + x, g + 1 + Math.sin(t) * 0.4, Z - Math.cos(t) * D]; }; for (let k = 0; k < 10; k++) { zinc.tint(k % 2 ? '#a7acaf' : '#b4b9bb').quad(at(k + 1, -W), at(k + 1, W), at(k, W), at(k, -W)); for (const s of [1, -1]) { const c: V3 = [X + W * s, g + 1, Z], u = at(k, W * s), v = at(k + 1, W * s); if (s > 0) zinc.tri(c, v, u); else zinc.tri(c, u, v); } }
  for (const s of [1, -1]) { steel.tint('#8d9295').pipe([X + s * W, g + 0.98, Z], [X + s * (W + 0.12), g + 0.98, Z], 0.05, 0.05, 8, true); for (const d of [1, -1]) steel.tint('#1f2124').pipe([X + s * (W - 0.14) - 0.03, g + 0.1, Z + d * 0.32], [X + s * (W - 0.14) + 0.03, g + 0.1, Z + d * 0.32], 0.1, 0.1, 10, true); for (const d of [1, -1]) steel.tint('#7d8285').box(X + s * (W - 0.14) - 0.045, g + 0.1, Z + d * 0.32 - 0.03, X + s * (W - 0.14) + 0.045, g + 0.24, Z + d * 0.32 + 0.03); }
  const o = new THREE.Group(), flat = (k: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...k });
  o.add(wood.mesh(flat({ roughness: 0.7 })), steel.mesh(flat({ roughness: 0.5, metalness: 0.35 })), zinc.mesh(flat({ roughness: 0.45, metalness: 0.55 }))); return o;
}
