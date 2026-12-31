/** Purple people in 3D. Clothes and skin share their materials with everybody else, so whoever is hit gets copies for as long as it lasts. */
import * as THREE from 'three';
import { PURPLE } from '../bruise.js';

interface Part { mesh: THREE.Mesh; own: THREE.MeshStandardMaterial; copy: THREE.MeshStandardMaterial }
const worn = new WeakMap<THREE.Object3D, Part[]>(), purple = new THREE.Color(PURPLE), glow = purple.clone().multiplyScalar(0.3);

function dress(root: THREE.Object3D) {
  const parts: Part[] = [], copies = new Map<THREE.Material, THREE.MeshStandardMaterial>();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh, own = mesh.material as THREE.MeshStandardMaterial; if (!mesh.isMesh || Array.isArray(own) || !own.isMeshStandardMaterial || /^(eyes|lashes)/.test(mesh.name)) return;
    let copy = copies.get(own);
    if (!copy) { copy = own.clone(); copy.onBeforeCompile = own.onBeforeCompile; copy.customProgramCacheKey = own.customProgramCacheKey; copies.set(own, copy); } // clone() leaves these two behind
    mesh.material = copy; parts.push({ mesh, own, copy });
  });
  return parts;
}
/** k: how purple, 0 to 1. Costs nothing while it is 0. */
export function paintBruise(root: THREE.Object3D, k: number) {
  let parts = worn.get(root);
  if (!k) { if (parts) { for (const p of parts) { if (p.mesh.material === p.copy) p.mesh.material = p.own; p.copy.dispose(); } worn.delete(root); } return; }
  if (!parts) worn.set(root, (parts = dress(root)));
  for (const { own, copy } of parts) { copy.color.copy(own.color).lerp(purple, 0.85 * k); copy.emissive.copy(own.emissive).lerp(glow, k); }
}
