/** Round white puffs out of the exhaust of every car whose engine runs, more of them with the foot on the gas. */
import * as THREE from 'three';
import { COUPE, lookOf } from '../../shared/cars.js';
import { LANDED, LAND } from './land.js';
import { SPECS } from './models.js';

const N = 240, FAR = 60, LIFE = 1.3; // puffs, metres, seconds
interface Puff { x: number; y: number; z: number; vx: number; vz: number; age: number; big: number }
export class Exhaust {
  readonly cloud: THREE.Points;
  private puffs: Puff[] = []; private cars = new Map<number, { x: number; z: number; v: number; owed: number }>(); private at = new Float32Array(N * 3); private look = new Float32Array(N * 2);
  constructor() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.at, 3)); g.setAttribute('look', new THREE.BufferAttribute(this.look, 2));
    // Thin vapour without an edge, light from above
    this.cloud = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { land: LAND, light: { value: 1 } }, vertexShader: LANDED + 'attribute vec2 look; varying float a; void main(){ a = look.y; vec4 v = modelMatrix * vec4(position, 1.); v.y += landHeight(position.xz); v = viewMatrix * v; a *= smoothstep(.65,3.,-v.z); gl_PointSize = look.x * 1150. / max(.3, -v.z); gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform float light; varying float a; void main(){ vec2 p = gl_PointCoord - .5; float d = length(p) * 2.; gl_FragColor = vec4(vec3(mix(.95, .7, smoothstep(-.1, .3, p.y - p.x * .3))) * light, a * .12 * pow(max(0., 1. - d * d), 1.6)); }' }));
    this.cloud.frustumCulled = false;
  }
  /** Seen from x, z. A car with somebody at the wheel has its lights on. */
  update(cars: { id: number; x: number; y: number; a: number; color: number; lights: boolean }[], dt: number, night: number, x: number, z: number) {
    for (const c of cars) {
      if (!c.lights || Math.hypot(c.x - x, c.y - z) > FAR) { this.cars.delete(c.id); continue; }
      let r = this.cars.get(c.id); if (!r) this.cars.set(c.id, (r = { x: c.x, z: c.y, v: 0, owed: 0 }));
      const v = dt > 0 ? Math.min(45, Math.hypot(c.x - r.x, c.y - r.z) / dt) : 0, gas = v > r.v + 0.01 && v > 0.5; r.v += (v - r.v) * Math.min(1, dt * 5); r.x = c.x; r.z = c.y;
      const model = lookOf(c.color)?.model, back = c.color === COUPE || !model ? 2.25 : SPECS[model].len / 2, s = Math.sin(c.a), k = Math.cos(c.a);
      for (r.owed += dt * (gas ? 16 : 5); r.owed > 1; r.owed--) if (this.puffs.length < N) this.puffs.push({ x: c.x - s * back - k * 0.5, y: 0.25, z: c.y + k * back - s * 0.5, vx: -s * 0.9 + Math.random() * 0.4 - 0.2, vz: k * 0.9 + Math.random() * 0.4 - 0.2, age: 0, big: (gas ? 0.5 : 0.32) * (0.8 + Math.random() * 0.4) });
    }
    this.puffs = this.puffs.filter((p) => (p.age += dt) < LIFE); this.look.fill(0);
    this.puffs.forEach((p, i) => { const t = p.age / LIFE, slow = Math.exp(-dt * 1.5); p.vx *= slow; p.vz *= slow; p.x += p.vx * dt; p.z += p.vz * dt; p.y += 0.55 * dt; this.at.set([p.x, p.y, p.z], i * 3); this.look.set([0.1 + (p.big - 0.1) * Math.sqrt(t), 0.75 * (1 - t * t)], i * 2); });
    const g = this.cloud.geometry; g.attributes.position.needsUpdate = g.attributes.look.needsUpdate = true; g.setDrawRange(0, this.puffs.length);
    (this.cloud.material as THREE.ShaderMaterial).uniforms.light.value = 1 - 0.7 * night;
  }
}
