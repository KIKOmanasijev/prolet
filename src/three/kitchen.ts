/** The kitchen of Prolet, as far as one sees it: a lit hatch in the east wall of the dark room, with a stove in front of it. Metres from Prolet, x east, z south. */
import * as THREE from 'three';
import { OX as X, OY as Z } from '../../shared/world.js';
import { words } from './prints.js';
import { Shape } from './shape.js';

const WALL = 10.935, A = 9.3, B = 10.7; // the wall, and from where to where along it
/** What is behind the hatch: tiles, shelves, pots. */
function behind() {
  const c = document.createElement('canvas'); c.width = 448; c.height = 256; const g = c.getContext('2d')!, r = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#fff3d6'); l.addColorStop(1, '#d9b98a'); g.fillStyle = l; g.fillRect(0, 0, 448, 256); g.strokeStyle = 'rgba(150,120,80,.35)'; for (let x = 0; x <= 448; x += 32) for (let y = 0; y < 256; y += 32) g.strokeRect(x, y, 32, 32);
  r(20, 96, 408, 8, '#7b8087'); for (const [x, w, h, col] of [[34, 52, 40, '#a9b0b8'], [98, 40, 54, '#8d949c'], [150, 60, 30, '#b5532d'], [226, 34, 48, '#c9ced4'], [272, 34, 40, '#d8c9a0'], [318, 30, 52, '#7a9a5a'], [360, 56, 36, '#a9b0b8']] as const) { r(x, 96 - h, w, h, col); r(x - 3, 96 - h, w + 6, 6, '#5c6269'); r(x + 5, 104 - h, 5, h - 14, 'rgba(255,255,255,.4)'); }
  r(0, 190, 448, 66, '#aeb4ba'); r(0, 190, 448, 6, '#e6eaee'); for (const [x, col] of [[60, '#e79a22'], [170, '#a3201a'], [290, '#6fae4a']] as const) { g.fillStyle = '#f4f1ea'; g.beginPath(); g.ellipse(x, 184, 44, 13, 0, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.ellipse(x, 178, 27, 10, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function kitchen() {
  const g = new THREE.Group(), steel = new Shape(), dark = new Shape(), glow = new Shape(), std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o });
  const box = (s: Shape, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => s.box(X + x0, y0, Z + z0, X + x1, y1, Z + z1);
  const picture = (map: THREE.Texture, w: number, h: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map })); m.rotation.y = -Math.PI / 2; m.position.set(X + x, y, Z + z); g.add(m); };
  picture(behind(), B - A, 0.8, WALL - 0.012, 1.52, (A + B) / 2); picture(words('КУЈНА', 256, 64, '#7a2f1c', '#ffe9b8', '700 44px "Rubik Variable", Arial, sans-serif'), 0.8, 0.2, WALL - 0.03, 2.13, (A + B) / 2);
  steel.tint('#c6cbd0'); for (const [y0, y1] of [[1.08, 1.13], [1.91, 1.96]]) box(steel, WALL - 0.06, y0, A - 0.05, WALL, y1, B + 0.05); for (const z of [A - 0.05, B]) box(steel, WALL - 0.06, 1.08, z, WALL, 1.96, z + 0.05);
  // The stove below it: an oven with a window, two rings, a pan on one and a pot on the other
  steel.tint('#b4babf'); box(steel, WALL - 0.33, 0.06, A, WALL, 0.9, B); steel.tint('#d3d8dc'); box(steel, WALL - 0.36, 0.9, A - 0.03, WALL, 0.93, B + 0.03);
  dark.tint('#17181a'); box(dark, WALL - 0.3, 0, A + 0.05, WALL, 0.06, B - 0.05); box(dark, WALL - 0.337, 0.2, A + 0.12, WALL - 0.33, 0.62, A + 0.86); glow.tint('#ff9a3c'); box(glow, WALL - 0.34, 0.27, A + 0.2, WALL - 0.336, 0.54, A + 0.78); steel.pipe([X + WALL - 0.37, 0.69, Z + A + 0.14], [X + WALL - 0.37, 0.69, Z + A + 0.84], 0.012);
  for (let i = 0; i < 4; i++) dark.pipe([X + WALL - 0.33, 0.8, Z + A + 0.2 + i * 0.16], [X + WALL - 0.36, 0.8, Z + A + 0.2 + i * 0.16], 0.025, 0.02, 10, true);
  for (const z of [A + 0.38, B - 0.36]) { dark.tint('#17181a').lathe(X + WALL - 0.18, 0.93, Z + z, [[0.145, 0], [0.145, 0.014], [0, 0.014]], 20); glow.tint('#4aa8ff').lathe(X + WALL - 0.18, 0.944, Z + z, [[0.12, 0], [0.12, 0.012], [0.1, 0.012]], 20); }
  dark.tint('#2a2c30').lathe(X + WALL - 0.18, 0.965, Z + A + 0.38, [[0, 0], [0.13, 0], [0.155, 0.04], [0.148, 0.04], [0.125, 0.008], [0, 0.008]], 24); dark.pipe([X + WALL - 0.32, 0.995, Z + A + 0.34], [X + WALL - 0.58, 1.02, Z + A + 0.22], 0.012, 0.014, 8, true); glow.tint('#e79a22').lathe(X + WALL - 0.18, 0.975, Z + A + 0.38, [[0.1, 0], [0.09, 0.018], [0, 0.02]], 16);
  steel.tint('#9ea5ac').lathe(X + WALL - 0.18, 0.96, Z + B - 0.36, [[0.13, 0], [0.135, 0.15], [0.14, 0.155], [0.02, 0.185], [0.02, 0.205], [0, 0.207]], 24);
  g.add(steel.mesh(std({ roughness: 0.32, metalness: 0.7 })), dark.mesh(std({ roughness: 0.5, metalness: 0.4 })), glow.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), false)); return g;
}
