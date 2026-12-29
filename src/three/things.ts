/** What stands on the tables: drinks, a tray, laptops and Emil's battery. */
import * as THREE from 'three';
import { DRINKS } from '../../shared/drinks.js';
import { drawn } from './assets.js';
import { Shape } from './shape.js';

const memo = new Map<string, () => THREE.Object3D>();
const once = (k: string, make: () => THREE.Object3D) => { let m = memo.get(k); if (!m) { const o = make(); memo.set(k, (m = () => o.clone())); } return m(); };
const china = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, side: THREE.DoubleSide }), glass = new THREE.MeshPhysicalMaterial({ color: '#e8f2f2', roughness: 0.03, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2 });
const liquid = (color: string, opacity = 1) => new THREE.MeshStandardMaterial({ color, roughness: 0.12, transparent: opacity < 1, opacity });

export function drink(i: number): THREE.Object3D {
  return once(`d${i}`, () => {
    const g = new THREE.Group(), s = new Shape().tint('#f6f3ec'), name = (DRINKS[i] ?? '').toLowerCase(), add = (q: Shape, m: THREE.Material) => g.add(q.mesh(m)), pour = (r0: number, r1: number, y0: number, y1: number, m: THREE.Material) => { const q = new Shape(); q.pipe([0, y0, 0], [0, y1, 0], r0, r1, 18, true); add(q, m); };
    const cup = (r: number, h: number, inside: string, saucer = true) => { if (saucer) s.lathe(0, 0, 0, [[0.028, 0], [r * 1.75, 0.012], [r * 1.78, 0.015], [r * 0.7, 0.007], [0, 0.007]], 22); s.lathe(0, 0.008, 0, [[r * 0.5, 0], [r * 0.85, h * 0.35], [r, h], [r * 0.94, h], [r * 0.78, h * 0.35], [0, h * 0.12]], 20); for (let k = 0; k < 6; k++) { const a = -1.3 + k * 0.52, b = a + 0.52, P = (t: number): [number, number, number] => [r * 0.85 + Math.cos(t) * r * 0.45, h * 0.55 + Math.sin(t) * h * 0.32, 0]; s.pipe(P(a), P(b), 0.0045, 0.0045, 6); } add(s, china); pour(r * 0.9, r * 0.9, h * 0.8, h * 0.86, liquid(inside)); };
    if (/beer|пиво|skopsko|скопско/.test(name)) { const q = new Shape(); q.lathe(0, 0, 0, [[0, 0.006], [0.034, 0.004], [0.032, 0.05], [0.041, 0.17]], 22); add(q, glass); pour(0.031, 0.038, 0.008, 0.135, liquid('#d98e1c', 0.92)); pour(0.0385, 0.041, 0.135, 0.165, liquid('#fbf3de')); }
    else if (/water|вода|juice|сок|cola|кола|lemon|rakija|ракија|wine|вино|spritz/.test(name)) { const small = /rakija|ракија/.test(name), wine = /wine|вино/.test(name), q = new Shape(), r = small ? 0.02 : 0.033, h = small ? 0.075 : 0.13; if (wine) q.lathe(0, 0, 0, [[0.034, 0], [0.005, 0.006], [0.004, 0.08], [0.032, 0.115], [0.036, 0.145], [0.027, 0.19]], 22); else q.lathe(0, 0, 0, [[0, 0.005], [r * 0.85, 0.003], [r, h]], 20); add(q, glass); const color = /cola|кола/.test(name) ? '#2a120a' : /juice|сок/.test(name) ? '#ec8a17' : wine ? '#5c0f1c' : /rakija|ракија/.test(name) ? '#e8c96a' : /lemon/.test(name) ? '#e9e08a' : '#cfe4ea'; if (wine) pour(0.028, 0.034, 0.105, 0.14, liquid(color, 0.95)); else pour(r * 0.82, r * 0.95, 0.007, h * 0.82, liquid(color, /water|вода/.test(name) ? 0.35 : 0.93)); }
    else if (/tea|чај/.test(name)) { const q = new Shape(); q.lathe(0, 0.008, 0, [[0.022, 0], [0.028, 0.03], [0.024, 0.055], [0.034, 0.095]], 20); add(q, glass); s.lathe(0, 0, 0, [[0.028, 0], [0.06, 0.012], [0, 0.007]], 20); add(s, china); pour(0.021, 0.031, 0.012, 0.085, liquid('#a6400f', 0.9)); }
    else if (/espresso|еспресо|turk|турско/.test(name)) cup(0.032, 0.052, '#3a1d0c'); else if (/frap|ice|фрапе/.test(name)) { const q = new Shape(); q.lathe(0, 0, 0, [[0, 0.005], [0.03, 0.003], [0.038, 0.15]], 20); add(q, glass); pour(0.029, 0.035, 0.007, 0.105, liquid('#8a5a34')); pour(0.035, 0.037, 0.105, 0.14, liquid('#efdcc0')); const st = new Shape().tint('#c8372d'); st.pipe([0.01, 0.02, 0], [0.03, 0.22, 0.01], 0.003, 0.003, 6); add(st, china); }
    else cup(0.042, 0.062, /chocolate|чоколад/.test(name) ? '#3c1d10' : '#b98455');
    return g;
  });
}
const metal = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide }), dark = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
export const table = {
  togo: () => once('togo', () => { const g = new THREE.Group(), s = new Shape(); s.tint('#f4efe6').lathe(0, 0, 0, [[0, 0], [0.028, 0], [0.039, 0.105]], 20); s.tint('#8a5a34').lathe(0, 0.03, 0, [[0.0322, 0], [0.0374, 0.045]], 20); s.tint('#26262a').lathe(0, 0.104, 0, [[0.041, 0], [0.041, 0.008], [0.036, 0.018], [0, 0.018]], 20); g.add(s.mesh(dark)); return g; }),
  tray: () => once('tray', () => new Shape().tint('#b9bcc0').lathe2(0.17).mesh(metal)),
  bank: () => once('bank', () => { const g = new THREE.Group(), s = new Shape().tint('#1e2126'); s.box(-0.036, 0, -0.075, 0.036, 0.027, 0.075); g.add(s.mesh(dark)); const l = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.02).rotateX(-Math.PI / 2).translate(0, 0.0275, -0.045), new THREE.MeshStandardMaterial({ color: '#0a1a22', emissive: '#4fd8ff', emissiveIntensity: 1.5 })); g.add(l); return g; }),
  laptop: () => {
    const g = new THREE.Group(), s = new Shape().tint('#a9adb3'), k = new Shape().tint('#16171a'), up = new THREE.Group(), l = new Shape().tint('#a9adb3'); s.box(-0.16, 0, -0.11, 0.16, 0.014, 0.11); k.box(-0.14, 0.014, -0.09, 0.14, 0.0155, 0.02); k.tint('#8d9197').box(-0.05, 0.014, 0.035, 0.05, 0.0152, 0.1); l.box(-0.16, 0, -0.004, 0.16, 0.215, 0.004);
    const screen = drawn(256, 160, (c) => { c.fillStyle = '#12151c'; c.fillRect(0, 0, 256, 160); const w = ['#7fd1ff', '#ffc777', '#c3e88d', '#ff8b92', '#c792ea', '#8a93a8']; for (let i = 0; i < 15; i++) { let x = 12 + ((i * 7) % 3) * 12; for (let q = 0; q < 1 + ((i * 5) % 4); q++) { const n = 12 + ((i * 13 + q * 29) % 44); c.fillStyle = w[(i + q * 3) % 6]; c.fillRect(x, 8 + i * 10, n, 4); x += n + 6; } } });
    up.add(l.mesh(metal)); up.add(new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.19).translate(0, 0.11, 0.0045), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: screen, emissiveIntensity: 0.75, roughness: 0.2 }))); up.position.set(0, 0.012, -0.108); up.name = 'lid'; g.add(s.mesh(metal), k.mesh(dark), up); return g;
  },
  lid: (o: THREE.Object3D, open: boolean) => { const l = o.getObjectByName('lid')!, to = open ? -0.35 : 1.2; l.rotation.x += (to - l.rotation.x) * 0.2; },
};
