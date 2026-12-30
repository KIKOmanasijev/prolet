/** Serdzho in the round: one smooth skin over his bones, with short fur. The poses are those of art/dog.py. */
import * as THREE from 'three';
import type { DogAnim } from '../sprites.js';
import { breath, drawn } from './assets.js';
import { grow, type Bit } from './flesh.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), F = V(0, 0, 1), R = V(-1, 0, 0);
const ease = (t: number) => t * t * (3 - 2 * t), mix = (a: number, b: number, t: number) => a + (b - a) * t;
interface Pose { hip: number[]; sho: number[]; feet: number[][]; head: number[]; pitch: number; jaw: number; wag: number; tail: number; sit?: number; sad?: number }

function step(t: number, duty: number, stride: number, lift: number) { t = ((t % 1) + 1) % 1; const r = (stride * duty) / 2; if (t < duty) return [r * (1 - (2 * t) / duty), 0]; const k = (t - duty) / (1 - duty); return [mix(-r, r, ease(k)), lift * Math.sin(Math.PI * k)]; }
const stand = (wag = 0, o: Partial<Pose> = {}): Pose => ({ hip: [-0.27, 0.5], sho: [0.25, 0.52], feet: [[-0.06, 0], [-0.04, 0], [0, 0], [-0.03, 0]], head: [0.24, 0.29], pitch: 0, jaw: 0.05, wag, tail: 0.9, sit: 0, sad: 0, ...o });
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
    const paw = at(s * (0.085 + sit * 0.06), base + p.feet[i][0], p.feet[i][1] + 0.05), k = knee(root, paw, front ? 0.224 : 0.235, front ? 0.23 : 0.245, front ? F.clone().negate() : F.clone().addScaledVector(UP, sit * 0.8).addScaledVector(R, s * sit * 0.5));
    o[`${n}1`] = { at: root, q: frame(k.clone().sub(root)) }; o[`${n}2`] = { at: k, q: frame(paw.clone().sub(k)) }; o[`${n}3`] = { at: paw, q: new THREE.Quaternion() };
  });
  let q = hip.clone().addScaledVector(A, -0.1).addScaledVector(UP, 0.06), d = F.clone().multiplyScalar(-Math.cos(p.tail)).addScaledVector(UP, Math.sin(p.tail)).addScaledVector(R, p.wag * 0.8).normalize();
  (['t1', 't2', 't3'] as const).forEach((n, i) => { o[n] = { at: q.clone(), q: frame(d) }; q = q.clone().addScaledVector(d, [0.1, 0.08, 0.06][i]); d = d.clone().addScaledVector(UP, 0.45).addScaledVector(F, 0.3).addScaledVector(R, p.wag * 0.45).normalize(); });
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
    const bits: Bit[] = [], add = (n: Name, a: number[], b: number[], r0: number, r1: number) => bits.push({ n: NAMES.indexOf(n), a: V(...a).applyQuaternion(rest[n].q).add(rest[n].at), b: V(...b).applyQuaternion(rest[n].q).add(rest[n].at), r0, r1, c: 0 });
    // In every bone x is to his left, y runs along it; z is down for the body and the head
    // Rump and loin, a belly that is tucked up
    add('back', [0, -0.07, 0.0], [0, 0.18, -0.006], 0.1, 0.104); for (const s of [1, -1]) add('back', [s * 0.04, -0.05, 0.03], [s * 0.028, 0.08, 0.02], 0.088, 0.088); add('back', [0, 0.14, 0.02], [0, 0.32, 0.045], 0.1, 0.13); add('back', [0, 0.08, -0.008], [0, 0.46, -0.004], 0.1, 0.102);
    // A deep chest, shoulders, withers
    add('front', [0, -0.2, 0.0], [0, 0.0, -0.004], 0.112, 0.106); add('front', [0, -0.15, 0.06], [0, 0.0, 0.065], 0.13, 0.126); add('front', [0, 0.03, 0.085], [0, 0.085, 0.05], 0.086, 0.076); for (const s of [1, -1]) add('front', [s * 0.066, -0.03, -0.01], [s * 0.074, 0.02, 0.075], 0.062, 0.066);
    add('neck', [0, 0.0, 0.0], [0, 0.23, 0.004], 0.112, 0.08); add('neck', [0, 0.02, 0.03], [0, 0.18, 0.02], 0.09, 0.066);
    // A flat skull, brows, cheeks, the step down to a square muzzle with lips
    add('head', [0, -0.035, -0.016], [0, 0.035, -0.018], 0.088, 0.078); for (const s of [1, -1]) { add('head', [s * 0.034, 0.045, -0.044], [s * 0.03, 0.066, -0.042], 0.032, 0.026); add('head', [s * 0.045, 0.0, 0.03], [s * 0.036, 0.075, 0.034], 0.05, 0.038); add('head', [s * 0.019, 0.1, 0.034], [s * 0.017, 0.178, 0.036], 0.036, 0.029); }
    add('head', [0, 0.07, 0.0], [0, 0.192, 0.012], 0.04, 0.026);
    add('jaw', [0, 0.0, 0.056], [0, 0.128, 0.056], 0.038, 0.022);
    for (const n of ['fr', 'fl'] as const) { add(`${n}1`, [0, -0.02, 0], [0, 0.12, 0.004], 0.07, 0.05); add(`${n}1`, [0, 0.1, 0.004], [0, 0.235, 0.006], 0.05, 0.036); add(`${n}2`, [0, 0, 0], [0, 0.2, 0], 0.035, 0.025); add(`${n}2`, [0, 0.19, 0], [0, 0.235, 0], 0.028, 0.029); }
    // The hind legs have a hock: thigh, shin going back, then straight down
    for (const n of ['br', 'bl'] as const) { add(`${n}1`, [0, 0.0, 0.012], [0, 0.13, 0.0], 0.094, 0.068); add(`${n}1`, [0, 0.12, 0], [0, 0.225, 0], 0.064, 0.044); add(`${n}2`, [0, 0, 0], [0, 0.125, 0.042], 0.044, 0.028); add(`${n}2`, [0, 0.125, 0.044], [0, 0.235, 0.0], 0.029, 0.026); }
    for (const n of ['fr3', 'fl3', 'br3', 'bl3'] as const) { add(n, [0, -0.004, 0], [0, -0.016, 0.03], 0.031, 0.032); for (const t of [-0.026, -0.009, 0.009, 0.026]) add(n, [t * 0.8, -0.016, 0.034], [t, -0.028, Math.abs(t) > 0.02 ? 0.05 : 0.062], 0.015, 0.013); }
    add('t1', [0, -0.02, 0], [0, 0.1, 0], 0.036, 0.03); add('t2', [0, -0.02, 0], [0, 0.09, 0], 0.031, 0.027); add('t3', [0, -0.02, 0], [0, 0.05, 0], 0.028, 0.02);
    // Ears that stand off to the side and fold over
    for (const [n, s] of [['er', 1], ['el', -1]] as const) { add(n, [-s * 0.012, 0.012, 0.01], [s * 0.022, -0.022, -0.024], 0.022, 0.017); add(n, [-s * 0.008, -0.02, 0.012], [s * 0.022, -0.022, -0.024], 0.024, 0.016); add(n, [s * 0.022, -0.022, -0.024], [s * 0.066, 0.01, 0.0], 0.018, 0.007); add(n, [s * 0.022, -0.03, -0.02], [s * 0.056, -0.018, 0.0], 0.015, 0.009); }
    const WHITE = new THREE.Color('#f1ece2'), BLACK = new THREE.Color('#17151a'), TAN = new THREE.Color('#a5622f');
    const g = await grow(bits, V(-0.24, -0.02, -0.72), [0.48, 1.05, 1.42], quick ? 0.021 : 0.014, ['#ffffff'], rest_, 0.026);
    // His coat: white, a black head with a white blaze and muzzle, tan over the eyes and on the cheeks
    const pos = g.getAttribute('position'), col = g.getAttribute('color'), turn = rest.head.q.clone().invert(), h = V(), k0 = new THREE.Color(), soft = (e: number, v: number) => Math.max(0, Math.min(1, 0.5 + (e - v) / 0.014));
    for (let i = 0; i < pos.count; i++) {
      h.fromBufferAttribute(pos, i).sub(rest.head.at).applyQuaternion(turn); const x = Math.abs(h.x), { y, z } = h, spot = (a: number, b: number, c: number, r: number) => soft(r, Math.hypot(x - a, y - b, z - c));
      const low = Math.max(0, z), blaze = z < 0.02 ? soft(0.009 + Math.max(0, y - 0.088) * 0.9, x) : 0, mask = soft(y, -0.082 + low * low * 22) * soft(0.114 - low * 0.35, y) * soft(0.066, z) * (1 - blaze), ear = x > 0.085 && y > -0.12 && z < 0 ? 1 : 0, lips = y > 0.075 ? soft(0.0035, Math.abs(z - 0.058)) * 0.6 : 0;
      k0.copy(WHITE).lerp(BLACK, Math.max(mask, ear, lips)).lerp(TAN, Math.max(spot(0.032, 0.066, -0.072, 0.011), spot(0.06, 0.1, 0.036, 0.026)) * mask); col.setXYZ(i, k0.r, k0.g, k0.b);
    }
    for (const k of NAMES) { const b = new THREE.Bone(); b.name = k; this.bones.push(b); this.root.add(b); }
    const skel = new THREE.Skeleton(this.bones, this.bones.map(() => new THREE.Matrix4())), hair = drawn(256, 256, (c) => { const im = c.createImageData(256, 256); let s = 5; for (let i = 0; i < 65536; i++) { s = (s * 48271) % 2147483647; im.data.set([s % 256, s % 256, s % 256, 255], i * 4); } c.putImageData(im, 0, 0); }, false); hair.wrapS = hair.wrapT = THREE.RepeatWrapping;
    const layers = quick ? 4 : 6;
    for (let l = 0; l <= layers; l++) {
      const k = l / layers, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, color: new THREE.Color().setScalar(0.8 + k * 0.24) });
      if (l) m.onBeforeCompile = (s) => { s.uniforms.hair = { value: hair }; s.uniforms.k = { value: k }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vH; uniform float k;').replace('#include <begin_vertex>', 'vec3 transformed = position + (normal + vec3(0., -.45, -.75) * k * .5) * .009 * k; vH = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vH; uniform sampler2D hair; uniform float k;').replace('#include <map_fragment>', 'if (texture2D(hair, vH * 2.2).r < .25 + k * .62) discard;'); };
      m.customProgramCacheKey = () => (l ? 'fur' : 'hide');
      const mesh = new THREE.SkinnedMesh(g, m); mesh.frustumCulled = false; mesh.castShadow = l === 0; mesh.receiveShadow = true; mesh.bind(skel, new THREE.Matrix4()); this.root.add(mesh); this.fur.push(mesh);
    }
    // Nose, eyes, tongue and the black collar
    const put = (n: Name, geo: THREE.BufferGeometry, color: string, x: number, y: number, z: number, rough = 0.2) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: rough })); m.position.copy(V(x, y, z).applyQuaternion(rest[n].q).add(rest[n].at)); m.quaternion.copy(rest[n].q); m.castShadow = false; this.bones[NAMES.indexOf(n)].add(m); };
    const ball = (x: number, y: number, z: number) => new THREE.SphereGeometry(1, 14, 10).scale(x, y, z);
    put('head', ball(0.023, 0.018, 0.018), '#141012', 0, 0.217, 0.014, 0.3); 
    // Large dark eyes in black lids: brown at the rim, a black pupil, a wet shine and a light in each
    for (const s of [1, -1]) { put('head', ball(0.021, 0.019, 0.0185), '#0b090b', s * 0.05, 0.086, -0.02, 0.5); put('head', ball(0.0172, 0.0172, 0.0162), '#4a2611', s * 0.0545, 0.09, -0.0205, 0.04); put('head', ball(0.0134, 0.0134, 0.013), '#050304', s * 0.0592, 0.0945, -0.0208, 0.02); put('head', ball(0.0028, 0.0028, 0.0028), '#ffffff', s * 0.0665, 0.1045, -0.0272, 0.1); }
    put('jaw', ball(0.019, 0.055, 0.006), '#c9626b', 0, 0.075, 0.025, 0.4); put('neck', new THREE.TorusGeometry(0.113, 0.01, 8, 32).scale(1, 1.04, 1.7).rotateX(Math.PI / 2), '#16171b', 0, 0.1, 0.012, 0.6);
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
