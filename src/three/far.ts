/**
 * How far one can see, for devices that have trouble with the whole town: what stands still and is further away than that is left out.
 * Small things go first, houses last. It works through layers, so nothing here gets in the way of whoever shows and hides things by `visible`.
 */
import * as THREE from 'three';
import { heightAt } from '../../shared/heights.js';

interface Thing { o: THREE.Object3D; x: number; y: number; z: number; r: number; k: number; mask: number; off: boolean }
/** Anything wider than this is scenery: hills, the sheet of the ground. */
const WIDE = 260;

export class Far {
  private all: Thing[] = []; private x = NaN; private z = NaN; private range = Infinity;
  /** share: which part of the range these are seen from. */
  add(root: THREE.Object3D, share: number) {
    const c = new THREE.Vector3();
    root.traverse((o) => {
      const m = o as THREE.InstancedMesh; if (!m.isMesh || !m.frustumCulled || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh || !m.geometry.attributes.position) return;
      if (m.isInstancedMesh && !m.boundingSphere) m.computeBoundingSphere(); if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      const b = (m.isInstancedMesh ? m.boundingSphere : m.geometry.boundingSphere)!, r = b.radius * m.matrixWorld.getMaxScaleOnAxis(); if (!(r > 0) || r > WIDE) return;
      c.copy(b.center).applyMatrix4(m.matrixWorld); this.all.push({ o, x: c.x, y: c.y + heightAt(c.x, c.z), z: c.z, r, k: share, mask: o.layers.mask, off: false });
    });
    this.x = NaN;
  }
  /** These are no longer there. */
  drop(root: THREE.Object3D) { const own = new Set<THREE.Object3D>(); root.traverse((o) => own.add(o)); this.all = this.all.filter((t) => !own.has(t.o)); }
  /** Once per picture; does something only after a few steps or when the range is another one. */
  look(eye: THREE.Vector3, range: number) {
    if (range === this.range && (range === Infinity || Math.hypot(eye.x - this.x, eye.z - this.z) < 3)) return;
    this.range = range; this.x = eye.x; this.z = eye.z;
    for (const t of this.all) {
      const far = Math.hypot(t.x - eye.x, t.y - eye.y, t.z - eye.z) - t.r, off = far > range * t.k * (t.off ? 0.94 : 1); // a little nearer to come back, or it flickers at the edge
      if (off !== t.off) { t.off = off; if (off) { t.mask = t.o.layers.mask; t.o.layers.mask = 0; } else t.o.layers.mask = t.mask; }
    }
  }
  /** How many things are left out now. */
  get out() { return this.all.reduce((n, t) => n + Number(t.off), 0); }
}
