/** Serdzho in the round: one smooth skin over his bones, with short fur. The poses are those of art/dog.py. */
import * as THREE from 'three';
import type { DogAnim } from '../sprites.js';
import { breath, drawn } from './assets.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), F = V(0, 0, 1), R = V(-1, 0, 0);
const ease = (t: number) => t * t * (3 - 2 * t), mix = (a: number, b: number, t: number) => a + (b - a) * t;
interface Pose { hip: number[]; sho: number[]; feet: number[][]; head: number[]; pitch: number; jaw: number; wag: number; tail: number; sit?: number; sad?: number }

function step(t: number, duty: number, stride: number, lift: number) { t = ((t % 1) + 1) % 1; const r = (stride * duty) / 2; if (t < duty) return [r * (1 - (2 * t) / duty), 0]; const k = (t - duty) / (1 - duty); return [mix(-r, r, ease(k)), lift * Math.sin(Math.PI * k)]; }
const stand = (wag = 0, o: Partial<Pose> = {}): Pose => ({ hip: [-0.27, 0.5], sho: [0.25, 0.52], feet: [[0, 0], [0.02, 0], [0, 0], [-0.03, 0]], head: [0.24, 0.29], pitch: 0, jaw: 0.05, wag, tail: 0.9, sit: 0, sad: 0, ...o });
const walk = (t: number): Pose => { const b = 0.01 * Math.cos(4 * Math.PI * t); return stand(0.35 * Math.sin(2 * Math.PI * t), { hip: [-0.27, 0.49 + b], sho: [0.25, 0.51 - b], head: [0.27, 0.23 + b], feet: [0, 0.5, 0.75, 0.25].map((o) => step(t + o, 0.62, 0.74, 0.07)), tail: 0.6 }); };
const trot = (t: number): Pose => { const b = 0.022 * Math.sin(4 * Math.PI * t); return stand(0.2 * Math.sin(2 * Math.PI * t), { hip: [-0.27, 0.49 + b], sho: [0.26, 0.51 + b], head: [0.29, 0.22], feet: [0, 0.5, 0.5, 0].map((o) => step(t + o, 0.45, 1.16, 0.12)), tail: 0.5, jaw: 0.25 }); };
export function dogPose(anim: DogAnim, frame: number, time: number, phase = frame / 8): Pose {
  const s = time / 1000, t = phase;
  if (anim === 'walk') return walk(t); if (anim === 'trot') return trot(t);
  if (anim === 'sit') return stand(Math.sin(s * 9) * 0.6, { hip: [-0.17, 0.19], sho: [0.13, 0.5], head: [0.15, 0.32 + Math.sin(s * 5) * 0.004], feet: [[-0.08, 0], [-0.07, 0], [0.25, 0], [0.25, 0]], tail: -0.35, jaw: 0.25 + Math.sin(s * 11) * 0.07, sit: 1 });
  if (anim === 'sad') { const b = Math.sin(s * 14) * 0.008; return stand(b * 6, { hip: [-0.21, 0.27 - b], sho: [0.17, 0.4 - b], head: [0.24, 0.1 - b], pitch: 0.12, jaw: 0.15 + b * 12, feet: [[0.08, 0], [0.09, 0], [0.05, 0], [0.03, 0]], tail: -1.15, sad: 1 }); }
  if (anim === 'slink') { const p = walk(t); return { ...p, hip: [-0.26, p.hip[1] - 0.07], sho: [0.24, p.sho[1] - 0.06], head: [0.29, 0.04], wag: 0, tail: -1.1, sad: 1 }; }
  if (anim === 'bark') { const b = [0.2, 0.7, 1, 0.35][frame % 4]; return stand([0.3, -0.3, 0.3, -0.3][frame % 4], { hip: [-0.29, 0.47], sho: [0.23 + 0.03 * b, 0.51 + 0.04 * b], head: [0.23 + 0.04 * b, 0.28 + 0.03 * b], pitch: 0.38 * b, jaw: b, tail: 1.2 }); }
  return stand(Math.sin(s * 6) * 0.45, { hip: [-0.27, 0.5 + Math.sin(s * 2) * 0.003], pitch: Math.sin(s * 0.7) * 0.06 });
}

interface Bone { at: THREE.Vector3; q: THREE.Quaternion }
const LEFT = V(1, 0, 0);
/** y along dir, x to his left, z down. */
const frame = (dir: THREE.Vector3, side = LEFT): THREE.Quaternion => { const d = dir.clone().normalize(), x = side.clone().addScaledVector(d, -side.dot(d)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, d, V().crossVectors(x, d))); };
function knee(a: THREE.Vector3, b: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) { const d = b.clone().sub(a); let n = d.length(); const m = (l1 + l2) * 0.999; if (n > m) { b.copy(a).addScaledVector(d, m / n); d.copy(b).sub(a); n = m; } const k = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), u = d.divideScalar(n); return a.clone().addScaledVector(u, k).addScaledVector(pole.clone().addScaledVector(u, -pole.dot(u)).normalize(), h); }
const NAMES = ['back', 'front', 'neck', 'head', 'jaw', 'fr1', 'fr2', 'fr3', 'fl1', 'fl2', 'fl3', 'br1', 'br2', 'br3', 'bl1', 'bl2', 'bl3', 't1', 't2', 't3', 'er', 'el'] as const;
type Name = (typeof NAMES)[number];

function bones(p: Pose): Record<Name, Bone> {
  const at = (x: number, z: number, y: number) => V(0, y, z).addScaledVector(R, x), hip = at(0, p.hip[0], p.hip[1]), sho = at(0, p.sho[0], p.sho[1]), A = sho.clone().sub(hip).normalize(), body = frame(A), o = {} as Record<Name, Bone>;
  o.back = { at: hip, q: body }; o.front = { at: sho, q: body };
  const hf = F.clone().applyAxisAngle(R, p.pitch), c = sho.clone().addScaledVector(F, p.head[0] - 0.02).addScaledVector(UP, p.head[1] - 0.05), head = frame(hf);
  o.neck = { at: sho, q: frame(c.clone().sub(sho)) }; o.head = { at: c, q: head };
  const J = (v: THREE.Vector3) => v.applyQuaternion(head).add(c);
  o.jaw = { at: J(V(0, 0.05, 0)), q: frame(hf.clone().applyAxisAngle(R, -p.jaw * 0.55)) };
  (['fr', 'fl', 'br', 'bl'] as const).forEach((n, i) => {
    const s = i % 2 ? -1 : 1, front = i < 2, sit = front ? 0 : p.sit ?? 0, root = front ? sho.clone().addScaledVector(UP, -0.06).addScaledVector(R, s * 0.075) : hip.clone().addScaledVector(UP, -0.02).addScaledVector(R, s * 0.075), base = front ? p.sho[0] : p.hip[0];
    const paw = at(s * (0.085 + sit * 0.06), base + p.feet[i][0], p.feet[i][1] + 0.05), k = knee(root, paw, 0.235, 0.245, front ? F.clone().negate() : F.clone().addScaledVector(UP, sit * 0.8).addScaledVector(R, s * sit * 0.5));
    o[`${n}1`] = { at: root, q: frame(k.clone().sub(root)) }; o[`${n}2`] = { at: k, q: frame(paw.clone().sub(k)) }; o[`${n}3`] = { at: paw, q: new THREE.Quaternion() };
  });
  let q = hip.clone().addScaledVector(A, -0.1).addScaledVector(UP, 0.06), d = F.clone().multiplyScalar(-Math.cos(p.tail)).addScaledVector(UP, Math.sin(p.tail)).addScaledVector(R, p.wag * 0.8).normalize();
  (['t1', 't2', 't3'] as const).forEach((n, i) => { o[n] = { at: q.clone(), q: frame(d) }; q = q.clone().addScaledVector(d, [0.13, 0.12, 0.1][i]); d = d.clone().addScaledVector(UP, 0.3).addScaledVector(R, p.wag * 0.45).normalize(); });
  for (const [n, s] of [['er', 1], ['el', -1]] as const) { const down = p.sad ?? 0; o[n] = { at: J(V(s * 0.07, -0.02, -0.075)), q: head.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(down * 1.5, 0, -s * down * 0.5))) }; }
  return o;
}

export class Dog3D {
  readonly root = new THREE.Group();
  private fur: THREE.Mesh[] = []; private bones: THREE.Bone[] = []; private rest = bones(stand()); private angle = 0; private now: Pose | null = null;
  /** Single hairs show from close by only. */
  look(d: number) { const n = d < 7 ? 1 : d < 14 ? 2 : d < 24 ? 3 : 99; this.fur.forEach((m, l) => { m.visible = l === 0 || (this.fur.length - 1 - l) % n === 0 && n < 99; }); }

  /** Piece by piece, because his skin takes a while to work out. */
  static async make(quick: boolean) { const d = new Dog3D(); await d.build(quick); return d; }
  private async build(quick: boolean) {
    const rest = this.rest; let at0 = performance.now(); const rest_ = async () => { if (performance.now() - at0 > 8) { await breath(); at0 = performance.now(); } };
    // What he is made of: round pieces from a to b in the space of a bone, with a colour
    type Bit = { n: Name; a: THREE.Vector3; b: THREE.Vector3; r0: number; r1: number; c: number };
    const bits: Bit[] = [], TAN = 0, DARK = 1, CREAM = 2, add = (n: Name, a: number[], b: number[], r0: number, r1: number, c: number) => bits.push({ n, a: V(...a).applyQuaternion(rest[n].q).add(rest[n].at), b: V(...b).applyQuaternion(rest[n].q).add(rest[n].at), r0, r1, c });
    // In every bone x is to his left, y runs along it; z is down for the body and the head
    add('back', [0, -0.05, 0.0], [0, 0.2, 0.0], 0.105, 0.108, DARK); add('back', [0.035, -0.04, 0.04], [0.03, 0.05, 0.03], 0.095, 0.1, TAN); add('back', [-0.035, -0.04, 0.04], [-0.03, 0.05, 0.03], 0.095, 0.1, TAN); add('back', [0, 0.15, 0.03], [0, 0.32, 0.045], 0.1, 0.12, TAN);
    add('front', [0, -0.2, 0.0], [0, 0.0, 0.0], 0.11, 0.115, DARK); add('front', [0, -0.12, 0.06], [0, 0.03, 0.055], 0.125, 0.12, TAN); add('front', [0, 0.05, 0.08], [0, 0.1, 0.03], 0.09, 0.075, CREAM);
    add('neck', [0, 0.02, 0.0], [0, 0.24, 0.0], 0.108, 0.082, TAN); add('neck', [0, 0.03, -0.035], [0, 0.2, -0.025], 0.085, 0.07, DARK);
    add('head', [0, -0.03, -0.01], [0, 0.03, -0.005], 0.096, 0.088, TAN); add('head', [0, -0.03, -0.035], [0, 0.03, -0.03], 0.08, 0.068, DARK); add('head', [0, 0.07, 0.022], [0, 0.185, 0.03], 0.06, 0.036, CREAM); add('head', [0, 0.06, 0.0], [0, 0.17, 0.014], 0.045, 0.03, TAN);
    add('jaw', [0, 0.0, 0.055], [0, 0.1, 0.052], 0.04, 0.024, CREAM);
    for (const n of ['fr', 'fl'] as const) { add(`${n}1`, [0, -0.02, 0], [0, 0.23, 0], 0.074, 0.045, TAN); add(`${n}2`, [0, 0, 0], [0, 0.23, 0], 0.042, 0.03, TAN); add(`${n}3`, [0, -0.01, 0], [0, -0.018, 0.045], 0.036, 0.032, CREAM); }
    for (const n of ['br', 'bl'] as const) { add(`${n}1`, [0, 0.0, 0], [0, 0.22, 0], 0.095, 0.05, TAN); add(`${n}2`, [0, 0, 0], [0, 0.23, 0], 0.046, 0.029, TAN); add(`${n}3`, [0, -0.01, 0], [0, -0.018, 0.045], 0.036, 0.032, CREAM); }
    add('t1', [0, 0, 0], [0, 0.13, 0], 0.042, 0.04, DARK); add('t2', [0, 0, 0], [0, 0.12, 0], 0.04, 0.036, TAN); add('t3', [0, 0, 0], [0, 0.1, 0], 0.036, 0.016, CREAM);
    for (const [n, s] of [['er', 1], ['el', -1]] as const) { add(n, [0, 0, 0.02], [s * 0.02, -0.005, -0.045], 0.032, 0.022, DARK); add(n, [s * 0.02, -0.005, -0.045], [s * 0.032, 0.03, -0.05], 0.02, 0.008, DARK); }
    const dist = (b: Bit, p: THREE.Vector3) => { const dx = b.b.x - b.a.x, dy = b.b.y - b.a.y, dz = b.b.z - b.a.z, l = dx * dx + dy * dy + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - b.a.x) * dx + (p.y - b.a.y) * dy + (p.z - b.a.z) * dz) / l)); return Math.hypot(p.x - b.a.x - dx * t, p.y - b.a.y - dy * t, p.z - b.a.z - dz * t) - b.r0 - (b.r1 - b.r0) * t; };
    const field = (p: THREE.Vector3) => { let d = 9; for (const b of bits) { const e = dist(b, p), k = 0.034, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } return d; };
    // Surface nets: a point in every cell the skin goes through
    const step = quick ? 0.027 : 0.021, lo = V(-0.24, -0.02, -0.72), nx = Math.ceil(0.48 / step), ny = Math.ceil(1.05 / step), nz = Math.ceil(1.42 / step), at = (i: number, j: number, k: number) => (k * (ny + 1) + j) * (nx + 1) + i, val = new Float32Array((nx + 1) * (ny + 1) * (nz + 1)), P = V();
    for (let k = 0; k <= nz; k++) { await rest_(); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) val[at(i, j, k)] = field(P.set(lo.x + i * step, lo.y + j * step, lo.z + k * step)); }
    const cell = new Int32Array(val.length).fill(-1), pos: number[] = [], idx: number[] = [];
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      let n = 0, sx = 0, sy = 0, sz = 0; const c = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => val[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]);
      if (c.every((v) => v > 0) || c.every((v) => v <= 0)) continue;
      for (let a = 0; a < 8; a++) for (const s of [1, 2, 4]) if (!(a & s) && c[a] > 0 !== c[a | s] > 0) { const t = c[a] / (c[a] - c[a | s]); n++; sx += (a & 1) + (s === 1 ? t : 0); sy += ((a >> 1) & 1) + (s === 2 ? t : 0); sz += (a >> 2) + (s === 4 ? t : 0); }
      cell[at(i, j, k)] = pos.length / 3; pos.push(lo.x + (i + sx / n) * step, lo.y + (j + sy / n) * step, lo.z + (k + sz / n) * step);
    }
    const face = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {
      const v = val[at(i, j, k)] <= 0;
      if (v !== val[at(i + 1, j, k)] <= 0) face(cell[at(i, j - 1, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j, k)], cell[at(i, j - 1, k)], !v);
      if (v !== val[at(i, j + 1, k)] <= 0) face(cell[at(i - 1, j, k - 1)], cell[at(i - 1, j, k)], cell[at(i, j, k)], cell[at(i, j, k - 1)], !v);
      if (v !== val[at(i, j, k + 1)] <= 0) face(cell[at(i - 1, j - 1, k)], cell[at(i, j - 1, k)], cell[at(i, j, k)], cell[at(i - 1, j, k)], !v);
    }
    const g = new THREE.BufferGeometry(), n = pos.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), col = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), tone = ['#a8713a', '#33221a', '#dcc096'].map((c) => new THREE.Color(c));
    for (let v = 0; v < n; v++) {
      if (v % 50 === 0) await rest_();
      P.set(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); const e = 0.006, G = V(field(P.clone().add(V(e))) - field(P.clone().add(V(-e))), field(P.clone().add(V(0, e))) - field(P.clone().add(V(0, -e))), field(P.clone().add(V(0, 0, e))) - field(P.clone().add(V(0, 0, -e)))).normalize(); nor.set([G.x, G.y, G.z], v * 3);
      const w = new Map<Name, number>(), c = new THREE.Color(0, 0, 0); let cs = 0;
      for (const b of bits) { const d = Math.max(0, dist(b, P)), q = Math.exp(-((d / 0.022) ** 2)); w.set(b.n, Math.max(w.get(b.n) ?? 0, q)); const z = Math.exp(-(((d + (Math.sin(P.x * 90 + P.z * 60) + Math.sin(P.y * 110)) * 0.004) / 0.013) ** 2)) + 1e-9; c.r += tone[b.c].r * z; c.g += tone[b.c].g * z; c.b += tone[b.c].b * z; cs += z; }
      const best = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = best.reduce((s, b) => s + b[1], 0) || 1; best.forEach(([m, q], i) => { si[v * 4 + i] = NAMES.indexOf(m); sw[v * 4 + i] = q / sum; });
      col.set([c.r / cs, c.g / cs, c.b / cs], v * 3); uv.set([P.x * 1.7 + P.y * 2.1, P.z * 1.9 + P.y * 0.9], v * 2);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(idx);
    for (const k of NAMES) { const b = new THREE.Bone(); b.name = k; this.bones.push(b); this.root.add(b); }
    const skel = new THREE.Skeleton(this.bones, this.bones.map(() => new THREE.Matrix4())), hair = drawn(256, 256, (c) => { const im = c.createImageData(256, 256); let s = 5; for (let i = 0; i < 65536; i++) { s = (s * 48271) % 2147483647; im.data.set([s % 256, s % 256, s % 256, 255], i * 4); } c.putImageData(im, 0, 0); }, false); hair.wrapS = hair.wrapT = THREE.RepeatWrapping;
    const layers = quick ? 5 : 9;
    for (let l = 0; l <= layers; l++) {
      const k = l / layers, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, color: new THREE.Color().setScalar(0.62 + k * 0.5) });
      if (l) m.onBeforeCompile = (s) => { s.uniforms.hair = { value: hair }; s.uniforms.k = { value: k }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vH; uniform float k;').replace('#include <begin_vertex>', 'vec3 transformed = position + (normal + vec3(0., -.45, -.75) * k * .6) * .019 * k; vH = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vH; uniform sampler2D hair; uniform float k;').replace('#include <map_fragment>', 'if (texture2D(hair, vH * 1.1).r < .25 + k * .62) discard;'); };
      m.customProgramCacheKey = () => (l ? 'fur' : 'hide');
      const mesh = new THREE.SkinnedMesh(g, m); mesh.frustumCulled = false; mesh.castShadow = l === 0; mesh.receiveShadow = true; mesh.bind(skel, new THREE.Matrix4()); this.root.add(mesh); this.fur.push(mesh);
    }
    // Nose, eyes, tongue and the yellow tag
    const put = (n: Name, geo: THREE.BufferGeometry, color: string, x: number, y: number, z: number, rough = 0.2) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: rough })); m.position.copy(V(x, y, z).applyQuaternion(rest[n].q).add(rest[n].at)); m.quaternion.copy(rest[n].q); m.castShadow = false; this.bones[NAMES.indexOf(n)].add(m); };
    const ball = (x: number, y: number, z: number) => new THREE.SphereGeometry(1, 14, 10).scale(x, y, z);
    put('head', ball(0.021, 0.017, 0.016), '#141012', 0, 0.225, 0.014, 0.25); for (const s of [1, -1]) { put('head', ball(0.0135, 0.011, 0.0135), '#1c0f08', s * 0.044, 0.083, -0.027, 0.05); }
    put('jaw', ball(0.019, 0.055, 0.006), '#c9626b', 0, 0.075, 0.025, 0.4); put('el', new THREE.BoxGeometry(0.022, 0.004, 0.03), '#e8b51e', -0.03, 0.022, -0.02, 0.5);
  }
  update(g: { x: number; y: number; heading: number; anim: DogAnim; frame: number; phase?: number }, dt: number, time: number) {
    const aim = (g.heading * Math.PI) / 4; let d = (aim - this.angle) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; this.angle += d * (1 - Math.exp(-dt * 9));
    this.root.position.set(g.x, 0, g.y); this.root.rotation.y = this.angle;
    const p = dogPose(g.anim, g.frame, time, g.phase), k = this.now ? 1 - Math.exp(-dt * (g.anim === 'idle' || g.anim === 'sit' ? 9 : 20)) : 1, a = this.now, n = (x: number, y: number) => x + (y - x) * k, l = (x: number[], y: number[]) => x.map((v, i) => n(v, y[i]));
    const q: Pose = a ? { hip: l(a.hip, p.hip), sho: l(a.sho, p.sho), head: l(a.head, p.head), feet: a.feet.map((f, i) => l(f, p.feet[i])), pitch: n(a.pitch, p.pitch), jaw: n(a.jaw, p.jaw), wag: n(a.wag, p.wag), tail: n(a.tail, p.tail), sit: n(a.sit!, p.sit!), sad: n(a.sad!, p.sad!) } : p;
    this.now = q; const b = bones(q);
    NAMES.forEach((m, i) => { const r = this.rest[m], o = this.bones[i]; o.quaternion.copy(b[m].q).multiply(r.q.clone().invert()); o.position.copy(b[m].at).sub(r.at.clone().applyQuaternion(o.quaternion)); });
  }
}
