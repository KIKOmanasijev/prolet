/** Only what changed goes to the graphics card. Parked cars stand where they stood in the picture before. */
import * as THREE from 'three';

const sent = new WeakMap<THREE.BufferAttribute, THREE.TypedArray>();
/** The first n of a list were written again, perhaps with the same numbers. Nothing else may ask for it to be sent. */
export function send(a: THREE.BufferAttribute, n: number) {
  const now = a.array as THREE.TypedArray, k = n * a.itemSize; let was = sent.get(a), i = 0; if (!was) sent.set(a, (was = new (now.constructor as new (n: number) => THREE.TypedArray)(now.length).fill(NaN)));
  while (i < k && was[i] === now[i]) i++; if (i === k) return false;
  was.set(now.subarray(i, k), i); let from = i, to = k; for (const r of a.updateRanges) { from = Math.min(from, r.start); to = Math.max(to, r.start + r.count); } // what is not drawn has not gone yet
  a.clearUpdateRanges(); a.addUpdateRange(from, to - from); a.needsUpdate = true; return true;
}
/** So many of it are there now. None: it costs nothing. */
export function many(o: THREE.InstancedMesh, n: number) { o.count = n; o.visible = n > 0; if (!n) return; send(o.instanceMatrix, n); if (o.instanceColor) send(o.instanceColor, n); }

/** Every piece of clothing comes with a skeleton of its own, all of the same bones: worked out and sent once for each. One will do; where a piece was packed differently, that goes into its own place. */
export function shareBones(root: THREE.Object3D) {
  const have: THREE.Skeleton[] = [], D = new THREE.Matrix4(), E = new THREE.Matrix4(), same = (a: THREE.Matrix4, b: THREE.Matrix4, off: number) => a.elements.every((v, i) => Math.abs(v - b.elements[i]) <= off);
  root.traverse((o) => {
    const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || have.includes(m.skeleton)) return; const s = m.skeleton;
    for (const h of have) {
      if (h.bones.length !== s.bones.length || h.bones.some((b, i) => b !== s.bones[i])) continue;
      D.copy(h.boneInverses[0]).invert().multiply(s.boneInverses[0]); const size = D.getMaxScaleOnAxis();
      if (!s.boneInverses.every((b, i) => same(E.multiplyMatrices(h.boneInverses[i], D), b, 1e-4 * Math.max(1, size)))) continue;
      m.bindMatrix.premultiply(D); m.skeleton = h; return;
    }
    have.push(s);
  });
  return have.length;
}
