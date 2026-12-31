/** The green market in 3D: two rows of stalls under striped canopies, and the stoves of whoever makes ајвар. Everything that stands still is three meshes. */
import * as THREE from 'three';
import { PEEL, ROAST, STIR, type PotTold } from '../../shared/ajvar.js';
import { STALLS, type ItemId } from '../../shared/bag.js';
import { heightAt } from '../../shared/heights.js';
import { at, BEDS, COUNTER, GATE_POSTS, MARKET_GATE, MARKET_STALLS } from '../../shared/market.js';
import { OX, OY } from '../../shared/size.js';
import { roofOf } from '../ajvar.js';
import { drawn } from './assets.js';
import { levelled } from './land.js';
import { Shape, type V3 } from './shape.js';

const dice = (n: number) => { const v = Math.sin(n * 91.7 + 11.3) * 43758.5453; return v - Math.floor(v); };
/** Draws at the origin, then turns it and puts it there, upright where the ground slopes. */
function put(shapes: Shape[], x: number, z: number, a: number, make: () => void) {
  const c = Math.cos(a), s = Math.sin(a); levelled(shapes, heightAt(x, z), () => { const begin = shapes.map((q) => q.pos.length); make(); shapes.forEach((q, i) => { for (let k = begin[i]; k < q.pos.length; k += 3) { const u = q.pos[k], o = q.pos[k + 2], n = q.nor[k], m = q.nor[k + 2]; q.pos[k] = x + u * c + o * s; q.pos[k + 2] = z - u * s + o * c; q.nor[k] = n * c + m * s; q.nor[k + 2] = m * c - n * s; } }); });
}
const round = (s: Shape, x: number, y: number, z: number, r: number, flat = 0.9, n = 7) => s.lathe(x, y, z, [[0, 0], [r * 0.75, r * 0.3 * flat], [r, r * 0.95 * flat], [r * 0.72, r * 1.6 * flat], [0, r * 1.85 * flat]], n);
const jar = (s: Shape, x: number, y: number, z: number, full: string, h = 0.13) => { s.tint(full).lathe(x, y, z, [[0.045, 0], [0.047, h * 0.8], [0.038, h]], 9); s.tint('#e8e2cf').lathe(x, y + h * 0.25, z, [[0.0475, 0], [0.0475, h * 0.35]], 9); s.tint('#cfd3d8').lathe(x, y + h, z, [[0.042, 0], [0.042, 0.018], [0, 0.019]], 9); };
function pepper(s: Shape, x: number, y: number, z: number, a: number, c: string, l = 0.17) { const e: V3 = [x + Math.cos(a) * l, y + 0.004, z + Math.sin(a) * l], b: V3 = [x, y + 0.012, z]; s.tint(c).pipe(b, e, 0.042, 0.014, 7, true); s.tint('#3f7a34').pipe([x - Math.cos(a) * 0.035, y + 0.02, z - Math.sin(a) * 0.035], b, 0.007, 0.012, 5); }

/** What lies in one crate, `w` wide, on a slope towards the customer. */
function heap(s: Shape, id: ItemId, u0: number, w: number, seed: number) {
  const P = (u: number, t: number): V3 => [u0 + u * w, 0.8 + t * 0.24, 0.36 - t * 0.74], many = (nu: number, nt: number, make: (p: V3, i: number) => void) => { for (let i = 0; i < nu * nt; i++) make(P(((i % nu) + 0.5 + (Math.floor(i / nu) % 2 ? 0.18 : -0.18)) / nu, (Math.floor(i / nu) + 0.5) / nt), i); };
  const R = (i: number) => dice(seed * 37 + i);
  if (id === 'peppers') many(6, 6, ([x, y, z], i) => pepper(s, x - 0.07, y + R(i) * 0.05, z, (R(i + 50) - 0.5) * 1.6, ['#c91f22', '#d93022', '#b8181f'][i % 3]));
  else if (id === 'aubergine') many(4, 5, ([x, y, z], i) => { s.tint(i % 2 ? '#3c2358' : '#4a2b6b').pipe([x - 0.07, y + 0.03, z], [x + 0.09, y + 0.035, z + 0.02], 0.042, 0.056, 8, true); s.tint('#4b7a34').pipe([x - 0.115, y + 0.035, z], [x - 0.06, y + 0.03, z], 0.012, 0.04, 6); });
  else if (id === 'tomato' || id === 'apple' || id === 'mandarin') many(6, 6, ([x, y, z], i) => { const r = id === 'mandarin' ? 0.066 : 0.074; s.tint({ tomato: ['#d02a22', '#dc3a28'], apple: ['#b8262a', '#c8b83a'], mandarin: ['#ee7f1c', '#f0922c'] }[id][i % 3 ? 0 : 1]); round(s, x, y + R(i) * 0.02, z, r, id === 'mandarin' ? 0.8 : 0.92); });
  else if (id === 'grapes') many(3, 3, ([x, y, z], i) => { for (let k = 0; k < 9; k++) { s.tint(i % 2 ? '#5b2f78' : '#a9b84e'); round(s, x + (R(i * 9 + k) - 0.5) * 0.13, y + (k % 3) * 0.02, z + (R(i * 9 + k + 99) - 0.5) * 0.14, 0.026, 1, 5); } });
  else if (id === 'cheese') many(3, 3, ([x, y, z], i) => { s.tint(i % 4 === 1 ? '#ecc95a' : '#f8f4e8'); s.box(x - 0.085, y - 0.01, z - 0.065, x + 0.085, y + 0.075, z + 0.065); });
  else if (id === 'flowers') many(3, 2, ([x, y, z], i) => { s.tint('#6f7d8c').lathe(x, y - 0.12, z, [[0.06, 0], [0.085, 0.2]], 10); for (let k = 0; k < 8; k++) { const a = k * 2.4, r = k ? 0.05 + (k % 3) * 0.025 : 0, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, Y = y + 0.24 - r * 0.5; s.tint('#4b8a3c').pipe([x, y + 0.02, z], [X, Y, Z], 0.005, 0.005, 3); s.tint(['#e0487e', '#ffd23a', '#f4f1f8', '#e8622e', '#9a5fd0', '#d8303c'][i % 6]).lathe(X, Y - 0.01, Z, [[0, 0], [0.036, 0.02], [0.02, 0.045], [0, 0.04]], 6); } });
  else if (id === 'gevrek' || id === 'donut') many(4, 4, ([x, y, z], i) => { s.tint(id === 'donut' ? (i % 2 ? '#e58aa8' : '#8a5228') : i % 2 ? '#b87333' : '#a8642a').lathe(x, y, z, [[0.03, 0.02], [0.055, 0], [0.078, 0.02], [0.055, 0.042], [0.03, 0.02]], 10); });
  else if (id === 'salt') many(4, 3, ([x, y, z]) => { s.tint('#f0f3f8').box(x - 0.045, y, z - 0.03, x + 0.045, y + 0.15, z + 0.03); s.tint('#2f6fc4').box(x - 0.046, y + 0.05, z - 0.031, x + 0.046, y + 0.1, z + 0.031); });
  else if (id === 'oil') many(4, 3, ([x, y, z]) => { s.tint('#e6b52e').lathe(x, y, z, [[0.04, 0], [0.042, 0.15], [0.016, 0.21]], 9); s.tint('#d8303c').lathe(x, y + 0.21, z, [[0.018, 0], [0.018, 0.025], [0, 0.026]], 7); });
  else if (id === 'gift' || id === 'shades' || id === 'rocket' || id === 'treat') many(3, 2, ([x, y, z], i) => { const h = 0.08 + R(i) * 0.09; s.tint(['#b3262b', '#2c6a45', '#e0b33d', '#2f5488', '#8a4fb0', '#e8e2d4'][(i + seed) % 6]).box(x - 0.07, y, z - 0.06, x + 0.07, y + h, z + 0.06); s.tint('#f4efe2').box(x - 0.012, y, z - 0.062, x + 0.012, y + h + 0.003, z + 0.062); });
  else many(4, 3, ([x, y, z]) => jar(s, x, y, z, id === 'honey' ? '#d18d16' : id === 'ajvar' ? '#b3301a' : '#bcd8dc'));
}
function stall(s: Shape, sign: Shape, bulb: Shape, i: number) {
  const { v } = MARKET_STALLS[i], roof = roofOf(v), W = COUNTER.w, D = COUNTER.d;
  s.tint('#9aa0a6'); for (const u of [-W - 0.12, W + 0.12]) { s.pipe([u, -0.4, D + 0.04], [u, 2.32, D + 0.04], 0.028, 0.028, 7); s.pipe([u, -0.4, -1.7], [u, 2.72, -1.7], 0.028, 0.028, 7); s.pipe([u, 2.32, D + 0.04], [u, 2.72, -1.7], 0.02, 0.02, 5); }
  // The canopy: stripes, and a scalloped edge towards the lane
  const X = W + 0.34, n = 10, y = (o: number) => 2.36 + ((0.95 - o) / 2.85) * 0.42; for (let k = 0; k < n; k++) { const a = -X + (k * 2 * X) / n, b = a + (2 * X) / n; s.tint(k % 2 ? '#f6f1e4' : roof); s.quad([a, y(0.95), 0.95], [b, y(0.95), 0.95], [b, y(-1.9), -1.9], [a, y(-1.9), -1.9]); s.quad([a, y(0.95) - 0.16, 0.96], [b, y(0.95) - 0.16, 0.96], [b, y(0.95), 0.95], [a, y(0.95), 0.95]); s.tri([a, y(0.95) - 0.16, 0.96], [(a + b) / 2, y(0.95) - 0.25, 0.96], [b, y(0.95) - 0.16, 0.96]); }
  // The counter: boards in front, crates that lean towards the customer
  for (let k = 0; k < 9; k++) { const a = -W + (k * 2 * W) / 9; s.tint(['#a57a48', '#98703f', '#b08550'][(k + i) % 3]).box(a + 0.008, -0.35, D - 0.05, a + (2 * W) / 9 - 0.008, 0.7, D); } s.tint('#8a6438').box(-W, -0.35, -D, -W + 0.05, 0.98, D); s.box(W - 0.05, -0.35, -D, W, 0.98, D); s.tint('#7d5a32').box(-W, 0.66, -D, W, 0.7, D + 0.03);
  const sells = STALLS[v].sells.map(([id]) => id), m = Math.max(3, sells.length), w = (2 * W - 0.1) / m; for (let k = 0; k < m; k++) { const a = -W + 0.05 + k * w + 0.03, b = a + w - 0.06; s.tint('#caa06a'); s.quad([a, 0.76, 0.42], [b, 0.76, 0.42], [b, 1.02, -0.42], [a, 1.02, -0.42]); for (const [p, q] of [[a, a + 0.025], [b - 0.025, b]]) { s.quad([p, 0.7, 0.44], [q, 0.7, 0.44], [q, 0.86, 0.44], [p, 0.86, 0.44]); s.quad([p, 0.86, 0.44], [q, 0.86, 0.44], [q, 1.12, -0.44], [p, 1.12, -0.44]); s.quad([p, 0.7, -0.44], [p, 0.7, 0.44], [p, 0.86, 0.44], [p, 1.12, -0.44]); s.quad([q, 0.7, 0.44], [q, 0.7, -0.44], [q, 1.12, -0.44], [q, 0.86, 0.44]); } s.tint('#b98a50').box(a, 0.7, 0.42, b, 0.86, 0.45); heap(s, sells[k % sells.length], a + 0.03, b - a - 0.06, i * 5 + k);
    s.tint('#fbf8ee'); s.quad([(a + b) / 2 - 0.09, 0.73, 0.456], [(a + b) / 2 + 0.09, 0.73, 0.456], [(a + b) / 2 + 0.09, 0.83, 0.456], [(a + b) / 2 - 0.09, 0.83, 0.456]); s.tint('#a8282a').box((a + b) / 2 - 0.05, 0.765, 0.457, (a + b) / 2 + 0.05, 0.793, 0.459); }
  // Full crates behind, a scale on every second counter
  for (const [u, o, h] of [[-1.25, -1.45, 0], [-1.2, -1.42, 0.3], [1.28, -1.45, 0]]) { s.tint('#b98a50').box(u - 0.27, h - 0.05, o - 0.2, u + 0.27, h + 0.25, o + 0.2); const c = { 5: '#c4322a', 6: '#d88a2a', 7: '#efe8d4', 8: '#c9d8dc', 9: '#b87a3a', 10: '#5a9a48', 11: '#7a68a8', 12: '#b3301a' }[v] ?? '#c4322a'; for (let k = 0; k < 6; k++) { s.tint(c); round(s, u - 0.17 + (k % 3) * 0.17, h + 0.2, o - 0.08 + Math.floor(k / 3) * 0.16, 0.07, 0.8, 6); } }
  if (i % 2 === 0) { s.tint('#41454c').lathe(-W + 0.02, 1.0, -0.62, [[0.13, 0], [0.13, 0.05], [0.02, 0.08], [0.02, 0.2], [0.16, 0.22], [0.17, 0.245], [0, 0.23]], 12); s.tint('#41454c').box(-W - 0.12, 0, -0.75, -W + 0.16, 1.0, -0.49); }
  s.tint('#5a3c22').box(-1.15, 2.4, 0.9, 1.15, 2.8, 0.94); sign.quad([-1.1, 2.43, 0.945], [1.1, 2.43, 0.945], [1.1, 2.77, 0.945], [-1.1, 2.77, 0.945], [0, 1 - (i + 0.97) / 10, 1, 1 - (i + 0.03) / 10]); s.tint('#2c2c30').pipe([0, 2.55, -0.45], [0, 2.3, -0.45], 0.006, 0.006, 4); round(bulb, 0, 2.18, -0.45, 0.06, 1, 9);
}
function bed(s: Shape, i: number) {
  s.tint('#a29b8c'); for (const [a, b, c, d] of [[-0.75, -0.75, 0.75, -0.65], [-0.75, 0.65, 0.75, 0.75], [-0.75, -0.65, -0.65, 0.65], [0.65, -0.65, 0.75, 0.65]]) s.box(a, -0.4, b, c, 0.45, d); s.tint('#4a3626').box(-0.65, 0.3, -0.65, 0.65, 0.4, 0.65); s.tint('#6b4a2e').pipe([0, 0.3, 0], [0.04, 1.75, 0.02], 0.055, 0.035, 8);
  for (let k = 0; k < 11; k++) { const a = k * 2.4, r = k ? 0.42 * Math.sqrt(k / 11) : 0; s.tint(['#3d7a35', '#4b8f3e', '#356d30'][k % 3]); round(s, Math.cos(a) * r, 1.55 + dice(k + i * 20) * 0.5, Math.sin(a) * r, 0.36, 0.95, 8); } for (let k = 0; k < 16; k++) { const a = k * 2.4, r = 0.3 + (k % 3) * 0.12, x = Math.cos(a) * r, z = Math.sin(a) * r; s.tint('#4b8a3c'); round(s, x, 0.36, z, 0.08, 0.8, 5); s.tint(['#e0487e', '#ffd23a', '#f4f1f8'][k % 3]); round(s, x, 0.5, z, 0.035, 0.8, 5); }
}

/* ---------- a stove ---------- */
/** A small iron stove with its pipe, a crate of peppers and the jars beside it. */
function stove(s: Shape) {
  s.tint('#33363c'); s.box(-0.45, 0.22, -0.32, 0.45, 0.72, 0.32); s.tint('#24262b').box(-0.5, 0.72, -0.37, 0.5, 0.77, 0.37); for (const u of [-0.38, 0.38]) for (const o of [-0.26, 0.26]) s.pipe([u, -0.15, o], [u, 0.24, o], 0.025, 0.03, 6); s.tint('#44484f').box(-0.3, 0.3, 0.32, 0.3, 0.62, 0.345); s.tint('#b8bcc2').box(0.2, 0.44, 0.345, 0.24, 0.5, 0.375);
  s.tint('#3b3e45').pipe([0.32, 0.76, -0.22], [0.32, 1.95, -0.22], 0.055, 0.055, 10); s.lathe(0.32, 1.98, -0.22, [[0.1, 0], [0, 0.09]], 10); s.pipe([0.32, 1.93, -0.22], [0.32, 2.03, -0.22], 0.012, 0.012, 4);
  s.tint('#b98a50').box(-1.08, 0, -0.02, -0.62, 0.05, 0.42); for (const [a, b, c, d] of [[-1.08, -0.02, -0.62, 0.01], [-1.08, 0.39, -0.62, 0.42], [-1.08, 0.01, -1.05, 0.39], [-0.65, 0.01, -0.62, 0.39]]) s.box(a, 0.05, b, c, 0.26, d); for (let i = 0; i < 9; i++) pepper(s, -1.0 + (i % 3) * 0.12, 0.2 + dice(i) * 0.04, 0.08 + Math.floor(i / 3) * 0.12, (dice(i + 9) - 0.5) * 1.4, i % 2 ? '#c91f22' : '#d93022');
  s.tint('#8a6438').box(0.62, 0.34, -0.06, 1.06, 0.38, 0.36); for (const u of [0.65, 1.03]) for (const o of [-0.03, 0.33]) s.pipe([u, -0.1, o], [u, 0.35, o], 0.016, 0.016, 5); for (let i = 0; i < 6; i++) jar(s, 0.7 + (i % 3) * 0.14, 0.38, 0.06 + Math.floor(i / 3) * 0.16, '#c4dcdf', 0.14);
  for (let i = 0; i < 5; i++) { const y = 0.05 + (i > 2 ? 0.09 : 0), z = -0.62 - (i % 3) * 0.11 - (i > 2 ? 0.05 : 0); s.tint(i % 2 ? '#7a5434' : '#8f6540').pipe([-0.5, y, z], [0.05, y, z], 0.05, 0.046, 8, true); }
}
const TOPS = [
  (s: Shape) => { for (let i = 0; i < 8; i++) pepper(s, -0.34 + (i % 4) * 0.17, 0.785, -0.16 + Math.floor(i / 4) * 0.3, 0.9 + (dice(i + 3) - 0.5) * 0.8, ['#c02420', '#5a1c18', '#8f2a1e', '#2e1614'][i % 4], 0.15); },
  (s: Shape) => { s.tint('#c9ced6').lathe(-0.1, 0.77, 0, [[0.16, 0], [0.3, 0.14], [0.31, 0.14]], 18); for (let i = 0; i < 9; i++) pepper(s, -0.26 + (i % 3) * 0.13, 0.86 + dice(i) * 0.03, -0.12 + Math.floor(i / 3) * 0.12, i * 0.7, i % 3 ? '#d8452c' : '#4a1c18', 0.12); },
  (s: Shape) => { s.tint('#7b8492').lathe(-0.08, 0.77, 0, [[0.27, 0], [0.29, 0.03], [0.29, 0.29], [0.305, 0.3], [0.275, 0.3], [0.275, 0.2]], 24); s.tint('#c23a1c').lathe(-0.08, 0.98, 0, [[0.275, 0], [0.12, 0.012], [0, 0.004]], 20); s.tint('#5b6470'); for (const d of [-1, 1]) s.box(-0.08 + d * 0.33 - 0.045, 0.95, -0.07, -0.08 + d * 0.33 + 0.045, 0.98, 0.07); },
];
interface Shown { g: THREE.Group; tops: THREE.Object3D[]; spoon: THREE.Object3D; puffs: THREE.Mesh[]; told: PotTold; turn: number }
let all: THREE.Group | undefined, home: THREE.Group | undefined, fire: THREE.MeshBasicMaterial | undefined, warm: THREE.MeshStandardMaterial | undefined, smoke: THREE.MeshBasicMaterial | undefined, first: THREE.Group | undefined, waiting: PotTold[] = [], last = 0; const pots = new Map<number, Shown>();

/** Builds the market into this group, which is in the picture already. */
export function stand(into: THREE.Group) {
  const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide }), s = new Shape(), sign = new Shape(), bulb = new Shape(), names = [...MARKET_STALLS.map((q) => STALLS[q.v].name.toUpperCase()), 'ЗЕЛЕН ПАЗАР'];
  const map = drawn(512, 800, (c) => names.forEach((t, i) => { const big = i === names.length - 1, h = big ? 160 : 80, y = i * 80; c.fillStyle = big ? '#1f6a3a' : '#f6eed8'; c.fillRect(0, y, 512, h); c.strokeStyle = big ? '#ffe07a' : '#8a6438'; c.lineWidth = big ? 6 : 4; c.strokeRect(5, y + 5, 502, h - 10); c.fillStyle = big ? '#fff3d6' : '#7a2a1c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${big ? 72 : 46}px 'Rubik Variable', Arial, sans-serif`; c.fillText(t, 256, y + h / 2 + 3, 470); }));
  MARKET_STALLS.forEach((q, i) => put([s, sign, bulb], q.x + OX, q.y + OY, q.a, () => stall(s, sign, bulb, i))); BEDS.forEach(([x, y], i) => put([s], x + OX, y + OY, MARKET_STALLS[0].a, () => bed(s, i)));
  { // the board over the way in, to be read from the street and from inside
    const [p, q] = GATE_POSTS, l = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2, x = (p[0] + q[0]) / 2 + OX, z = (p[1] + q[1]) / 2 + OY; put([s, sign], x, z, Math.atan2(at(-1, 0)[0], at(-1, 0)[1]), () => { s.tint('#4a5058'); for (const u of [-l, l]) s.pipe([u, -0.8, 0], [u, 3.75, 0], 0.05, 0.05, 9, true); s.tint('#174f2b').box(-l, 2.95, -0.04, l, 3.7, 0.04); const w = l - 0.05; sign.quad([-w, 2.98, 0.045], [w, 2.98, 0.045], [w, 3.67, 0.045], [-w, 3.67, 0.045], [0, 0.003, 1, 0.197]); sign.quad([w, 2.98, -0.045], [-w, 2.98, -0.045], [-w, 3.67, -0.045], [w, 3.67, -0.045], [0, 0.003, 1, 0.197]); });
  }
  warm = new THREE.MeshStandardMaterial({ color: '#ffe2a8', emissive: '#ffc061', emissiveIntensity: 0.4 }); home = new THREE.Group(); home.add(s.mesh(matte), sign.mesh(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.18, roughness: 0.7 }), false), bulb.mesh(warm, false));
  fire = new THREE.MeshBasicMaterial({ color: '#ff8a2a' }); smoke = new THREE.MeshBasicMaterial({ color: '#d8d4ce', transparent: true, opacity: 0.2, depthWrite: false }); all = new THREE.Group(); all.add(home);
  // One stove to copy from
  first = new THREE.Group(); const b = new Shape(), f = new Shape(), w = new Shape(), k = new Shape(); stove(b); first.add(b.mesh(matte)); for (const top of TOPS) { const t = new Shape(); top(t); first.add(t.mesh(matte)); } w.tint('#c08a50').pipe([0.14, 0.2, 0], [0.24, 0.72, 0.03], 0.016, 0.019, 7, true); w.lathe(0.13, 0.17, 0, [[0.01, 0], [0.045, 0.03], [0.02, 0.07]], 8); const spoon = w.mesh(matte); spoon.position.set(-0.08, 0.82, 0); first.add(spoon);
  f.box(-0.24, 0.35, 0.346, 0.18, 0.39, 0.352); f.box(-0.24, 0.42, 0.346, 0.18, 0.46, 0.352); f.box(-0.24, 0.49, 0.346, 0.18, 0.53, 0.352); first.add(f.mesh(fire, false, false)); round(k, 0, 0, 0, 0.13, 1, 9); const puff = k.mesh(smoke, false, false); for (let i = 0; i < 4; i++) first.add(puff.clone()); first.visible = false; all.add(first); into.add(all); into.updateMatrixWorld(true); pots.clear(); stoves(waiting);
}
/** These stoves stand in town now. */
export function stoves(list: PotTold[]) {
  waiting = list; if (!all || !first) return; const here = new Set(list.map((p) => p.i)); for (const [i, p] of pots) if (!here.has(i)) { all.remove(p.g); pots.delete(i); }
  for (const t of list) { let p = pots.get(t.i); if (!p) { const g = first.clone(); g.visible = true; g.position.set(t.x, 0, t.y); const c = g.children; p = { g, tops: c.slice(1, 4), spoon: c[4], puffs: c.slice(6) as THREE.Mesh[], told: t, turn: 0 }; all.add(g); pots.set(t.i, p); } p.told = t; p.tops.forEach((o, k) => { o.visible = k === t.s; }); p.spoon.visible = t.s === STIR; p.g.updateMatrixWorld(true); }
}
/** Every picture. `x`, `y`: where I am. */
export function burn(x: number, y: number, now: number, night: number) {
  if (!home || !fire || !warm) return; home.visible = Math.hypot(MARKET_GATE.x - x, MARKET_GATE.y - y) < 230; warm.emissiveIntensity = 0.4 + 3 * night; if (!pots.size) return; const dt = Math.min(0.1, (now - last) / 1000); last = now; fire.color.set('#ff8a2a').multiplyScalar(0.85 + 0.2 * Math.sin(now / 110) + 0.12 * Math.sin(now / 47));
  for (const p of pots.values()) {
    const d = Math.hypot(p.g.position.x - x, p.g.position.z - y); p.g.visible = d < 90; if (d > 45) continue; if (p.told.by) p.turn += dt * 3.4; p.spoon.rotation.y = -p.turn;
    p.puffs.forEach((m, i) => { const t = (now / (p.told.s === ROAST ? 2600 : p.told.s === PEEL ? 5200 : 3400) + i / 4) % 1; m.position.set(0.32 + t * 0.35 + Math.sin(t * 5 + i) * 0.05, 2.05 + t * 1.5, -0.22 + t * 0.12); m.scale.setScalar((0.5 + t * 1.6) * (t > 0.8 ? (1 - t) * 5 : 1)); }); p.g.updateMatrixWorld(true);
  }
}
