/** Mopeds in 3D: one model for all of them, drawn at once however many there are, and how somebody sits on one. The front looks towards -z. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MOPED, paintOf } from '../../shared/moped.js';
import { PARKED, SEAT_UP, type Astride, type SceneCar } from '../moped.js';
import { drawn } from './assets.js';
import { BEAM } from './beam.js';
import { soften } from './cars.js';
import type { Pose } from './pose.js';
import { Shape, type V3 } from './shape.js';

const R = MOPED.wheel, AXLE = MOPED.base / 2, PIVOT = -0.5, MAX = 48, FAR = 170;
const INK = '#17171a', STEEL = '#b4b8bd';
/** A round body along z: z, half width, bottom, top. Closed at both ends. */
function hull(s: Shape, rows: [number, number, number, number][], n = 16, square = 2.6) {
  const ring = rows.map(([z, w, lo, hi]) => Array.from({ length: n + 1 }, (_, i): V3 => { const t = (i / n) * Math.PI * 2, c = Math.cos(t), q = Math.sin(t), p = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / square); return [p(c) * w, (lo + hi) / 2 + (p(q) * (hi - lo)) / 2, z]; }));
  for (let j = 1; j < ring.length; j++) for (let i = 1; i <= n; i++) s.quad(ring[j - 1][i - 1], ring[j - 1][i], ring[j][i], ring[j][i - 1]);
  for (const [r, back] of [[ring[0], 0], [ring.at(-1)!, 1]] as const) for (let i = 1; i < n - 1; i++) if (back) s.tri(r[0], r[i], r[i + 1]); else s.tri(r[0], r[i + 1], r[i]);
}
/** A bent plate that shows on both sides: at(u, v) for u and v from 0 to 1. */
function plate(s: Shape, at: (u: number, v: number) => V3, nu: number, nv: number, thick: V3) {
  const p = (i: number, j: number, k: number): V3 => { const q = at(i / nu, j / nv); return [q[0] + thick[0] * k, q[1] + thick[1] * k, q[2] + thick[2] * k]; };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { s.quad(p(i + 1, j, 0), p(i, j, 0), p(i, j + 1, 0), p(i + 1, j + 1, 0)); s.quad(p(i, j, 1), p(i + 1, j, 1), p(i + 1, j + 1, 1), p(i, j + 1, 1)); }
  for (let j = 0; j < nv; j++) for (const [i, f] of [[0, 1], [nu, 0]] as const) { const q: [V3, V3, V3, V3] = [p(i, j, 0), p(i, j, 1), p(i, j + 1, 1), p(i, j + 1, 0)]; if (f) s.quad(...q); else s.quad(q[1], q[0], q[3], q[2]); }
  for (let i = 0; i < nu; i++) for (const [j, f] of [[0, 0], [nv, 1]] as const) { const q: [V3, V3, V3, V3] = [p(i, j, 0), p(i + 1, j, 0), p(i + 1, j, 1), p(i, j, 1)]; if (f) s.quad(q[1], q[0], q[3], q[2]); else s.quad(...q); }
}
/** One shape out of what is painted, dull and shiny; every corner knows how rough and metallic it is, and whether it takes the colour of the moped. */
function made(paint: Shape, dull: Shape, shine: Shape) {
  const list = ([[paint, 0.32, 0.15, 1], [dull, 0.72, 0, 0], [shine, 0.28, 0.75, 0]] as const).filter(([s]) => !s.empty).map(([s, r, m, p]) => { const g = soften(s.geometry(), 0.55), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([r, m, p], i * 3); g.setAttribute('feel', new THREE.BufferAttribute(a, 3)); return g; });
  return mergeGeometries(list);
}
function body() {
  const paint = new Shape(), dull = new Shape().tint(INK), shine = new Shape().tint(STEEL);
  // The shield before the legs: wide in the middle, bent back at the edges
  plate(paint, (u, v) => { const w = 0.15 + 0.12 * Math.sin(Math.PI * Math.min(1, v * 0.85 + 0.12)), x = (u * 2 - 1) * w; return [x, 0.3 + v * 0.6, -0.4 - 0.1 * v + 0.9 * x * x]; }, 10, 8, [0, 0, 0.025]);
  shine.pipe([0, 0.4, -0.425], [0, 0.82, -0.5], 0.012, 0.012, 6, true); // a strip down its middle
  hull(paint, [[0.03, 0.09, 0.36, 0.62], [0.09, 0.145, 0.33, 0.68], [0.24, 0.185, 0.31, 0.7], [0.45, 0.19, 0.34, 0.71], [0.64, 0.165, 0.42, 0.71], [0.79, 0.11, 0.5, 0.69], [0.85, 0.06, 0.55, 0.66]]);
  // The floor for the feet, with ribs of rubber
  hull(paint, [[-0.43, 0.13, 0.25, 0.3], [-0.38, 0.19, 0.24, 0.3], [0.02, 0.19, 0.24, 0.3], [0.1, 0.15, 0.26, 0.34]], 14, 5); for (const x of [-0.13, -0.065, 0, 0.065, 0.13]) dull.box(x - 0.014, 0.298, -0.35, x + 0.014, 0.308, 0.02);
  dull.tint('#26211f'); hull(dull, [[-0.03, 0.08, 0.7, 0.75], [0.03, 0.13, 0.69, 0.785], [0.2, 0.15, 0.69, 0.785], [0.33, 0.145, 0.69, 0.795], [0.42, 0.135, 0.69, 0.82], [0.62, 0.125, 0.69, 0.825], [0.74, 0.08, 0.7, 0.8]], 16, 3.2);
  dull.tint('#2c2d31'); hull(dull, [[0.2, 0.08, 0.17, 0.34], [0.3, 0.115, 0.14, 0.37], [0.5, 0.1, 0.15, 0.35], [0.68, 0.05, 0.17, 0.28]], 12, 3); // the engine
  dull.tint(INK); dull.pipe([-0.09, 0.25, 0.5], [-0.09, R, AXLE], 0.035, 0.035, 8, true); dull.pipe([-0.11, 0.24, 0.12], [-0.2, 0.02, 0.2], 0.011, 0.011, 6, true); // on its left the stand
  shine.pipe([0.12, 0.22, 0.3], [0.135, 0.2, 0.5], 0.018, 0.022, 8); shine.pipe([0.135, 0.2, 0.48], [0.14, 0.25, 0.86], 0.042, 0.046, 12, true); shine.pipe([0.14, 0.25, 0.86], [0.14, 0.252, 0.89], 0.018, 0.018, 8);
  for (const s of [-1, 1]) { shine.pipe([s * 0.1, 0.66, 0.68], [s * 0.1, 0.75, 0.88], 0.009, 0.009, 6); shine.pipe([s * 0.1, 0.75, 0.88], [s * 0.1, 0.75, 0.62], 0.009, 0.009, 6); shine.pipe([s * 0.11, 0.3, 0.3], [s * 0.21, 0.29, 0.3], 0.013, 0.013, 6, true); }
  shine.pipe([-0.1, 0.75, 0.88], [0.1, 0.75, 0.88], 0.009, 0.009, 6);
  dull.tint('#b3120e'); dull.pipe([0, 0.61, 0.84], [0, 0.61, 0.875], 0.045, 0.036, 14, true); dull.tint('#e6e4dc'); dull.box(-0.085, 0.42, 0.79, 0.085, 0.53, 0.8); dull.tint(INK); dull.pipe([0, 0.55, 0.78], [0, 0.47, 0.79], 0.016, 0.016, 6);
  return made(paint, dull, shine);
}
/** What turns with the handlebar. */
function front() {
  const paint = new Shape(), dull = new Shape().tint(INK), shine = new Shape().tint(STEEL);
  for (const s of [-1, 1]) { shine.pipe([s * 0.062, R, -AXLE], [s * 0.05, 0.56, -0.545], 0.017, 0.021, 8, true); }
  shine.pipe([0, 0.5, -0.55], [0, 0.92, -0.455], 0.026, 0.026, 8);
  const arc = (u: number, v: number): V3 => { const t = -0.95 + v * 2.5, x = (u * 2 - 1) * 0.066, r = R + 0.045 - 5 * x * x; return [x, R + Math.cos(t) * r, -AXLE - Math.sin(t) * r]; }; plate(paint, (u, v) => arc(u, 1 - v), 6, 14, [0, -0.008, 0]);
  hull(paint, [[-0.595, 0.075, 0.875, 1.02], [-0.56, 0.1, 0.86, 1.035], [-0.46, 0.115, 0.88, 1.04], [-0.38, 0.075, 0.92, 1.02]], 16, 2.4);
  dull.tint('#fff6dc'); dull.pipe([0, 0.948, -0.59], [0, 0.948, -0.612], 0.066, 0.058, 20, true); shine.pipe([0, 0.948, -0.585], [0, 0.948, -0.606], 0.074, 0.07, 20);
  shine.pipe([-0.3, 1.0, -0.38], [0.3, 1.0, -0.38], 0.0125, 0.0125, 8); dull.tint(INK);
  for (const s of [-1, 1]) {
    dull.pipe([s * 0.21, 1.0, -0.38], [s * 0.335, 1.0, -0.38], 0.019, 0.019, 10, true); shine.pipe([s * 0.17, 0.995, -0.4], [s * 0.3, 0.985, -0.44], 0.006, 0.005, 6, true); // grip and brake
    shine.pipe([s * 0.17, 1.0, -0.39], [s * 0.245, 1.17, -0.4], 0.006, 0.006, 6); dull.pipe([s * 0.25, 1.2, -0.415], [s * 0.25, 1.2, -0.4], 0.05, 0.052, 14, true); shine.pipe([s * 0.25, 1.2, -0.4], [s * 0.25, 1.2, -0.397], 0.045, 0.045, 14, true); // mirror
  }
  dull.tint('#dfe3e0'); dull.pipe([0, 1.0, -0.4], [0, 1.036, -0.385], 0.042, 0.04, 16, true); // the dial
  return made(paint, dull, shine);
}
function wheel() {
  const dull = new Shape().tint('#131315'), shine = new Shape().tint(STEEL), prof: [number, number][] = [[0.13, -0.036], [0.2, -0.042], [R - 0.004, -0.026], [R, 0], [R - 0.004, 0.026], [0.2, 0.042], [0.13, 0.036]];
  const tyre = new Shape().tint('#131315'); tyre.lathe(0, 0, 0, prof, 28); const g = tyre.geometry().rotateZ(-Math.PI / 2); // its axis along x
  shine.pipe([-0.03, 0, 0], [0.03, 0, 0], 0.135, 0.135, 24, true); dull.tint('#3a3c40'); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; dull.pipe([-0.033, Math.sin(a) * 0.085, Math.cos(a) * 0.085], [0.033, Math.sin(a) * 0.085, Math.cos(a) * 0.085], 0.027, 0.027, 8, true); } dull.pipe([-0.05, 0, 0], [0.05, 0, 0], 0.024, 0.024, 8, true);
  const n = g.attributes.position.count, feel = new Float32Array(n * 3); for (let i = 0; i < n; i++) feel.set([0.85, 0, 0], i * 3); g.setAttribute('feel', new THREE.BufferAttribute(feel, 3)); return mergeGeometries([g, made(new Shape(), dull, shine)]);
}
function box() {
  const s = new Shape(), x = 0.215, [y0, y1, z0, z1] = [0.765, 1.17, 0.42, 0.87], full: [number, number, number, number] = [0, 0, 1, 0.8], lid: [number, number, number, number] = [0.02, 0.86, 0.1, 0.98];
  s.quad([-x, y0, z1], [x, y0, z1], [x, y1, z1], [-x, y1, z1], full); s.quad([x, y0, z0], [-x, y0, z0], [-x, y1, z0], [x, y1, z0], full); s.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], full); s.quad([-x, y0, z0], [-x, y0, z1], [-x, y1, z1], [-x, y1, z0], full); s.quad([-x, y0, z0], [x, y0, z0], [x, y0, z1], [-x, y0, z1], lid);
  const e = 0.012; s.box(-x - e, y1 - 0.015, z0 - e, x + e, y1 + 0.035, z1 + e); for (let i = s.uv.length - 48; i < s.uv.length; i += 2) { s.uv[i] = 0.05; s.uv[i + 1] = 0.92; }
  return s.geometry();
}

export class Mopeds3D {
  readonly root = new THREE.Group(); private body: THREE.InstancedMesh; private front: THREE.InstancedMesh; private wheels: THREE.InstancedMesh; private boxes: THREE.InstancedMesh; private beams: THREE.InstancedMesh; private glare: THREE.InstancedMesh; private coats: THREE.InstancedBufferAttribute[] = [];
  constructor() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
    m.onBeforeCompile = (q) => {
      q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 feel, coat; varying vec2 vFeel;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = mix(vColor.rgb, coat, feel.z); vFeel = feel.xy;');
      q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFeel;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFeel.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFeel.y;');
    };
    m.customProgramCacheKey = () => 'moped';
    const all = (g: THREE.BufferGeometry, mat: THREE.Material, n = MAX, solid = true) => { const o = new THREE.InstancedMesh(g, mat, n); o.count = 0; o.visible = false; o.frustumCulled = false; o.castShadow = o.receiveShadow = solid; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.root.add(o); return o; };
    const coated = (g: THREE.BufferGeometry, n = MAX) => { const c = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); c.setUsage(THREE.DynamicDrawUsage); g.setAttribute('coat', c); this.coats.push(c); return all(g, m, n); };
    this.body = coated(body()); this.front = coated(front()); this.wheels = coated(wheel(), MAX * 2);
    const skin = drawn(256, 256, (c) => { c.fillStyle = '#d9611e'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#efe6cf'; c.fillRect(0, 0, 256, 44); c.fillRect(0, 214, 256, 10); c.font = '900 50px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ПРОЛЕТ', 128, 146, 226); });
    this.boxes = all(box(), new THREE.MeshStandardMaterial({ map: skin, roughness: 0.55 }));
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
    const cone = drawn(64, 128, (c) => { const p = c.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const t = 1 - y / 127, w = 0.2 + t * 0.72, u = Math.abs((x - 31.5) / 31.5) / w, a = Math.max(0, 1 - u * u) * Math.min(1, t * 9) * (1 - t) ** 1.5; p.data.set([255, 236, 196, 255 * a], (y * 64 + x) * 4); } c.putImageData(p, 0, 0); });
    this.beams = all(BEAM().scale(0.62, 1, 0.8).translate(0, 0, 1.2), new THREE.MeshBasicMaterial({ ...add, map: cone, opacity: 0.5, polygonOffset: true, polygonOffsetFactor: -4 }), MAX, false);
    const spot = drawn(64, 64, (c) => { const r = c.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,250,235,1)'); r.addColorStop(0.25, 'rgba(255,238,205,.45)'); r.addColorStop(1, 'rgba(255,230,190,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); });
    const g = new Shape(); g.quad([0.34, 0.61, -0.63], [-0.34, 0.61, -0.63], [-0.34, 1.29, -0.63], [0.34, 1.29, -0.63]); this.glare = all(g.geometry(), new THREE.MeshBasicMaterial({ ...add, map: spot }), MAX, false);
  }
  private M = new THREE.Matrix4(); private F = new THREE.Matrix4(); private W = new THREE.Matrix4(); private T = new THREE.Matrix4(); private P = new THREE.Vector3(); private Q = new THREE.Quaternion(); private E = new THREE.Euler(0, 0, 0, 'YXZ'); private one = new THREE.Vector3(1, 1, 1); private C = new THREE.Color();
  /** All of them for this picture, seen from x, z. */
  update(list: SceneCar[], night: number, x: number, z: number, seen: (x: number, z: number, r: number) => boolean) {
    const { M, F, W, T, P, Q, E, one, C } = this; let n = 0, boxes = 0, on = 0;
    for (const c of list) {
      const d = Math.hypot(c.x - x, c.y - z); if (d > FAR || n >= MAX || (d > 32 && !seen(c.x, c.y, 2))) continue; const l = c.moped ?? PARKED;
      M.compose(P.set(c.x, 0, c.y), Q.setFromEuler(E.set(0, -c.a, -l.lean)), one); if (l.lean > 0.8) M.multiply(T.makeTranslation(0, 0.02, 0));
      F.copy(M).multiply(T.makeTranslation(0, 0, PIVOT)).multiply(W.makeRotationY(-l.steer)).multiply(T.makeTranslation(0, 0, -PIVOT));
      this.body.setMatrixAt(n, M); this.front.setMatrixAt(n, F); C.set(paintOf(c.color)); for (const o of [this.body, this.front]) (o.geometry.attributes.coat as THREE.BufferAttribute).setXYZ(n, C.r, C.g, C.b);
      const spin = -(l.rolled / R) % (Math.PI * 2); W.makeRotationX(spin); W.setPosition(0, R, AXLE); this.wheels.setMatrixAt(n * 2, T.copy(M).multiply(W)); W.setPosition(0, R, -AXLE); this.wheels.setMatrixAt(n * 2 + 1, T.copy(F).multiply(W));
      if (l.box) this.boxes.setMatrixAt(boxes++, M);
      if (c.lights && night > 0.05) { this.glare.setMatrixAt(on, F); this.beams.setMatrixAt(on++, M.compose(P, Q.setFromEuler(E.set(0, -c.a - l.steer * 0.5, 0)), one)); }
      n++;
    }
    for (const [o, k] of [[this.body, n], [this.front, n], [this.wheels, n * 2], [this.boxes, boxes], [this.beams, on], [this.glare, on]] as const) { o.count = k; o.visible = k > 0; if (k) o.instanceMatrix.needsUpdate = true; }
    if (n) for (const c of this.coats) c.needsUpdate = true; (this.beams.material as THREE.MeshBasicMaterial).opacity = 0.5 * night;
  }
}

/** How somebody sits on it, t in seconds: hands on the bars, feet on the floor, the left one down when it stands. Whoever sits behind holds on to the one in front. */
export function astride(r: Astride, t: number): Pose {
  const b = Math.sin(t * 1.5) * 0.5 + 0.5, slow = Math.abs(r.v) < 0.7, turn = Math.max(-0.4, Math.min(0.4, -r.lean * 0.7)), hip = SEAT_UP + 0.075;
  if (r.seat) return { hip: hip + 0.035, seated: true, lean: 0.1, chest: b * 0.008, turn: turn + 0.12, nod: 0.02, roll: r.lean * 0.12, feet: [[0.24, 0.2, 0.3, 0], [0.24, 0.2, 0.3, 0]], arms: [{ to: [0.17, 0.28, 1.05], palm: 0.3 }, { to: [0.17, 0.28, 1.05], palm: 0.3 }], grip: 0.6 };
  const by = 0.27 * Math.sin(r.steer), bar = (s: number): Pose['arms'][number] => ({ to: [0.275, 0.57 - s * by, 1.045], palm: 0.75 });
  return { hip, seated: true, lean: 0.13, chest: b * 0.008, turn, nod: slow ? 0.02 : -0.04, roll: -r.lean * 0.1, feet: [[0.12, 0.34, 0.31, 0], slow ? [0.29, 0.13, 0.0, 0] : [0.12, 0.34, 0.31, 0]], arms: [bar(1), bar(-1)], grip: 0.95 };
}

const shells = new Map<string, THREE.Material>(), pane = new THREE.MeshStandardMaterial({ color: '#11161b', roughness: 0.12, metalness: 0.35, side: THREE.DoubleSide }), strap = new THREE.MeshStandardMaterial({ color: '#1a1a1d', roughness: 0.8 });
let dome: THREE.BufferGeometry | undefined, visor: THREE.BufferGeometry | undefined, band: THREE.BufferGeometry | undefined;
/** An open helmet with a short peak, around a head whose bone is at 0, looking towards +z: down to the neck behind, over the ears, free in front. */
export function helmet(color: string): THREE.Object3D {
  const size = (g: THREE.BufferGeometry) => g.scale(0.93, 1.02, 1.06);
  if (!dome) {
    // The rim is higher in front of the face than at the ears and the neck
    dome = new THREE.SphereGeometry(0.146, 32, 18); const p = dome.attributes.position, rim = (x: number, z: number) => { const front = z / (Math.hypot(x, z) || 1); return front > 0.45 ? 0.022 : -0.075 + 0.097 * Math.max(0, (front + 0.1) / 0.55) ** 3; };
    const edge: THREE.Vector3[] = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), low = rim(x, z); if (y < low) { const r = Math.sqrt(0.146 ** 2 - low * low), d = Math.hypot(x, z) || 1; p.setXYZ(i, (x / d) * r, low, (z / d) * r); } }
    dome.computeVertexNormals(); size(dome); for (let k = 0; k < 48; k++) { const t = (k / 48) * Math.PI * 2, x = Math.sin(t), z = Math.cos(t), y = rim(x, z), r = Math.sqrt(0.146 ** 2 - y * y) + 0.001; edge.push(new THREE.Vector3(x * r, y, z * r)); }
    band = size(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), 60, 0.0065, 6, true));
    visor = size(new THREE.RingGeometry(0.135, 0.2, 20, 1, Math.PI * 1.22, Math.PI * 0.56).rotateX(-Math.PI / 2).rotateX(0.2).translate(0, 0.055, 0));
  }
  let m = shells.get(color); if (!m) shells.set(color, (m = new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.1, side: THREE.DoubleSide })));
  const g = new THREE.Group(); for (const [geo, mat] of [[dome, m], [visor, pane], [band, strap]] as const) g.add(new THREE.Mesh(geo, mat)); g.position.set(0, 0.078, 0.014); return g;
}
/** The shapes, for the tests. */
export const shapes = () => ({ body: body(), front: front(), wheel: wheel() });
