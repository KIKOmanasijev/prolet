/** Prolet's inside, from photos of the real one: the window room, bar, round tables, bottle shelves, dark room and WC. Metres from Prolet, x east, z south. */
import * as THREE from 'three';
import { lookingGlass } from './lookingglass';
import { OX as X, OY as Z, onBench, type Table, type World } from '../../shared/world.js';
import { pad, upholstery, polish, bottle, bottles as bottleMaterial } from './joinery.js';
import { Chairs } from '../../shared/chairs.js';
import { surface } from './assets.js';
import { keepDrawn, meshOf } from './chairs.js';
import { kitchen } from './kitchen.js';
import * as print from './prints.js';
import { many, Shape, type V3 } from './shape.js';

export const NAVY = '#223750', CREAM = '#dcd3bf', BLACK = '#1c1d20', OAK = '#d6ae7e', PALE = '#e6e1d4';
/** Cone lamps: over the bar, and in the dark room. */
const CONES: [number, number, number][] = [[7.15, 3.6, 2.12], [7.15, 5.2, 2.12], [7.15, 6.8, 2.12], [5.5, 9.4, 1.9], [9.5, 9.4, 1.9], [5.5, 11.9, 1.9], [9.5, 11.9, 1.9]];
/** Small square lamps in the ceiling. */
const SPOTS: [number, number][] = [[4.6, 1.4], [6.8, 1.5], [9.6, 1.5], [12, 1.5], [13.4, -1.2], [15, 1.4], [16.7, 1.4], [18.9, 1.5], [21.2, 0.9], [21.2, -1.2], [10.6, -1.4], [6.6, -1.4], [15, 4], [15, 7], [15, 9.2], [17.5, 9.5], [18, 7.46]];

export function furnish(world: World, C: number) {
  const g = new THREE.Group(), std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8, ...o });
  const S = () => new Shape(), wall = S(), rough = S(), wood = S(), dark = S(), cloth = S(), chrome = S(), china = S(), misc = S(), glass = S(), floor = S(), old = S(), gold = S(), shine = S(), leaf = S(), glow = S(), paper = S(), plain = S(), slate = S(), pale = S(), motif = S(), walnut = S(), stone = S();
  const tube = S();
  const all = [tube, wall, rough, wood, dark, cloth, chrome, china, misc, glass, floor, old, gold, shine, leaf, glow, paper, plain, slate, pale, motif, walnut, stone];
  /** Draws around the origin, looking south, and puts it at a spot. */
  const put = (x: number, z: number, turn: number, draw: () => void) => {
    const from = all.map((s) => s.pos.length), c = Math.cos(turn), n = Math.sin(turn); draw();
    all.forEach((s, i) => { for (let k = from[i]; k < s.pos.length; k += 3) { const [a, b, p, q] = [s.pos[k], s.pos[k + 2], s.nor[k], s.nor[k + 2]]; s.pos[k] = a * c + b * n + X + x; s.pos[k + 2] = b * c - a * n + Z + z; s.nor[k] = p * c + q * n; s.nor[k + 2] = q * c - p * n; } });
  };
  /** A box at a place inside. */
  const box = (s: Shape, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m = 1.5, f?: string) => s.box(X + x0, y0, Z + z0, X + x1, y1, Z + z1, m, f);
  const picture = (map: THREE.Texture, w: number, h: number, x: number, y: number, z: number, turn: number, o: { glow?: number; frame?: string; flat?: boolean } = {}) => {
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.65, ...(o.glow ? { emissiveMap: map, emissive: '#fff', emissiveIntensity: o.glow } : {}) }), p = new THREE.PlaneGeometry(w, h); if (o.flat) p.rotateX(Math.PI / 2); p.rotateY(turn); g.add(new THREE.Mesh(p.translate(X + x, y, Z + z), m));
    if (o.frame) put(x, z, turn, () => { for (const s of [-1, 1]) { const e = Math.min(0.045, h * 0.09); dark.tint(o.frame!); const f = o.frame === OAK ? wood : dark; f.tint(o.frame!); if (o.flat) { f.box(-w / 2 - e, y - 0.02, s * h / 2 - 0.03, w / 2 + e, y + 0.06, s * h / 2 + 0.03); f.box(s * w / 2 - 0.03, y - 0.02, -h / 2 - e, s * w / 2 + 0.03, y + 0.06, h / 2 + e); } else { f.box(-w / 2 - e, y + s * (h + e) / 2 - e / 2, -0.02, w / 2 + e, y + s * (h + e) / 2 + e / 2, 0.02); f.box(s * (w + e) / 2 - e / 2, y - h / 2 - e, -0.02, s * (w + e) / 2 + e / 2, y + h / 2 + e, 0.02); } } });
  };

  /* ---- floors and ceilings ---- */
  const lay = (s: Shape, x0: number, z0: number, x1: number, z1: number, m: number, y = 0.008) => s.quad([X + x0, y, Z + z1], [X + x1, y, Z + z1], [X + x1, y, Z + z0], [X + x0, y, Z + z0], [x0 / m, -z1 / m, x1 / m, -z0 / m]);
  lay(floor, 3.3, -2, 16.5, 2, 2.4); lay(floor, 3.3, 2, 16, 8, 2.4); lay(floor, 14, 8, 16, 10.4, 2.4); lay(floor, 14, -2.6, 16, -2, 2.4); lay(old, 16.8, -2, 22, 2.4, 1.2);
  wood.tint('#7d6650'); lay(wood, 3.7, 8, 11, 13, 1.6); wood.tint(OAK); box(wood, 6.95, 0, 7.92, 11, 0.035, 8.18); wood.tint('#a97a4c'); box(wood, 16.45, 0, -2, 16.82, 0.022, 2);
  const roofed = (c: string, x0: number, z0: number, x1: number, z1: number, y = C) => { plain.tint(c); box(plain, x0, y, z0, x1, y + 0.04, z1, 2, 'd'); };
  roofed('#2a4059', 3.3, -2, 22, 2); roofed('#f2f3f3', 3.3, 2, 16, 8); roofed('#f2f3f3', 13.6, 8, 16, 10.4); roofed('#22262a', 3.7, 8, 11, 13);

  /* ---- walls ---- */
  const side = (c: string, x0: number, z0: number, x1: number, z1: number, y0 = 0, y1 = C, s = c === NAVY ? plain : wall) => { s.tint(c); box(s, x0, y0, z0, x1, y1, z1, 2); };
  side(NAVY, 21.94, -2, 22, 2); side(NAVY, 3.7, -2, 3.74, 0); side(NAVY, 3.7, 0, 3.74, 1.15, 2.4); side(NAVY, 3.7, 1.15, 3.74, 2); side(NAVY, 16, 2, 18.3, 2.06); side(NAVY, 21.3, 2, 22, 2.06); side(NAVY, 18.3, 2, 21.3, 2.06, 2.62); side(NAVY, 18.3, 2, 21.3, 2.06, 0, 0.55); // storage, with a niche in its front
  side('#f0f1ef', 18.3, 2.4, 21.3, 2.45, 0.5, 2.7, plain); side('#ece8de', 18.24, 2, 18.3, 2.45, 0.5, 2.7); side('#ece8de', 21.3, 2, 21.36, 2.45, 0.5, 2.7);
  side('#fff', 15.95, 2, 16, 9, 0, C, rough); side('#fff', 13.6, 9.98, 16, 10.42, 2.44, C, rough); side('#fff', 13.58, 8.02, 14, 10.4, 2.44, C, rough); side('#fff', 15.95, 9, 16, 10, 2.16, C, rough); side('#fff', 15.95, 9.98, 16, 10.42, 0, 2.44, rough); side(NAVY, 15.93, 2, 16.0, 2.12);
  side(CREAM, 11, 8, 13.56, 8.06); side(CREAM, 3.7, 2, 3.74, 2.9); side(CREAM, 3.7, 2.8, 3.74, 8, 0, 1.15); side(CREAM, 3.7, 2.8, 3.74, 8, 2.5);
  for (const [a, y0, y1, b] of [[16, 0, C, 18.4], [18.4, 0, 1.9, 19.8], [18.4, 2.5, C, 19.8], [19.8, 0, C, 22]]) side('#e2e5e3', a, 12.95, b, 12.99, y0, y1, plain); side('#e2e5e3', 21.95, 9, 21.99, 13, 0, C, plain);
  const NIGHT = '#23282b'; side(NIGHT, 3.7, 8, 3.76, 13); side(NIGHT, 3.7, 12.94, 11, 13); side(NIGHT, 10.94, 8.06, 11, 13); side(NIGHT, 3.7, 7.96, 6.95, 8.04, 0, 1.12); side(NIGHT, 3.7, 7.94, 11, 8.06, 2.62);
  dark.tint(BLACK); box(dark, 3.7, 1.12, 7.9, 6.98, 1.17, 8.1);
  for (const [a, b] of [[3.7, 4], [8.6, 8.9], [13.7, 14], [16, 16.3], [21.8, 22]]) side(NAVY, a, -2, b, -1.97); side(NAVY, 3.7, -2, 22, -1.97, 2.7); side(NAVY, 3.7, -2, 14, -1.97, 0, 0.28); side(NAVY, 16, -2, 22, -1.97, 0, 0.28);
  // Two pillars and the beams they carry
  for (const x of [10.5, 13.5]) { side('#fff', x - 0.36, 2.14, x + 0.36, 2.86, 0, C, rough); side('#fff', x - 0.3, 2.8, x + 0.3, 8, 2.52, C, rough); }
  side('#fff', 10.2, 2.2, 16, 2.8, 2.55, C, rough); side(PALE, 3.72, 1.32, 4.1, 1.85);

  /* ---- ceiling of the window room ---- */
  const patch = print.patchwork(); for (const [x, z, t, w] of [[8, -0.15, 0, 3], [14.7, -0.1, Math.PI, 3.4], [19.6, -0.1, 0, 2.6]]) picture(patch, w, 1.75, x, C - 0.03, z, t, { flat: true, frame: OAK, glow: 0.22 });
  for (const [x, z] of SPOTS) { dark.tint('#2a2c30'); box(dark, x - 0.07, C - 0.012, z - 0.07, x + 0.07, C + 0.01, z + 0.07); glow.tint('#ffe2ad'); box(glow, x - 0.042, C - 0.018, z - 0.042, x + 0.042, C - 0.01, z + 0.042); }
  for (const [x, z] of [[9, 4.4], [9.2, 6.6], [12, 5], [6, 5.4], [15, 5.4]]) { put(x, z, 0, () => { dark.tint('#4c4e50').lathe(0, C - 0.02, 0, [[0.16, 0], [0.17, 0.015], [0.17, 0.03]], 20); misc.tint('#232426').lathe(0, C - 0.015, 0, [[0, 0], [0.16, 0]], 20); }); }
  dark.tint(BLACK); box(dark, 7.6, C - 0.12, 3.4, 7.64, C - 0.08, 7.2); for (const z of [3.7, 4.6, 5.8, 6.9]) { dark.pipe([X + 7.62, C - 0.1, Z + z], [X + 7.45, C - 0.3, Z + z], 0.035, 0.045, 10, true); glow.tint('#ffd9a0').pipe([X + 7.45, C - 0.302, Z + z], [X + 7.446, C - 0.305, Z + z], 0.034, 0.034, 10, true); }

  /* ---- Christmas ---- */
  const bow = (y: number, s = 1) => { shine.tint('#b3141c'); for (const k of [-1, 1]) { shine.quad([0, y, 0.02], [k * 0.13 * s, y - 0.06 * s, 0.05], [k * 0.14 * s, y + 0.07 * s, 0.03], [0, y + 0.015, 0.02]); shine.quad([0, y, 0.02], [k * 0.07 * s, y - 0.17 * s, 0.05], [k * 0.03 * s, y - 0.17 * s, 0.06], [-k * 0.01, y - 0.01, 0.02]); } };
  const ball = (r: number): [number, number][] => Array.from({ length: 13 }, (_, i) => [Math.sin((i / 12) * Math.PI) * r, -Math.cos((i / 12) * Math.PI) * r]);
  for (const [x, z, y, r] of [[13.9, 0.9, 2.42, 0.17], [8.8, 1.1, 2.45, 0.16], [6.1, 0.6, 2.5, 0.12], [6.4, 0.7, 2.47, 0.12], [18.9, 1.1, 2.42, 0.17], [9, 5.4, 2.45, 0.13], [12, 4.4, 2.45, 0.13]]) put(x, z, x, () => { shine.tint('#a80f18').lathe(0, y, 0, ball(r), 24); dark.tint('#777').pipe([0, y + r, 0], [0, C, 0], 0.003, 0.003, 4); bow(y + r + 0.03, r * 7); });
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /** Greenery between two spots, with small lights, and with bows or golden balls. */
  const garland = (a: V3, b: V3, kind: 'gold' | 'bow' | 'flowers') => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.ceil(l / 0.035);
    for (let i = 0; i <= n; i++) { const t = i / n, p: V3 = [X + a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.abs(Math.sin((t * l) * 1.4)) * 0.05, Z + a[2] + (b[2] - a[2]) * t], w = 0.07 + rnd() * 0.05;
      for (let k = 0; k < 3; k++) { const u = rnd() * 6.3, v = rnd() * 3 - 1.5, d: V3 = [Math.cos(u) * Math.cos(v) * w, Math.sin(v) * w, Math.sin(u) * Math.cos(v) * w]; leaf.tint(['#1f4a2a', '#2c5a30', '#173a22', '#4b6b46'][Math.floor(rnd() * 4)]); leaf.tri([p[0] - d[2] * 0.22, p[1], p[2] + d[0] * 0.22], [p[0] + d[2] * 0.22, p[1], p[2] - d[0] * 0.22], [p[0] + d[0], p[1] + d[1], p[2] + d[2]]); }
      if (i % 7 === 3) { glow.tint('#ffdf9e'); const q = 0.007, o = (rnd() - 0.5) * 0.1; glow.box(p[0] - q, p[1] + o - q, p[2] + 0.05 - q, p[0] + q, p[1] + o + q, p[2] + 0.05 + q); }
      if (kind === 'gold' && i % 22 === 11) gold.tint('#d8b35a').lathe(p[0], p[1] - 0.1 - rnd() * 0.05, p[2] + 0.05, ball(0.05 + rnd() * 0.035), 14);
      if (kind === 'flowers' && i % 3 === 1) cloth.tint(i % 2 ? '#f0ebe0' : '#c98a8f').lathe(p[0] + (rnd() - 0.5) * 0.12, p[1], p[2] + (rnd() - 0.5) * 0.12, [[0, 0], [0.03, 0.012], [0.042, 0.03], [0.02, 0.024], [0, 0.02]], 7);
      if (kind === 'bow' && i % 5 === 2) shine.tint('#b3141c').lathe(p[0] + (rnd() - 0.5) * 0.14, p[1] + (rnd() - 0.5) * 0.1, p[2] + (rnd() - 0.5) * 0.14, ball(0.017), 6); }
  };
  garland([4, 2.72, -1.86], [13.8, 2.72, -1.86], 'gold'); garland([16.2, 2.72, -1.86], [21.8, 2.72, -1.86], 'gold');
  garland([7, 2.6, 7.88], [11, 2.6, 7.88], 'bow'); garland([7, 2.6, 7.88], [7, 1.3, 7.88], 'bow'); garland([13.98, 2.46, 4.0], [13.98, 1.02, 3.96], 'flowers'); garland([13.6, 2.5, 3.98], [14.0, 2.5, 4.0], 'flowers');

  /* ---- the bar: a long counter towards the tables, a short one towards the smoking door ---- */
  const T = 1.08, slab = (x0: number, z0: number, x1: number, z1: number) => { misc.tint('#3a3936'); box(misc, x0, T, z0, x1, T + 0.055, z1); };
  dark.tint('#191b1f'); box(dark, 6.3, 0, 1.45, 6.88, T, 7.95); box(dark, 4.1, 0, 1.45, 6.3, T, 2.0); slab(6.15, 1.35, 6.97, 7.95); slab(3.75, 1.35, 6.15, 2.08);
  // Its back is open to the smoking area: a shelf to put glasses on, and two stools there
  misc.tint('#3a3936'); box(misc, 2.92, 1.15, 2.86, 3.8, 1.205, 7.74); dark.tint('#17181a'); for (const z of [3, 4.55, 6.1, 7.6]) dark.pipe([X + 3.28, 0.86, Z + z], [X + 2.98, 1.15, Z + z], 0.014, 0.014, 6);
  for (const [z, k] of [[3.3, 3], [4.2, 2], [6.9, 4]]) for (let i = 0; i < k; i++) glass.lathe(X + 3.2 + (i % 2) * 0.1, 1.205, Z + z + i * 0.07, [[0.03, 0], [0.036, 0.11], [0.033, 0.11], [0.027, 0.01]], 10);
  cloth.tint('#33475f'); for (let z = 1.54; z < 7.9; z += 0.72) { box(cloth, 6.88, 0.16, z, 6.895, 0.98, Math.min(7.9, z + 0.62)); } for (let x = 4.2; x < 6.7; x += 0.68) box(cloth, x, 0.16, 1.435, x + 0.6, 0.98, 1.45);
  dark.tint('#1f2023'); box(dark, 3.76, 0, 2.0, 4.5, 0.9, 7.9); misc.tint('#8f9294'); box(misc, 3.76, 0.9, 2.0, 4.54, 0.94, 7.9);
  // Espresso machine at the back, with its cups on top
  put(4.14, 5.4, Math.PI / 2, () => { const h = 0.94; chrome.tint('#d4d7da'); chrome.box(-0.5, h + 0.08, -0.26, 0.5, h + 0.2, 0.26); chrome.box(-0.5, h + 0.2, -0.26, 0.5, h + 0.52, 0.02); chrome.box(-0.5, h + 0.4, 0, 0.5, h + 0.52, 0.22); for (const s of [-0.28, 0, 0.28]) { dark.tint('#222').pipe([s, h + 0.3, 0.13], [s, h + 0.4, 0.13], 0.045, 0.045, 12, true); dark.pipe([s, h + 0.31, 0.15], [s, h + 0.29, 0.36], 0.016, 0.02, 8, true); } for (const s of [-0.42, 0.42]) chrome.pipe([s, h + 0.4, 0.22], [s, h + 0.14, 0.28], 0.008, 0.007, 6); for (let k = 0; k < 16; k++) china.tint('#f3f0ea').lathe(-0.4 + (k % 8) * 0.115, h + 0.52, -0.15 + Math.floor(k / 8) * 0.13, [[0.026, 0], [0.041, 0.05], [0.036, 0.05], [0.02, 0.01]], 10); });
  put(4.14, 6.4, Math.PI / 2, () => { dark.tint('#2a2b2e').box(-0.1, 0.94, -0.16, 0.1, 1.24, 0.16); glass.box(-0.08, 1.24, -0.1, 0.08, 1.45, 0.08); misc.tint('#3a2416').box(-0.07, 1.25, -0.09, 0.07, 1.38, 0.07); });
  put(4.14, 3.5, Math.PI / 2, () => { chrome.tint('#c5c8cb'); chrome.box(-0.35, 0.945, -0.24, 0.35, 0.95, 0.24); chrome.pipe([0, 0.94, -0.2], [0, 1.2, -0.2], 0.014); chrome.pipe([0, 1.2, -0.2], [0, 1.16, 0.02], 0.012); });
  // Taps: chrome arch with the badges of the beers
  put(6.6, 4.35, Math.PI / 2, () => { chrome.tint('#e2e4e6'); const y = T + 0.055; for (const s of [-0.3, 0.3]) { chrome.lathe(s, y, 0, [[0.06, 0], [0.06, 0.015], [0.036, 0.03], [0.036, 0.42]], 18); } chrome.pipe([-0.36, y + 0.42, 0], [0.36, y + 0.42, 0], 0.045, 0.045, 18, true); for (let k = 0; k < 5; k++) { const s = -0.28 + k * 0.14; chrome.tint('#cfd2d5').pipe([s, y + 0.42, 0.04], [s, y + 0.36, 0.1], 0.011, 0.01, 8); china.tint(['#e9e3cf', '#2f6b3a', '#e9e3cf', '#8a2a22', '#24406e'][k]).pipe([s, y + 0.53, 0.035], [s, y + 0.53, 0.05], 0.055, 0.055, 20, true); dark.tint('#222').pipe([s, y + 0.44, 0.03], [s, y + 0.5, 0.04], 0.012); } bow(y + 0.4, 0.8); dark.tint('#2b2c2e').box(-0.36, y, 0.06, 0.36, y + 0.02, 0.2); });
  for (const [z, x, n] of [[3.3, 6.45, 9], [3.62, 6.45, 6]]) for (let k = 0; k < n; k++) china.tint('#f1eee7').lathe(X + x, T + 0.055 + k * 0.02, Z + z, [[0.03, 0], [0.082, 0.014], [0.083, 0.018], [0, 0.006]], 18);
  put(6.5, 2.95, 0, () => { dark.tint('#2f3134').lathe(0, T + 0.055, 0, [[0.09, 0], [0.13, 0.13], [0.125, 0.13], [0.085, 0.01]], 16); });
  put(5.1, 1.7, 0, () => { wood.tint(OAK).box(-0.22, T + 0.056, -0.14, 0.22, T + 0.13, 0.14); });
  // The radio stays where people look for it
  put(6.55, 5.3, Math.PI / 2, () => { const h = T + 0.055; wood.tint('#8a4a2c').box(-0.24, h, -0.12, 0.24, h + 0.26, 0.12); dark.tint('#1c1a18').box(-0.21, h + 0.04, 0.12, 0.04, h + 0.22, 0.125); gold.tint('#d9c08a').pipe([0.14, h + 0.13, 0.12], [0.14, h + 0.13, 0.145], 0.045, 0.04, 16, true); });
  // Black rack over the counter: bottles on it, wine glasses hanging under it
  dark.tint('#17181a'); for (const x of [5.95, 6.4]) { for (const y of [2.0, 2.42]) dark.pipe([X + x, y, Z + 3], [X + x, y, Z + 7.8], 0.012, 0.012, 6); for (const z of [3, 4.6, 6.2, 7.8]) dark.pipe([X + x, 1.98, Z + z], [X + x, C, Z + z], 0.012, 0.012, 6); } for (let z = 3; z < 7.9; z += 0.4) dark.pipe([X + 5.95, 2.0, Z + z], [X + 6.4, 2.0, Z + z], 0.008, 0.008, 5); box(dark, 5.96, 2.0, 3, 6.39, 2.012, 7.8);
  garland([6.42, 2.46, 3], [6.42, 2.46, 7.8], 'bow'); for (const z of [3.2, 5.4, 7.5]) put(6.46, z, Math.PI / 2, () => bow(2.42, 1.1));
  const bottles: { x: number; y: number; z: number; size: number; turn: number }[][] = [[], [], [], [], []], MAKE = [[0.27, 0.031, '#4a2a12', '#d8b04a'], [0.27, 0.031, '#28502c', '#e9e3cf'], [0.31, 0.038, '#cfd8d4', '#3f6a90'], [0.32, 0.037, '#8a5a1c', '#1e1a16'], [0.3, 0.036, '#1d2a20', '#efe8d4']] as const;
  const stand = (k: number, x: number, y: number, z: number, size = 1) => bottles[k].push({ x: X + x, y, z: Z + z, turn: Math.sin(x*11+z*41+y)*2, size: size * (.935 + .063 * Math.sin(x*81 + z*29 + y*47)) });
  for (let k = 0; k < 66; k++) stand((k * 7) % 5, 6.05 + (k % 3) * 0.13, 2.012, 3.08 + k * 0.071, 0.85 + ((k * 5) % 4) * 0.07);
  const stem = new Shape(); stem.lathe(0, 0, 0, [[0.032, 0], [0.004, -0.004], [0.004, -0.075], [0.03, -0.1], [0.034, -0.13], [0.028, -0.17]], 9);
  const glassy = () => new THREE.MeshPhysicalMaterial({ color: '#dfe9ec', roughness: 0.05, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.8 });
  const stems: { x: number; y: number; z: number }[] = []; for (let k = 0; k < 120; k++) stems.push({ x: X + 6.02 + (k % 4) * 0.105, y: 1.985, z: Z + 3.1 + Math.floor(k / 4) * 0.155 }); g.add(many(stem.mesh(glassy(), false, false), stems, false));
  // Bottles of spirits on the back counter, in front of the window to the smoking area
  for (let k = 0; k < 12; k++) stand((k * 3) % 5, 3.88, 0.94, 6.75 + k * 0.095);

  /* ---- shelves with beer between the round tables and the way to the WC ---- */
  /** One stretch along x, l long, looking south from z 0; back: the wall behind it, else one looks through. */
  const beer = (x: number, z: number, turn: number, l: number, back: boolean, rows = [1.06, 1.42, 1.75, 2.08]) => {
    const h = l / 2, D = 0.4, n = Math.max(1, Math.round(l / 1.35)), c = Math.cos(turn), q = Math.sin(turn);
    put(x, z, turn, () => {
      dark.tint('#17191c').box(-h, 0, -D, h, 1.02, -0.02); const doors=Math.round(l/.41);
      for (let k=0;k<doors;k++) {
        const a=-h+k*l/doors, b=a+l/doors;
        tube.tint(k%2?'#39383b':'#343337').box(a+.005,.05,-D-.015,b-.005,.998,-D);
        tube.tint('#88837c').beam(a+.11,-D-.045,b-.11,-D-.045,.017,.91,.924);
        for(const x of [a+.11,b-.11]) tube.box(x-.009,.91,-D-.045,x+.009,.926,-D);
        tube.tint('#696868').beam(a+.11,-.027,b-.11,-.027,.021,.91,.926);
        for(const x of [a+.11,b-.11]) tube.box(x-.009,.91,-.028,x+.009,.926,0);
      }
      wood.tint(OAK); wood.box(-h, 1.02, -D - 0.02, h, 1.06, 0.02); wood.box(-h, 2.38, -D - 0.02, h, 2.44, 0.02); for (const y of rows.slice(1).map((v) => v - 0.03)) wood.box(-h, y, -D + 0.03, h, y + 0.03, -0.02);
      for (let i = 0; i <= n; i++) { const u = -h + 0.03 + (i / n) * (l - 0.06); wood.box(u - 0.03, 1.02, -D - 0.02, u + 0.03, 2.44, 0.02); }
      if (back) plain.tint('#e9e2d0').box(-h, 1.02, -D - 0.02, h, 2.44, -D); glow.tint('#ffcf8a'); for (const y of [...rows.slice(1).map((v) => v - 0.035), 2.375]) glow.box(-h + 0.08, y - 0.006, -0.06, h - 0.08, y, -0.045);
      if (rows.length === 3) for (const y of rows) for (let i = 0; i < n; i++) { const a = -h + (i / n) * l, w = l / n, at = (t: number): V3 => [a + w * t, y + 0.235 - Math.sin(t * Math.PI) * 0.035, -0.005]; cloth.tint('#a58a5e'); for (let k = 0; k < 6; k++) cloth.pipe(at(k / 6), at((k + 1) / 6), 0.007, 0.007, 5); }
    });
    for (let r = 0; r < rows.length; r++) for (let k = 0; k * 0.083 < l - 0.2; k++) { const a = -h + 0.11 + k * 0.083, b = k % 2 ? -0.12 : -0.25; if (Math.abs(((a + h) / (l / n)) % 1 - 0.5) < 0.5 - 0.05 / (l / n)) stand(rows.length === 3 ? (r === 1 ? 0 : 4) : (Math.floor(k / 4) + r * 3 + (k % 7 === 2 ? 1 : 0)) % 5, x + a * c + b * q, rows[r], z + b * c - a * q, rows.length === 3 ? 1.06 : r === 2 ? 0.84 : 0.94); }
  };
  beer(13.98, 6, Math.PI / 2, 3.96, false); const three = [1.06, 1.52, 1.98]; beer(13.98, 9.2, Math.PI / 2, 2.4, true, three); beer(14.93, 10.0, Math.PI, 1.86, true, three);

  /* ---- the niche beside the last table ---- */
  wood.tint(OAK); for (const [a, b, c, d] of [[18.24, 0.5, 18.34, 2.72], [21.26, 0.5, 21.36, 2.72], [18.24, 2.64, 21.36, 2.72], [18.24, 0.5, 21.36, 0.58]]) box(wood, a, b, 1.96, c, d, 2.42); for (const y of [0.98, 1.42, 1.88]) box(wood, 18.34, y, 2.02, 21.26, y + 0.045, 2.4);
  for (let k = 0; k < 9; k++) stand((k * 3 + 1) % 5, 18.55 + k * 0.13, 0.58, 2.24); for (let k = 0; k < 6; k++) stand([4, 3, 4, 2, 4, 1][k], 19.7 + k * 0.12, 1.025, 2.26, 1.02);
  for (let k = 0; k < 9; k++) glass.lathe(X + 18.6 + k * 0.11, 1.466, Z + 2.24, [[0.03, 0], [0.036, 0.1], [0.033, 0.1], [0.027, 0.01]], 10); for (let k = 0; k < 6; k++) stand(4, 19.9 + k * 0.1, 1.465, 2.27, 0.95);
  const sheetOf = (i: number, w: number, h: number, x: number, y: number, z: number, turn: number, tilt = 0) => put(x, z, turn, () => paper.quad([-w / 2, y, 0], [w / 2, y, 0], [w / 2, y + h, -tilt], [-w / 2, y + h, -tilt], [i / 5, 0, (i + 1) / 5, 1]));
  [[0, 18.7], [1, 19.02], [0, 19.34], [1, 20.9]].forEach(([i, x]) => sheetOf(i, 0.27, 0.36, x, 1.93, 2.2, Math.PI, 0.1)); stand(4, 19.62, 1.925, 2.24, 1.1);
  put(20.7, 2.22, Math.PI, () => { const y = 1.025; china.tint('#eceae2').box(-0.2, y, -0.12, 0.2, y + 0.07, 0.16); china.box(-0.18, y + 0.07, -0.12, 0.18, y + 0.13, 0.0); dark.tint('#222').pipe([-0.23, y + 0.15, -0.06], [0.23, y + 0.15, -0.06], 0.022, 0.022, 10, true); for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) dark.box(-0.15 + k * 0.035, y + 0.072, 0.03 + r * 0.04, -0.128 + k * 0.035, y + 0.085, 0.052 + r * 0.04); paper.quad([-0.1, y + 0.15, -0.07], [0.1, y + 0.15, -0.07], [0.1, y + 0.3, -0.1], [-0.1, y + 0.3, -0.1], [0.61, 0, 0.64, 0.1]); });
  const shrub = (x: number, z: number, y: number, r: number, tones: string[], n: number, long: number) => put(x, z, 0, () => { dark.tint('#17181a').lathe(0, y, 0, [[0, 0], [r * 0.75, 0], [r, r * 1.7], [r * 0.9, r * 1.7], [r * 0.85, r * 1.5], [0, r * 1.5]], 18); for (let k = 0; k < n; k++) { const a = k * 2.4, h = y + r * 1.5 + (k / n) * long * 1.1, up = 0.25 + (k / n) * 0.9, l = long * (0.75 + rnd() * 0.3), w = l * 0.13, c = Math.cos(a), s = Math.sin(a), P = (t: number, v: number, e: number): V3 => [c * t - s * v, h + e, s * t + c * v]; leaf.tint(tones[k % tones.length]); const m = l * 0.5; leaf.quad(P(0, -w * 0.3, 0), P(m, -w, m * up), P(m, w, m * up), P(0, w * 0.3, 0)); leaf.tri(P(m, -w, m * up), P(l, 0, l * up * 0.62), P(m, w, m * up)); } if (long > 0.3) misc.tint('#5b3a2e').pipe([0, y + r, 0], [0, y + r * 1.5 + long * 1.1, 0], 0.012, 0.007, 6); });
  shrub(9.72, 1.86, 0, 0.15, ['#5a1c2a', '#3f1520', '#7a2a35', '#4a2a2c'], 17, 0.52); shrub(18.45, 2.22, 1.925, 0.05, ['#3f7a35', '#5a9a45'], 10, 0.1); shrub(21.05, 2.22, 0.58, 0.05, ['#3f7a35', '#5a9a45'], 10, 0.1); shrub(4.05, 1.72, 0, 0.17, ['#2f6238', '#3f7a45', '#25502d'], 16, 0.5);

  /* ---- seats ---- */
  const cushion = (c: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => pad(cloth,c,x0,y0,z0,x1,y1,z1);
  /** Wooden arms around a soft shell. */
  const armchair = (c: string) => { cushion(c, -0.24, 0.36, -0.22, 0.24, 0.45, 0.24); cloth.tint(c); const n = 8, P = (i: number, y: number, r: number): V3 => { const b = -Math.PI * (0.81 - 0.62 * (i / n)); return [Math.cos(b) * r, y, Math.sin(b) * r * 0.95 + 0.02]; };
    for (let i = 0; i < n; i++) { cloth.quad(P(i, 0.5, 0.25), P(i + 1, 0.5, 0.25), P(i + 1, 0.8, 0.3), P(i, 0.8, 0.3)); cloth.quad(P(i + 1, 0.5, 0.29), P(i, 0.5, 0.29), P(i, 0.8, 0.33), P(i + 1, 0.8, 0.33)); cloth.quad(P(i, 0.8, 0.3), P(i + 1, 0.8, 0.3), P(i + 1, 0.8, 0.33), P(i, 0.8, 0.33)); }
    plain.tint('#a87848'); for (const s of [-1, 1]) { plain.pipe([s * 0.29, 0.66, -0.16], [s * 0.3, 0.64, 0.24], 0.02, 0.024, 8, true); plain.pipe([s * 0.3, 0.65, 0.2], [s * 0.27, 0, 0.27], 0.02, 0.014, 8); plain.pipe([s * 0.26, 0.6, -0.2], [s * 0.24, 0, -0.3], 0.02, 0.014, 8); plain.pipe([s * 0.27, 0.34, 0.24], [s * 0.24, 0.34, -0.26], 0.014, 0.014, 6); } };
  /** Slats from end to end, w wide. */
  const bench = (w: number, c: string) => { wood.tint(OAK); for (let k = 0; k < 4; k++) wood.box(-w / 2, 0.36, -0.24 + k * 0.125, w / 2, 0.385, -0.135 + k * 0.125); for (let k = 0; k < 5; k++) { const y = 0.47 + k * 0.095, z = -0.27 - k * 0.012; wood.box(-w / 2, y, z - 0.022, w / 2, y + 0.082, z); } dark.tint(BLACK); for (const s of [-1, 0, 1]) { const x = s * (w / 2 - 0.12); dark.box(x - 0.02, 0, -0.3, x + 0.02, 0.36, -0.26); dark.box(x - 0.02, 0, 0.2, x + 0.02, 0.36, 0.24); dark.box(x - 0.02, 0.32, -0.3, x + 0.02, 0.36, 0.24); dark.beam(x - 0.02, -0.33, x + 0.02, -0.33, 0.03, 0.3, 0.95); } for (let k = 0; k < Math.round(w); k++) cushion(c, -w / 2 + k * (w / Math.round(w)) + 0.015, 0.385, -0.24, -w / 2 + (k + 1) * (w / Math.round(w)) - 0.015, 0.455, 0.24); };
  /** Oak legs, a ring for the feet and a curved wooden back. */
  const tallChair = (c: string) => { const h = 0.72; cloth.tint(c).lathe(0, h - 0.07, 0, [[0, 0], [0.2, 0], [0.22, 0.03], [0.2, 0.065], [0, 0.075]], 20); wood.tint('#cf9c66'); plain.tint('#a87848'); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) plain.pipe([a * 0.13, h - 0.07, b * 0.13], [a * 0.23, 0, b * 0.23], 0.019, 0.013, 8); dark.tint(BLACK); for (let k = 0; k < 20; k++) { const a = (k / 20) * 6.2832, b = ((k + 1) / 20) * 6.2832; dark.pipe([Math.cos(a) * 0.23, 0.27, Math.sin(a) * 0.23], [Math.cos(b) * 0.23, 0.27, Math.sin(b) * 0.23], 0.008, 0.008, 5); }
    const n = 8, P = (i: number, y: number, r: number): V3 => { const a = -Math.PI / 2 + (i / n - 0.5) * 1.75; return [Math.cos(a) * r, y, Math.sin(a) * r]; }; for (let i = 0; i < n; i++) { const e = (k: number) => 0.05 * Math.abs(k / n - 0.5) ** 2 * 4; wood.quad(P(i, h + 0.13 + e(i), 0.215), P(i + 1, h + 0.13 + e(i + 1), 0.215), P(i + 1, h + 0.33 - e(i + 1), 0.225), P(i, h + 0.33 - e(i), 0.225)); wood.quad(P(i + 1, h + 0.13 + e(i + 1), 0.235), P(i, h + 0.13 + e(i), 0.235), P(i, h + 0.33 - e(i), 0.245), P(i + 1, h + 0.33 - e(i + 1), 0.245)); wood.quad(P(i, h + 0.33 - e(i), 0.225), P(i + 1, h + 0.33 - e(i + 1), 0.225), P(i + 1, h + 0.33 - e(i + 1), 0.245), P(i, h + 0.33 - e(i), 0.245)); } wood.box(-0.04, h - 0.05, -0.245, 0.04, h + 0.25, -0.222); };
  const stool = (c: string, wooden: boolean) => {
    const h=.72, s=wooden ? wood : tube, foot=wooden ? .2 : .17;
    cushion(c,-.19,h-.08,-.19,.19,h,.19);
    for (const a of [-1,1]) for (const b of [-1,1]) {
      const x=a*foot, z=b*foot;
      s.tint(wooden ? '#b58552' : '#434448');
      s.pipe([x,.014,z],[a*.15,h-.079,b*.15],wooden?.015:.013,wooden?.02:.014,8);
      s.tint('#252428').pipe([x,0,z],[x,.018,z],.016,.015,7,true);
      s.tint('#49484a').pipe([a*.15,.618,b*.15],[a*.15,.643,b*.15],.018,.018,8);
      if (a>0) {
        s.tint(wooden ? '#af7841' : '#555254');
        const r=foot-(foot-.15)*.34;
        s.pipe([-r,.22,b*r],[r,.22,b*r],.011,.011,8);
        s.pipe([b*r,.23,-r],[b*r,.23,r],.011,.011,8);
      }
    }
  };
  const napkins = (x: number, z: number, y: number, turn: number, c = '#efeeea') => put(x, z, turn, () => { china.tint(c).box(-0.07, y, -0.055, 0.07, y + 0.14, 0.055); china.tint('#fbfaf6').box(-0.05, y + 0.14, -0.015, 0.05, y + 0.165, 0.015); tube.tint('#6c655e').box(-.073,y,-.058,.073,y+.008,.058);
    for(const side of [-1,1]) {
      dark.tint('#403b36').box(-.033,y+.045,side*.056-.001,.033,y+.105,side*.056+.001);
      china.tint('#ddd2b7').box(-.02,y+.072,side*.058-.0005,.02,y+.076,side*.058+.0005);
    }
    for (let i=0;i<5;i++) china.tint(i%2?'#e5dfd5':'#fffbf5').box(-.048,y+.14,i*.006-.014,.049,y+.17+.003*Math.sin(i*5),i*.006-.011);

     });
  const TURN = [0, -Math.PI / 2, Math.PI / 2, Math.PI], TEAL = '#3f6478', YELLOW = '#c99a34', GREEN = '#55665a', PINK = '#c4a294', BROWN = '#4a3a35';
  const ids = new Chairs(world), chair = (t: Table, i: number, draw: () => void) => { const s = t.seats[i], id = ids.idOf(t.id, i), at = { x: s.x, z: s.y, turn: TURN[s.dir] }, go = () => put(s.x - X, s.y - Z, at.turn, draw); if (id === undefined) go(); else keepDrawn(id, all, at, go); };
  for (const t of world.tables) {
    if (t.cafe) continue;
    const x0 = t.x - X, z0 = t.y - Z, cx = x0 + t.w / 2, cz = z0 + t.h / 2, back = t.id >= 10;
    if (t.look === 'booth') {
      wood.tint(back ? '#a98058' : OAK); box(wood, x0 + 0.04, 0.71, z0 + 0.06, x0 + 0.96, 0.755, z0 + 1.94, 1.3); dark.tint(BLACK);
      put(cx, cz, 0, () => { for (const z of [-0.62, 0.62]) { for (const s of [-1, 1]) dark.pipe([s * 0.12, 0.7, z], [s * 0.36, 0, z], 0.032, 0.032, 4); dark.box(-0.2, 0.67, z - 0.035, 0.2, 0.71, z + 0.035); } dark.box(-0.02, 0.62, -0.62, 0.02, 0.66, 0.62); });
      napkins(cx - 0.05, z0 + 0.35, 0.755, 0.4); sheetOf(2, 0.12, 0.17, cx + 0.12, 0.755, z0 + 0.55, 0.5, 0.05); sheetOf(2, 0.12, 0.17, cx + 0.12, 0.755, z0 + 0.5, 0.5 + Math.PI, 0.05);
      for (const s of 'WE') if (onBench(t, s === 'E' ? 1 : 2)) put(s === 'E' ? x0 + 1.3 : x0 - 0.3, cz, s === 'E' ? -Math.PI / 2 : Math.PI / 2, () => bench(1.9, back ? '#5b5f5c' : t.id === 0 ? TEAL : GREEN));
      t.seats.forEach((s, i) => { if (!onBench(t, s.dir)) chair(t, i, () => armchair(back ? ['#7c8076', '#6a6f6a'][i % 2] : i % 2 ? TEAL : YELLOW)); });
    }
    if (t.smoke) {
      wood.tint(OAK); box(wood, x0 + 0.03, 0.71, z0 + 0.05, x0 + t.w - 0.03, 0.755, z0 + 0.95, 1.3); dark.tint(BLACK);
      put(cx, cz, 0, () => { for (const x of [-t.w / 2 + 0.35, t.w / 2 - 0.35]) { for (const s of [-1, 1]) dark.pipe([x, 0.7, s * 0.12], [x, 0, s * 0.36], 0.032, 0.032, 4); dark.box(x - 0.035, 0.67, -0.2, x + 0.035, 0.71, 0.2); } dark.box(-t.w / 2 + 0.35, 0.62, -0.02, t.w / 2 - 0.35, 0.66, 0.02); });
      china.tint('#6f7f84').lathe(X + cx + 0.12, 0.755, Z + cz + 0.05, [[0, 0], [0.055, 0], [0.062, 0.03], [0.05, 0.03], [0.045, 0.008], [0, 0.008]], 16); napkins(x0 + 0.3, cz, 0.755, 0.3);
      put(cx, z0 - 0.35, 0, () => bench(t.w - 0.04, GREEN)); put(cx, z0 + 1.35, Math.PI, () => bench(t.w - 0.04, GREEN));
    }
    if (t.look === 'high') {
      wood.tint(OAK); box(wood, x0 + 0.02, 1.03, z0 + 0.02, x0 + 0.98, 1.075, z0 + 1.98, 1.3); dark.tint(BLACK);
      for (const z of [z0 + 0.14, z0 + 1.8]) { for (const x of [x0 + 0.1, x0 + 0.84]) box(dark, x, 0, z, x + 0.06, 1.03, z + 0.06); box(dark, x0 + 0.1, 0.97, z, x0 + 0.9, 1.03, z + 0.06); box(dark, x0 + 0.1, 0, z, x0 + 0.9, 0.04, z + 0.06); } box(dark, x0 + 0.47, 0.97, z0 + 0.14, x0 + 0.53, 1.03, z0 + 1.86);
      napkins(cx, z0 + 0.4, 1.075, 0.3 + t.id, t.id % 2 ? '#1f2023' : '#efeeea');
      t.seats.forEach((s, i) => chair(t, i, () => (s.dir === 3 ? stool('#2b2c30', false) : tallChair(i % 3 === 1 ? '#8f9a8d' : PINK))));
    }
    if (t.look === 'round') {
      wood.tint('#ca9c65').lathe(X + cx, 1.03, Z + cz, [[0,0],[.466,0],[.473,.004],[.475,.009],[.475,.035],[.473,.041],[.47,.044],[.46,.045]], 36); const top = 1.075, n = 36; for (let k = 0; k < n; k++) { const a = (k / n) * 6.2832, b = ((k + 1) / n) * 6.2832, i = wood.pos.length; wood.tri([X + cx, top, Z + cz], [X + cx + Math.cos(b) * 0.46, top, Z + cz + Math.sin(b) * 0.46], [X + cx + Math.cos(a) * 0.46, top, Z + cz + Math.sin(a) * 0.46]); for (let q = 0; q < 3; q++) { wood.uv[(i / 3 + q) * 2] = wood.pos[i + q * 3] / 1.3; wood.uv[(i / 3 + q) * 2 + 1] = wood.pos[i + q * 3 + 2] / 1.3; } }
      put(cx,cz,.4,()=>{
        tube.tint('#393b40').lathe(0,1.002,0,[[0,0],[.14,0],[.15,.01],[.15,.028]],20);
        for (let k=0;k<3;k++) {
          const a=k*2*Math.PI/3, c=Math.cos(a), sn=Math.sin(a);
          tube.tint('#424346').pipe([c*.34,.012,sn*.34],[c*.09,1.022,sn*.09],.024,.032,12);
          tube.tint('#242428').pipe([c*.34,0,sn*.34],[c*.34,.022,sn*.34],.027,.026,9,true);
          tube.tint('#525054').pipe([c*.26,.33,sn*.26],[Math.cos(a+2.0944)*.26,.33,Math.sin(a+2.0944)*.26],.012,.012,8);
        }
      }); napkins(cx + 0.03, cz - 0.02, 1.075, 0.7 + t.id);
      t.seats.forEach((_, i) => chair(t, i, () => stool([YELLOW, '#5f7382', BROWN][(i + t.id) % 3], (i + t.id) % 3 === 2)));
    }
    if (t.look === 'ledge') {
      misc.tint('#3d3a36'); box(misc, 10.84, 1.03, 2.03, 13.16, 1.075, 2.62); dark.tint(BLACK); for (const x of [10.9, 13.04]) for (const z of [2.1, 2.5]) box(dark, x, 0, z, x + 0.05, 1.03, z + 0.05); for (const z of [2.1, 2.5]) { box(dark, 10.9, 0.24, z, 13.09, 0.29, z + 0.05); box(dark, 10.9, 0.97, z, 13.09, 1.03, z + 0.05); }
      t.seats.forEach((_, i) => chair(t, i, () => { cloth.tint(BROWN).lathe(0, 0.65, 0, [[0, 0], [0.18, 0], [0.195, 0.03], [0.18, 0.065], [0, 0.07]], 20); plain.tint('#8a6440'); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) plain.pipe([a * 0.12, 0.65, b * 0.12], [a * 0.2, 0, b * 0.2], 0.018, 0.013, 8); }));
      // The golden telephone, and a small Santa
      put(12.0, 2.42, Math.PI + 0.25, () => { const y = 1.075; gold.tint('#d7a94e'); gold.lathe(0, y, 0, [[0.115, 0], [0.12, 0.02], [0.07, 0.04], [0.045, 0.1], [0.05, 0.13], [0, 0.135]], 22); gold.pipe([0, y + 0.07, 0.05], [0, y + 0.085, 0.085], 0.055, 0.055, 22, true); dark.tint('#e9dfc6').pipe([0, y + 0.083, 0.082], [0, y + 0.087, 0.09], 0.035, 0.035, 18, true); for (const s of [-1, 1]) { gold.pipe([s * 0.05, y + 0.12, 0], [s * 0.065, y + 0.2, 0], 0.01, 0.014, 8); gold.pipe([s * 0.1, y + 0.215, 0], [s * 0.12, y + 0.165, 0], 0.02, 0.036, 14, true); } gold.pipe([-0.1, y + 0.215, 0], [0.1, y + 0.215, 0], 0.014, 0.014, 10, true); for (let k = 0; k < 16; k++) { const a = k * 1.3; gold.pipe([-0.12 - k * 0.008, y + 0.012 + Math.cos(a) * 0.008, 0.03 + Math.sin(k * 0.4) * 0.05], [-0.128 - k * 0.008, y + 0.012 + Math.cos(a + 1.3) * 0.008, 0.03 + Math.sin(k * 0.4 + 0.4) * 0.05], 0.007, 0.007, 5); } });
      put(12.85, 2.4, Math.PI, () => { const y = 1.075; cloth.tint('#a8232a').lathe(0, y, 0, [[0.09, 0], [0.1, 0.05], [0.06, 0.17], [0, 0.18]], 16); cloth.tint('#e3b99a').lathe(0, y + 0.215, 0, ball(0.045), 14); cloth.tint('#f4f1ea').lathe(0, y + 0.185, 0.02, ball(0.044), 12); cloth.lathe(0, y + 0.245, 0, [[0.05, 0], [0.052, 0.02], [0.04, 0.025]], 14); cloth.tint('#a8232a').lathe(0, y + 0.265, 0, [[0.044, 0], [0, 0.12]], 14); });
    }
  }
  for (const z of [6.75, 7.45]) put(7.24, z, Math.PI / 2, () => stool(BROWN, true)); for (const z of [3.7, 6.5]) put(2.62, z, -Math.PI / 2, () => stool(BROWN, true)); put(21.45, 1.35, 0.7 + Math.PI, () => armchair(TEAL));

  /* ---- on the walls ---- */
  picture(print.abstract(), 0.72, 0.9, 21.92, 1.72, -0.1, -Math.PI / 2, { frame: '#141416' });
  picture(print.graffiti(), 0.95, 1.18, 15.92, 1.62, 5.2, -Math.PI / 2); picture(print.words('ТОАЛЕТ', 256, 72, '#4a2f1f', '#d9b98a', '700 44px Georgia, serif'), 0.36, 0.1, 15.93, 1.72, 3.2, -Math.PI / 2, { frame: '#2e1d13' });
  picture(print.poster(), 1.12, 1.54, 12.05, 1.72, 7.98, Math.PI, { frame: '#5a2422' });
  picture(print.hills(), 1.5, 0.85, 7.6, 1.68, 12.88, Math.PI, { glow: 0.75, frame: '#0f1012' }); picture(print.hills(), 0.5, 0.29, 10.72, 1.45, 7.62, Math.PI, { glow: 0.7, frame: '#0f1012' });
  china.tint('#eceae4'); box(china, 7.1, 2.36, 12.66, 8.1, 2.66, 12.94); dark.tint('#777'); box(dark, 7.14, 2.36, 12.65, 8.06, 2.39, 12.7);
  picture(print.words('EXIT', 256, 96, '#dfeee3', '#176b3a', '800 70px Arial, sans-serif'), 0.4, 0.15, 3.78, 2.56, 0.57, Math.PI / 2, { glow: 0.5, frame: '#cfd2d0' }); sheetOf(3, 0.34, 0.46, 3.76, 1.4, -0.35, Math.PI / 2);
  put(3.98, -0.32, 0, () => { dark.tint('#222').lathe(0, 0, 0, [[0.11, 0], [0.12, 0.5], [0.112, 0.5], [0.105, 0.02]], 16); for (const [a, c] of [[0, '#7a1c22'], [2, '#1d1e22'], [4, '#33414f']] as const) { cloth.tint(c).pipe([Math.cos(a) * 0.05, 0.08, Math.sin(a) * 0.05], [Math.cos(a) * 0.09, 0.78, Math.sin(a) * 0.09], 0.012, 0.035, 8, true); wood.tint('#4b3322').pipe([Math.cos(a) * 0.09, 0.78, Math.sin(a) * 0.09], [Math.cos(a) * 0.1, 0.9, Math.sin(a) * 0.1], 0.011); } });
  put(3.82, -1.2, Math.PI / 2, () => { dark.tint('#8d8f92').box(-0.4, 1.72, 0, 0.4, 1.76, 0.03); for (const [x, c] of [[-0.24, '#24262b'], [0.12, '#33262e']] as const) { cloth.tint(c); cloth.box(x - 0.17, 0.85, 0.01, x + 0.17, 1.62, 0.13); cloth.box(x - 0.09, 1.62, 0.02, x + 0.09, 1.74, 0.09); } });
  // Charging station and flyers beside the pillar
  china.tint('#f0efea'); box(china, 9.36, 0, 2.2, 9.86, 1.32, 2.7); picture(print.charger(), 0.48, 1.24, 9.61, 0.68, 2.19, Math.PI);
  for (const [i, y] of [[4, 1.32], [0, 1.53], [4, 1.74]]) { china.tint(i ? '#eadfe2' : '#cfc6ae'); box(china, 9.46, y, 2.3, 9.8, y + 0.2, 2.62); sheetOf(i, 0.3, 0.19, 9.63, y + 0.005, 2.295, Math.PI); }
  // Black speakers with a white ape on top, as in the corner behind the round tables
  dark.tint('#1b1c1e'); box(dark, 11.08, 0, 7.5, 11.5, 0.55, 7.92); box(dark, 11.12, 0.55, 7.55, 11.46, 1.05, 7.9); put(11.29, 7.72, Math.PI, () => { misc.tint('#33353a'); for (const [y, r] of [[0.28, 0.15], [0.78, 0.12]]) misc.pipe([0, y, 0.2], [0, y, 0.225 - (y > 0.5 ? 0.04 : 0)], r, r * 0.9, 18, true); china.tint('#f4f3ee'); china.lathe(0, 1.05, 0, [[0.1, 0], [0.13, 0.06], [0.1, 0.2], [0.05, 0.24]], 14); china.lathe(0, 1.35, 0.03, ball(0.075), 14); for (const s of [-1, 1]) { china.pipe([s * 0.08, 1.24, 0], [s * 0.15, 1.12, 0.08], 0.034, 0.03, 8, true); china.pipe([s * 0.15, 1.12, 0.08], [s * 0.05, 1.3, 0.1], 0.03, 0.025, 8, true); } });
  // Rack at the way into the dark room
  dark.tint('#17181a'); for (const x of [10.32, 10.96]) for (const z of [7.62, 7.9]) box(dark, x - 0.015, 0, z - 0.015, x + 0.015, 2.6, z + 0.015); for (const y of [0.3, 0.78, 1.22, 1.72, 2.14]) { wood.tint('#bd9468'); box(wood, 10.32, y, 7.62, 10.96, y + 0.03, 7.9); } for (let k = 0; k < 5; k++) stand((k * 2) % 5, 10.42 + k * 0.11, 1.75, 7.76); shrub(10.62, 7.76, 2.17, 0.055, ['#3f7a35', '#2c5a30'], 12, 0.16); china.tint('#e7e0d0'); box(china, 10.45, 0.81, 7.66, 10.8, 0.99, 7.86);
  for (const [x, z, y] of CONES) put(x, z, 0, () => { dark.tint('#141517').lathe(0, y, 0, [[0.17, 0], [0.165, 0.02], [0.05, 0.13], [0.03, 0.2], [0, 0.205]], 24); dark.pipe([0, y + 0.2, 0], [0, C, 0], 0.005, 0.005, 5); dark.lathe(0, C - 0.03, 0, [[0.05, 0], [0.05, 0.03]], 12); glow.tint('#ffdca6').lathe(0, y + 0.02, 0, ball(0.04), 12); });

  // Soft contacts on the shelf boards. Static and batched, so a whole row costs a single draw.
  const contacts = new Shape();
  for (const group of bottles) for (const {x,y,z,size} of group) {
    if (y < 1 || x < X+13.6) continue;
    const r=.068*size, up=y+.001;
    contacts.quad([x-r,up,z+r],[x+r,up,z+r],[x+r,up,z-r],[x-r,up,z-r]);
  }
  const shadow = new THREE.MeshBasicMaterial({map:print.contact(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  g.add(contacts.mesh(shadow,false,false));
  const enamel = bottleMaterial();
  MAKE.forEach(([h,w,body],i) => g.add(many(bottle(h,w,body,i).mesh(enamel,false), bottles[i],false)));

  /* ---- WC: a dark washroom with the wash-basin on the right and a urinal behind a divider on the left; the bright cabin behind the second door ---- */
  const DIM = '#4e5154', LIT = '#dfe1e0', E = 18.95, frame = (x0: number, z0: number, x1: number, z1: number) => { walnut.tint('#85827f'); box(walnut, x0, 0, z0, x1, 2.16, z1, 1); };
  floor.tint('#a9a59d'); lay(floor, 16, 8, 19, 11, 2.4); floor.tint('#e2e4e4'); lay(floor, 18.1, 6.9, E, 8, 2.4); motif.tint('#fff'); lay(motif, 17, 6.9, 18.1, 8, 1.2);
  // Washroom: tiles up to the ceiling, lit only from a lamp in the middle
  slate.tint(DIM); box(slate, E, 0, 8, 19, C, 11, 1.2, 'w'); box(slate, 16, 0, 11, 19, C, 11.05, 1.2, 'n'); box(slate, 16, 0, 8.0, 16.04, C, 9.0, 1.2, 'es'); box(slate, 16, 0, 10, 16.04, C, 11, 1.2, 'en'); box(slate, 16, 2.14, 9, 16.04, C, 10, 1.2, 'ed'); box(slate, 16, 0, 7.96, 18.02, C, 8.04, 1.2, 's'); box(slate, 18.02, 2.14, 7.96, 19, C, 8.04, 1.2, 's');
  plain.tint('#3b3a38'); box(plain, 16, C, 8, 19, C + 0.04, 11, 2, 'd'); plain.tint('#eceeed'); box(plain, 17, C, 6.86, 19, C + 0.04, 8, 2, 'd');
  // Cabin
  pale.tint(LIT); box(pale, 17, 0, 6.86, 19, C, 6.9, 1.2, 's'); box(pale, E, 0, 6.86, 19, C, 8, 1.2, 'w'); box(pale, 16.96, 1.12, 6.86, 17, C, 8, 1.2, 'e'); box(pale, 17, 0, 7.96, 18.02, C, 8.0, 1.2, 'n'); box(pale, 18.02, 2.14, 7.96, 19, C, 8.0, 1.2, 'n');
  motif.tint('#f4f0e8'); box(motif, 16.96, 0, 6.86, 17.02, 1.12, 8, 1.2, 'e'); wood.tint(OAK); box(wood, 16.96, 1.12, 6.9, 17.15, 1.16, 7.96);
  put(17.03, 7.42, Math.PI / 2, () => { // against the tiles, looking east
    china.tint('#f6f5f1').box(-0.2, 0.4, 0, 0.2, 0.8, 0.17); china.box(-0.21, 0.8, -0.005, 0.21, 0.835, 0.185); chrome.tint('#d5d8da').lathe(0, 0.835, 0.09, [[0.03, 0], [0.03, 0.01], [0, 0.012]], 14);
    const ring = (rx: number, rz: number, y: number, cz: number) => Array.from({ length: 25 }, (_, k): V3 => { const a = (k / 24) * Math.PI * 2; return [Math.sin(a) * rx, y, cz + Math.cos(a) * rz * (Math.cos(a) < 0 ? 0.8 : 1)]; });
    const skin = (s: Shape, rows: V3[][]) => { for (let j = 1; j < rows.length; j++) for (let k = 0; k < 24; k++) s.quad(rows[j - 1][k], rows[j - 1][k + 1], rows[j][k + 1], rows[j][k]); };
    skin(china, [ring(0.12, 0.2, 0, 0.3), ring(0.11, 0.18, 0.18, 0.3), ring(0.17, 0.25, 0.33, 0.36), ring(0.19, 0.27, 0.41, 0.38), ring(0.2, 0.28, 0.44, 0.38), ring(0.13, 0.2, 0.445, 0.39), ring(0.1, 0.15, 0.32, 0.38), ring(0.05, 0.07, 0.2, 0.36)]); china.tint('#cfdde2'); skin(china, [ring(0.08, 0.12, 0.24, 0.37), ring(0, 0, 0.24, 0.37)]);
    china.tint('#fbfaf7'); const lid = (rx: number, h: number, z: number) => ring(rx, h / 2, 0, 0).map(([x, , w]): V3 => [x, 0.47 + h / 2 + w, z + (w + h / 2) * -0.12]); skin(china, [lid(0.19, 0.42, 0.24), lid(0.19, 0.42, 0.215)]); skin(china, [lid(0.19, 0.42, 0.24), lid(0.13, 0.3, 0.242)]); china.tint('#e9e8e4'); skin(china, [lid(0.13, 0.3, 0.242), lid(0, 0, 0.23)]); // seat and lid are up
    china.tint('#f1f1ee').box(0.3, 0.03, 0.08, 0.47, 0.34, 0.25); china.lathe(0.385, 0.34, 0.165, [[0.1, 0], [0.09, 0.03], [0, 0.035]], 4); chrome.box(0.35, 0.02, 0.25, 0.42, 0.035, 0.31); china.tint('#fff').lathe(-0.34, 0, 0.12, [[0.05, 0], [0.055, 0.3], [0.03, 0.32]], 12); chrome.pipe([-0.34, 0.3, 0.12], [-0.34, 0.45, 0.12], 0.008); });
  dark.tint('#141517'); box(dark, 17.3, 0.72, 7.86, 17.46, 1.02, 7.97); china.tint('#f7f6f2'); box(china, 17.34, 0.62, 7.9, 17.42, 0.72, 7.91); glow.tint('#f4f7ff'); box(glow, 17.86, C - 0.02, 7.32, 18.14, C - 0.005, 7.6);
  chrome.tint('#9da1a3').lathe(X + 18.55, 0.01, Z + 7.6, [[0.06, 0], [0.06, 0.004], [0, 0.005]], 14); chrome.lathe(X + 17.2, 0.01, Z + 8.5, [[0.06, 0], [0.06, 0.004], [0, 0.005]], 14);
  // The cabin's door stands open, against its east wall
  for (const x of [18.0, 18.93]) frame(x, 7.92, x + 0.07, 8.08); walnut.tint('#85827f'); box(walnut, 18.0, 2.1, 7.92, 19, 2.17, 8.08, 1); walnut.tint('#d8c9b6'); box(walnut, 18.86, 0.01, 7.06, 18.9, 2.08, 7.9, 1); chrome.tint('#c9ccd0'); chrome.pipe([X + 18.86, 1.03, Z + 7.14], [X + 18.8, 1.03, Z + 7.14], 0.009); chrome.pipe([X + 18.8, 1.03, Z + 7.14], [X + 18.8, 1.03, Z + 7.26], 0.009);
  // Urinal, and the divider with patterned tiles
  slate.tint(DIM); box(slate, 16.04, 0, 8.8, 16.92, 1.34, 8.9, 1.2, 'ns'); motif.tint('#cfc6b6'); box(motif, 16.92, 0, 8.79, 16.94, 1.35, 8.91, 1.2); box(motif, 16.04, 1.34, 8.79, 16.94, 1.36, 8.91, 1.2); cloth.tint('#9fb52c'); box(cloth, 16.66, 1.36, 8.77, 16.9, 1.385, 8.93);
  put(16.05, 8.42, Math.PI / 2, () => { china.tint('#eeede9'); china.lathe(0, 0.5, 0.12, [[0.04, 0], [0.15, 0.08], [0.18, 0.2], [0.17, 0.26], [0.13, 0.25], [0.09, 0.12], [0, 0.08]], 22); china.box(-0.17, 0.62, 0, 0.17, 1.16, 0.05); for (const s of [-1, 1]) china.quad([s * 0.17, 0.7, 0.05], [s * 0.17, 0.7, 0.2], [s * 0.13, 1.14, 0.06], [s * 0.15, 1.16, 0.05]); chrome.tint('#cfd2d5').pipe([0, 1.16, 0.03], [0, 1.4, 0.03], 0.012); chrome.lathe(0, 1.4, 0.03, [[0.03, 0], [0.03, 0.05], [0, 0.055]], 12); });
  // Granite top with the basin in the corner, bin below, towels on the wall, soap and mirror
  stone.tint('#fff'); box(stone, 17.4, 0.82, 10.42, E, 0.87, 11, 0.6); box(stone, 17.4, 0.87, 10.97, E, 0.95, 11, 0.6); box(stone, E - 0.02, 0.87, 10.42, E, 0.95, 11, 0.6); wood.tint('#7a4f2c'); box(wood, 17.46, 0, 10.9, 17.5, 0.82, 11); box(wood, 17.42, 0.76, 10.46, E, 0.82, 10.5);
  put(18.55, 10.7, 0, () => { china.tint('#f4f3ee'); const o = [0.27, 0.2], b = [0.22, 0.15], q = [0.25, 0.18], p = (r: number[], y: number): V3[] => [[-r[0], y, -r[1]], [r[0], y, -r[1]], [r[0], y, r[1]], [-r[0], y, r[1]], [-r[0], y, -r[1]]]; const rows = [p(b, 0.87), p(o, 1.0), p(q, 1.0), p([0.17, 0.11], 0.9), p([0, 0], 0.895)]; for (let j = 1; j < rows.length; j++) for (let k = 0; k < 4; k++) china.quad(rows[j - 1][k], rows[j - 1][k + 1], rows[j][k + 1], rows[j][k]);
    chrome.tint('#cfd2d5').pipe([0.1, 0.87, 0.24], [0.1, 1.16, 0.24], 0.013); chrome.pipe([0.1, 1.16, 0.24], [0.07, 1.17, 0.06], 0.011); chrome.pipe([0.1, 1.05, 0.24], [0.16, 1.07, 0.2], 0.007); chrome.lathe(0, 0.9, 0, [[0.024, 0], [0.02, 0.004], [0, 0.002]], 14); });
  const box3 = (x: number, y: number, z: number, turn: number, w: number, h: number, d: number) => put(x, z, turn, () => { china.tint('#f2f3f1').box(-w / 2, y, 0, w / 2, y + h, d); china.box(-w / 2 + 0.02, y + h, 0, w / 2 - 0.02, y + h + 0.02, d - 0.02); dark.tint('#2c3a44').box(-0.012, y + 0.05, d, 0.012, y + 0.05 + h * 0.22, d + 0.002); });
  box3(E, 1.35, 10.55, -Math.PI / 2, 0.27, 0.36, 0.11); china.tint('#fbfbf8'); box(china, E - 0.09, 1.3, 10.46, E - 0.03, 1.35, 10.64); box3(18.12, 1.02, 10.99, Math.PI, 0.1, 0.22, 0.1); chrome.tint('#d3d6d8'); box(chrome, E - 0.03, 1.62, 10.12, E, 1.65, 10.15);
  dark.tint('#17181a').lathe(X + 17.78, 0, Z + 10.66, [[0.14, 0], [0.18, 0.5]], 4); china.tint('#edece6'); china.lathe(X + 17.78, 0.5, Z + 10.66, [[0.2, -0.04], [0.21, 0.05], [0.15, 0.1], [0.12, 0.02]], 4); dark.tint('#222'); box(dark, 17.2, 1.1, 10.98, 17.28, 1.2, 11);
  // Walnut frame of the first door, and what stands on the floor beside it
  frame(15.9, 8.96, 16.08, 9.06); frame(15.9, 9.94, 16.08, 10.02); walnut.tint('#85827f'); box(walnut, 15.9, 2.1, 8.96, 16.08, 2.18, 10.02, 1);
  put(14.9, 9.9, Math.PI, () => { for (const x of [0.02, 0.2]) { shine.tint('#2b2fa0').lathe(x, 0.0, 0, [[0.07, 0], [0.078, 0.03], [0.078, 0.19], [0.028, 0.25], [0.026, 0.27]], 14); gold.tint('#e6d21e').lathe(x, 0.27, 0, [[0.03, 0], [0.03, 0.03], [0, 0.032]], 12); china.tint('#e6e4ee').box(x - 0.045, 0.06, 0.078, x + 0.045, 0.16, 0.081); }
    cloth.tint('#e0b018').box(-0.36, 0.03, -0.05, -0.16, 0.13, 0.05); cloth.pipe([-0.36, 0.08, 0], [-0.5, 0.06, 0], 0.045, 0.035, 12, true); cloth.pipe([-0.2, 0.13, 0], [-0.27, 0.21, 0], 0.016); cloth.pipe([-0.27, 0.21, 0], [-0.36, 0.19, 0], 0.018); dark.tint('#1b1c1e').pipe([-0.5, 0.06, 0], [-0.58, 0.05, 0], 0.045, 0.03, 12, true); shine.tint('#a3202c').lathe(-0.82, 0, 0, [[0.055, 0], [0.06, 0.02], [0.06, 0.08], [0, 0.081]], 14); glass.lathe(-0.82, 0.0, 0, [[0.062, 0], [0.066, 0.18], [0.022, 0.26], [0.02, 0.29]], 14); });

  /* The first door opens for whoever comes near; the mirror works while somebody can look into it */
  const leaf2 = new THREE.Group(); leaf2.userData.moves = true; const door = new Shape().tint('#969390'), knob = new Shape().tint('#c9ccd0'); door.box(-0.02, 0.01, 0, 0.02, 2.09, 0.86, 1); for (const s of [-1, 1]) { knob.pipe([s * 0.02, 1.03, 0.78], [s * 0.07, 1.03, 0.78], 0.009); knob.pipe([s * 0.07, 1.03, 0.78], [s * 0.07, 1.03, 0.66], 0.009); knob.box(s * 0.02 - 0.003, 0.96, 0.76, s * 0.02 + 0.003, 1.1, 0.8); }
  const strip = std({ map: print.walnut(), roughness: 0.55 }); leaf2.add(door.mesh(strip), knob.mesh(std({ roughness: 0.2, metalness: 0.9 }), false)); const disc = new THREE.Mesh(new THREE.CircleGeometry(0.065, 28), new THREE.MeshStandardMaterial({ map: print.plate(), roughness: 0.6 })); disc.rotation.y = -Math.PI / 2; disc.position.set(-0.024, 1.62, 0.43); leaf2.add(disc); leaf2.position.set(X + 16, 0, Z + 9.07); g.add(leaf2);
  let open = 0; const mirror = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.95), new THREE.MeshStandardMaterial({ color: '#39403f', roughness: 0.12, metalness: 0.6 })); mirror.rotation.y = Math.PI; mirror.position.set(X + 18.28, 1.5, Z + 10.985); g.add(mirror); let real: THREE.Object3D | null = null;
  /** who: everybody's place; sharp: this computer can draw the room twice. */
  const tick = (who: { x: number; y: number }[], cam: THREE.Vector3, dt: number, sharp: boolean) => {
    const near = (x: number, z: number) => Math.hypot(x - X - 16, z - Z - 9.5) < 1.45, want = near(cam.x, cam.z) || who.some((p) => near(p.x, p.y)) ? 1 : 0;
    if (open !== want) { open = want > open ? Math.min(1, open + dt * 3.2) : Math.max(0, open - dt * 1.8); leaf2.rotation.y = (open * open * (3 - 2 * open)) * 1.5; leaf2.updateMatrix(); leaf2.updateMatrixWorld(true); }
    const looks = sharp && cam.x > X + 16 && cam.x < X + 19 && cam.z > Z + 7.9 && cam.z < Z + 11;
    if (looks && !real) { real = lookingGlass(mirror.geometry, 768, 560); real.rotation.copy(mirror.rotation); real.position.copy(mirror.position); real.updateMatrix(); g.add(real); real.updateMatrixWorld(true); }
    if (real) real.visible = looks; mirror.visible = !looks;
  };

  const plaster = surface('painted_plaster_wall'), add = (s: Shape, m: THREE.Material, cast = true) => { if (!s.empty) g.add(meshOf(s, s.mesh(m, cast))); };
  add(wall, std({ ...plaster, roughness: 0.9 })); add(rough, std({ ...print.relief(), bumpScale: 1.6, roughness: 0.85 })); add(wood, polish(std({map:print.oak(), normalMap:surface('wood_planks').normalMap, normalScale:new THREE.Vector2(.12,.12), roughness:.34}),.28)); add(plain, std({ roughness: 0.9 })); add(dark, std({ roughness: 0.42, metalness: 0.55 })); add(cloth, upholstery());
  add(tube, polish(std({roughness:.29,metalness:.21,envMapIntensity:1.5}),.68)); add(chrome, std({ roughness: 0.16, metalness: 0.95 })); add(china, std({ roughness: 0.2 })); add(misc, std({ roughness: 0.45 }));
  add(walnut, strip); add(motif, std({ map: print.motifs(), roughness: 0.4 })); add(stone, std({ map: print.granite(), roughness: 0.25 })); const cut = print.slate(); add(slate, std({ map: cut, roughness: 0.45 })); add(pale, std({ map: cut, roughness: 0.4, emissiveMap: cut, emissive: '#fff', emissiveIntensity: 0.16 }));
  add(floor, std({ map: print.slabs(), roughness: 0.55 }), false); add(old, std({ map: print.oldTiles(), roughness: 0.5 }), false); add(gold, std({ roughness: 0.22, metalness: 0.9 })); add(shine, std({ roughness: 0.14, metalness: 0.55 })); add(leaf, std({ roughness: 0.75 }), false); add(paper, std({ map: print.papers(), roughness: 0.8 }), false);
  add(glow, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), false); if (!glass.empty) g.add(glass.mesh(glassy(), false, false));
  const lamps = [...CONES.map(([x, z, y]) => new THREE.Vector3(X + x, y - 0.06, Z + z)), ...SPOTS.filter((_, i) => ![10, 11, 4].includes(i)).map(([x, z]) => new THREE.Vector3(X + x, C - 0.35, Z + z)), new THREE.Vector3(X + 9, 2.4, Z + 5), new THREE.Vector3(X + 12, 2.4, Z + 5)];
  g.add(kitchen()); return { group: g, lamps, tick };
}
