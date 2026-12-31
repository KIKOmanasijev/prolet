/** What people hold and wear from their bags. */
import * as THREE from 'three';
import { AJVAR, APPLE, CAMERA, CHEESE, CHESTNUTS, FLOWERS, GEVREK, GRAPES, HONEY, MANDARIN, TOMATO, COCOA, DONUT, FLOSS, GIFT, GRILL, RICE, ROD, GINGER, GUITAR, SPARKLER, STEW, UMBRELLA, WINE, WOOD } from '../../shared/bag.js';
import { sparkle } from './fireworks.js';
import { Shape } from './shape.js';

const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), soft = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), glossy = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, side: THREE.DoubleSide });
const lens = new THREE.MeshStandardMaterial({ color: '#07080c', roughness: 0.06, metalness: 0.6, side: THREE.DoubleSide }), memo = new Map<string, THREE.Object3D>();
const once = (k: string, make: () => THREE.Object3D) => { let o = memo.get(k); if (!o) memo.set(k, (o = make())); return o.clone(); };
const ball = (s: Shape, x: number, y: number, z: number, r: number, flat = 1, n = 12) => s.lathe(x, y - r * flat, z, Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * Math.PI; return [Math.sin(a) * r, r * flat * (1 - Math.cos(a))] as [number, number]; }), n);
const felt = new THREE.MeshStandardMaterial({ color: '#b81a26', roughness: 0.95, side: THREE.DoubleSide });
const CLOTH = ['#b4303c', '#2c4f86', '#2f6b48', '#23252e', '#c98a2a'];

/** Its zero is in the fist; the guitar's is on the belly. */
export function held(hand: number, seed: number): THREE.Object3D {
  const color = CLOTH[seed % CLOTH.length];
  return once(`h${hand}${hand === UMBRELLA ? color : ''}`, () => {
    const s = new Shape(), g = new THREE.Group();
    if (hand === UMBRELLA) {
      s.tint('#2a2a2e').pipe([0, 0.1, 0], [0, 0.98, 0], 0.007, 0.007, 8); s.tint('#6b4326').pipe([0, -0.1, 0], [0, 0.1, 0], 0.014, 0.012, 10, true); s.tint('#c9ccd0').pipe([0, 0.98, 0], [0, 1.03, 0], 0.005, 0.002, 6);
      const c = new Shape().tint(color), dark = new THREE.Color(color).multiplyScalar(0.8).getHex();
      for (let k = 0; k < 8; k++) { // eight cloths between bent ribs
        const P = (a: number, t: number): [number, number, number] => [Math.sin(a) * 0.6 * Math.sin(t * 1.35) / Math.sin(1.35), 0.98 - 0.27 * (1 - Math.cos(t * 1.35)) / (1 - Math.cos(1.35)), Math.cos(a) * 0.6 * Math.sin(t * 1.35) / Math.sin(1.35)], a0 = (k * Math.PI) / 4, a1 = a0 + Math.PI / 4;
        c.tint(k % 2 ? color : dark); for (let i = 0; i < 5; i++) c.quad(P(a0, (i + 1) / 5), P(a1, (i + 1) / 5), P(a1, i / 5), P(a0, i / 5));
        s.tint('#8d9197').pipe([0, 0.62, 0], P(a0, 0.55), 0.003, 0.003, 4);
      }
      g.add(c.mesh(plain));
    } else if (hand === GUITAR) {
      const box = new THREE.Shape(), out: [number, number][] = [[-0.23, 0], [-0.21, 0.15], [-0.09, 0.185], [0.03, 0.12], [0.12, 0.135], [0.2, 0.09], [0.21, 0], [0.2, -0.09], [0.12, -0.135], [0.03, -0.12], [-0.09, -0.185], [-0.21, -0.15]];
      box.setFromPoints(new THREE.SplineCurve([...out, out[0]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(48));
      const body = new THREE.Mesh(new THREE.ExtrudeGeometry(box, { depth: 0.085, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 12 }), [new THREE.MeshStandardMaterial({ color: '#c98440', roughness: 0.3 }), new THREE.MeshStandardMaterial({ color: '#6b3a1c', roughness: 0.35 })]); g.add(body);
      s.tint('#1c110a').lathe(0, 0, 0, [[0, 0], [0.045, 0]], 20); const hole = s.mesh(plain); hole.rotation.x = Math.PI / 2; hole.position.set(0.06, 0, 0.0925); g.add(hole);
      const n = new Shape().tint('#4a2a16'); n.box(0.12, -0.025, 0.075, 0.56, 0.025, 0.105); n.tint('#2c1b12').box(0.56, -0.036, 0.068, 0.7, 0.036, 0.092); n.tint('#2c1b12').box(-0.13, -0.05, 0.09, -0.105, 0.05, 0.1);
      for (let i = 0; i < 6; i++) { n.tint('#d9d4c8').pipe([-0.115, -0.02 + i * 0.008, 0.103], [0.57, -0.016 + i * 0.0064, 0.109], 0.0009, 0.0009, 3); n.tint('#b9bcc0').pipe([0.59 + (i % 3) * 0.04, i < 3 ? -0.052 : 0.036, 0.08], [0.59 + (i % 3) * 0.04, i < 3 ? -0.036 : 0.052, 0.08], 0.006, 0.006, 6, true); }
      for (let i = 0; i < 12; i++) n.tint('#c9ccd0').box(0.17 + i * 0.032, -0.024, 0.105, 0.172 + i * 0.032, 0.024, 0.1065);
      g.add(n.mesh(glossy)); return g;
    } else if (hand === WINE || hand === COCOA) {
      s.tint(hand === WINE ? '#b3202c' : '#2f5f9c').lathe(0, -0.045, 0, [[0, 0], [0.034, 0], [0.038, 0.01], [0.038, 0.095], [0.034, 0.095], [0.033, 0.075]], 22); s.tint(hand === WINE ? '#4a0c18' : '#5a2f18').lathe(0, 0.03, 0, [[0.034, 0], [0, 0.0005]], 18);
      s.tint(hand === WINE ? '#b3202c' : '#2f5f9c'); for (let k = 0; k < 6; k++) { const P = (t: number): [number, number, number] => [0.037 + Math.sin(t) * 0.028, 0.005 + Math.cos(t) * 0.03, 0]; s.pipe(P((k / 6) * Math.PI), P(((k + 1) / 6) * Math.PI), 0.005, 0.005, 6); }
      if (hand === WINE) { s.tint('#e8943a').pipe([0.012, 0.032, 0.004], [0.012, 0.037, 0.004], 0.018, 0.018, 14, true); s.tint('#7a4a22').pipe([-0.012, 0, 0], [-0.03, 0.09, -0.01], 0.004, 0.004, 6, true); } else for (const [x, z] of [[0.01, 0.01], [-0.012, 0.004], [0.002, -0.014]]) s.tint('#fbf3ea').box(x - 0.008, 0.026, z - 0.008, x + 0.008, 0.042, z + 0.008);
      g.add(s.mesh(glossy)); return g;
    } else if (hand === CAMERA) { // held at its right end; the lens looks ahead
      const b = new Shape().tint('#191a1e'); b.box(-0.02, -0.045, -0.03, 0.12, 0.05, 0.022); b.box(0.022, 0.05, -0.026, 0.078, 0.078, 0.018); b.tint('#101114').box(-0.024, -0.047, -0.032, 0.012, 0.044, 0.04); b.tint('#26282e').pipe([0.05, 0, 0.02], [0.05, 0, 0.07], 0.041, 0.041, 24, true); b.pipe([0.05, 0, 0.07], [0.05, 0, 0.115], 0.038, 0.043, 24); g.add(b.mesh(plain));
      s.tint('#c23a30').pipe([0.05, 0, 0.0705], [0.05, 0, 0.074], 0.0415, 0.0415, 24); s.tint('#b9bdc4').pipe([-0.002, 0.05, 0.012], [-0.002, 0.057, 0.012], 0.007, 0.007, 12, true); s.pipe([0.1, 0.05, -0.006], [0.1, 0.059, -0.006], 0.011, 0.011, 16, true); s.tint('#2c4f86').box(0.03, -0.034, -0.0325, 0.108, 0.034, -0.03);
      const eye = new THREE.Mesh(new THREE.CircleGeometry(0.036, 24), lens); eye.position.set(0.05, 0, 0.1); g.add(eye);
    } else if (hand === DONUT) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.02, 10, 22), new THREE.MeshStandardMaterial({ color: '#c98a45', roughness: 0.8 })), i = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0205, 8, 22), new THREE.MeshStandardMaterial({ color: '#ea7fa8', roughness: 0.25 })); i.scale.set(1.02, 1.02, 0.8); i.position.z = 0.006;
      t.position.y = i.position.y = 0.05; g.add(t, i); return g;
    } else if (hand === GINGER) {
      const dough = (x: number, y: number, r: number) => s.tint('#8f5226').pipe([x, y, -0.006], [x, y, 0.006], r, r, 14, true); dough(0, 0.105, 0.026); for (let i = 0; i < 4; i++) dough(0, 0.03 + i * 0.016, 0.022); for (const q of [-1, 1]) for (let i = 1; i < 4; i++) { dough(q * i * 0.015, 0.068, 0.012); dough(q * (0.008 + i * 0.005), 0.03 - i * 0.014, 0.013); }
      s.tint('#fbf6ea'); for (const [x, y] of [[-0.009, 0.112], [0.009, 0.112], [0, 0.066], [0, 0.046]]) s.pipe([x, y, 0.005], [x, y, 0.009], 0.0035, 0.0035, 8, true); s.box(-0.01, 0.094, 0.005, 0.01, 0.097, 0.008);
    } else if (hand === CHESTNUTS) {
      s.tint('#e9e2d0').pipe([0, -0.07, 0], [0, 0.06, 0], 0.008, 0.052, 16); for (let i = 0; i < 8; i++) { const a = i * 2.4, d = i ? 0.03 : 0; s.tint(i % 2 ? '#4a2412' : '#6b3a1c'); ball(s, Math.cos(a) * d, 0.062 + (i % 3) * 0.008, Math.sin(a) * d, 0.0165, 0.8, 8); }
    } else if (hand === FLOSS) {
      s.tint('#f1ead8').pipe([0, -0.08, 0], [0, 0.14, 0], 0.005, 0.005, 6, true); const f = new Shape(); for (let i = 0; i < 11; i++) { const a = i * 2.4, h = 0.1 + i * 0.017, d = 0.045 * Math.sin((i / 11) * Math.PI); f.tint(i % 2 ? '#f7a6cf' : '#fcc3e0'); ball(f, Math.cos(a) * d, h, Math.sin(a) * d, 0.068 - Math.abs(i - 5) * 0.004, 0.9, 12); } g.add(f.mesh(soft));
    } else if (hand === ROD) { // the line goes from the tip down to the water, over the wall
      s.tint('#3a2718').pipe([0, -0.05, -0.28], [0, 0.03, 0.12], 0.016, 0.014, 8, true); s.tint('#2b2d33').pipe([-0.03, -0.05, 0.02], [0.03, -0.05, 0.02], 0.035, 0.035, 14, true); s.tint('#7a5a2c').pipe([0, 0.03, 0.12], [0, 0.95, 1.9], 0.011, 0.004, 8);
      s.tint('#e8eef4').pipe([0, 0.95, 1.9], [0, -0.4, 4.4], 0.0035, 0.0035, 4); s.pipe([0, -0.4, 4.4], [0, -2.9, 6.6], 0.0035, 0.0035, 4);
    } else if (hand === WOOD) { // three pieces under the arm
      for (const [x, y, r, c, a] of [[0, 0, 0.032, '#7a5434', 0.02], [0.055, 0.02, 0.028, '#93683f', -0.03], [0.02, 0.058, 0.03, '#6a482c', 0.04]] as const) { s.tint(c).pipe([x - a, y, -0.36], [x + a, y + 0.01, 0.4], r, r * 0.86, 9); for (const z of [-0.36, 0.4]) s.tint('#d6b483').pipe([x + (z > 0 ? a : -a), y + (z > 0 ? 0.01 : 0), z - 0.002], [x + (z > 0 ? a : -a), y + (z > 0 ? 0.01 : 0), z + 0.002], r * 0.86, r * 0.86, 9, true); }
    } else if (hand === APPLE || hand === MANDARIN || hand === TOMATO) {
      s.tint(hand === APPLE ? '#b8262a' : hand === MANDARIN ? '#ee8420' : '#cf2a2c'); ball(s, 0, 0.045, 0, hand === MANDARIN ? 0.033 : 0.039, hand === APPLE ? 0.95 : 0.84, 16); s.tint('#4a6b2c').pipe([0, 0.076, 0], [0.006, hand === APPLE ? 0.105 : 0.088, 0], 0.003, 0.002, 5); s.tint('#4f8f3a'); for (let i = 0; i < (hand === TOMATO ? 5 : 1); i++) { const a = i * 1.257; s.tri([0, 0.081, 0], [Math.cos(a) * 0.028 - Math.sin(a) * 0.006, 0.079, Math.sin(a) * 0.028 + Math.cos(a) * 0.006], [Math.cos(a) * 0.028 + Math.sin(a) * 0.006, 0.079, Math.sin(a) * 0.028 - Math.cos(a) * 0.006]); }
      g.add(s.mesh(glossy)); return g;
    } else if (hand === GRAPES) {
      s.tint('#5a7a3a').pipe([0, 0.02, 0], [0, 0.07, 0], 0.004, 0.003, 5); for (let i = 0; i < 26; i++) { const t = i / 26, a = i * 2.4, r = 0.036 * (1 - t) + 0.004; s.tint(i % 3 ? '#5b2f78' : '#6f4090'); ball(s, Math.cos(a) * r, 0.03 - t * 0.12, Math.sin(a) * r, 0.0115, 1, 8); } g.add(s.mesh(glossy)); return g;
    } else if (hand === CHEESE) {
      s.tint('#fbf7ec').box(-0.05, 0, -0.035, 0.05, 0.045, 0.035); s.tint('#d9cfb6'); for (const [x, y] of [[-0.03, 0.012], [0.01, 0.028], [0.034, 0.014]]) s.pipe([x, y, 0.0352], [x, y, 0.0355], 0.004, 0.004, 7, true); s.tint('#e8edf2').box(-0.058, -0.004, -0.043, 0.058, 0, 0.043);
    } else if (hand === GEVREK) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.015, 9, 26), new THREE.MeshStandardMaterial({ color: '#b87333', roughness: 0.65 })); t.position.y = 0.06; g.add(t); s.tint('#f3dfb2'); for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 0.056 + (((i * 7) % 5) - 2) * 0.004, x = Math.cos(a) * r, y = 0.06 + Math.sin(a) * r; s.box(x - 0.0022, y - 0.0022, 0.0135, x + 0.0022, y + 0.0022, 0.0165); }
    } else if (hand === HONEY || hand === AJVAR) { // a jar with a lid and a paper label
      const full = hand === HONEY ? '#d18d16' : '#b3301a'; s.tint(full).lathe(0, -0.05, 0, [[0, 0], [0.036, 0], [0.039, 0.006], [0.039, 0.088], [0.032, 0.1]], 22); s.tint(hand === HONEY ? '#e3b94a' : '#d4d8dd').lathe(0, 0.05, 0, [[0.034, 0], [0.035, 0.018], [0, 0.0185]], 22); s.tint('#fbf4e2').lathe(0, -0.028, 0, [[0.0396, 0], [0.0396, 0.042]], 22); s.tint(full).lathe(0, -0.016, 0, [[0.0399, 0], [0.0399, 0.017]], 22); g.add(s.mesh(glossy)); return g;
    } else if (hand === FLOWERS) {
      s.tint('#c9b2e0').pipe([0, -0.1, 0], [0, 0.08, 0], 0.016, 0.07, 14); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = i ? 0.028 + (i % 3) * 0.02 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.16 - r * 0.7; s.tint('#4b8a3c').pipe([x * 0.4, 0, z * 0.4], [x, y, z], 0.0028, 0.0024, 4); s.tint(['#e0487e', '#ffd23a', '#f4f1f8', '#e8622e'][i % 4]).lathe(x, y - 0.006, z, [[0, 0], [0.022, 0.012], [0.019, 0.024], [0.006, 0.018]], 9); s.tint('#f6c02c').lathe(x, y + 0.008, z, [[0.007, 0], [0, 0.007]], 6); }
    } else if (hand === SPARKLER) {
      s.tint('#8d9197').pipe([0, -0.07, 0], [0, 0.17, 0], 0.0022, 0.0022, 5, true); s.tint('#4a4a4e').pipe([0, 0.17, 0], [0, 0.31, 0], 0.0045, 0.0045, 6, true); g.add(sparkle(0.31));
    } else if (hand === STEW || hand === RICE || hand === GRILL) { // an open white box, its lid leans back
      const [c, top] = hand === STEW ? ['#a8441e', '#d8743a'] : hand === RICE ? ['#efe0ae', '#b9742e'] : ['#7a4326', '#5f9a3a'];
      s.tint('#eeeee8').box(-0.09, 0.02, -0.065, 0.09, 0.065, 0.065); s.box(-0.09, 0.065, -0.075, 0.09, 0.17, -0.068); s.tint(c).box(-0.082, 0.065, -0.058, 0.082, 0.072, 0.058); for (let i = 0; i < 9; i++) { s.tint(i % 3 ? top : c); ball(s, -0.06 + (i % 5) * 0.03, 0.074, -0.035 + ((i * 7) % 4) * 0.024, 0.014, 0.7, 7); }
    } else if (hand === GIFT) {
      s.tint('#2f7a42').box(-0.09, 0.02, -0.07, 0.09, 0.14, 0.07); s.tint('#e8c24a').box(-0.093, 0.018, -0.012, 0.093, 0.143, 0.012); s.box(-0.012, 0.018, -0.073, 0.012, 0.143, 0.073);
      for (const q of [-1, 1]) for (let k = 0; k < 6; k++) { const P = (t: number): [number, number, number] => [q * (0.032 - Math.cos(t) * 0.032), 0.145 + Math.sin(t) * 0.022, 0]; s.pipe(P((k / 6) * Math.PI), P(((k + 1) / 6) * Math.PI), 0.006, 0.006, 5); }
    }
    if (!s.empty) g.add(s.mesh(plain)); return g;
  });
}
/** Where a thing on the head sits, from the size of the model's own beanie or glasses, measured from the head. */
export interface Fit { x: number; y: number; z: number; w: number; h: number; d: number }
export function santa(f: Fit): THREE.Object3D {
  const g = new THREE.Group(), s = new Shape().tint('#fbf6ea'), low = f.y - f.h * 0.42;
  for (let k = 0; k < 30; k++) { const a = (k / 30) * Math.PI * 2; ball(s, f.x + Math.sin(a) * f.w * 0.49, low - Math.cos(a) * f.d * 0.05, f.z + Math.cos(a) * f.d * 0.49, 0.021, 1, 8); }
  // A soft point that falls to one side: one smooth skin around a bent line
  const N = 14, R = 20, at = (t: number): [number, number, number, number] => [f.x - 0.17 * t ** 2, f.y + f.h * 0.12 + 0.17 * Math.sin(t * 2.2), f.z - 0.07 * t, f.w * 0.44 * (1 - t) ** 0.8 + 0.012], pos: number[] = [], idx: number[] = [];
  for (let k = 0; k <= N; k++) { const [x, y, z, r] = at(k / N), n = at(Math.min(1, k / N + 0.02)), q = at(Math.max(0, k / N - 0.02)), up = new THREE.Vector3(n[0] - q[0], n[1] - q[1], n[2] - q[2]).normalize(), u = new THREE.Vector3(0, 0, 1).cross(up).normalize(), v = up.clone().cross(u);
    for (let i = 0; i <= R; i++) { const a = (i / R) * Math.PI * 2, c = Math.cos(a) * r, d = Math.sin(a) * r; pos.push(x + u.x * c + v.x * d, y + u.y * c + v.y * d, z + u.z * c + v.z * d); if (k < N && i < R) { const b = k * (R + 1) + i; idx.push(b, b + 1, b + R + 1, b + 1, b + R + 2, b + R + 1); } } }
  const cone = new THREE.BufferGeometry(); cone.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cone.setIndex(idx); cone.computeVertexNormals();
  const [px, py, pz] = at(1); ball(s, px, py, pz, 0.032, 1, 12); g.add(s.mesh(soft), new THREE.Mesh(cone, felt)); return g;
}
export function shades(f: Fit): THREE.Object3D {
  const g = new THREE.Group(); for (const q of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 22), lens); m.scale.set(f.w * 0.21, Math.min(f.h * 0.5, 0.024), 1); m.position.set(f.x + q * f.w * 0.235, f.y, f.z + f.d / 2 - 0.001); m.rotation.y = q * 0.12; g.add(m); } return g;
}
