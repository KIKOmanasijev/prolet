/** Black lines on the road and smoke behind tyres that slide. Seen from how a car moves, so everybody sees them behind every car. */
import * as THREE from 'three';
import { SQUEALS } from '../../shared/slide.js';
import { CHASER, isTraffic } from '../../shared/traffic.js';
import { LAND, LANDED } from './land.js';
import type { Smoke } from './smoke.js';

const MOST = 1400, STAYS = 40, WIDE = 0.1, STEP = 0.3, FAR = 90; // pieces, seconds, half a tyre, metres
interface Seen { x: number; z: number; a: number; v: number; /** smoothed: how fast to the side, how hard it brakes */ side: number; brake: number; /** where the back tyres left their last mark */ last: [number, number][] | null; owed: number }
/** Only a car that a player drives can slide. The town's own keep to their way; between two messages they seem to brake hard, and would drive in smoke. names: the players in it. */
export const slides = (c: { id: number; names?: string }) => !isTraffic(c.id) || (c.id !== CHASER && !!c.names);
export class Skids {
  readonly mesh: THREE.Mesh; private at = new Float32Array(MOST * 12); private look = new Float32Array(MOST * 8); private n = 0; private full = 0; private time = 0; private cars = new Map<number, Seen>();
  constructor(private smoke: Smoke) {
    const g = new THREE.BufferGeometry(), ix = new Uint16Array(MOST * 6); for (let i = 0; i < MOST; i++) ix.set([0, 1, 2, 2, 1, 3].map((k) => k + i * 4), i * 6);
    g.setAttribute('position', new THREE.BufferAttribute(this.at, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('look', new THREE.BufferAttribute(this.look, 2).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { land: LAND, time: { value: 0 } },
      vertexShader: LANDED + `attribute vec2 look; uniform float time; varying float k; void main(){ k = look.y * clamp((${STAYS}. - time + look.x) / 12., 0., 1.); vec4 v = modelMatrix * vec4(position, 1.); v.y += landHeight(position.xz) + .012; gl_Position = projectionMatrix * viewMatrix * v; }`,
      fragmentShader: 'varying float k; void main(){ if (k < .01) discard; gl_FragColor = vec4(vec3(.012), k); }' }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 1;
  }
  update(cars: { id: number; x: number; y: number; a: number; names?: string }[], dt: number, x: number, z: number) {
    this.time += dt; if (dt <= 0) return; let wrote = false;
    for (const c of cars) {
      if (!slides(c) || Math.hypot(c.x - x, c.y - z) > FAR) { this.cars.delete(c.id); continue; }
      const o = this.cars.get(c.id); if (!o) { this.cars.set(c.id, { x: c.x, z: c.y, a: c.a, v: 0, side: 0, brake: 0, last: null, owed: 0 }); continue; }
      const dx = c.x - o.x, dz = c.y - o.z, s = Math.sin(c.a), k = Math.cos(c.a), f = 1 - Math.exp(-dt * 12);
      o.x = c.x; o.z = c.y; o.a = c.a; if (Math.hypot(dx, dz) > 4) { o.last = null; continue; }
      const v = o.v + ((dx * s - dz * k) / dt - o.v) * f; o.brake += ((Math.abs(o.v) - Math.abs(v)) / dt - o.brake) * f; o.v = v; o.side += ((dx * k + dz * s) / dt - o.side) * f;
      const bad = Math.min(1, Math.max((Math.abs(o.side) - SQUEALS * 0.7) / 3, Math.abs(v) > 3 ? (o.brake - 10.5) / 5 : 0));
      if (bad <= 0) { o.last = null; continue; }
      const tyres = [-0.72, 0.72].map((w): [number, number] => [c.x - s * 1.28 + k * w, c.y + k * 1.28 + s * w]);
      if (!o.last) o.last = tyres;
      else if (Math.hypot(tyres[0][0] - o.last[0][0], tyres[0][1] - o.last[0][1]) > STEP) { tyres.forEach((t, i) => this.piece(o.last![i], t, 0.2 + 0.45 * bad)); o.last = tyres; wrote = true; }
      if (bad > 0.25) for (o.owed += dt * 34 * bad; o.owed > 1; o.owed--) { const t = tyres[Math.random() < 0.5 ? 0 : 1]; this.smoke.tyre(t[0], t[1], bad); }
    }
    this.mesh.visible = this.full > 0; (this.mesh.material as THREE.ShaderMaterial).uniforms.time.value = this.time;
    if (wrote) { const g = this.mesh.geometry; g.attributes.position.needsUpdate = g.attributes.look.needsUpdate = true; g.setDrawRange(0, this.full * 6); }
  }
  private piece(a: [number, number], b: [number, number], dark: number) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = (-dz / l) * WIDE, nz = (dx / l) * WIDE, i = this.n;
    this.at.set([a[0] - nx, 0, a[1] - nz, a[0] + nx, 0, a[1] + nz, b[0] - nx, 0, b[1] - nz, b[0] + nx, 0, b[1] + nz], i * 12); for (let k = 0; k < 4; k++) this.look.set([this.time, dark], i * 8 + k * 2);
    this.n = (i + 1) % MOST; this.full = Math.min(MOST, Math.max(this.full, i + 1));
  }
}
