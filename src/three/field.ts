/** The rice field in 3D: eight strips that each look like the season, low banks of earth, a scarecrow, and the purchase shed beside it. Nothing here moves. */
import * as THREE from 'three';
import { PADDY, SHED, STRIPS, type FieldTold } from '../../shared/field.js';
import { OX, OY } from '../../shared/size.js';
import { drawn } from './assets.js';
import { bend } from './land.js';
import { Shape, type V3 } from './shape.js';

/** By stage: a strip that still waits, and one that is done. Height, how wide it spreads, two greens, water, weeds, stubble, sheaves. */
interface Look { h: number; wide: number; a: string; b: string; water: boolean; weeds?: true; cut?: true; none?: true }
const LOOKS: Look[] = [
  { h: 0, wide: 0, a: '#000', b: '#000', water: true, none: true }, { h: 0.2, wide: 0.05, a: '#7cc94e', b: '#69b544', water: true },
  { h: 0.26, wide: 0.07, a: '#9fb04e', b: '#8c9f45', water: false }, { h: 0.34, wide: 0.1, a: '#6fbf45', b: '#5cae3c', water: true },
  { h: 0.5, wide: 0.15, a: '#5aa63a', b: '#4b9433', water: true, weeds: true }, { h: 0.6, wide: 0.16, a: '#63b83f', b: '#52a437', water: true },
  { h: 0.78, wide: 0.2, a: '#d9ab3a', b: '#c6952c', water: false }, { h: 0.1, wide: 0.03, a: '#c9a659', b: '#b08f49', water: false, cut: true },
];
let strips: THREE.Group[][] = [], now: FieldTold | null = null;
const any = (n: number) => { const v = Math.sin(n * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };

export function stand(into: THREE.Group) {
  const x0 = PADDY.x0 + OX, x1 = PADDY.x1 + OX, y0 = PADDY.y0 + OY, y1 = PADDY.y1 + OY, w = (x1 - x0) / STRIPS, leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), wet = new THREE.MeshStandardMaterial({ color: '#53707a', roughness: 0.16, metalness: 0.1, transparent: true, opacity: 0.62 }), solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  strips = Array.from({ length: STRIPS }, (_, i) => LOOKS.map((look, k) => {
    const g = new THREE.Group(), s = new Shape(), a = x0 + i * w + 0.25, b = x0 + (i + 1) * w - 0.25; let n = i * 1000 + k;
    if (!look.none) for (let z = y0 + 0.5; z < y1 - 0.35; z += 0.42) for (let x = a + 0.15; x < b; x += 0.36) {
      const X = x + (any(++n) - 0.5) * 0.1, Z = z + (any(n + 0.5) - 0.5) * 0.1, h = look.h * (0.85 + any(n + 0.2) * 0.3), t = any(n + 0.7) * 3.1; s.tint(any(n + 0.9) < 0.5 ? look.a : look.b);
      for (let q = 0; q < (look.cut ? 2 : 4); q++) { const r = t + q * 1.6, c = Math.cos(r), d = Math.sin(r), m = 0.022 + look.h * 0.014, lean = look.wide * (0.6 + any(n + q) * 0.7); s.tri([X - d * m, 0.02, Z + c * m], [X + d * m, 0.02, Z - c * m], [X + c * lean, h, Z + d * lean]); }
      if (k === 6 && any(n + 0.3) < 0.7) { s.tint('#f0cf6a'); const r = t + 0.8, X2 = X + Math.cos(r) * 0.2, Z2 = Z + Math.sin(r) * 0.2; s.tri([X2 - 0.03, h * 0.98, Z2], [X2 + 0.03, h * 0.98, Z2 + 0.02], [X2 + Math.cos(r) * 0.08, h * 0.74, Z2 + Math.sin(r) * 0.08]); }
      if (look.weeds && any(n + 0.4) < 0.16) { s.tint('#3f7433'); s.pipe([X + 0.12, 0, Z + 0.1], [X + 0.16, h * 1.15, Z + 0.1], 0.012, 0.008, 4); s.tint('#ffd83a'); s.lathe(X + 0.16, h * 1.13, Z + 0.1, [[0, 0], [0.055, 0.02], [0, 0.05]], 6); }
    }
    if (look.cut) for (let q = 0; q < 4; q++) { const X = (a + b) / 2 + (any(n + q) - 0.5) * 0.9, Z = y0 + 1.6 + q * 2.7; s.tint('#d3aa4a').lathe(X, 0, Z, [[0.24, 0], [0.09, 0.42], [0.3, 0.86], [0, 0.9]], 10); s.tint('#8a6238').lathe(X, 0.4, Z, [[0.1, 0], [0.11, 0.03], [0.1, 0.06]], 10); }
    if (!s.empty) g.add(s.mesh(leaf, false)); if (look.water) { const p = new Shape(); p.quad([a - 0.08, 0.045, y1 - 0.2], [b + 0.08, 0.045, y1 - 0.2], [b + 0.08, 0.045, y0 + 0.2], [a - 0.08, 0.045, y0 + 0.2]); g.add(bend(p, 2.5).mesh(wet, false)); } g.visible = k === 0; into.add(g); return g;
  }));
  // Mud, and the banks between the strips
  const mud = new Shape().tint('#5b4229'); mud.quad([x0 - 0.2, 0.015, y1 + 0.2], [x1 + 0.2, 0.015, y1 + 0.2], [x1 + 0.2, 0.015, y0 - 0.2], [x0 - 0.2, 0.015, y0 - 0.2]); into.add(bend(mud, 2.5).mesh(solid, false));
  const bank = new Shape(), ridge = (ax: number, az: number, bx: number, bz: number, r: number, h: number) => { const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 1.2), ux = (bx - ax) / l, uz = (bz - az) / l; for (let i = 0; i < n; i++) { const p = (i / n) * l, q = ((i + 1) / n) * l, at = (s: number, o: number, y: number): V3 => [ax + ux * s - uz * o, y, az + uz * s + ux * o]; bank.tint(any(i + ax) < 0.5 ? '#75583a' : '#6d5034'); bank.quad(at(p, r, 0), at(q, r, 0), at(q, r * 0.35, h), at(p, r * 0.35, h)); bank.quad(at(q, -r, 0), at(p, -r, 0), at(p, -r * 0.35, h), at(q, -r * 0.35, h)); bank.tint('#7d8a45'); bank.quad(at(p, r * 0.35, h), at(q, r * 0.35, h), at(q, -r * 0.35, h), at(p, -r * 0.35, h)); } };
  for (const z of [y0, y1]) ridge(x0 - 0.3, z, x1 + 0.3, z, 0.42, 0.15); for (let i = 0; i <= STRIPS; i++) ridge(x0 + i * w, y0, x0 + i * w, y1, i % STRIPS ? 0.2 : 0.42, i % STRIPS ? 0.09 : 0.15);
  { // the scarecrow: an old coat, a pumpkin head and a straw hat
    const X = x1 - 0.55, Z = y0 + 0.5, at = (u: number, y: number, o = 0): V3 => [X + u, y, Z + o]; bank.tint('#7a5a3a').pipe(at(0, 0), at(0, 1.6), 0.035, 0.03, 7); bank.pipe(at(-0.72, 1.28), at(0.72, 1.32), 0.028, 0.028, 7, true); bank.tint('#a5443a').lathe(X, 0.72, Z, [[0.24, 0], [0.2, 0.36], [0.17, 0.62], [0.05, 0.68]], 12); for (const d of [-1, 1]) bank.pipe(at(d * 0.14, 1.3), at(d * 0.56, 1.31), 0.08, 0.09, 9, true); bank.tint('#e08a35').lathe(X, 1.42, Z, [[0, 0], [0.13, 0.05], [0.15, 0.15], [0.1, 0.27], [0, 0.3]], 14); bank.tint('#d9b45c').lathe(X, 1.66, Z, [[0.32, 0], [0.13, 0.04], [0.11, 0.17], [0, 0.18]], 16); bank.tint('#22170f'); for (const d of [-1, 1]) bank.lathe(X + d * 0.055, 1.57, Z + 0.125, [[0, 0], [0.02, 0.015], [0, 0.03]], 6);
  }
  { // the shed: boards, a roof of tiles, a counter to the north, sacks and crates
    const cos = Math.cos(SHED.a), sin = Math.sin(SHED.a), at = (u: number, y: number, o: number): V3 => [SHED.x + OX + u * cos + o * sin, y, SHED.y + OY - u * sin + o * cos], wood = new Shape(), names = new Shape(); const box = (u0: number, h0: number, o0: number, u1: number, h1: number, o1: number) => { wood.quad(at(u0, h0, o1), at(u1, h0, o1), at(u1, h1, o1), at(u0, h1, o1)); wood.quad(at(u1, h0, o0), at(u0, h0, o0), at(u0, h1, o0), at(u1, h1, o0)); wood.quad(at(u1, h0, o1), at(u1, h0, o0), at(u1, h1, o0), at(u1, h1, o1)); wood.quad(at(u0, h0, o0), at(u0, h0, o1), at(u0, h1, o1), at(u0, h1, o0)); wood.quad(at(u0, h1, o1), at(u1, h1, o1), at(u1, h1, o0), at(u0, h1, o0)); wood.quad(at(u0, h0, o0), at(u1, h0, o0), at(u1, h0, o1), at(u0, h0, o1)); };
    const { w: W, d: D } = SHED; for (let i = 0; i < 10; i++) { const u = -W + (i * W) / 5; wood.tint(i % 2 ? '#8a6238' : '#96703f'); box(u, -0.1, -D, u + W / 5 - 0.015, 2.3, -D + 0.06); box(u, -0.1, D - 0.3, u + W / 5 - 0.015, 0.95, D - 0.24); } for (const u of [-W, W - 0.06]) for (let i = 0; i < 6; i++) { wood.tint(i % 2 ? '#8a6238' : '#7f5932'); box(u, -0.1, -D + (i * (2 * D - 0.24)) / 6, u + 0.06, 2.3, -D + ((i + 1) * (2 * D - 0.24)) / 6 - 0.01); }
    wood.tint('#caa06a'); box(-W, 0.95, D - 0.42, W, 1.01, D - 0.02); wood.tint('#6b4a2c'); for (const u of [-W, W - 0.09]) box(u, -0.1, D - 0.12, u + 0.09, 2.3, D - 0.03); wood.tint('#b0533a'); const roof = (o0: number, y0_: number, o1: number, y1_: number) => { wood.quad(at(-W - 0.25, y0_, o0), at(W + 0.25, y0_, o0), at(W + 0.25, y1_, o1), at(-W - 0.25, y1_, o1)); wood.quad(at(W + 0.25, y0_ - 0.06, o0), at(-W - 0.25, y0_ - 0.06, o0), at(-W - 0.25, y1_ - 0.06, o1), at(W + 0.25, y1_ - 0.06, o1)); }; roof(D + 0.3, 2.2, 0, 2.85); wood.tint('#a34a33'); roof(-D - 0.3, 2.2, 0, 2.85); // the other side looks up as well
    wood.quad(at(W + 0.25, 2.2, -D - 0.3), at(-W - 0.25, 2.2, -D - 0.3), at(-W - 0.25, 2.85, 0), at(W + 0.25, 2.85, 0)); wood.tint('#8a6238'); for (const u of [-W, W]) { wood.tri(at(u, 2.28, -D), at(u, 2.28, D - 0.05), at(u, 2.8, 0)); wood.tri(at(u, 2.28, D - 0.05), at(u, 2.28, -D), at(u, 2.8, 0)); }
    const sack = (u: number, o: number, y: number, c: string) => { const p = at(u, y, o); wood.tint(c).lathe(p[0], p[1], p[2], [[0.17, 0], [0.23, 0.12], [0.21, 0.4], [0.08, 0.5], [0.12, 0.58], [0, 0.57]], 12); }; sack(-1.35, -0.5, 0, '#d9c9a2'); sack(-0.9, -0.6, 0, '#cfbd92'); sack(-1.1, -0.35, 0.44, '#e2d3ae'); sack(1.5, D + 0.28, 0, '#d9c9a2'); wood.tint('#b98a4e'); box(0.4, 0, -0.85, 1.05, 0.4, -0.35); box(0.5, 0.41, -0.8, 1.1, 0.78, -0.35); for (let i = 0; i < 8; i++) { const p = at(0.58 + (i % 4) * 0.14, 0.78, -0.72 + Math.floor(i / 4) * 0.2); wood.tint(i % 3 ? '#d8453a' : '#5f9f3a').lathe(p[0], p[1], p[2], [[0, 0], [0.065, 0.04], [0.05, 0.11], [0, 0.12]], 8); }
    { const p = at(0.15, 1.01, D - 0.2); wood.tint('#43464c').lathe(p[0], p[1], p[2], [[0.12, 0], [0.12, 0.05], [0.02, 0.07], [0.02, 0.22], [0.17, 0.24], [0.17, 0.26], [0, 0.26]], 14); } wood.tint('#3a261a'); box(-1.15, 2.16, D + 0.02, 1.15, 2.72, D + 0.07); names.quad(at(-1.1, 2.2, D + 0.08), at(1.1, 2.2, D + 0.08), at(1.1, 2.68, D + 0.08), at(-1.1, 2.68, D + 0.08));
    const map = drawn(512, 112, (q) => { q.fillStyle = '#2c6a45'; q.fillRect(0, 0, 512, 112); q.strokeStyle = '#ffe07a'; q.lineWidth = 4; q.strokeRect(6, 6, 500, 100); q.fillStyle = '#fff3d6'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = "700 58px 'Rubik Variable', Arial, sans-serif"; q.fillText('ОТКУП · ОРИЗ', 256, 60, 470); });
    into.add(wood.mesh(solid), names.mesh(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.22, roughness: 0.6 }), false));
  }
  into.add(bank.mesh(solid)); into.updateMatrixWorld(true); if (now) season(now);
}
/** This is how it looks now. */
export function season(m: FieldTold) { now = m; strips.forEach((l, i) => l.forEach((g, k) => { g.visible = k === m.s * 2 + (i < m.n ? 1 : 0); })); }
