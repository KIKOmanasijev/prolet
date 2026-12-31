/** What stands around a wedding: the arch of flowers, the instruments of the band with the notes people put on them, ribbons and little flags on the cars, and the bouquet in the air. */
import * as THREE from 'three';
import { FLOWERS } from '../../shared/bag.js';
import { ALTAR } from '../../shared/wedding.js';
import type { Decor } from '../wedding.js';
import { held } from './carry.js';
import { Shape } from './shape.js';

const CARS = 14, NOTES = 16; let all: THREE.Group | undefined, arch: THREE.Mesh, tools: THREE.Group[] = [], first: THREE.Group, flags: THREE.InstancedMesh, notes: THREE.InstancedMesh, bouquet: THREE.Object3D, seen = false;
const brass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.75, side: THREE.DoubleSide }), matt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), NONE = new THREE.Matrix4().makeScale(0, 0, 0), C = new THREE.Color();
const bloom = (s: Shape, x: number, y: number, z: number, r: number, i: number) => { s.tint(['#ffffff', '#ffb3cd', '#ff6f9c', '#fff0b0', '#e9486f'][i % 5]).lathe(x, y - r, z, [[0, 0], [r * 0.8, r * 0.3], [r, r], [r * 0.6, r * 1.6], [0, r * 1.75]], 7); };
function flowers() {
  const s = new Shape(), at = (t: number): [number, number] => (t < 0.25 ? [-1.25, t * 4 * 1.75] : t > 0.75 ? [1.25, (1 - t) * 4 * 1.75] : [-Math.cos((t - 0.25) * 2 * Math.PI) * 1.25, 1.75 + Math.sin((t - 0.25) * 2 * Math.PI) * 0.85]);
  for (let i = 0; i < 40; i++) { const [a, b] = at(i / 40), [c, d] = at((i + 1) / 40); s.tint('#e8e2d4').pipe([a, b, 0], [c, d, 0], 0.035, 0.035, 7); } for (let i = 0; i < 88; i++) { const [x, y] = at((i + 0.5) / 88), k = Math.sin(i * 12.9) * 0.07, z = Math.cos(i * 7.3) * 0.08; if (i % 3) bloom(s, x + k, y + 0.03, z, 0.055 + 0.02 * Math.abs(k * 10), i); else s.tint(i % 2 ? '#3f7a45' : '#5a9a58').lathe(x + k, y - 0.03, z, [[0, 0], [0.09, 0.03], [0.05, 0.09], [0, 0.1]], 6); }
  // A red runner in front of it
  s.tint('#9c2134').quad([-0.75, 0.035, 2.3], [0.75, 0.035, 2.3], [0.75, 0.035, -0.4], [-0.75, 0.035, -0.4]); return s;
}
/** 0 and 1 a trumpet, 2 a tuba, 3 the тапан. Its zero is on the ground under whoever holds it, who looks along z. */
function tool(k: number) {
  const g = new THREE.Group(), s = new Shape().tint('#e2b34a'), m = new Shape();
  if (k < 2) { s.pipe([0, 1.545, 0.13], [0, 1.53, 0.5], 0.0085, 0.0085, 8); s.pipe([0, 1.49, 0.2], [0, 1.48, 0.46], 0.0085, 0.0085, 8); s.pipe([0, 1.545, 0.2], [0, 1.49, 0.18], 0.0085, 0.0085, 6); s.pipe([0, 1.53, 0.48], [0, 1.48, 0.48], 0.0085, 0.0085, 6); for (const z of [0.29, 0.32, 0.35]) s.pipe([0, 1.44, z], [0, 1.56, z], 0.011, 0.011, 8, true); s.pipe([0, 1.53, 0.5], [0, 1.525, 0.58], 0.011, 0.03, 14); s.pipe([0, 1.525, 0.58], [0, 1.522, 0.63], 0.03, 0.062, 16); g.add(s.mesh(brass)); return g; }
  if (k === 2) { s.pipe([0, 1.52, 0.13], [0.07, 1.38, 0.26], 0.011, 0.014, 8); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, b = ((i + 1) / 18) * Math.PI * 2; s.pipe([Math.cos(a) * 0.19, 1.06 + Math.sin(a) * 0.27, 0.27], [Math.cos(b) * 0.19, 1.06 + Math.sin(b) * 0.27, 0.27], 0.05, 0.05, 10); } s.pipe([0.19, 1.06, 0.27], [0.2, 1.6, 0.22], 0.055, 0.09, 16); s.pipe([0.2, 1.6, 0.22], [0.21, 1.78, 0.2], 0.09, 0.22, 20); for (const x of [-0.06, 0, 0.06]) s.pipe([x, 0.98, 0.31], [x, 1.2, 0.33], 0.018, 0.018, 8, true); g.add(s.mesh(brass)); return g; }
  m.tint('#a3342c').pipe([-0.17, 0.98, 0.4], [0.17, 0.98, 0.4], 0.3, 0.3, 26); m.tint('#f0e6cf').pipe([-0.175, 0.98, 0.4], [-0.17, 0.98, 0.4], 0.292, 0.292, 26, true); m.pipe([0.17, 0.98, 0.4], [0.175, 0.98, 0.4], 0.292, 0.292, 26, true); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, b = a + Math.PI / 16; m.tint('#f4ead2').pipe([-0.17, 0.98 + Math.sin(a) * 0.306, 0.4 + Math.cos(a) * 0.306], [0.17, 0.98 + Math.sin(b) * 0.306, 0.4 + Math.cos(b) * 0.306], 0.006, 0.006, 4); } m.tint('#6b3a1c').pipe([-0.17, 1.26, 0.36], [0, 1.44, -0.08], 0.012, 0.012, 5); m.pipe([0.17, 1.26, 0.36], [0, 1.44, -0.08], 0.012, 0.012, 5);
  g.add(m.mesh(matt)); return g;
}
/** For the car of the two: ribbons over the bonnet, flowers on it and at the handles, and cans on strings behind. In metres of a car that looks along -z. */
function ribbons() {
  const s = new Shape(), g = new THREE.Group(); s.tint('#ffffff'); for (const q of [-1, 1]) { const P = [[0.6, 1.08, -0.85], [0.44, 1.05, -1.25], [0.25, 0.99, -1.65], [0.03, 0.9, -2.08]]; for (let i = 0; i < 3; i++) { const [a, b, c] = P[i], [d, e, f] = P[i + 1]; s.quad([q * a, b, c], [q * (a + 0.07), b, c], [q * (d + 0.07), e, f], [q * d, e, f]); } for (const z of [-0.25, 0.75]) { bow(s, q * 0.93, 0.86, z); } }
  for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.055 * Math.sqrt(i); bloom(s, Math.cos(a) * r, 1.02, -1.18 + Math.sin(a) * r, 0.055, i); } for (let i = 0; i < 6; i++) { const a = i * 1.05; s.tint('#4f8f4f').lathe(Math.cos(a) * 0.25, 0.92, -1.18 + Math.sin(a) * 0.25, [[0, 0], [0.07, 0.02], [0, 0.06]], 5); }
  for (const [i, x] of [-0.35, -0.12, 0.14, 0.38].entries()) { const z = 2.75 + (i % 2) * 0.35; s.tint('#e8e2d4').pipe([x * 0.6, 0.42, 2.1], [x, 0.09, z], 0.006, 0.006, 4); s.tint(['#c8ccd2', '#d8434e', '#7fa8d8', '#e2b34a'][i]).pipe([x, 0.06, z], [x, 0.06, z + 0.13], 0.045, 0.045, 10, true); }
  // Just married, for whoever drives behind
  s.tint('#fff6e6').box(-0.42, 0.74, 2.1, 0.42, 0.98, 2.13); s.tint('#e9486f'); for (const x of [-0.24, 0, 0.24]) { s.box(x - 0.05, 0.86, 2.13, x - 0.005, 0.91, 2.14); s.box(x + 0.005, 0.86, 2.13, x + 0.05, 0.91, 2.14); s.box(x - 0.05, 0.83, 2.13, x + 0.05, 0.87, 2.14); s.box(x - 0.028, 0.805, 2.13, x + 0.028, 0.835, 2.14); s.box(x - 0.01, 0.785, 2.13, x + 0.01, 0.81, 2.14); }
  g.add(s.mesh(matt)); return g;
}
function bow(s: Shape, x: number, y: number, z: number) { const o = Math.sign(x) * 0.02; s.tint('#ffffff'); for (const q of [-1, 1]) { s.quad([x + o, y, z], [x + o, y + 0.09, z + q * 0.13], [x + o, y - 0.05, z + q * 0.13], [x + o, y, z]); s.quad([x + o, y, z], [x + o, y - 0.22, z + q * 0.03], [x + o, y - 0.23, z + q * 0.09], [x + o, y, z + q * 0.02]); } bloom(s, x + o, y, z, 0.03, 1); }
/** A red flag with a yellow sun on a stick at the back window, and a white ribbon, for everybody who drives along. */
function flag() {
  const s = new Shape(), x = 0.72, z = 0.9, y = 1.42; s.tint('#e8e2d4').pipe([x, y - 0.35, z], [x, y + 0.62, z], 0.012, 0.012, 6, true); const F = (h: number, l: number, o = 0): [number, number, number] => [x + l * 0.5 + o, y + h, z + l * 0.8]; // it blows a little outwards, so it is seen from behind, too
  s.tint('#d2202c').quad(F(0.24, 0), F(0.24, 0.7), F(0.6, 0.7), F(0.6, 0)); s.tint('#ffd83a'); for (const o of [-0.005, 0.005]) { const h = 0.42, m = 0.35; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, u = Math.cos(a), v = Math.sin(a), l = Math.min(0.35 / Math.max(0.01, Math.abs(u)), 0.18 / Math.max(0.01, Math.abs(v))); s.tri(F(h + v * 0.05, m + u * 0.05, o), F(h + v * l + u * 0.03, m + u * l - v * 0.03, o), F(h + v * l - u * 0.03, m + u * l + v * 0.03, o)); } for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, b = ((i + 1) / 14) * Math.PI * 2; s.tri(F(h, m, o * 1.4), F(h + Math.sin(a) * 0.075, m + Math.cos(a) * 0.075, o * 1.4), F(h + Math.sin(b) * 0.075, m + Math.cos(b) * 0.075, o * 1.4)); } }
  for (const q of [-1, 1]) bow(s, q * 0.93, 0.9, -0.55); return s;
}
/** Puts all of it into this picture, where nobody sees it yet. */
export function stand(into: THREE.Object3D) {
  all = new THREE.Group(); all.userData.moves = true; all.visible = false; arch = flowers().mesh(matt); arch.position.set(ALTAR[0], 0, ALTAR[1] - 0.75); tools = [0, 1, 2, 3].map(tool); first = ribbons(); bouquet = held(FLOWERS, 0); bouquet.scale.setScalar(1.5);
  flags = new THREE.InstancedMesh(flag().geometry(), matt, CARS); notes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 0.085), new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), NOTES); for (const m of [flags, notes]) { m.frustumCulled = false; m.castShadow = true; for (let i = 0; i < m.count; i++) m.setMatrixAt(i, NONE); } for (let i = 0; i < NOTES; i++) notes.setColorAt(i, C.set('#ffffff'));
  all.add(arch, ...tools, first, flags, notes, bouquet); all.traverse((o) => { o.castShadow = true; const g = (o as THREE.Mesh).geometry; if (g?.index) g.setDrawRange(0, g.index.count); /* it moves, so it is not drawn simpler by where it once was, see lean.ts */ }); into.add(all);
}
/** d: what there is now, or null. The hills are added for all alike when it is drawn. */
export function show(d: Decor | null) {
  if (!all || (!d && !seen)) return; seen = !!d; all.visible = seen; if (!d) return; arch.visible = d.party; first.visible = false; let n = 0;
  tools.forEach((t, i) => { const b = d.band[i]; t.visible = !!b; if (b) { t.position.set(b.x, 0, b.y); t.rotation.y = b.angle; } });
  for (const c of d.cars) { if (c.first) { first.visible = true; first.position.set(c.x, 0, c.y); first.rotation.y = -c.a; continue; } if (n < CARS) flags.setMatrixAt(n++, M.compose(P.set(c.x, 0, c.y), Q.setFromAxisAngle(UP, -c.a), S.set(1, 1, 1))); } for (; n < CARS; n++) flags.setMatrixAt(n, NONE); flags.instanceMatrix.needsUpdate = true;
  // Notes on foreheads and chests, a new one over the oldest
  const on = [0, 0, 0, 0]; for (let i = 0; i < NOTES; i++) { const q = d.notes[i], b = q && d.band[q.k]; if (!b) { notes.setMatrixAt(i, NONE); continue; } const k = on[q.k]++ % 4, [x, y, z] = [[-0.1, 1.33, 0.19], [0.1, 1.27, 0.19], [0, 1.72, 0.14], [0.02, 1.16, 0.19]][k], s = Math.sin(b.angle), c = Math.cos(b.angle); notes.setMatrixAt(i, M.compose(P.set(b.x + x * c + z * s, y, b.y - x * s + z * c), Q.setFromEuler(new THREE.Euler(-0.12, b.angle, (k - 1.5) * 0.14, 'YXZ')), S.set(1, 1, 1))); notes.setColorAt(i, C.set(q.den >= 100 ? '#e0a06a' : q.den >= 50 ? '#e07a9a' : '#e8655a')); }
  notes.instanceMatrix.needsUpdate = true; if (notes.instanceColor) notes.instanceColor.needsUpdate = true;
  bouquet.visible = !!d.toss; if (d.toss) { bouquet.position.set(d.toss.x, d.toss.h, d.toss.y); bouquet.rotation.set(d.toss.k * 9, d.toss.k * 3, 0); }
  all.updateMatrixWorld(true); // the town around them stands still and is not asked again
}
