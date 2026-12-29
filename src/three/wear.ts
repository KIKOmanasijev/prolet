/** Things the models from Blender do not have: hair borrowed from another body, skirts and dresses. */
import * as THREE from 'three';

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
  skirts.push(sew(bodies.woman, 0.3, 0.05), sew(bodies.woman, 0.38, 0.07));
}

export function borrowed(name: string, body: string, model: THREE.Object3D) {
  const g = hairs.get(`${body}/${name}`);
  if (!g) return null;
  const m = new THREE.Mesh(g); bone(model, 'head').add(m);
  return m;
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
