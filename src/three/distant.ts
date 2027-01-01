/**
 * The town far away: every square of it is a few flat strips and plain blocks, all with one material. Each one as a thing of its own cost
 * the processor two orders to the graphics card for every picture, hundreds for what is only a skyline. Here all of them are one order.
 */
import * as THREE from 'three';
import type { Shape } from './shape.js';

/** Puts one shape into another. */
export function join(into: Shape, s: Shape) {
  const n = into.pos.length / 3; for (const k of ['pos', 'nor', 'uv', 'col'] as const) for (const v of s[k]) into[k].push(v); for (const i of s.index) into.index.push(i + n); return into;
}
export class Distant {
  readonly mesh: THREE.BatchedMesh; private ids: number[] = [];
  /** One shape for each square; empty ones are allowed. */
  constructor(shapes: Shape[], material: THREE.Material) {
    const sum = (f: (s: Shape) => number) => shapes.reduce((n, s) => n + f(s), 0), m = this.mesh = new THREE.BatchedMesh(Math.max(1, shapes.length), Math.max(3, sum((s) => s.pos.length / 3)), Math.max(3, sum((s) => s.index.length)), material);
    m.sortObjects = false; /* it hides nothing behind itself worth sorting for */ m.frustumCulled = false; /* each square is asked by itself */ m.castShadow = false; m.receiveShadow = true;
    for (const s of shapes) { if (s.empty) { this.ids.push(-1); continue; } const g = s.geometry(); this.ids.push(m.addInstance(m.addGeometry(g))); g.dispose(); }
    m.name = 'distant';
  }
  show(i: number, on: boolean) { const id = this.ids[i]; if (id >= 0 && this.mesh.getVisibleAt(id) !== on) this.mesh.setVisibleAt(id, on); }
}
