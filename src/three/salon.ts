/** What stands at the barber's, at the workshop and before Сетек: only to look at, nobody bumps into it. */
import * as THREE from 'three';
import { CHAIR, SHOPS, WALL } from '../../shared/trade.js';
import { drawn } from './assets.js';
import { Shape, type V3 } from './shape.js';

const SIGNS = ['БЕРБЕРНИЦА', 'СЕРВИС'], COLORS = [['#1d2438', '#ffe07a'], ['#2f4f86', '#ffffff']];
export function stand(into: THREE.Group) {
  const body = new Shape(), names = new Shape(), glass = new Shape();
  /** u along the front, y up, o out of it. */
  const placed = (x: number, y: number, a: number) => { const cos = Math.cos(a), sin = Math.sin(a), at = (u: number, h: number, o: number): V3 => [x + u * cos + o * sin, h, y - u * sin + o * cos]; const box = (q: Shape, u0: number, y0: number, o0: number, u1: number, y1: number, o1: number) => { q.quad(at(u0, y0, o1), at(u1, y0, o1), at(u1, y1, o1), at(u0, y1, o1)); q.quad(at(u1, y0, o0), at(u0, y0, o0), at(u0, y1, o0), at(u1, y1, o0)); q.quad(at(u1, y0, o1), at(u1, y0, o0), at(u1, y1, o0), at(u1, y1, o1)); q.quad(at(u0, y0, o0), at(u0, y0, o1), at(u0, y1, o1), at(u0, y1, o0)); q.quad(at(u0, y1, o1), at(u1, y1, o1), at(u1, y1, o0), at(u0, y1, o0)); }; return { at, box }; };
  const sign = (p: ReturnType<typeof placed>, i: number, w: number, y: number, o: number) => { p.box(body.tint('#15161c'), -w / 2 - 0.05, y - 0.05, o - 0.08, w / 2 + 0.05, y + 0.6, o - 0.01); names.quad(p.at(-w / 2, y, o), p.at(w / 2, y, o), p.at(w / 2, y + 0.55, o), p.at(-w / 2, y + 0.55, o), [0, 1 - (i + 1) / SIGNS.length, 1, 1 - i / SIGNS.length]); };
  { // the barber's: a mirror on the wall, a shelf, the red, white and blue pole, and the chair in front of it
    const a = Math.atan2(WALL.nx, WALL.ny), w = placed(WALL.x, WALL.y, a); sign(w, 0, 2.4, 2.04, 0.2); w.box(body.tint('#8a5a34'), -0.75, 0.95, 0.02, 0.75, 1.95, 0.08); glass.quad(w.at(-0.66, 1.04, 0.09), w.at(0.66, 1.04, 0.09), w.at(0.66, 1.87, 0.09), w.at(-0.66, 1.87, 0.09)); w.box(body.tint('#a8703f'), -0.85, 0.86, 0.02, 0.85, 0.92, 0.36);
    for (const [u, c, h] of [[-0.6, '#3f8fd0', 0.22], [-0.42, '#e6c066', 0.16], [0.4, '#d8453a', 0.2], [0.62, '#efe3c4', 0.14]] as const) { const p = w.at(u, 0.92, 0.2); body.tint(c).lathe(p[0], p[1], p[2], [[0.05, 0], [0.05, h * 0.7], [0.02, h], [0, h]], 8); }
    const pole = w.at(1.75, 1.2, 0.24); for (let i = 0; i < 9; i++) { const y = pole[1] + i * 0.12; body.tint(['#d8362e', '#f6f3ea', '#2b5fc0'][i % 3]).pipe([pole[0], y, pole[2]], [pole[0], y + 0.12, pole[2]], 0.09, 0.09, 12); } body.tint('#c9ced6').lathe(pole[0], pole[1] - 0.1, pole[2], [[0, 0], [0.11, 0.02], [0.11, 0.1]], 12); body.lathe(pole[0], pole[1] + 1.08, pole[2], [[0.11, 0], [0.09, 0.1], [0, 0.15]], 12);
    const c = placed(CHAIR.x, CHAIR.y, a); body.tint('#b9bfc9').lathe(CHAIR.x, 0, CHAIR.y, [[0.3, 0], [0.3, 0.05], [0.07, 0.08], [0.07, 0.42]], 16); c.box(body.tint('#8f2a26'), -0.27, 0.42, -0.27, 0.27, 0.56, 0.27); c.box(body, -0.25, 0.56, -0.3, 0.25, 1.2, -0.2); c.box(body, -0.13, 1.22, -0.3, 0.13, 1.4, -0.21); for (const s of [-1, 1]) c.box(body.tint('#2a2c33'), s * 0.3 - 0.04, 0.68, -0.22, s * 0.3 + 0.04, 0.75, 0.2);
  }
  { // the workshop: a tool chest, tyres, and its name on two legs
    const b = SHOPS.mechanic.boss, p = placed(b.x - 0.4, b.y + 0.2, Math.PI / 2); for (const u of [-1.15, 1.15]) p.box(body.tint('#43464c'), u - 0.04, 0, -0.55, u + 0.04, 2.75, -0.47); sign(p, 1, 2.3, 2.2, -0.42); p.box(body.tint('#c23b2e'), 0.55, 0.12, -0.35, 1.2, 0.95, 0.1); for (const y of [0.3, 0.5, 0.7]) p.box(body.tint('#e9ecf2'), 0.7, y, 0.1, 1.05, y + 0.03, 0.13);
    for (let i = 0; i < 4; i++) { const q = p.at(-0.95, 0, -0.1); body.tint(i % 2 ? '#1d1e23' : '#26272d').lathe(q[0], i * 0.2, q[2], [[0.16, 0.02], [0.3, 0], [0.33, 0.1], [0.3, 0.19], [0.16, 0.18]], 18); }
  }
  { // before Сетек: boxes from the delivery
    const b = SHOPS.seller.boss, p = placed(b.x - 0.15, b.y - 0.95, Math.PI / 2); p.box(body.tint('#c49a62'), -0.4, 0, -0.3, 0.3, 0.55, 0.3); p.box(body.tint('#d8b078'), -0.3, 0.55, -0.25, 0.25, 0.95, 0.22); p.box(body.tint('#2f5fa8'), -0.05, 0.555, 0.225, 0.02, 0.94, 0.232);
  }
  const map = drawn(512, 110 * SIGNS.length, (q) => SIGNS.forEach((t, i) => { q.fillStyle = COLORS[i][0]; q.fillRect(0, i * 110, 512, 110); q.strokeStyle = COLORS[i][1]; q.lineWidth = 4; q.strokeRect(7, i * 110 + 7, 498, 96); q.fillStyle = COLORS[i][1]; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = "700 62px 'Rubik Variable', Arial, sans-serif"; q.fillText(t, 256, i * 110 + 58, 470); }));
  into.add(body.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 })), names.mesh(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.18, roughness: 0.6 }), false), glass.mesh(new THREE.MeshStandardMaterial({ color: '#bcd4e2', metalness: 0.75, roughness: 0.12 }), false)); into.updateMatrixWorld(true);
}
