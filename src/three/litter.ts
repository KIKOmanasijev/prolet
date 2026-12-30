/** What lies around in the park for whoever cleans it: crumpled paper, cans, bottles and banana skins. */
import * as THREE from 'three';
import type { Litter } from '../../shared/jobs.js';

const skin = (color: string, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...more });
/** A little bigger than in real life, so that one finds them in the grass. */
const BIG = 2.3;

export class Litter3D {
  readonly root = new THREE.Group();
  private shown?: Litter[];
  private kinds: THREE.Group[];
  constructor() {
    const group = (...m: THREE.Mesh[]) => { const g = new THREE.Group(); for (const o of m) { o.castShadow = true; o.receiveShadow = true; g.add(o); } g.scale.setScalar(BIG); return g; };
    // Paper: a ball with dents; the same corner always moves the same way, so that it has no holes
    const ball = new THREE.IcosahedronGeometry(0.1, 1), p = ball.attributes.position;
    for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 0.82 + 0.3 * Math.abs(Math.sin(x * 91 + y * 57 + z * 73)); p.setXYZ(i, x * k, y * k * 0.85, z * k); }
    ball.computeVertexNormals(); const paper = new THREE.Mesh(ball, skin('#f1ede2', { flatShading: true })); paper.position.y = 0.075;
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.15, 14), [skin('#c8322b', { roughness: 0.35, metalness: 0.4 }), skin('#cfd3d8', { roughness: 0.3, metalness: 0.8 }), skin('#cfd3d8', { roughness: 0.3, metalness: 0.8 })]); can.rotation.z = Math.PI / 2; can.position.y = 0.045;
    const glass = skin('#2f7a43', { roughness: 0.15, transparent: true, opacity: 0.85 }), bottle = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.045, 0], [0.047, 0.17], [0.036, 0.21], [0.016, 0.25], [0.016, 0.31], [0, 0.31]].map(([x, y]) => new THREE.Vector2(x, y)), 14), glass); bottle.rotation.z = Math.PI / 2; bottle.position.set(0.15, 0.047, 0);
    const peel = [0, 1, 2, 3].map((i) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.07, 0), new THREE.Vector3(0.09, 0.09, 0), new THREE.Vector3(0.15, 0.012, 0)), 6, 0.02, 5), skin('#edc22e')); m.rotation.y = (i * Math.PI) / 2 + (i % 2) * 0.3; m.scale.z = 1.4; return m; });
    this.kinds = [group(paper), group(can), group(bottle), group(...peel, new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.016, 0.05, 6).translate(0, 0.09, 0), skin('#8a6a1c')))];
  }
  update(list?: Litter[]) {
    if (list === this.shown) return; this.shown = list; this.root.clear();
    for (const q of list ?? []) { const g = this.kinds[q.what].clone(); g.position.set(q.x, 0, q.y); g.rotation.y = q.x * 7 + q.y; this.root.add(g); }
  }
}
