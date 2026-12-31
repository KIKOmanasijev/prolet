/** What the two wear at their wedding, on the head as it is before anything moves: a veil with flowers, a bow tie. */
import * as THREE from 'three';
import { Shape } from './shape.js';

const lace = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, transparent: true, opacity: 0.86, side: THREE.DoubleSide, depthWrite: false }), cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide });
let made: THREE.Object3D | undefined, tied: THREE.Object3D | undefined;
/** Its zero is where the neck meets the skull; the face looks along z. */
export function veil(): THREE.Object3D {
  if (made) return made.clone(); const g = new THREE.Group(), N = 16, R = 22, pos: number[] = [], idx: number[] = [];
  // From the crown over the back of the head, then straight down and a little wider, in soft folds
  for (let k = 0; k <= N; k++) for (let i = 0; i <= R; i++) {
    const t = k / N, a = ((i / R) * 2 - 1) * 1.75, fold = 0.012 * Math.sin(i * 1.7) * Math.min(1, t * 2.5), down = Math.max(0, t - 0.3) / 0.7, over = Math.min(1, t / 0.3), r = 0.128 * Math.sin((over * Math.PI) / 2) + Math.min(1, down * 2.2) * 0.07 + down * 0.03 + fold;
    pos.push(Math.sin(a) * r * 0.92, 0.232 - 0.115 * (1 - Math.cos((over * Math.PI) / 2)) - down * 0.52, 0.012 - Math.cos(a) * r - Math.min(1, down * 2) * 0.035); if (k < N && i < R) { const b = k * (R + 1) + i; idx.push(b, b + 1, b + R + 1, b + 1, b + R + 2, b + R + 1); }
  }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setIndex(idx); s.computeVertexNormals(); const m = new THREE.Mesh(s, lace); m.renderOrder = 3; g.add(m);
  const f = new Shape(); for (let i = 0; i < 9; i++) { const a = ((i / 8) * 2 - 1) * 1.35, x = Math.sin(a) * 0.1, z = 0.02 + Math.cos(a) * 0.075, y = 0.212 - 0.02 * Math.abs(a); for (let p = 0; p < 5; p++) { const q = (p / 5) * Math.PI * 2; f.tint(['#ffffff', '#ffc1d6', '#fff1b8'][i % 3]).lathe(x + Math.cos(q) * 0.011, y - 0.005, z + Math.sin(q) * 0.011, [[0, 0], [0.01, 0.004], [0.008, 0.012], [0, 0.014]], 6); } f.tint('#ffd45c').lathe(x, y + 0.004, z, [[0, 0], [0.007, 0.004], [0, 0.01]], 6); }
  g.add(f.mesh(cloth)); return (made = g).clone();
}
export function bow(): THREE.Object3D {
  if (tied) return tied.clone(); const s = new Shape().tint('#1a1824'), y = -0.075, z = 0.093; for (const q of [-1, 1]) { const x = (v: number) => q * v; s.quad([x(0.008), y - 0.01, z + 0.006], [x(0.055), y - 0.03, z - 0.002], [x(0.055), y + 0.028, z - 0.002], [x(0.008), y + 0.01, z + 0.006]); s.quad([x(0.008), y - 0.01, z - 0.004], [x(0.055), y - 0.03, z - 0.012], [x(0.055), y + 0.028, z - 0.012], [x(0.008), y + 0.01, z - 0.004]); } s.tint('#b3202c').box(-0.011, y - 0.012, z - 0.006, 0.011, y + 0.012, z + 0.011);
  return (tied = s.mesh(cloth)).clone();
}
