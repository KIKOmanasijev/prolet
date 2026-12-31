/** What the town built together. All of it is made once and only shown when it is paid: the server says what stands. The board beside each says who helped; while money is collected it says how much is there. */
import * as THREE from 'three';
import { PROJECTS, type CouncilTold } from '../../shared/council.js';
import { heightAt } from '../../shared/heights.js';
import { OX, OY } from '../../shared/size.js';
import { drawn } from './assets.js';
import { levelled } from './land.js';
import { Shape, type V3 } from './shape.js';

const dice = (n: number) => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };
/** `s`: wood, stone and paint; `m`: metal; `g`: what shines at night; `w`: water. Around 0, 0, the front to the south. */
interface Made { s: Shape; m: Shape; g: Shape; w: Shape }
const box = (s: Shape, c: string, ...b: [number, number, number, number, number, number]) => s.tint(c).box(...b);

function bench({ s, m }: Made, x: number) {
  for (let i = 0; i < 4; i++) box(s, i % 2 ? '#a9713f' : '#b57c48', x - 0.85, 0.43, -0.2 + i * 0.12, x + 0.85, 0.47, -0.1 + i * 0.12); for (let i = 0; i < 3; i++) box(s, i % 2 ? '#a9713f' : '#b57c48', x - 0.85, 0.56 + i * 0.13, -0.27 - i * 0.025, x + 0.85, 0.66 + i * 0.13, -0.235 - i * 0.025);
  for (const u of [-0.65, 0.65]) { m.tint('#2f3b36'); m.pipe([x + u, 0, -0.17], [x + u, 0.43, -0.2], 0.03, 0.03, 8); m.pipe([x + u, 0, 0.26], [x + u, 0.43, 0.22], 0.03, 0.03, 8); m.pipe([x + u, 0.43, 0.24], [x + u, 0.43, -0.24], 0.03, 0.03, 8); m.pipe([x + u, 0.43, -0.24], [x + u, 0.96, -0.36], 0.03, 0.025, 8); }
}
function books({ s, m, g }: Made) {
  m.tint('#33363c').pipe([0, 0, 0], [0, 0.95, 0], 0.055, 0.055, 12); box(s, '#c2402f', -0.46, 0.95, -0.24, 0.46, 1.0, 0.24); box(s, '#c2402f', -0.46, 1, -0.24, 0.46, 1.72, -0.2); for (const x of [-0.46, 0.41]) box(s, '#c2402f', x, 1, -0.2, x + 0.05, 1.72, 0.24); box(s, '#e9dcc0', -0.41, 1.35, -0.2, 0.41, 1.38, 0.18);
  const C = ['#2f5488', '#d9a12e', '#3f8f5a', '#a8282a', '#efe3c4', '#6b4a8f', '#1f7f86']; for (const y of [1, 1.38]) for (let x = -0.39, i = Math.round(y * 9); x < 0.33; i++) { const w = 0.035 + dice(i) * 0.035, h = 0.21 + dice(i + 5) * 0.09; box(s, C[i % 7], x, y, -0.15, x + w, y + h, 0.12); x += w + 0.006; }
  s.tint('#4a5b3a'); s.quad([-0.56, 1.7, 0.34], [0.56, 1.7, 0.34], [0.56, 1.98, 0], [-0.56, 1.98, 0]); s.quad([0.56, 1.7, -0.34], [-0.56, 1.7, -0.34], [-0.56, 1.98, 0], [0.56, 1.98, 0]); s.quad([0.56, 1.69, 0.34], [-0.56, 1.69, 0.34], [-0.56, 1.97, 0], [0.56, 1.97, 0]); s.quad([-0.56, 1.69, -0.34], [0.56, 1.69, -0.34], [0.56, 1.97, 0], [-0.56, 1.97, 0]); s.tint('#c2402f'); s.tri([-0.455, 1.72, 0.24], [-0.455, 1.95, 0], [-0.455, 1.72, -0.24]); s.tri([0.455, 1.72, -0.24], [0.455, 1.95, 0], [0.455, 1.72, 0.24]); box(g, '#ffffff', -0.3, 1.685, 0.1, 0.3, 1.7, 0.14);
}
function flowers({ s }: Made) {
  [[-1.25, 0.25, '#d8303c'], [0.15, -0.75, '#f2c230'], [1.4, 0.4, '#d85a9a']].forEach(([x, z, c], b) => {
    const X = x as number, Z = z as number; s.tint('#4a3424').lathe(X, 0, Z, [[0.88, 0], [0.86, 0.1], [0.5, 0.17], [0, 0.18]], 22); for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283, r = 0.11 + dice(i + b * 30) * 0.03; s.tint(['#b9b3a6', '#a49e92', '#c9c3b5'][i % 3]).lathe(X + Math.sin(a) * 0.92, 0, Z + Math.cos(a) * 0.92, [[r, 0], [r * 1.05, 0.08], [r * 0.6, 0.15], [0, 0.17]], 7); }
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.74 * Math.sqrt((i + 0.5) / 26), px = X + Math.sin(a) * r, pz = Z + Math.cos(a) * r, h = 0.44 + dice(i + b * 50) * 0.12, l = (dice(i) - 0.5) * 0.05; s.tint('#4f8f3e').pipe([px, 0.12, pz], [px + l, h, pz], 0.011, 0.009, 5); for (const q of [-1, 1]) { const u: V3 = [px, 0.14, pz], v: V3 = [px + q * 0.09, 0.36, pz + q * 0.04]; s.tint('#5fa14a'); s.quad(u, [u[0] + 0.03, 0.2, pz + 0.03], v, [u[0] - 0.03, 0.24, pz - 0.03]); s.quad([u[0] - 0.03, 0.24, pz - 0.03], v, [u[0] + 0.03, 0.2, pz + 0.03], u); } s.tint(c as string).lathe(px + l, h - 0.01, pz, [[0.012, 0], [0.045, 0.035], [0.05, 0.075], [0.03, 0.115], [0.036, 0.13]], 7); }
  });
}
function chess({ s, m }: Made) {
  s.tint('#a7a297').lathe(0, 0, 0, [[0.3, 0], [0.3, 0.06], [0.14, 0.12], [0.13, 0.66], [0.26, 0.72]], 16); box(s, '#c9c4b8', -0.46, 0.72, -0.46, 0.46, 0.79, 0.46); for (let i = 0; i < 64; i++) { const x = -0.36 + (i % 8) * 0.09, z = -0.36 + Math.floor(i / 8) * 0.09; s.tint(((i % 8) + Math.floor(i / 8)) % 2 ? '#3b3a3d' : '#efe9da').quad([x, 0.793, z + 0.09], [x + 0.09, 0.793, z + 0.09], [x + 0.09, 0.793, z], [x, 0.793, z]); }
  for (const x of [-0.95, 0.95]) { s.tint('#a7a297').lathe(x, 0, 0, [[0.2, 0], [0.13, 0.1], [0.13, 0.36], [0.24, 0.41], [0.24, 0.46], [0, 0.47]], 16); }
  for (const [c, q] of [['#f6f0df', 1], ['#26242a', -1]] as const) for (let i = 0; i < 12; i++) { const back = i < 6, x = q * (back ? 0.315 : 0.225 - (i % 3 === 0 ? 0.09 : 0)), z = -0.315 + (back ? i * 0.126 : (i - 6) * 0.126), h = back ? 0.1 + ((i * 3) % 4) * 0.012 : 0.07; m.tint(c).lathe(Math.round((x + 0.315) / 0.09) * 0.09 - 0.315, 0.793, Math.round((z + 0.315) / 0.09) * 0.09 - 0.315, [[0.028, 0], [0.026, 0.012], [0.012, 0.025], [0.011, h * 0.6], [0.02, h * 0.75], [0.014, h], [0, h + 0.008]], 8); }
}
function trees({ s }: Made) {
  [[-1.9, -0.6], [-0.7, 1.5], [0.5, -1.7], [1.5, 0.5], [2.6, -0.9]].forEach(([x, z], k) => {
    const H = 2.7 + dice(k) * 0.5; s.tint('#5a4330').lathe(x, 0, z, [[0.42, 0], [0.38, 0.06], [0, 0.09]], 14); s.tint('#8a6a4c').pipe([x, 0, z], [x + 0.03, H * 0.9, z], 0.042, 0.018, 8); s.tint('#b98f5e').pipe([x + 0.17, 0, z], [x + 0.17, 1.35, z], 0.028, 0.026, 8); s.tint('#3f6fae').pipe([x + 0.01, 1.2, z], [x + 0.17, 1.2, z], 0.022, 0.022, 6);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + k, y = H * (0.5 + i * 0.06); s.tint('#8a6a4c').pipe([x + 0.02, y, z], [x + Math.sin(a) * 0.4, y + 0.3, z + Math.cos(a) * 0.4], 0.015, 0.006, 5); }
    for (let i = 0; i < 300; i++) { const u = dice(i + k * 311) * 2 - 1, a = i * 2.4, q = Math.sqrt(1 - u * u), r = 0.55 + dice(i + 900) * 0.45, px = x + Math.sin(a) * q * 0.62 * r, py = H * 0.76 + u * 0.8 * r, pz = z + Math.cos(a) * q * 0.62 * r, w = 0.075 + dice(i + 77) * 0.04, t = dice(i + 41) * 6.283, c = Math.cos(t) * w, d = Math.sin(t) * w, up = 0.09 + dice(i + 13) * 0.05; s.tint(['#6fa544', '#5c9139', '#83b855', '#4d8033'][i % 4]); const n = s.nor.length; s.quad([px - c, py - up * 0.4, pz - d], [px, py - up, pz], [px + c, py + up * 0.4, pz + d], [px, py + up, pz]); s.quad([px, py + up, pz], [px + c, py + up * 0.4, pz + d], [px, py - up, pz], [px - c, py - up * 0.4, pz - d]); for (let j = 0; j < 8; j++) { s.nor[n + j * 3] = Math.sin(a) * q * 0.7; s.nor[n + j * 3 + 1] = 0.5 + u * 0.4; s.nor[n + j * 3 + 2] = Math.cos(a) * q * 0.7; } }
  });
}
function lamps({ m, g }: Made) {
  for (const [x, z] of [[-2.4, 0.6], [0, -1.1], [2.4, 0.6]]) { m.tint('#27332f'); m.lathe(x, 0, z, [[0.17, 0], [0.17, 0.1], [0.09, 0.2], [0.07, 0.5], [0.045, 0.6]], 14); m.pipe([x, 0.55, z], [x, 3, z], 0.045, 0.036, 10); m.lathe(x, 2.98, z, [[0.036, 0], [0.13, 0.05], [0.15, 0.09]], 14); g.tint('#ffffff').lathe(x, 3.05, z, [[0.1, 0], [0.18, 0.1], [0.2, 0.22], [0.15, 0.35], [0.05, 0.41]], 16); m.lathe(x, 3.42, z, [[0.17, 0], [0.12, 0.07], [0.02, 0.12], [0.02, 0.18], [0, 0.2]], 14); }
}
function fountain({ s, m, w }: Made) {
  s.tint('#bdb6a6').lathe(0, 0, 0, [[1.2, 0], [1.2, 0.05], [1.1, 0.07], [0, 0.07]], 30); box(s, '#cfc7b4', -0.34, 0.07, -0.3, 0.34, 1.5, 0.08); box(s, '#b3aa96', -0.42, 1.5, -0.38, 0.42, 1.6, 0.16); s.tint('#cfc7b4').lathe(0, 1.6, -0.11, [[0.26, 0], [0.2, 0.1], [0.1, 0.16], [0, 0.2]], 18); box(s, '#b3aa96', -0.55, 0.07, 0.08, 0.55, 0.16, 0.78); for (const [a, b, c, d] of [[-0.55, 0.08, -0.45, 0.78], [0.45, 0.08, 0.55, 0.78], [-0.45, 0.68, 0.45, 0.78]]) box(s, '#cfc7b4', a, 0.16, b, c, 0.5, d);
  w.tint('#8fc4d8').quad([-0.45, 0.42, 0.68], [0.45, 0.42, 0.68], [0.45, 0.42, 0.08], [-0.45, 0.42, 0.08]); for (const x of [-0.17, 0.17]) { m.tint('#c79a3e').pipe([x, 1.05, 0.06], [x, 1.05, 0.27], 0.028, 0.026, 10, true); m.pipe([x, 1.05, 0.25], [x, 0.98, 0.29], 0.026, 0.024, 10, true); m.lathe(x, 1.08, 0.17, [[0.02, 0], [0.045, 0.03], [0, 0.05]], 8); w.tint('#cfeaf4').pipe([x, 0.98, 0.29], [x, 0.7, 0.33], 0.017, 0.02, 8); w.pipe([x, 0.7, 0.33], [x, 0.42, 0.35], 0.02, 0.03, 8); } m.tint('#c79a3e').lathe(0, 1.24, 0.085, [[0, 0], [0.09, 0.005], [0.09, 0.012], [0, 0.02]], 16);
}
function stage({ s, m, g }: Made) {
  for (let i = 0; i < 12; i++) box(s, ['#a87848', '#b38250', '#9c6d3f'][i % 3], -2.6 + i * 0.4333, 0, -1.9, -2.6 + i * 0.4333 + 0.425, 0.06, 1.5); // low, because nobody steps on it: one walks straight across
  for (const x of [-2.6, 2.6]) { for (const z of [-1.85, 0.4]) m.tint('#8d939b').pipe([x, 0.06, z], [x, 3.1, z], 0.05, 0.05, 10); m.pipe([x, 3.1, -1.85], [x, 3.1, 0.4], 0.05, 0.05, 10); } for (const z of [-1.85, 0.4]) m.pipe([-2.6, 3.1, z], [2.6, 3.1, z], 0.05, 0.05, 10);
  for (let i = 0; i < 26; i++) { const a = -2.55 + i * 0.196, z = (n: number) => -1.8 + (n % 2 ? 0.09 : 0); s.tint(i % 2 ? '#8f2430' : '#a62c3a'); const p: V3 = [a, 0.08, z(i)], q: V3 = [a + 0.196, 0.08, z(i + 1)]; s.quad(p, q, [q[0], 3.05, q[2]], [p[0], 3.05, p[2]]); s.quad(q, p, [p[0], 3.05, p[2]], [q[0], 3.05, q[2]]); }
  s.tint('#e9dcc0'); for (const [y, z] of [[3.18, 0.42], [3.17, -1.87]]) { s.quad([-2.75, y, -0.72], [2.75, y, -0.72], [2.75, y + 0.45, -0.72], [-2.75, y + 0.45, -0.72]); s.quad([-2.75, y, z], [2.75, y, z], [2.75, 3.62, -0.72], [-2.75, 3.62, -0.72]); s.quad([2.75, y - 0.01, z], [-2.75, y - 0.01, z], [-2.75, 3.61, -0.72], [2.75, 3.61, -0.72]); }
  const C = ['#d8303c', '#f2c230', '#3f8f5a', '#3f6fae']; for (let i = 0; i < 16; i++) { const x = -2.4 + i * 0.32, y = 3.02 - 0.14 * Math.sin(((i % 8) / 7) * Math.PI); s.tint(C[i % 4]); s.tri([x - 0.1, y, 0.44], [x, y - 0.24, 0.44], [x + 0.1, y, 0.44]); s.tri([x + 0.1, y, 0.438], [x, y - 0.24, 0.438], [x - 0.1, y, 0.438]); if (i % 2) g.tint('#ffffff').lathe(x + 0.16, y - 0.07, 0.42, [[0, 0], [0.045, 0.04], [0, 0.09]], 8); }
  for (const x of [-2.15, 2.15]) { box(s, '#26282d', x - 0.24, 0.06, -0.1, x + 0.24, 1.0, 0.26); for (const [y, r] of [[0.32, 0.17], [0.74, 0.11]]) m.tint('#5a5e66').pipe([x, y, 0.255], [x, y, 0.275], r, r * 0.92, 18, true); } m.tint('#2b2d31').pipe([0, 0.06, 0.3], [0, 1.42, 0.3], 0.013, 0.013, 8); m.lathe(0, 0.06, 0.3, [[0.15, 0], [0.13, 0.02], [0, 0.03]], 16); m.pipe([0, 1.42, 0.3], [0, 1.5, 0.37], 0.028, 0.034, 10, true);
}
/** While money is collected: planks, and two barriers. */
function site({ s }: Made) {
  for (const x of [-0.75, 0.75]) { for (const u of [-0.5, 0.5]) for (const z of [-0.16, 0.16]) s.tint('#c99a64').pipe([x + u, 0, 0.55 + z], [x + u, 0.86, 0.55], 0.024, 0.024, 6); for (let i = 0; i < 7; i++) box(s, i % 2 ? '#f4efe2' : '#d8453a', x - 0.62 + i * 0.177, 0.68, 0.53, x - 0.62 + (i + 1) * 0.177, 0.86, 0.57); }
  for (let i = 0; i < 6; i++) box(s, ['#c99a64', '#b98a54', '#d3a873'][i % 3], -0.8 + (i % 2) * 0.05, Math.floor(i / 3) * 0.06, -0.4 + (i % 3) * 0.17, 0.75, Math.floor(i / 3) * 0.06 + 0.055, -0.25 + (i % 3) * 0.17);
}
const MAKE = [(m: Made) => { bench(m, -1.15); bench(m, 1.15); }, books, flowers, chess, trees, lamps, fountain, stage];
/** Where the board stands, from the middle of the thing. */
const BOARD: [number, number][] = [[0, 0.35], [0.95, 0.2], [0.1, 1.05], [0, -1.15], [0.4, 1.9], [1.1, 1.3], [1.25, 0.45], [-2.95, 1.75]];

interface One { group: THREE.Group; site: THREE.Group; board: THREE.Group; draw: CanvasRenderingContext2D; picture: THREE.CanvasTexture; face: THREE.MeshStandardMaterial; said: string }
let ones: One[] = [], shine: THREE.MeshStandardMaterial | undefined, told: CouncilTold | null = null;

/** Everything, unseen, into a group that is in the picture already. */
export function stand(into: THREE.Group) {
  const plain = (roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness }), solid = plain(0.82), metal = plain(0.45, 0.45), water = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, transparent: true, opacity: 0.75 }); shine = new THREE.MeshStandardMaterial({ color: '#ffe9bf', emissive: '#ffc566', emissiveIntensity: 0.25, roughness: 0.4 });
  ones = PROJECTS.map((p, i): One => {
    const x = p.at[0] + OX, z = p.at[1] + OY, floor = heightAt(x, z), put = (make: (m: Made) => void, dx = 0, dz = 0) => {
      const m: Made = { s: new Shape(), m: new Shape(), g: new Shape(), w: new Shape() }, l = Object.values(m) as Shape[], g = new THREE.Group(), move = () => { make(m); for (const s of l) for (let k = 0; k < s.pos.length; k += 3) { s.pos[k] += x + dx; s.pos[k + 2] += z + dz; } };
      if (i === 7 && !dx) levelled(l, floor, move); else move(); [[m.s, solid], [m.m, metal], [m.g, shine!], [m.w, water]].forEach(([s, mat], k) => { if (!(s as Shape).empty) g.add((s as Shape).mesh(mat as THREE.Material, k < 2)); }); g.visible = false; into.add(g); return g;
    };
    let draw!: CanvasRenderingContext2D; const picture = drawn(512, 320, (c) => { draw = c; }, true, false, true) as THREE.CanvasTexture, face = new THREE.MeshStandardMaterial({ map: picture, emissiveMap: picture, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.6 }), [bx, bz] = BOARD[i], group = put(MAKE[i]), building = put(site);
    const board = put(({ s }) => { for (const u of [-0.42, 0.42]) s.tint('#6b4a2c').pipe([u, 0, -0.03], [u, 1.36, -0.03], 0.03, 0.03, 8); box(s, '#5b3d26', -0.52, 0.72, -0.045, 0.52, 1.36, -0.005); }, bx, bz), sheet = new Shape(); sheet.quad([x + bx - 0.48, 0.755, z + bz], [x + bx + 0.48, 0.755, z + bz], [x + bx + 0.48, 1.325, z + bz], [x + bx - 0.48, 1.325, z + bz]); board.add(sheet.mesh(face, false));
    return { group, site: building, board, draw, picture, face, said: '' };
  });
  into.updateMatrixWorld(true); show(told);
}
const den = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
function paint(o: One, title: string, lines: string[], part: number | null) {
  const c = o.draw; c.fillStyle = '#fdf8ea'; c.fillRect(0, 0, 512, 320); c.strokeStyle = '#b5803f'; c.lineWidth = 8; c.strokeRect(8, 8, 496, 304); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#8a2f2a'; c.font = "700 50px 'Rubik Variable', Arial, sans-serif"; c.fillText(title, 256, 56, 460);
  c.fillStyle = '#2a1f2e'; lines.forEach((l, i) => { c.font = `${i ? 500 : 600} 36px 'Rubik Variable', Arial, sans-serif`; c.fillText(l, 256, 118 + i * 44, 464); }); if (part !== null) { c.fillStyle = '#d9cfb8'; c.fillRect(56, 258, 400, 34); c.fillStyle = '#3d8f4a'; c.fillRect(56, 258, 400 * Math.min(1, part), 34); } o.picture.needsUpdate = true;
}
/** Names in rows that fit the board. */
function rows(names: string[], more: number) { const l = [...names.slice(0, 7), ...(more > 0 ? [`и уште ${more}`] : [])], out: string[] = []; for (const n of l) { const last = out.at(-1); if (last !== undefined && `${last}, ${n}`.length <= 22) out[out.length - 1] = `${last}, ${n}`; else if (out.length < 4) out.push(n); } return out; }
/** The town told what stands and what is collected for. */
export function show(m: CouncilTold | null) {
  told = m; ones.forEach((o, i) => {
    const b = m?.built.find((q) => q.p === i), now = m?.project === i, p = PROJECTS[i]; o.group.visible = !!b; o.site.visible = now; o.board.visible = !!b || now; if (!b && !now) return;
    const names = b ? b.names : m!.givers, many = b ? b.many : m!.many, l = b ? ['Помогнаа:', ...rows(names, many - Math.min(7, names.length))] : [`Собрано: ${den(m!.pot)} од ${den(p.cost)} ден`, 'Помогни во телефонот:', '„Општина“'], said = JSON.stringify([l, now]); if (said === o.said) return; o.said = said;
    paint(o, p.short, b && !names.length ? ['Од касата на градот,', 'за сите во Кочани'] : l, now && !b ? m!.pot / p.cost : null);
  });
}
/** Every picture: lamps go on when it gets dark. */
export function light(night: number) { if (shine) shine.emissiveIntensity = 0.25 + 2.6 * night; for (const o of ones) if (o.board.visible) o.face.emissiveIntensity = 0.3 * night; }
