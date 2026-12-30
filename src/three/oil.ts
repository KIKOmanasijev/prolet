/** Every Alfa Romeo leaves a puddle of oil in front of itself. It grows while the car stands, and stays on the road for a while when it drives off. */
import * as THREE from 'three';
import { lookOf } from '../../shared/cars.js';
import { drawn } from './assets.js';

interface Puddle { car: number; x: number; z: number; a: number; size: number; /** when the car left it, in seconds */ left?: number }
const MOST = 48, STAYS = 90, NOSE = 2.95;

export class Oil {
  readonly mesh: THREE.InstancedMesh;
  private all: Puddle[] = []; private time = 0;
  constructor() {
    const tex = drawn(256, 256, (c) => {
      // A big blob with a few drops around it; at the rim a thin film shines in all colours
      const blob = (x: number, y: number, r: number, seed: number) => { c.beginPath(); for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2, q = r * (1 + 0.13 * Math.sin(t * 3 + seed) + 0.08 * Math.sin(t * 5 + seed * 2) + 0.04 * Math.sin(t * 9 + seed)); c.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q * 0.86); } c.closePath(); };
      const film = c.createLinearGradient(20, 20, 236, 236); ['#4a3a78', '#2f6f8f', '#3f7d4a', '#a8842f', '#8f3a4c', '#4a3a78'].forEach((q, i) => film.addColorStop(i / 5, q));
      for (const [x, y, r, s] of [[128, 126, 88, 1], [226, 70, 13, 2], [36, 206, 15, 4], [214, 204, 10, 3], [44, 48, 8, 5]]) { blob(x, y, r, s); c.fillStyle = film; c.globalAlpha = 0.75; c.fill(); blob(x, y, r * 0.88, s); c.fillStyle = '#07070a'; c.globalAlpha = 0.96; c.fill(); }
      c.globalAlpha = 0.35; c.strokeStyle = film; c.lineWidth = 5; blob(116, 116, 48, 7); c.stroke(); c.globalAlpha = 1;
    });
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7, 1.5).rotateX(-Math.PI / 2).translate(0, 0.02, 0), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.08, metalness: 0.35, polygonOffset: true, polygonOffsetFactor: -4 }), MOST);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  update(cars: { id: number; x: number; y: number; a: number; color: number }[], dt: number) {
    this.time += dt;
    for (const c of cars) {
      if (lookOf(c.color)?.model !== 'giulia') continue;
      const x = c.x + Math.sin(c.a) * NOSE, z = c.y - Math.cos(c.a) * NOSE, mine = this.all.find((p) => p.car === c.id && p.left === undefined);
      if (mine && Math.hypot(mine.x - x, mine.z - z) < 0.25) { mine.size = Math.min(1, mine.size + dt * 0.12); continue; }
      if (mine) { if (mine.size < 0.3) this.all.splice(this.all.indexOf(mine), 1); else mine.left = this.time; }
      if (this.all.length >= MOST) this.all.splice(Math.max(0, this.all.findIndex((p) => p.left !== undefined)), 1);
      // Whoever stood there before we came has dripped for long
      this.all.push({ car: c.id, x, z, a: c.a, size: this.time < 1 ? 1 : 0.02 });
    }
    this.all = this.all.filter((p) => p.left === undefined || this.time - p.left < STAYS);
    const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    this.all.forEach((p, i) => { const k = Math.sqrt(p.size) * (p.left === undefined ? 1 : Math.min(1, (STAYS - this.time + p.left) / 10)); this.mesh.setMatrixAt(i, M.compose(P.set(p.x, 0, p.z), Q.setFromAxisAngle(up, p.car * 1.7), S.set(k, 1, k))); });
    this.mesh.count = this.all.length; this.mesh.instanceMatrix.needsUpdate = true;
  }
}
