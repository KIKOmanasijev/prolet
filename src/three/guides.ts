/** Lines on the road behind a car in reverse: where it goes with the wheel as it is. Red is close, green is far. Only for whoever drives. */
import * as THREE from 'three';
import { heightAt, rise } from '../../shared/heights.js';
import { backwards } from '../../shared/drivecam.js';

const STEPS = 14, LONG = 5.6, HALF = 0.05, BARS = [0.9, 2.4, LONG], COLORS = ['#ff4a3d', '#ffd23d', '#4fe07a'].map((c) => new THREE.Color(c));
const quads = STEPS * 2 + BARS.length;
export class Guides {
  readonly mesh: THREE.Mesh; private at = new Float32Array(quads * 12); private tint = new Float32Array(quads * 12);
  constructor() {
    const g = new THREE.BufferGeometry(), ix: number[] = []; for (let i = 0; i < quads; i++) ix.push(...[0, 1, 2, 2, 1, 3].map((k) => k + i * 4));
    g.setAttribute('position', new THREE.BufferAttribute(this.at, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.tint, 3)); g.setIndex(ix);
    const paint = (i: number, d: number) => { const c = COLORS[BARS.findIndex((b) => d <= b + 0.01)] ?? COLORS[2]; for (let k = 0; k < 4; k++) this.tint.set([c.r, c.g, c.b], (i * 4 + k) * 3); };
    for (let i = 0; i < STEPS; i++) for (const side of [0, 1]) paint(i * 2 + side, ((i + 0.5) / STEPS) * LONG); BARS.forEach((d, i) => paint(STEPS * 2 + i, d));
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 2;
  }
  /** back: how much of the camera is there already, 0 to 1. */
  update(car: { x: number; y: number; a: number; steer: number } | undefined, back: number) {
    const on = !!car && back > 0.3; this.mesh.visible = on; if (!on) return; (this.mesh.material as THREE.MeshBasicMaterial).opacity = 0.85 * Math.min(1, (back - 0.3) / 0.5);
    let n = 0; const put = (x: number, y: number) => { this.at[n++] = x; this.at[n++] = heightAt(x, y) + rise(x, y) + 0.035; this.at[n++] = y; };
    const line = (p: [number, number], q: [number, number]) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = (-(q[1] - p[1]) / l) * HALF, w = ((q[0] - p[0]) / l) * HALF; put(p[0] - u, p[1] - w); put(p[0] + u, p[1] + w); put(q[0] - u, q[1] - w); put(q[0] + u, q[1] + w); };
    const at = (d: number) => backwards(car.x, car.y, car.a, car.steer, d); let last = at(0.15);
    for (let i = 1; i <= STEPS; i++) { const next = at(Math.max(0.15, (i / STEPS) * LONG)); line(last.left, next.left); line(last.right, next.right); last = next; }
    for (const d of BARS) { const p = at(d); line(p.left, p.right); } this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}
