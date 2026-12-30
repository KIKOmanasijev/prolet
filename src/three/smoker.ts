/** A cigarette between two fingers, and the smoke that rises from it and comes out again after a drag. */
import * as THREE from 'three';
import { LANDED, LAND } from './land.js';
import { drag, DRAG } from './pose.js';
import type { Person } from './people.js';
import { Shape } from './shape.js';

const N = 60, UP = new THREE.Vector3(0, 1, 0), FAR = 40;
interface Puff { p: THREE.Vector3; v: THREE.Vector3; age: number; life: number; from: number; to: number; a: number }
export class Smoker {
  readonly root = new THREE.Group();
  private stick: THREE.Mesh; private puffs: Puff[] = []; private cloud: THREE.Points; private owed = 0; private at = new Float32Array(N * 3); private look = new Float32Array(N * 2);
  constructor() {
    const s = new Shape(); s.tint('#c98a45').pipe([0, 0, 0], [0, 0, 0.024], 0.004, 0.004, 8, true); s.tint('#f3f1ea').pipe([0, 0, 0.024], [0, 0, 0.074], 0.004, 0.004, 8, true); s.tint('#8f8c88').pipe([0, 0, 0.074], [0, 0, 0.081], 0.0041, 0.0036, 8, true);
    this.stick = s.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), false); this.stick.frustumCulled = false;
    const glow = new Shape().tint('#ff6a1c'); glow.pipe([0, 0, 0.0805], [0, 0, 0.084], 0.0038, 0.002, 8, true); const ember = new THREE.Mesh(glow.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })); ember.frustumCulled = false; this.stick.add(ember);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.at, 3)); g.setAttribute('look', new THREE.BufferAttribute(this.look, 2));
    this.cloud = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { land: LAND }, vertexShader: LANDED + 'attribute vec2 look; varying float a; void main(){ a = look.y; vec4 v = modelMatrix * vec4(position, 1.); v.y += landHeight(position.xz); v = viewMatrix * v; gl_PointSize = look.x * 900. / max(.3, -v.z); gl_Position = projectionMatrix * v; }', fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.84), a * smoothstep(1., 0., d)); }' }));
    this.cloud.frustumCulled = false; this.root.add(this.stick, this.cloud); this.root.visible = false;
  }
  update(p: Person | undefined, clock: number, dt: number, eye: THREE.Vector3) {
    this.root.visible = !!p?.root.visible && Math.hypot(p.root.position.x - eye.x, p.root.position.z - eye.z) < FAR; if (!p || !this.root.visible) return;
    dt = Math.min(dt, 0.1);
    const turn = p.root.rotation.y, out = (v: THREE.Vector3) => v.applyAxisAngle(UP, turn).add(p.root.position), k = drag(clock), c = clock % DRAG;
    const lips = out(new THREE.Vector3(0, 0.045, 0.118).applyQuaternion(p.rig.facing).add(p.rig.head)), ahead = new THREE.Vector3(-0.12, -0.08, 1).applyQuaternion(p.rig.facing).applyAxisAngle(UP, turn).normalize();
    // Between the fingers; at the end of the way up the filter meets the lips
    const fist = out(p.rig.hands[0].clone().add(new THREE.Vector3(0.012, 0.012, 0.015))), aim = new THREE.Vector3(0.35, 0.25, 1).applyAxisAngle(UP, turn).normalize(), near = Math.max(0, (k - 0.8) / 0.2);
    this.stick.position.copy(fist).lerp(lips, near); const dir = aim.lerp(ahead, near).normalize(); this.stick.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    const tip = this.stick.position.clone().addScaledVector(dir, 0.084), add = (at: THREE.Vector3, v: THREE.Vector3, life: number, from: number, to: number, a: number) => { if (this.puffs.length < N) this.puffs.push({ p: at.clone(), v, age: 0, life, from, to, a }); }, any = (r: number) => (Math.random() - 0.5) * r;
    for (this.owed += dt; this.owed > 0.09; this.owed -= 0.09) {
      if (Math.random() < 0.75) add(tip, new THREE.Vector3(any(0.04), 0.24 + any(0.05), any(0.04)), 2.4, 0.012, 0.09, 0.2);
      if (c > 4.7 && c < 6) for (let i = 0; i < 2; i++) add(lips, ahead.clone().multiplyScalar(0.55 + any(0.2)).add(new THREE.Vector3(any(0.12), 0.05 + any(0.1), any(0.12))), 1.9, 0.03, 0.3, 0.24);
    }
    this.puffs = this.puffs.filter((q) => (q.age += dt) < q.life); this.look.fill(0);
    this.puffs.forEach((q, i) => { const t = q.age / q.life; q.v.multiplyScalar(1 - dt * 0.9); q.v.y += dt * 0.12; q.p.addScaledVector(q.v, dt); q.p.x += Math.sin(q.age * 5 + i) * 0.03 * dt; q.p.toArray(this.at, i * 3); this.look[i * 2] = q.from + (q.to - q.from) * t; this.look[i * 2 + 1] = q.a * (1 - t) * Math.min(1, t * 8); });
    const g = this.cloud.geometry; g.attributes.position.needsUpdate = g.attributes.look.needsUpdate = true;
  }
}
