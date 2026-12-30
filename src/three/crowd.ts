/** People further back in a crowd: simple figures in the right colours, all drawn in one go. */
import * as THREE from 'three';
import { HAIR_COLOR, isPig, PANTS, PIG_SKIN, SHIRT, SKIN } from '../../shared/look.js';
import type { Actor } from '../render.js';
import { Shape } from './shape.js';

const MAX = 400;
export class Crowd {
  readonly root = new THREE.Group();
  private parts: THREE.InstancedMesh[];
  constructor() {
    const make = (draw: (s: Shape) => void) => { const s = new Shape(); draw(s); const o = new THREE.InstancedMesh(s.geometry(), new THREE.MeshStandardMaterial({ roughness: 0.9 }), MAX); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.root.add(o); return o; };
    this.parts = [
      make((s) => { s.lathe(0, 0.88, 0, [[0.15, 0], [0.165, 0.12], [0.2, 0.42], [0.17, 0.54], [0.06, 0.6]], 8); for (const k of [-1, 1]) s.pipe([k * 0.2, 1.4, 0], [k * 0.26, 1.08, 0.02], 0.055, 0.045, 5); }),
      make((s) => { for (const k of [-1, 1]) s.pipe([k * 0.09, 0.02, 0], [k * 0.085, 0.92, 0], 0.06, 0.09, 6); }),
      make((s) => { s.lathe(0, 1.46, 0.01, [[0.05, 0], [0.055, 0.08], [0.09, 0.13], [0.095, 0.2], [0.07, 0.28], [0, 0.31]], 8); for (const k of [-1, 1]) s.pipe([k * 0.26, 1.08, 0.02], [k * 0.27, 0.8, 0.06], 0.042, 0.035, 5); }),
      make((s) => s.lathe(0, 1.63, -0.015, [[0.1, 0], [0.108, 0.07], [0.08, 0.14], [0, 0.165]], 8)),
    ];
  }
  draw(list: Actor[], lift: (a: Actor) => number) {
    const n = Math.min(MAX, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), C = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const a = list[i], [skin, , hair, shirt, pants] = a.outfit.look, step = a.anim === 'walk' || a.anim === 'run' ? Math.abs(Math.sin((a.phase ?? 0) * Math.PI * 2)) * 0.03 : 0;
      M.compose(P.set(a.x, (a.seat ? -0.36 + lift(a) : 0) + step, a.y), Q.setFromAxisAngle(up, a.angle ?? (a.heading * Math.PI) / 4), one);
      [a.outfit.apron ? '#1b1c20' : SHIRT[shirt], PANTS[pants], ...(isPig(a.outfit.look) ? [PIG_SKIN, PIG_SKIN] : [SKIN[skin], HAIR_COLOR[hair]])].forEach((c, k) => { this.parts[k].setMatrixAt(i, M); this.parts[k].setColorAt(i, C.set(c)); });
    }
    for (const o of this.parts) { o.count = n; if (n) { o.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true; } }
  }
}
