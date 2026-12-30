/** Smoke from under the bonnet of a car that took too much: thin and grey at first, thick and black from a wreck. */
import * as THREE from 'three';
import { BLACK, SMOKES } from '../../shared/wreck.js';
import { LAND, LANDED } from './land.js';

const N = 420, FAR = 130, LIFE = 3.4; // puffs, metres, seconds
interface Puff { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; big: number; dark: number; life: number }
export class Smoke {
  readonly cloud: THREE.Points; private puffs: Puff[] = []; private owed = new Map<number, number>();
  private at = new Float32Array(N * 3); private look = new Float32Array(N * 3);
  constructor() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.at, 3)); g.setAttribute('look', new THREE.BufferAttribute(this.look, 3)); g.setDrawRange(0, 0);
    this.cloud = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { land: LAND, light: { value: 1 } },
      vertexShader: LANDED + 'attribute vec3 look; varying vec2 k; varying float turn; void main(){ k = look.yz; turn = position.x * 3. + position.z * 5.; vec4 v = modelMatrix * vec4(position, 1.); v.y += landHeight(position.xz); v = viewMatrix * v; k.x *= smoothstep(.6, 3.5, -v.z); gl_PointSize = min(420., look.x * 900. / max(.4, -v.z)); gl_Position = projectionMatrix * v; }',
      fragmentShader: 'uniform float light; varying vec2 k; varying float turn; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float c = cos(turn), s = sin(turn); p = mat2(c, s, -s, c) * p; float r = length(p) + .13 * sin(p.x * 6. + turn) * sin(p.y * 7.) + .06 * sin(p.x * 13. - turn) * sin(p.y * 11.); float a = k.x * (1. - smoothstep(.4, .92, r)); if (a < .01) discard; vec2 q = gl_PointCoord; float lit = .72 + .75 * (1. - smoothstep(0., .85, length(q - vec2(.38, .22)))) + .1 * sin(p.x * 7. + turn) * sin(p.y * 6.); gl_FragColor = vec4(mix(vec3(.62), vec3(.1), k.y) * lit * light, a); }' }));
    this.cloud.frustumCulled = false; this.cloud.renderOrder = 3;
  }
  /** A puff from a tyre that slides. */
  tyre(x: number, z: number, bad: number) { if (this.puffs.length < N) this.puffs.push({ x: x + Math.random() * 0.3 - 0.15, y: 0.12, z: z + Math.random() * 0.3 - 0.15, vx: Math.random() * 0.8 - 0.4, vy: 0.35 + Math.random() * 0.4, vz: Math.random() * 0.8 - 0.4, age: 0, big: 1.5 + bad * 1.6, dark: -0.3, life: 0.9 + Math.random() * 0.9 }); }
  update(cars: { id: number; x: number; y: number; a: number; lights: boolean; broken?: number }[], dt: number, night: number, x: number, z: number) {
    for (const c of cars) {
      const b = c.broken ?? 0; if (b < SMOKES || Math.hypot(c.x - x, c.y - z) > FAR) { this.owed.delete(c.id); continue; }
      const bad = Math.min(1, (b - SMOKES) / (1 - SMOKES)), dark = Math.max(0, Math.min(1, (b - BLACK + 0.12) / 0.25)); let o = (this.owed.get(c.id) ?? 0) + dt * (c.lights ? 7 + 17 * bad : 4 + 10 * bad); const s = Math.sin(c.a), k = Math.cos(c.a);
      for (; o > 1; o--) if (this.puffs.length < N) { const f = 1.25 + Math.random() * 0.5, w = (Math.random() - 0.5) * 0.9; this.puffs.push({ x: c.x + s * f + k * w, y: 0.85, z: c.y - k * f + s * w, vx: 0.25 + Math.random() * 0.3, vy: 0.9 + Math.random() * 0.6 + bad * 0.5, vz: Math.random() * 0.3 - 0.15, age: 0, big: (0.7 + 1.1 * bad) * (0.7 + Math.random() * 0.6), dark, life: LIFE * (0.55 + 0.45 * bad) }); }
      this.owed.set(c.id, o);
    }
    if (!this.puffs.length) { this.cloud.visible = false; return; } this.cloud.visible = true;
    this.puffs = this.puffs.filter((p) => (p.age += dt) < p.life);
    this.puffs.forEach((p, i) => { const t = p.age / p.life; p.vy *= Math.exp(-dt * 0.35); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; this.at.set([p.x, p.y, p.z], i * 3); this.look.set([(p.dark < 0 ? 0.6 : 0.28) + p.big * 0.8 * Math.sqrt(t), (0.42 + 0.3 * p.dark) * Math.min(1, t * (p.dark < 0 ? 3 : 8)) * (1 - t) ** 1.2, p.dark], i * 3); });
    const g = this.cloud.geometry; g.attributes.position.needsUpdate = g.attributes.look.needsUpdate = true; g.setDrawRange(0, this.puffs.length); (this.cloud.material as THREE.ShaderMaterial).uniforms.light.value = 1 - 0.65 * night;
  }
}
