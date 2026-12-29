/** Things the models from Blender do not have: hair borrowed from another body, skirts and dresses, and a pig. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PIG_SKIN } from '../../shared/look.js';

type V3 = THREE.Vector3;
const hairs = new Map<string, THREE.BufferGeometry>(); // `${body}/${hair}`, in the space of that body's head bone
const skirts: THREE.BufferGeometry[] = []; // skirt, dress; in the space of the model
const BONES = ['pelvis', 'spine_01', 'thigh_l', 'thigh_r'];
const bone = (root: THREE.Object3D, n: string) => root.getObjectByName(n) as THREE.Bone;

/** A mesh of the model as it stands in the rest pose, without bones. */
function still(root: THREE.Object3D, mesh: THREE.SkinnedMesh) {
  const at = mesh.geometry.attributes, n = at.position.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), a = new THREE.Vector3(), b = new THREE.Vector3();
  const back = root.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  for (let i = 0; i < n; i++) {
    a.fromBufferAttribute(at.position, i); b.fromBufferAttribute(at.normal, i).add(a);
    mesh.applyBoneTransform(i, a).applyMatrix4(back); mesh.applyBoneTransform(i, b).applyMatrix4(back);
    b.sub(a).normalize(); a.toArray(pos, i * 3); b.toArray(nor, i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (at.uv) g.setAttribute('uv', at.uv);
  g.setIndex(mesh.geometry.index);
  return g;
}
const meshes = (root: THREE.Object3D) => { const l: THREE.SkinnedMesh[] = []; root.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) l.push(o as THREE.SkinnedMesh); }); return l; };

/** Once, when the models are there. */
export function prepare(bodies: Record<string, THREE.Object3D>) {
  for (const b of Object.values(bodies)) b.updateMatrixWorld(true);
  // The same cap sits on every head, so it tells how one head fits onto another
  const skull = (b: THREE.Object3D) => { const g = still(b, b.getObjectByName('cap') as THREE.SkinnedMesh); g.computeBoundingBox(); return g.boundingBox!; };
  const own = new Map(Object.entries(bodies).map(([n, b]) => [n, meshes(b).filter((m) => m.name.startsWith('hair'))]));
  for (const [to, root] of Object.entries(bodies)) for (const [from, list] of own) for (const m of list) {
    if (from === to || hairs.has(`${to}/${m.name}`) || own.get(to)!.some((q) => q.name === m.name)) continue;
    const a = skull(bodies[from]), b = skull(root), size = b.getSize(new THREE.Vector3()).divide(a.getSize(new THREE.Vector3())), ca = a.getCenter(new THREE.Vector3()), cb = b.getCenter(new THREE.Vector3());
    const fit = new THREE.Matrix4().makeTranslation(cb).multiply(new THREE.Matrix4().makeScale(size.x * 1.03, size.y * 1.03, size.z * 1.03)).multiply(new THREE.Matrix4().makeTranslation(ca.negate()));
    const head = root.matrixWorld.clone().invert().multiply(bone(root, 'head').matrixWorld).invert();
    const g = still(bodies[from], m).applyMatrix4(fit), p = g.attributes.position;
    // Long hair lies on the back; other shoulders are broader than the ones it was made for
    if (from === 'woman') for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 0.085 * THREE.MathUtils.smoothstep(b.min.y - 0.1 - p.getY(i), 0, 0.16));
    hairs.set(`${to}/${m.name}`, g.applyMatrix4(head));
  }
  // Her socks came through the trousers: what is above the shoe goes
  for (const m of meshes(bodies.woman)) if (m.name === 'shoes') {
    const y = still(bodies.woman, m).attributes.position, i = m.geometry.index!, keep: number[] = [];
    for (let k = 0; k < i.count; k += 3) { const t = [i.getX(k), i.getX(k + 1), i.getX(k + 2)]; if (Math.max(...t.map((v) => y.getY(v))) < 0.115) keep.push(...t); }
    m.geometry.setIndex(keep);
  }
  for (const [n, root] of Object.entries(bodies)) pigs.set(n, sculpt(root));
  skirts.push(sew(bodies.woman, 0.3, 0.05), sew(bodies.woman, 0.38, 0.07));
}

export function borrowed(name: string, body: string, model: THREE.Object3D) {
  const g = hairs.get(`${body}/${name}`);
  if (!g) return null;
  const m = new THREE.Mesh(g); bone(model, 'head').add(m);
  return m;
}

interface Part { at: string; g: THREE.BufferGeometry; m: THREE.Material }
const pigs = new Map<string, Part[]>();
const matt = (color: string, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, roughness });
const PINK = matt(PIG_SKIN), ROSE = matt('#d97f8c'), BLACK = matt('#1d1418', 0.2), WHITE = matt('#f5f0ea', 0.3);
/** The head of a pig over the head of this body, and a tail; in the space of the bones that carry them. */
function sculpt(root: THREE.Object3D): Part[] {
  const inv = root.matrixWorld.clone().invert(), at = (n: string) => new THREE.Vector3().setFromMatrixPosition(bone(root, n).matrixWorld).applyMatrix4(inv), into = (n: string) => inv.clone().multiply(bone(root, n).matrixWorld).invert();
  const chin = at('head').y - 0.075, box = new THREE.Box3(), v = new THREE.Vector3();
  for (const m of meshes(root)) if (m.name === 'body') { const p = still(root, m).attributes.position; for (let i = 0; i < p.count; i++) if (v.fromBufferAttribute(p, i).y > chin && Math.abs(v.x) < 0.11) box.expandByPoint(v); }
  const c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).multiplyScalar(0.5); r.set(r.x * 1.25, r.y * 1.12, r.z * 1.1);
  // Everything in sizes of the head: x to its left, y up, z forward
  const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(c.x + x * r.x, c.y + y * r.y, c.z + z * r.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(sx, sy, sz)));
  const ball = (q = 1) => new THREE.SphereGeometry(q, 28, 20), both = (f: (s: number) => THREE.BufferGeometry) => [f(-1), f(1)], k = r.x, turn = Math.PI / 2;
  const pink = [put(ball(), 0, 0, 0, r.x, r.y, r.z), put(ball(), 0, -0.3, 0.35, r.x * 0.88, r.y * 0.55, r.z * 0.72), put(new THREE.CylinderGeometry(k * 0.42, k * 0.52, k * 0.55, 28), 0, -0.2, 1.1, 1, 1, 0.8, turn), ...both((s) => put(new THREE.ConeGeometry(k * 0.36, k * 0.85, 20), s * 0.62, 0.98, 0.1, 1, 1, 0.35, 0.35, -s * 0.5))];
  const rose = [put(new THREE.CylinderGeometry(k * 0.42, k * 0.42, k * 0.05, 28), 0, -0.2, 1.1 + (k * 0.29) / r.z, 1, 1, 0.8, turn), ...both((s) => put(new THREE.ConeGeometry(k * 0.24, k * 0.6, 20), s * 0.62, 0.95, 0.19, 1, 1, 0.3, 0.35, -s * 0.5))];
  const black = [...both((s) => put(ball(), s * 0.15, -0.2, 1.1 + (k * 0.31) / r.z, k * 0.06, k * 0.1, k * 0.03)), ...both((s) => put(ball(), s * 0.41, 0.24, 0.93, k * 0.09, k * 0.11, k * 0.06)), put(new THREE.TorusGeometry(k * 0.34, k * 0.025, 8, 24, Math.PI * 0.8), 0, -0.42, 1, 1, 0.7, 1, 0, Math.PI * 1.1)];
  const white = both((s) => put(ball(), s * 0.4, 0.24, 0.84, k * 0.17, k * 0.19, k * 0.1));
  // The tail sits where the trousers are furthest back
  const hip = at('thigh_l').y + 0.06; let back = 0; for (const m of meshes(root.getObjectByName('suit')!)) { const p = still(root, m).attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - hip) < 0.03 && Math.abs(p.getX(i)) < 0.05) back = Math.min(back, p.getZ(i)); }
  const curl = new THREE.CatmullRomCurve3(Array.from({ length: 26 }, (_, i) => { const t = i / 25, a = t * Math.PI * 3.6; return new THREE.Vector3(Math.sin(a) * 0.028 * Math.min(1, t * 4), hip + 0.028 * (1 - Math.cos(a)) * Math.min(1, t * 4), back + 0.01 - t * 0.1); }));
  const join = (at: string, l: THREE.BufferGeometry[], m: THREE.Material): Part => ({ at, g: mergeGeometries(l).applyMatrix4(into(at)), m });
  return [join('head', pink, PINK), join('head', rose, ROSE), join('head', black, BLACK), join('head', white, WHITE), join('pelvis', [new THREE.TubeGeometry(curl, 50, 0.009, 8)], PINK)];
}
export function pigParts(body: string, model: THREE.Object3D) {
  for (const p of pigs.get(body)!) { const m = new THREE.Mesh(p.g, p.m); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; bone(model, p.at).add(m); }
}

/** Measures the clothes around the hips and lays cloth over them: `long` metres below the hips, `flare` wider at the hem. */
function sew(root: THREE.Object3D, long: number, flare: number) {
  const suit = root.getObjectByName('suit')!, points: V3[] = [], inv = root.matrixWorld.clone().invert(), place = (n: string) => new THREE.Vector3().setFromMatrixPosition(bone(root, n).matrixWorld).applyMatrix4(inv);
  for (const m of meshes(suit)) { const p = still(root, m).attributes.position; for (let i = 0; i < p.count; i++) points.push(new THREE.Vector3().fromBufferAttribute(p, i)); }
  const hip = place('thigh_l').y, N = 40, M = 12, up = 0.13, near = points.filter((p) => p.y > hip - long - 0.1 && p.y < hip + up + 0.1 && Math.abs(p.x) < 0.24);
  const mid = near.filter((p) => Math.abs(p.y - hip) < 0.1).reduce((s, p) => s + p.z, 0) / near.filter((p) => Math.abs(p.y - hip) < 0.1).length;
  const pos: number[] = [], index: number[] = [], bones: number[] = [], weights: number[] = [], widest = new Array(N).fill(0);
  for (let j = 0; j <= M; j++) {
    const t = j / M, y = hip + up - t * (up + long), row = near.filter((p) => Math.abs(p.y - y) < 0.03);
    const reach = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a); return row.reduce((m, p) => Math.max(m, p.x * dx + (p.z - mid) * dz), 0); });
    for (let i = 0; i < N; i++) {
      // Below the hips cloth hangs down, it does not follow the legs back in
      const a = (i / N) * Math.PI * 2, want = reach[i] + 0.008; widest[i] = y > hip ? want : Math.max(want, widest[i]);
      const r = widest[i] - (j ? 0 : 0.012) + flare * Math.max(0, t - 0.25) * (1 + 0.16 * Math.cos(a * 10)), x = Math.cos(a) * r;
      pos.push(x, y, mid + Math.sin(a) * r);
      const spine = Math.min(1, Math.max(0, (y - hip - 0.05) / 0.1)), leg = Math.min(1, Math.max(0, (hip + (Math.sin(a) > 0 ? 0.06 : 0.03) - y) / 0.09)), left = Math.min(1, Math.max(0, x / 0.14 + 0.5));
      bones.push(0, 1, 2, 3); weights.push(1 - spine - leg, spine, leg * left, leg * (1 - left));
      if (j < M) { const p = j * N + i, q = j * N + ((i + 1) % N); index.push(p, q, p + N, q, q + N, p + N); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bones, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  g.setIndex(index); g.computeVertexNormals();
  return g;
}

/** Call while the model still stands in its rest pose. */
export function skirt(model: THREE.Object3D, dress: boolean) {
  model.updateMatrixWorld(true);
  const m = new THREE.SkinnedMesh(skirts[dress ? 1 : 0]); model.add(m); m.updateMatrixWorld(true);
  m.bind(new THREE.Skeleton(BONES.map((n) => bone(model, n))), new THREE.Matrix4());
  return m;
}
