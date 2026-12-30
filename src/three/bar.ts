/** Prolet: walls, windows, ceiling, tables, the bar and everything on it. */
import * as THREE from 'three';
import { OX, OY, idx, T, type Prop, type World } from '../../shared/world.js';
import { drawn, model, surface } from './assets.js';
import { many, Shape, type V3 } from './shape.js';
import type { Lit } from './town.js';

export const CEILING = 2.9;
/** Where the lamps hang over the rooms, from Prolet's corner. */
const PENDANTS: [number, number][] = [[-1, 1], [-1, 5.5], [-1, 10], [2.5, 11], [8.5, 10.6], [13.5, 10.6], [8, 0.2], [12.5, 5.5], [18, 5.5], [15, 1], [19.5, 1], [5.5, 4], [5.5, 7.5], [20, 11.4]];

export async function makeBar(world: World, lit: Lit[]) {
  const g = new THREE.Group(), of = (k: string) => world.props.filter((p) => p.kind === k);
  const [plaster, planks, floorWood, stone, brick, chair, stool, lamp, plant1, plant2] = await Promise.all([surface('painted_plaster_wall'), surface('wood_planks'), surface('wood_floor'), surface('large_floor_tiles_02'), surface('stone_wall_04'), model('m/painted_wooden_chair_01.glb'), model('m/metal_stool_01.glb'), model('m/hanging_industrial_lamp.glb'), model('m/potted_plant_01.glb'), model('m/potted_plant_02.glb')]);
  // Inside, the light of the sky is mostly shut out
  const inner = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });
  const wallM = inner({ ...plaster }), wood = inner({ ...planks, roughness: 0.62 }), warm = inner({ ...floorWood, roughness: 0.5 }), tile = inner({ ...stone, roughness: 0.35 }), rough = inner({ ...brick, roughness: 0.95 }), metal = inner({ roughness: 0.35, metalness: 0.85 }), plain = inner({ roughness: 0.5 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#a8c0c4', roughness: 0.03, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 }), porcelain = inner({ roughness: 0.12 });
  const walls = new Shape(), beams = new Shape(), steel = new Shape(), misc = new Shape(), panes = new Shape(), rocks = new Shape(), white = new Shape(), tiles = new Shape(), top = new Shape(), clad = new Shape();
  const X = OX, Z = OY, C = CEILING, OUT = '#f0bd8a', STEEL = '#39424b', IN = '#e2d2b2';

  /* ---- outer walls, with big windows to the street ---- */
  type Gap = [number, number, number, number]; // from, to, sill, head
  /** A wall along x (dir 0) or z (dir 1), t thick, from a to b, with openings that get glass when they have a sill. */
  const wall = (dir: 0 | 1, at: number, t: number, a: number, b: number, gaps: Gap[], y1 = C + 0.5, face = OUT) => {
    const skin = face === OUT ? clad : walls, box = (p: number, q: number, lo: number, hi: number, s = skin, k = 0, m = 2) => { if (q - p < 0.01 || hi - lo < 0.01) return; if (dir) s.box(at + k, lo, p, at + t - k, hi, q, m); else s.box(p, lo, at + k, q, hi, at + t - k, m); };
    skin.tint(face); let c = a;
    for (const [p, q, lo, hi] of [...gaps].sort((u, v) => u[0] - v[0])) {
      box(c, p, 0, y1); box(p, q, 0, lo); box(p, q, hi, y1); c = q;
      if (lo < 0.05) continue;
      steel.tint('#26282c'); const n = Math.max(1, Math.round((q - p) / 1.3)), f = 0.035, mid = t / 2 - 0.04;
      for (let i = 0; i <= n; i++) { const u = p + ((q - p) * i) / n; box(u - f, u + f, lo, hi, steel, mid); }
      box(p, q, lo, lo + 0.07, steel, mid); box(p, q, hi - 0.07, hi, steel, mid); box(p, q, hi - 0.6, hi - 0.55, steel, mid);
      beams.tint('#a07a50'); box(p - 0.05, q + 0.05, lo - 0.05, lo, beams, -0.06);
      if (dir) panes.quad([at + t / 2, lo, p], [at + t / 2, lo, q], [at + t / 2, hi, q], [at + t / 2, hi, p]); else panes.quad([p, lo, at + t / 2], [q, lo, at + t / 2], [q, hi, at + t / 2], [p, hi, at + t / 2]);
      skin.tint(face);
    }
    box(c, b, 0, y1);
    if (face === OUT) { steel.tint(STEEL); for (const u of [a + 0.06, b - 0.06, ...gaps.flatMap(([p, q]) => [p, q])]) box(u - 0.06, u + 0.06, 0, y1, steel, -0.025); box(a, b, 2.62, 2.8, steel, -0.03); box(a, b, 0, 0.12, steel, -0.02); }
  };
  const W: Gap = [0, 0, 0.75, 2.6], win = (a: number, b: number): Gap => [a, b, W[2], W[3]];
  // Tiles -4..-3 are the north wall in depth; the others are one tile thick
  wall(0, Z - 2.5, 0.5, X - 3.5, X + 22.5, [win(X - 2.6, X + 4.2), win(X + 6.2, X + 10.4), [X + 11, X + 13, 0, 2.5], win(X + 13.6, X + 17.2), win(X + 17.9, X + 21.6)]);
  wall(1, X - 3.5, 0.5, Z - 2, Z + 13.4, [win(Z - 1.4, Z + 3.2), win(Z + 4, Z + 8), win(Z + 8.8, Z + 12.2)]);
  wall(0, Z + 13, 0.4, X - 3, X + 22, [win(X - 2, X + 3.6), win(X + 7, X + 10.8), win(X + 11.6, X + 15.6)]);
  wall(1, X + 22, 0.5, Z - 2, Z + 13.4, [win(Z - 1.3, Z + 3), win(Z + 4, Z + 8)]);
  // Between the smoking area and the hall: the door, then the bar with a bridge above it
  wall(1, X + 5.3, 0.4, Z - 2, Z + 13, [[Z - 1, Z + 1, 0, 2.4], [Z + 2, Z + 10, 0, 2.55], win(Z + 10.5, Z + 12.4)], C, IN);
  // WC
  const walled = (x0: number, y0: number, x1: number, y1: number) => { walls.tint(IN); walls.box(X + x0, 0, Z + y0, X + x1, C, Z + y1, 2); };
  walled(17.4, 9.4, 22, 9.6); walled(17.4, 9.6, 17.6, 10.6);
  // A stone corner behind the seats and wood along the lower half of the walls
  rocks.tint('#d6cbb8'); rocks.box(X + 5.7, 0, Z + 12.93, X + 22, C, Z + 13.02, 1.6, 'n');
  beams.tint('#8f6a45');
  for (const [a, b, c, d] of [[5.7, 12.88, 17.4, 12.93], [-3, 12.94, 5.3, 13], [17.33, 9.33, 17.4, 10.6], [17.4, 9.33, 22, 9.4]]) beams.box(X + a, 0, Z + b, X + c, 1.0, Z + d, 1.4);
  beams.tint('#6d4e33'); for (const [a, b, c, d] of [[5.7, 12.84, 17.4, 12.95], [-3, 12.9, 5.3, 13], [17.3, 9.3, 17.42, 10.6], [17.4, 9.3, 22, 9.42]]) beams.box(X + a, 1.0, Z + b, X + c, 1.06, Z + d, 1.4);

  /* ---- ceiling with beams, and the roof ---- */
  walls.tint('#cdbb99').box(X - 3, C, Z - 2, X + 22, C + 0.04, Z + 13, 2, 'd'); beams.tint('#5f432c'); for (let x = -1.6; x < 22; x += 2.45) beams.box(X + x - 0.09, C - 0.22, Z - 2, X + x + 0.09, C, Z + 13, 1.5, 'dew');
  const roof = new Shape().tint('#3a3e44'); roof.box(X - 3.45, C + 0.3, Z - 2.45, X + 22.45, C + 0.52, Z + 13.35, 3); steel.tint(STEEL); for (const [a, b, c, d] of [[-3.7, -2.7, 22.7, -2.45], [-3.7, 13.35, 22.7, 13.6], [-3.7, -2.7, -3.45, 13.6], [22.45, -2.7, 22.7, 13.6]]) steel.box(X + a, C + 0.3, Z + b, X + c, C + 0.95, Z + d, 2);
  // Along the front: slanted steel rails with cream canvas folded between them, half drawn out, and a beam that carries them
  const cloth = new Shape(), rails = [-3.4, 0.9, 5.2, 10.4, 13.6, 17.9, 22.4], zi = Z - 2.55, zo = Z - 4.55, yi = 3.02, yo = 2.55;
  steel.tint(STEEL); steel.box(X - 3.5, yo - 0.16, zo - 0.08, X + 22.5, yo + 0.02, zo + 0.08);
  for (const x of rails) { steel.pipe([X + x, yi, zi], [X + x, yo, zo], 0.055, 0.055, 6); steel.pipe([X + x, 2.1, zi], [X + x, yo - 0.08, zi - 1.1], 0.025, 0.025, 6); }
  rails.slice(1).forEach((b, i) => { const a = rails[i] + 0.06, e = b - 0.06, n = 9, out = [0.75, 0.8, 0.62, 0.9, 0.7, 0.8][i], at = (k: number): V3 => { const t = (k / n) * out; return [0, yi - 0.06 + (yo - yi) * t - (k % 2 ? 0.11 : 0), zi + (zo - zi) * t]; };
    for (let k = 0; k < n; k++) { const [, y0, z0] = at(k), [, y1, z1] = at(k + 1); cloth.tint(k % 2 ? '#d8c8a4' : '#e6d8b6'); cloth.quad([X + e, y1, z1], [X + a, y1, z1], [X + a, y0, z0], [X + e, y0, z0]); }
    const [, y, z] = at(n); cloth.tint('#ddcfad').quad([X + e, y - 0.2, z], [X + a, y - 0.2, z], [X + a, y, z], [X + e, y, z]); });
  // Black planters with marigolds under the windows
  const bloom = new Shape(); for (const [a, b] of [[-2.6, 4.2], [6.2, 10.4], [13.7, 17.1], [18, 21.5]]) { steel.tint('#1d2024').box(X + a, 0.02, Z - 2.92, X + b, 0.42, Z - 2.56); misc.tint('#2e2118').box(X + a + 0.03, 0.4, Z - 2.9, X + b - 0.03, 0.43, Z - 2.58);
    for (let x = a + 0.12, k = 0; x < b - 0.08; x += 0.13, k++) { const z = Z - 2.74 + Math.sin(k * 2.7) * 0.09, h = 0.56 + ((k * 7) % 5) * 0.025; bloom.tint(k % 3 ? '#3f6b2c' : '#55823a').lathe(X + x, 0.42, z, [[0.02, 0], [0.09, 0.05], [0.07, 0.13], [0, 0.16]], 7); if (k % 2) bloom.tint(k % 4 === 1 ? '#f08a1c' : '#e8661a').lathe(X + x, h, z - 0.03, [[0, 0], [0.045, 0.015], [0.04, 0.045], [0, 0.055]], 8); } }
  // The name as on the menus: two lines in a frame
  const name = drawn(512, 512, (c) => { c.fillStyle = '#1f2529'; c.fillRect(0, 0, 512, 512); c.strokeStyle = c.fillStyle = '#e3c589'; c.lineWidth = 12; c.strokeRect(34, 34, 444, 444); c.textAlign = 'center'; c.font = '900 190px "Arial Black", Arial, sans-serif'; for (const [t, y] of [['ПРО', 236], ['ЛЕТ', 422]] as const) c.fillText(t, 256, y, 390); });
  const board = new THREE.MeshStandardMaterial({ map: name, emissiveMap: name, emissive: '#fff', emissiveIntensity: 0.2, roughness: 0.6 }); lit.push({ material: board, day: 0.15, night: 1.3 });
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9).rotateY(Math.PI).translate(X + 12, 4.2, Z - 2.82), board)); steel.tint(STEEL).box(X + 11, 3.2, Z - 2.8, X + 13, 5.2, Z - 2.72);
  // The front door stands open
  for (const s of [0, 1]) { const x = X + (s ? 13 : 11); steel.tint('#2b2420'); steel.box(x - 0.04, 0, Z - 3.45, x + 0.04, 2.45, Z - 3.38); steel.box(x - 0.04, 0, Z - 2.55, x + 0.04, 2.45, Z - 2.48); steel.box(x - 0.04, 2.36, Z - 3.45, x + 0.04, 2.45, Z - 2.5); steel.box(x - 0.04, 0, Z - 3.45, x + 0.04, 0.3, Z - 2.5); panes.quad([x, 0.3, Z - 3.4], [x, 0.3, Z - 2.5], [x, 2.4, Z - 2.5], [x, 2.4, Z - 3.4]); }

  /* ---- floors ---- */
  tiles.tint('#d9c9ad'); for (const [a, b, c, d] of [[-3, -2, 5.3, 2], [-3, 2, 4, 13]]) tiles.quad([X + a, 0.008, Z + d], [X + c, 0.008, Z + d], [X + c, 0.008, Z + b], [X + a, 0.008, Z + b], [0, 0, (c - a) / 2.4, (d - b) / 2.4]);
  tiles.quad([X + 17.6, 0.01, Z + 13], [X + 22, 0.01, Z + 13], [X + 22, 0.01, Z + 9.6], [X + 17.6, 0.01, Z + 9.6], [0, 0, 2.2, 1.9]);

  /* ---- the bar ---- */
  const y = 1.08;
  const front = (a: number, b: number, c: number, d: number) => { walls.tint('#8f8f8d').box(X + a, 0, Z + b, X + c, y, Z + d, 1.2); walls.tint('#a3a3a0').box(X + a - 0.07, y, Z + b - 0.07, X + c + 0.07, y + 0.06, Z + d + 0.07, 1.4); steel.tint('#b08a4a'); };
  front(4.05, 2.1, 6.95, 2.75); front(4.05, 9.1, 6.95, 9.85); front(4.05, 2.75, 4.5, 9.1); front(6.45, 2.75, 6.95, 9.1);
  for (const x of [3.9, 7.1]) { steel.pipe([X + x, 0.2, Z + 2.2], [X + x, 0.2, Z + 9.8], 0.025); for (let z = 2.4; z < 10; z += 1.8) steel.pipe([X + x, 0.2, Z + z], [X + (x < 5 ? 4.05 : 6.95), 0.2, Z + z], 0.015); }
  for (let z = 2.9; z < 9; z += 0.62) for (const [x, s] of [[4.05, -1], [6.95, 1]]) { misc.tint('#6f8a72'); misc.box(X + x - (s < 0 ? 0.03 : 0), 0.3, Z + z, X + x + (s < 0 ? 0 : 0.03), 0.95, Z + z + 0.5, 1); }
  // Espresso machine with two groups
  for (const p of of('espresso')) { const x = p.x, z = p.y - 0.55, h = y + 0.06; steel.tint('#c9ccd0'); steel.box(x - 0.46, h + 0.08, z - 0.26, x + 0.46, h + 0.22, z + 0.26); steel.box(x - 0.46, h + 0.22, z - 0.24, x + 0.46, h + 0.5, z + 0.02); steel.tint('#8f2320').box(x - 0.47, h + 0.36, z + 0.0, x + 0.47, h + 0.5, z + 0.2); steel.tint('#dfe1e4').box(x - 0.44, h + 0.5, z - 0.22, x + 0.44, h + 0.52, z + 0.18); for (const s of [-0.22, 0.22]) { steel.tint('#aeb2b7').pipe([x + s, h + 0.28, z + 0.12], [x + s, h + 0.36, z + 0.12], 0.045, 0.045, 12, true); misc.tint('#1d1512').pipe([x + s, h + 0.29, z + 0.14], [x + s, h + 0.27, z + 0.34], 0.017, 0.02, 8, true); } for (const s of [-0.4, 0.4]) { misc.tint('#222').pipe([x + s, h, z], [x + s, h + 0.08, z], 0.03); steel.tint('#d5d8db').pipe([x + s * 1.02, h + 0.36, z + 0.16], [x + s * 1.02, h + 0.12, z + 0.26], 0.009, 0.007, 6); } for (let k = 0; k < 7; k++) white.tint('#f3f0ea').lathe(x - 0.33 + k * 0.11, h + 0.52, z - 0.05, [[0.025, 0], [0.04, 0.05], [0.042, 0.055], [0.036, 0.055], [0.02, 0.01]], 10); }
  // Beer taps at the south end, and shelves with bottles hanging over the bar
  steel.tint('#d0b060'); for (const s of [-0.5, 0, 0.5]) { const x = X + 5.5 + s; steel.pipe([x, y + 0.06, Z + 9.4], [x, y + 0.42, Z + 9.4], 0.03, 0.03, 10); steel.pipe([x, y + 0.36, Z + 9.4], [x, y + 0.34, Z + 9.25], 0.016); misc.tint(['#2f6b3a', '#8a2a22', '#24406e'][Math.round(s * 2 + 1)]).box(x - 0.03, y + 0.42, Z + 9.38, x + 0.03, y + 0.62, Z + 9.42); }
  beams.tint('#4d3420'); beams.box(X + 5.0, 2.02, Z + 3, X + 6.0, 2.06, Z + 8.8, 1.5); beams.box(X + 5.0, 2.48, Z + 3, X + 6.0, 2.55, Z + 8.8, 1.5); steel.tint('#2b2d30'); for (const z of [3.1, 5.9, 8.7]) for (const x of [5.05, 5.95]) steel.pipe([X + x, 2.02, Z + z], [X + x, C, Z + z], 0.014);
  const bottle = new Shape(), colors = ['#2f5a2c', '#6b3a14', '#c9c4a8', '#7a1f1c', '#1f3f5c', '#a87a24', '#dfe5e2'];
  for (let k = 0; k < 44; k++) { const s = k % 2 ? 5.18 : 5.82, z = 3.25 + Math.floor(k / 2) * 0.255; bottle.tint(colors[(k * 5) % 7]); const h = 0.24 + ((k * 7) % 4) * 0.03; bottle.lathe(X + s, 2.06, Z + z, [[0, 0], [0.037, 0], [0.038, h * 0.6], [0.013, h * 0.78], [0.013, h], [0, h]], 10); bottle.tint('#efe8d4').lathe(X + s, 2.06, Z + z, [[0.0385, h * 0.15], [0.0385, h * 0.5]], 10); }
  for (let k = 0; k < 26; k++) panes.quad([X + 5.36, 2.0, Z + 3.3 + k * 0.21], [X + 5.42, 2.0, Z + 3.3 + k * 0.21], [X + 5.42, 1.88, Z + 3.3 + k * 0.21], [X + 5.36, 1.88, Z + 3.3 + k * 0.21]);
  for (const p of of('side')) { const x = p.x + (p.x < X + 5 ? -0.02 : 0.1), z = p.y - 0.45, h = y + 0.06; // things people leave on a bar
    if (p.v === 1) for (let k = 0; k < 6; k++) white.tint('#f3f0ea').lathe(x, h + k * 0.022, z, [[0.03, 0], [0.075, 0.016], [0.076, 0.02], [0, 0.008]], 16);
    if (p.v === 2) { misc.tint('#c98a3a').lathe(x, h, z, [[0, 0], [0.09, 0], [0.13, 0.08], [0.12, 0.08], [0.08, 0.02]], 14); for (let k = 0; k < 5; k++) misc.tint(k % 2 ? '#e0b83c' : '#b8331f').lathe(x + Math.cos(k * 1.3) * 0.05, h + 0.03, z + Math.sin(k * 1.3) * 0.05, [[0, 0], [0.034, 0.02], [0.036, 0.04], [0, 0.07]], 10); }
    if (p.v === 3) { misc.tint('#6b2d1c').box(x - 0.14, h, z - 0.24, x + 0.14, h + 0.26, z + 0.24); misc.tint('#1c1a18').box(x - 0.15, h + 0.05, z - 0.21, x + 0.15, h + 0.19, z + 0.02); steel.tint('#d9c08a').pipe([x + 0.14, h + 0.12, z + 0.14], [x + 0.165, h + 0.12, z + 0.14], 0.04, 0.036, 14, true); }
    if (p.v === 4) white.tint('#e8e3d6').lathe(x, h, z, [[0.05, 0], [0.05, 0.13], [0.046, 0.13], [0.045, 0.01]], 14);
    if (p.v === 5) { misc.tint('#2a2c30').box(x - 0.12, h, z - 0.15, x + 0.12, h + 0.03, z + 0.15); misc.tint('#17191c').box(x - 0.02, h + 0.03, z - 0.17, x + 0.02, h + 0.3, z + 0.17); }
  }

  /* ---- tables and chairs ---- */
  const seats: { x: number; z: number; turn: number; size: number }[] = [], stools: typeof seats = [];
  for (const t of world.tables) {
    if (t.cafe) continue; // see centre.ts
    const cx = t.x + t.w / 2, cz = t.y + 0.5;
    if (t.tall) { top.tint('#6d4629'); top.pipe([cx, 1.03, cz], [cx, 1.07, cz], 0.36, 0.36, 28, true); steel.tint('#1f2124').pipe([cx, 0.03, cz], [cx, 1.03, cz], 0.035, 0.035, 12); steel.lathe(cx, 0, cz, [[0, 0], [0.26, 0], [0.26, 0.015], [0.05, 0.05]], 24); } else {
      top.tint('#7b5231'); top.box(t.x + 0.02, 0.715, t.y + 0.04, t.x + t.w - 0.02, 0.755, t.y + 0.96, 1.5); steel.tint('#222428');
      for (const x of t.w > 2 ? [t.x + 0.35, t.x + t.w - 0.35] : [cx - 0.55, cx + 0.55]) { steel.box(x - 0.03, 0.03, t.y + 0.46, x + 0.03, 0.72, t.y + 0.54); steel.box(x - 0.04, 0, t.y + 0.14, x + 0.04, 0.03, t.y + 0.86); steel.box(x - 0.03, 0.68, t.y + 0.15, x + 0.03, 0.715, t.y + 0.85); }
    }
    if (t.smoke) { panes.tint('#ffffff'); white.tint('#6f7f84').lathe(cx + 0.12, 0.755, cz + 0.05, [[0, 0], [0.055, 0], [0.062, 0.03], [0.05, 0.03], [0.045, 0.008], [0, 0.008]], 16); }
    for (const s of t.seats) (t.tall ? stools : seats).push({ x: s.x, z: s.y - 0.0, turn: [0, -Math.PI / 2, Math.PI / 2, Math.PI][s.dir], size: t.tall ? 0.87 : 0.97 });
  }
  g.add(many(chair.scene, seats), many(stool.scene, stools));
  // Lamps, plants, bottles
  const hang = PENDANTS.map(([x, z]) => new THREE.Vector3(X + x, 0, Z + z)), lampScene = lamp.scene; lampScene.scale.setScalar(0.7); lampScene.position.y = C + 0.3; g.add(many(lampScene, hang.map((p) => ({ x: p.x, z: p.z })), false));
  const bulb = new THREE.MeshStandardMaterial({ color: '#fff1d0', emissive: '#ffb765', emissiveIntensity: 6 }); g.add(many(new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8).translate(0, C - 0.57, 0), bulb), hang.map((p) => ({ x: p.x, z: p.z })), false));
  const green = of('plant'), pot = (p: Prop) => ({ x: p.x, z: p.y - 0.45, turn: p.x * 2.3 }); g.add(many(plant1.scene, green.filter((p) => p.v === 0).map((p) => ({ ...pot(p), size: 0.95 }))), many(plant2.scene, green.filter((p) => p.v === 1).map((p) => ({ ...pot(p), size: 1.25 }))));

  /* ---- jukebox, board outside, pictures, WC ---- */
  for (const p of of('jukebox')) { const x = p.x, z = p.y - 0.6; misc.tint('#5a2c18').box(x - 0.42, 0, z - 0.3, x + 0.42, 1.2, z + 0.3); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI, b = ((k + 1) / 10) * Math.PI, P = (t: number, d: number): V3 => [x - Math.cos(t) * 0.42, 1.2 + Math.sin(t) * 0.36, z + d]; misc.quad(P(a, 0.3), P(b, 0.3), P(b, -0.3), P(a, -0.3)); misc.tri([x, 1.2, z + 0.3], P(b, 0.3), P(a, 0.3)); }
    const face = drawn(256, 384, (c) => { const q = c.createLinearGradient(0, 0, 256, 384); q.addColorStop(0, '#ff9d3c'); q.addColorStop(0.5, '#e8447a'); q.addColorStop(1, '#3f8cff'); c.fillStyle = q; c.fillRect(0, 0, 256, 384); c.fillStyle = '#20130f'; c.fillRect(26, 26, 204, 332); c.fillStyle = '#ffd98a'; for (let k = 0; k < 9; k++) { c.fillRect(44, 48 + k * 17, 76, 9); c.fillRect(136, 48 + k * 17, 76, 9); } c.fillStyle = '#6d4a34'; for (let k = 0; k < 8; k++) c.fillRect(44, 224 + k * 16, 168, 7); }), m = new THREE.MeshStandardMaterial({ map: face, emissiveMap: face, emissive: '#fff', emissiveIntensity: 0.7 }); g.add(new THREE.Mesh(new THREE.PlaneGeometry(0.66, 1.0).translate(x, 0.72, z + 0.305), m)); }
  for (const p of of('board')) { const x = p.x, z = p.y - 0.4, chalk = drawn(256, 384, (c) => { c.fillStyle = '#1f2723'; c.fillRect(0, 0, 256, 384); c.fillStyle = '#efe9da'; c.textAlign = 'center'; c.font = '700 40px Georgia, serif'; c.fillText('Пролет', 128, 62); c.font = '26px Georgia, serif'; ['Еспресо', 'Макијато', 'Турско кафе', 'Чај', 'Скопско'].forEach((t, i) => c.fillText(t, 128, 130 + i * 46)); }); beams.tint('#7a4e2c'); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.86), new THREE.MeshStandardMaterial({ map: chalk, roughness: 0.9 })); m.position.set(x, 0.56, z + s * 0.16); m.rotation.set(s * -0.2, s > 0 ? 0 : Math.PI, 0, 'YXZ'); if (s < 0) m.rotation.x = -0.2; g.add(m); for (const q of [-0.31, 0.31]) beams.pipe([x + q, 0, z + s * 0.27], [x + q, 1.05, z + s * 0.05], 0.022); } }
  for (const p of of('toilet')) { const x = p.x, z = p.y - 0.5; white.tint('#f4f3ef'); white.lathe(x, 0, z, [[0.13, 0], [0.11, 0.2], [0.2, 0.38], [0.2, 0.42], [0, 0.43]], 20); white.box(x - 0.2, 0.36, z - 0.42, x + 0.2, 0.78, z - 0.2); }
  for (const p of of('sink')) { const x = p.x, z = p.y - 0.55; white.lathe(x, 0, z, [[0.09, 0], [0.07, 0.6], [0.25, 0.75], [0.26, 0.84], [0.22, 0.84], [0.05, 0.74]], 20); steel.tint('#c9ccd0').pipe([x, 0.84, z - 0.2], [x, 1.0, z - 0.2], 0.014); steel.pipe([x, 1.0, z - 0.2], [x, 0.98, z - 0.06], 0.012); panes.box(x - 0.25, 1.2, z - 0.28, x + 0.25, 1.9, z - 0.27, 1, 's'); }
  const wc = drawn(128, 96, (c) => { c.fillStyle = '#23406e'; c.fillRect(0, 0, 128, 96); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 60px Arial, sans-serif'; c.fillText('WC', 64, 70); }); for (const p of of('wall').filter((q) => q.v & 16)) g.add(new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.33).rotateY(Math.PI).translate(p.x, 2.0, p.y - 0.56), new THREE.MeshStandardMaterial({ map: wc })));
  // Old photos of the town: hills, the river, a coffee
  const art = drawn(768, 256, (c) => { for (let i = 0; i < 3; i++) { c.save(); c.translate(i * 256, 0); c.beginPath(); c.rect(0, 0, 256, 256); c.clip(); const s = c.createLinearGradient(0, 0, 0, 256); s.addColorStop(0, ['#e8c58f', '#a9c4cf', '#c9b08c'][i]); s.addColorStop(1, ['#7a5a3a', '#5a7a58', '#6a4a30'][i]); c.fillStyle = s; c.fillRect(0, 0, 256, 256); if (i < 2) for (let k = 0; k < 4; k++) { c.fillStyle = `rgba(${50 - k * 8},${60 - k * 6},${44 - k * 6},${0.4 + k * 0.15})`; c.beginPath(); c.moveTo(0, 256); for (let x = 0; x <= 256; x += 8) c.lineTo(x, 110 + k * 32 + Math.sin(x / (30 + k * 9) + k * 2 + i) * 22); c.lineTo(256, 256); c.fill(); } else { c.fillStyle = '#f5efe2'; c.beginPath(); c.arc(128, 128, 74, 0, 7); c.fill(); c.fillStyle = '#4a2a16'; c.beginPath(); c.arc(128, 128, 54, 0, 7); c.fill(); c.strokeStyle = '#caa27a'; c.lineWidth = 9; c.beginPath(); c.arc(122, 122, 30, 0.6, 5); c.stroke(); } c.restore(); } });
  const pics = new Shape(); const hangs = (x: number, z: number, dx: number, dz: number, i: number, w = 0.9, h = 0.7) => { const px = -dz, pz = dx, a = w / 2, o = 0.035, P = (s: number, v: number, e = o): V3 => [X + x + px * -s * a + dx * e, 1.9 + v * h / 2, Z + z + pz * -s * a + dz * e]; pics.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), [i / 3, 0, (i + 1) / 3, 1]); beams.tint('#2e2018'); beams.beam(X + x - px * a * 1.06, Z + z - pz * a * 1.06, X + x + px * a * 1.06, Z + z + pz * a * 1.06, 0.05, 1.9 - h / 2 - 0.05, 1.9 + h / 2 + 0.05); };
  hangs(17.4, 10, -1, 0, 2); hangs(20.4, 9.4, 0, -1, 0); hangs(16.6, 12.93, 0, -1, 1); hangs(4.4, 13, 0, -1, 1);

  const add = (s: Shape, m: THREE.Material, cast = true) => { if (!s.empty) g.add(s.mesh(m, cast)); };
  const both = plain.clone(); both.side = THREE.DoubleSide;
  add(walls, wallM); add(clad, wood); add(bloom, both); add(beams, wood); add(top, warm); add(steel, metal); add(misc, both); add(rocks, rough); add(white, Object.assign(porcelain, { side: THREE.DoubleSide })); add(tiles, tile, false); add(roof, rough); add(cloth, both); add(bottle, inner({ roughness: 0.12 })); add(pics, new THREE.MeshStandardMaterial({ map: art, roughness: 0.6 }), false);
  const pane = panes.mesh(glass, false, false); pane.renderOrder = 5; g.add(pane);
  void idx; void T;
  return { group: g, lamps: hang.map((p) => new THREE.Vector3(p.x, C - 0.8, p.z)) };
}
