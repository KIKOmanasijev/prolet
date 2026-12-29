/** The same thing at very many spots: only what the camera sees is drawn, in one go, and simpler far away. */
import * as THREE from 'three';

/** One mesh of the thing. */
export interface Part { geo: THREE.BufferGeometry; mat: THREE.Material; /** how its shadow is cut out */ depth?: THREE.Material; cast?: boolean }
export interface Spots { /** 16 numbers each */ m: Float32Array; /** 3 each */ color?: Float32Array; n: number }

const all: Scatter[] = [];
const box = new THREE.Frustum(), M = new THREE.Matrix4(), ball = new THREE.Sphere();
export class Scatter {
  readonly group = new THREE.Group();
  private near: THREE.InstancedMesh[]; private far: THREE.InstancedMesh[]; private mid: Float32Array; private r: number;
  /** full: metres up to which it is drawn completely; end: where it stops being drawn. */
  constructor(parts: Part[], simple: Part[], private at: Spots, private full: number, private end = 1e9) {
    let r = 0; const c = new THREE.Vector3();
    for (const p of parts) { p.geo.computeBoundingSphere(); const s = p.geo.boundingSphere!; c.y = Math.max(c.y, s.center.y); r = Math.max(r, s.radius + 0.4); }
    let big = 1; for (let i = 0; i < at.n * 16; i += 16) big = Math.max(big, Math.hypot(at.m[i], at.m[i + 1], at.m[i + 2]), at.m[i + 5]);
    this.r = r * big; this.mid = new Float32Array(at.n * 3); const v = new THREE.Vector3();
    for (let i = 0; i < at.n; i++) { v.copy(c).applyMatrix4(M.fromArray(at.m, i * 16)); this.mid.set([v.x, v.y, v.z], i * 3); }
    const make = (list: Part[], shade: boolean) => list.map((p) => {
      const m = new THREE.InstancedMesh(p.geo, p.mat, Math.max(1, at.n)); m.count = 0; m.frustumCulled = false; m.castShadow = shade && p.cast !== false; m.receiveShadow = true; m.matrixAutoUpdate = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (at.color) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, at.n) * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); }
      if (p.depth) m.customDepthMaterial = p.depth; this.group.add(m); return m;
    });
    this.near = make(parts, true); this.far = make(simple, false);
    all.push(this);
  }
  /** x, z: the middle of the shadow map, which reaches `shade` metres. */
  collect(eye: THREE.Vector3, x: number, z: number, shade: number) {
    const { mid, at, near, far } = this, full = this.full * this.full, end = this.end * this.end, s2 = (shade + this.r) ** 2; let a = 0, b = 0;
    for (let i = 0; i < at.n; i++) {
      const X = mid[i * 3], Y = mid[i * 3 + 1], Z = mid[i * 3 + 2], d = (X - eye.x) ** 2 + (Z - eye.z) ** 2, casts = shade > 0 && (X - x) ** 2 + (Z - z) ** 2 < s2;
      if (!casts) { if (d > end) continue; ball.center.set(X, Y, Z); ball.radius = this.r; if (!box.intersectsSphere(ball)) continue; }
      const close = casts || d < full || !far.length, k = close ? a++ : b++;
      for (const m of close ? near : far) {
        const to = m.instanceMatrix.array as Float32Array; for (let q = 0; q < 16; q++) to[k * 16 + q] = at.m[i * 16 + q];
        if (at.color && m.instanceColor) { const c = m.instanceColor.array as Float32Array; c[k * 3] = at.color[i * 3]; c[k * 3 + 1] = at.color[i * 3 + 1]; c[k * 3 + 2] = at.color[i * 3 + 2]; }
      }
    }
    fill(near, a); fill(far, b);
  }
}
function fill(list: THREE.InstancedMesh[], n: number) {
  for (const m of list) {
    m.count = n; m.visible = n > 0; if (!n) continue;
    m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) { m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n * 3); m.instanceColor.needsUpdate = true; }
  }
}
const last = new Float32Array(18); let count = 0;
/** Before every frame; does nothing while the camera stands still. */
export function collect(camera: THREE.PerspectiveCamera, x: number, z: number, shade: number) {
  M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  let same = count === all.length && Math.abs(last[16] - x) < 0.01 && Math.abs(last[17] - z) < 0.01;
  for (let i = 0; i < 16 && same; i++) if (Math.abs(last[i] - M.elements[i]) > 2e-4 * (1 + Math.abs(last[i]))) same = false;
  if (same) return;
  last.set(M.elements); last[16] = x; last[17] = z; count = all.length;
  box.setFromProjectionMatrix(M);
  for (const s of all) s.collect(camera.position, x, z, shade);
}
/** All the parts of a model, moved to where they belong inside it. */
export function partsOf(root: THREE.Object3D, cast = true): Part[] {
  const list: Part[] = []; root.updateMatrixWorld(true);
  root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) list.push({ geo: loosened(m.geometry).applyMatrix4(m.matrixWorld), mat: m.material as THREE.Material, cast }); });
  return list;
}
/** Model files keep numbers packed small; moving them needs plain ones. */
function loosened(g: THREE.BufferGeometry) {
  const o = new THREE.BufferGeometry(); if (g.index) o.setIndex(g.index);
  for (const [n, a] of Object.entries(g.attributes)) { const b = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) b[i * a.itemSize + k] = a.getComponent(i, k); o.setAttribute(n, new THREE.BufferAttribute(b, a.itemSize)); }
  return o;
}
/** Spots standing on the ground, turned and sized. */
export function spots(list: { x: number; z: number; turn?: number; size?: number }[]): Spots {
  const m = new Float32Array(list.length * 16), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), t = new THREE.Matrix4();
  list.forEach((a, i) => t.compose(p.set(a.x, 0, a.z), q.setFromAxisAngle(up, a.turn ?? 0), s.setScalar(a.size ?? 1)).toArray(m, i * 16));
  return { m, n: list.length };
}
