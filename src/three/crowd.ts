/** People further back in a crowd: simple figures in the right colours, all drawn in one go. */
import * as THREE from 'three';
import { HAIR_COLOR, isPig, PANTS, PIG_SKIN, shirtOf, SKIN } from '../../shared/look.js';
import type { Actor } from '../render.js';
import { coloured } from './cars.js';
import { Shape } from './shape.js';

const MAX = 400;
export class Crowd {
  readonly root = new THREE.Group();
  private parts: THREE.InstancedMesh[]; private pigs: THREE.InstancedMesh;
  constructor() {
    const make = (draw: (s: Shape) => void) => { const s = new Shape(); draw(s); const o = new THREE.InstancedMesh(s.geometry(), new THREE.MeshStandardMaterial({ roughness: 0.9 }), MAX); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.root.add(o); return coloured(o); };
    this.parts = [
      make((s) => { s.lathe(0, 0.88, 0, [[0.15, 0], [0.165, 0.12], [0.2, 0.42], [0.17, 0.54], [0.06, 0.6]], 8); for (const k of [-1, 1]) s.pipe([k * 0.2, 1.4, 0], [k * 0.26, 1.08, 0.02], 0.055, 0.045, 5); }),
      make((s) => { for (const k of [-1, 1]) s.pipe([k * 0.09, 0.02, 0], [k * 0.085, 0.92, 0], 0.06, 0.09, 6); }),
      make((s) => { s.lathe(0, 1.46, 0.01, [[0.05, 0], [0.055, 0.08], [0.09, 0.13], [0.095, 0.2], [0.07, 0.28], [0, 0.31]], 8); for (const k of [-1, 1]) s.pipe([k * 0.26, 1.08, 0.02], [k * 0.27, 0.8, 0.06], 0.042, 0.035, 5); }),
      make((s) => s.lathe(0, 1.63, -0.015, [[0.1, 0], [0.108, 0.07], [0.08, 0.14], [0, 0.165]], 8)),
    ];
    this.pigs = make((s) => { s.pipe([0, 0.52, -0.42], [0, 0.52, 0.34], 0.24, 0.24, 9, true); s.pipe([0, 0.58, 0.34], [0, 0.6, 0.64], 0.18, 0.12, 8, true); s.pipe([0, 0.56, 0.64], [0, 0.54, 0.9], 0.085, 0.07, 7, true); for (const k of [-1, 1]) { for (const z of [-0.32, 0.24]) s.pipe([k * 0.13, 0, z], [k * 0.13, 0.4, z], 0.045, 0.09, 6); s.pipe([k * 0.09, 0.68, 0.5], [k * 0.14, 0.83, 0.55], 0.06, 0.01, 4); } });
  }
  draw(list: Actor[], lift: (a: Actor) => number) {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), C = new THREE.Color();
    let n = 0, pigs = 0;
    for (const a of list) {
      if (isPig(a.outfit.look)) { if (pigs < MAX) { this.pigs.setMatrixAt(pigs, M.compose(P.set(a.x, a.seat ? 0.2 + lift(a) : 0, a.y), Q.setFromAxisAngle(up, a.angle ?? (a.heading * Math.PI) / 4), one)); this.pigs.setColorAt(pigs++, C.set(PIG_SKIN)); } continue; }
      if (n >= MAX) continue;
      const i = n++, [skin, , hair, , pants] = a.outfit.look, step = a.anim === 'walk' || a.anim === 'run' ? Math.abs(Math.sin((a.phase ?? 0) * Math.PI * 2)) * 0.03 : 0;
      M.compose(P.set(a.x, (a.ride ? -0.1 : a.seat ? -0.36 + lift(a) : a.asleep ? -0.62 : 0) + step, a.y), Q.setFromAxisAngle(up, a.angle ?? (a.heading * Math.PI) / 4), one);
      [a.outfit.apron ? '#1b1c20' : shirtOf(a.outfit.look), PANTS[pants], SKIN[skin], a.outfit.look[1] === 3 ? SKIN[skin] : HAIR_COLOR[hair]].forEach((c, k) => { this.parts[k].setMatrixAt(i, M); this.parts[k].setColorAt(i, C.set(c)); });
    }
    for (const o of [...this.parts, this.pigs]) { const k = (o.count = o === this.pigs ? pigs : n); if (k) { o.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true; } }
  }
}
