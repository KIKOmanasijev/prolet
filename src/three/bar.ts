/** Prolet from outside: walls, windows, roof, canvas and sign, and the area where people smoke behind clear nylon. The rooms are in inside.ts. */
import * as THREE from 'three';
import { OX, OY, type Prop, type World } from '../../shared/world.js';
import { drawn, model, surface } from './assets.js';
import { furnish, NAVY } from './inside.js';
import { nylon, terrazzo } from './prints.js';
import { many, Shape, type V3 } from './shape.js';
import type { Lit } from './town.js';

export const CEILING = 2.9;
/** Lamps over the tables where people smoke, from Prolet's corner. */
const PENDANTS: [number, number][] = [[-1, -0.5], [-1, 2.5], [-1, 5.5], [-1, 8.5], [-1, 11.5]];

export async function makeBar(world: World, lit: Lit[]) {
  const g = new THREE.Group(), of = (k: string) => world.props.filter((p) => p.kind === k), C = CEILING, X = OX, Z = OY;
  const [plaster, planks, brick, lamp, plant1, plant2] = await Promise.all([surface('painted_plaster_wall'), surface('wood_planks'), surface('stone_wall_04'), model('m/hanging_industrial_lamp.glb'), model('m/potted_plant_01.glb'), model('m/potted_plant_02.glb')]);
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });
  const wood = std({ ...planks, roughness: 0.62 }), rough = std({ ...brick, roughness: 0.95 }), metal = std({ roughness: 0.35, metalness: 0.85 }), both = std({ roughness: 0.5, side: THREE.DoubleSide });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#a8c0c4', roughness: 0.03, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 });
  // Front glazing stays clear head-on and picks up the street as the camera turns.
  glass.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float incidence = 1. - abs(dot(normal, normalize(vViewPosition)));
      diffuseColor.a = mix(opacity, .76, incidence * incidence);
      #include <opaque_fragment>`);
  };
  const walls = new Shape(), clad = new Shape(), beams = new Shape(), steel = new Shape(), misc = new Shape(), panes = new Shape(), sheets = new Shape(), ground = new Shape();
  const OUT = '#f0bd8a', STEEL = '#39424b', FRAME = '#1d1f23';

  /* ---- walls: glass from nearly the floor to the ceiling on the street side ---- */
  type Gap = [number, number, number, number]; // from, to, sill, head
  /** A wall along x (dir 0) or z (dir 1), t thick, from a to b, with openings that get glass when they have a sill. */
  const wall = (dir: 0 | 1, at: number, t: number, a: number, b: number, gaps: Gap[], outside = true, y1 = outside ? C + 0.5 : C, open = false) => {
    const o = dir ? Z : X, w = (dir ? X : Z) + at, skin = outside ? clad : walls, box = (p: number, q: number, lo: number, hi: number, s = skin, k = 0, m = 2) => { if (q - p < 0.01 || hi - lo < 0.01) return; if (dir) s.box(w + k, lo, o + p, w + t - k, hi, o + q, m); else s.box(o + p, lo, w + k, o + q, hi, w + t - k, m); };
    const face = outside ? OUT : NAVY; skin.tint(face); let c = a;
    for (const [p, q, lo, hi] of gaps) {
      box(c, p, 0, y1); box(p, q, 0, lo); box(p, q, hi, y1); c = q;
      if (lo < 0.05) continue;
      steel.tint(FRAME); const n = Math.max(1, Math.round((q - p) / 1.45)), f = 0.03, mid = t / 2 - 0.05, m = w + t / 2;
      for (let i = 0; i <= n; i++) { if (open && i % n) continue; const u = p + ((q - p) * i) / n; box(u - f, u + f, lo, hi, steel, mid); }
      box(p, q, lo, lo + 0.08, steel, mid); box(p, q, hi - 0.08, hi, steel, mid); box(p - 0.02, q + 0.02, lo - 0.04, lo + 0.006, steel, -0.01); box(p - 0.02, q + 0.02, hi - 0.006, hi + 0.04, steel, -0.01);
      if (open) { skin.tint(face); continue; }
      if (dir) panes.quad([m, lo, o + p], [m, lo, o + q], [m, hi, o + q], [m, hi, o + p]); else panes.quad([o + p, lo, m], [o + q, lo, m], [o + q, hi, m], [o + p, hi, m]);
      skin.tint(face);
    }
    box(c, b, 0, y1);
    if (outside) { steel.tint(STEEL); for (const u of [a + 0.06, b - 0.06, ...gaps.flatMap(([p, q]) => [p, q])]) box(u - 0.06, u + 0.06, 0, y1, steel, -0.025); box(a, b, 2.72, 2.86, steel, -0.03); box(a, b, 0, 0.12, steel, -0.02); }
  };
  wall(0, -2.5, 0.5, 3.3, 22.5, [[4, 8.6, 0.28, 2.7], [8.9, 13.7, 0.28, 2.7], [14, 16, 0, 2.5], [16.3, 21.8, 0.28, 2.7]]);
  wall(1, 22, 0.5, -2, 13.4, []); wall(0, 13, 0.4, 3.3, 22, [[4.6, 6.6, 1.9, 2.5], [18.4, 19.8, 1.9, 2.5]]);
  // To the smoking area: the door, and the wide opening behind the bar, which serves both sides
  wall(1, 3.3, 0.4, -2, 13, [[0, 1.15, 0, 2.4], [2.9, 7.7, 1.15, 2.5]], false, C, true);
  steel.tint(FRAME); for (const z of [0, 1.15]) steel.box(X + 3.27, 0, Z + z - 0.04, X + 3.73, 2.44, Z + z + 0.04); steel.box(X + 3.27, 2.36, Z, X + 3.73, 2.44, Z + 1.15);
  { const z = Z + 0.05; steel.box(X + 2.36, 0, z - 0.03, X + 2.44, 2.35, z + 0.03); steel.box(X + 3.22, 0, z - 0.03, X + 3.28, 2.35, z + 0.03); steel.box(X + 2.4, 0, z - 0.03, X + 3.25, 0.25, z + 0.03); steel.box(X + 2.4, 2.27, z - 0.03, X + 3.25, 2.35, z + 0.03); panes.quad([X + 2.4, 0.25, z], [X + 3.25, 0.25, z], [X + 3.25, 2.3, z], [X + 2.4, 2.3, z]); }

  /* ---- where people smoke: steel posts with thick see-through nylon between them ---- */
  const film = (ax: number, az: number, bx: number, bz: number) => {
    const l = Math.hypot(bx - ax, bz - az), bays = Math.round(l / 1.6), ux = (bx - ax) / l, uz = (bz - az) / l;
    for (let i = 0; i <= bays; i++) { const d = (i / bays) * l, x = X + ax + ux * d, z = Z + az + uz * d; steel.tint(FRAME).box(x - 0.04, 0, z - 0.04, x + 0.04, C + 0.3, z + 0.04); }
    for (const [lo, hi, w] of [[0, 0.1, 0.1], [2.76, 2.88, 0.1], [1.02, 1.05, 0.04]]) steel.beam(X + ax, Z + az, X + bx, Z + bz, w, lo, hi);
    // The nylon hangs in folds, so each strip catches the light a little differently
    const n = bays * 9, P = (i: number, y: number): V3 => { const d = (i / n) * l, k = i % 9 ? Math.sin(i * 2.3) * 0.022 + Math.sin(i * 0.9) * 0.018 : 0; return [X + ax + ux * d - uz * k, y, Z + az + uz * d + ux * k]; };
    for (let i = 0; i < n; i++) sheets.quad(P(i, 0.08), P(i + 1, 0.08), P(i + 1, 2.8), P(i, 2.8), [(i / n) * l / 1.7, 0, ((i + 1) / n) * l / 1.7, 1.5]);
  };
  film(-3.3, -2.3, 3.3, -2.3); film(-3.3, -2.3, -3.3, 13.2); film(-3.3, 13.2, 3.3, 13.2);
  ground.quad([X - 3.4, 0.008, Z + 13.3], [X + 3.3, 0.008, Z + 13.3], [X + 3.3, 0.008, Z - 2.5], [X - 3.4, 0.008, Z - 2.5], [0, 0, 4.5, 10.5]);
  walls.tint('#3b4046').box(X - 3.3, C, Z - 2.4, X + 3.3, C + 0.04, Z + 13.2, 2, 'd'); beams.tint('#5f432c'); for (let z = -1.6; z < 13; z += 1.85) beams.box(X - 3.3, C - 0.18, Z + z - 0.06, X + 3.3, C, Z + z + 0.06, 1.5, 'dns');

  /* ---- roof ---- */
  const roof = new Shape().tint('#3a3e44'); roof.box(X - 3.45, C + 0.3, Z - 2.45, X + 22.45, C + 0.52, Z + 13.35, 3); steel.tint(STEEL); for (const [a, b, c, d] of [[-3.7, -2.7, 22.7, -2.45], [-3.7, 13.35, 22.7, 13.6], [-3.7, -2.7, -3.45, 13.6], [22.45, -2.7, 22.7, 13.6]]) steel.box(X + a, C + 0.3, Z + b, X + c, C + 0.95, Z + d, 2);
  // Along the front: slanted steel rails with cream canvas folded between them, half drawn out, and a beam that carries them
  const cloth = new Shape(), rails = [-3.4, 0.9, 5.2, 9.5, 13.6, 16.4, 22.4], zi = Z - 2.55, zo = Z - 4.55, yi = 3.02, yo = 2.55;
  steel.tint(STEEL); steel.box(X - 3.5, yo - 0.16, zo - 0.08, X + 22.5, yo + 0.02, zo + 0.08);
  for (const x of rails) { steel.pipe([X + x, yi, zi], [X + x, yo, zo], 0.055, 0.055, 6); steel.pipe([X + x, 2.1, zi], [X + x, yo - 0.08, zi - 1.1], 0.025, 0.025, 6); }
  rails.slice(1).forEach((b, i) => { const a = rails[i] + 0.06, e = b - 0.06, n = 9, out = [0.75, 0.8, 0.62, 0.9, 0.7, 0.8][i], at = (k: number): V3 => { const t = (k / n) * out; return [0, yi - 0.06 + (yo - yi) * t - (k % 2 ? 0.11 : 0), zi + (zo - zi) * t]; };
    for (let k = 0; k < n; k++) { const [, y0, z0] = at(k), [, y1, z1] = at(k + 1); cloth.tint(k % 2 ? '#6e6052' : '#7b6c5c'); cloth.quad([X + e, y1, z1], [X + a, y1, z1], [X + a, y0, z0], [X + e, y0, z0]); }
    const [, y, z] = at(n); cloth.tint('#2f2925').quad([X + e, y - 0.2, z], [X + a, y - 0.2, z], [X + a, y, z], [X + e, y, z]); });
  // Black planters with marigolds under the windows
  const bloom = new Shape(); for (const [a, b] of [[-2.6, 2.8], [4.3, 8.4], [9.1, 13.3], [16.7, 21.5]]) { steel.tint('#1d2024').box(X + a, 0.02, Z - 2.92, X + b, 0.42, Z - 2.56); misc.tint('#2e2118').box(X + a + 0.03, 0.4, Z - 2.9, X + b - 0.03, 0.43, Z - 2.58);
    for (let x = a + 0.12, k = 0; x < b - 0.08; x += 0.13, k++) { const z = Z - 2.74 + Math.sin(k * 2.7) * 0.09, h = 0.56 + ((k * 7) % 5) * 0.025; bloom.tint(k % 3 ? '#3f6b2c' : '#55823a').lathe(X + x, 0.42, z, [[0.02, 0], [0.09, 0.05], [0.07, 0.13], [0, 0.16]], 7); if (k % 2) bloom.tint(k % 4 === 1 ? '#f08a1c' : '#e8661a').lathe(X + x, h, z - 0.03, [[0, 0], [0.045, 0.015], [0.04, 0.045], [0, 0.055]], 8); } }
  // The name on the roof as on the real front: white letters in one line, a beer glass cut out of the О, a fork out of the Л
  const name = drawn(1024, 224, (c) => { c.fillStyle = '#fff'; const r = (...b: number[]) => { for (let i = 0; i < b.length; i += 4) c.fillRect(b[i], b[i + 1], b[i + 2], b[i + 3]); }, poly = (...p: number[]) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); }, round = (x: number, y: number, w: number, h: number, q: number | number[]) => { c.beginPath(); c.roundRect(x, y, w, h, q); c.fill(); };
    r(12, 12, 150, 44, 12, 12, 50, 200, 112, 12, 50, 200); r(186, 12, 50, 200); round(186, 12, 146, 128, [0, 60, 60, 0]); round(352, 12, 150, 200, 66); poly(566, 12, 622, 12, 680, 212, 508, 212); r(700, 12, 50, 200, 700, 12, 134, 44, 700, 90, 118, 42, 700, 168, 134, 44); r(852, 12, 160, 44, 907, 12, 50, 200);
    c.globalCompositeOperation = 'destination-out'; round(236, 54, 48, 44, [0, 20, 20, 0]); round(394, 42, 66, 34, 16); poly(396, 62, 458, 62, 450, 122, 446, 186, 408, 186, 404, 122);
    r(574, 96, 7, 40, 586, 96, 7, 40, 598, 96, 7, 40, 610, 96, 7, 40); round(574, 128, 43, 26, [0, 0, 13, 13]); r(588, 150, 15, 62); });
  const board = new THREE.MeshStandardMaterial({ map: name, emissiveMap: name, emissive: '#fff', emissiveIntensity: 0.2, roughness: 0.6, alphaTest: 0.5, side: THREE.DoubleSide }); lit.push({ material: board, day: 0.15, night: 1.3 });
  for (const d of [0, 0.02, 0.04, 0.06]) g.add(new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.006).rotateY(Math.PI).translate(X + 15, 3.76, Z - 2.88 + d), board));
  // The front door stands open
  for (const s of [0, 1]) { const x = X + (s ? 16 : 14); steel.tint('#2b2420'); steel.box(x - 0.04, 0, Z - 3.45, x + 0.04, 2.45, Z - 3.38); steel.box(x - 0.04, 0, Z - 2.55, x + 0.04, 2.45, Z - 2.48); steel.box(x - 0.04, 2.36, Z - 3.45, x + 0.04, 2.45, Z - 2.5); steel.box(x - 0.04, 0, Z - 3.45, x + 0.04, 0.3, Z - 2.5); panes.quad([x, 0.3, Z - 3.4], [x, 0.3, Z - 2.5], [x, 2.4, Z - 2.5], [x, 2.4, Z - 3.4]); }

  const hang = PENDANTS.map(([x, z]) => new THREE.Vector3(X + x, 0, Z + z)), lampScene = lamp.scene; lampScene.scale.setScalar(0.7); lampScene.position.y = C + 0.3; g.add(many(lampScene, hang.map((p) => ({ x: p.x, z: p.z })), false));
  const bulb = new THREE.MeshStandardMaterial({ color: '#fff1d0', emissive: '#ffb765', emissiveIntensity: 6 }); g.add(many(new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8).translate(0, C - 0.57, 0), bulb), hang.map((p) => ({ x: p.x, z: p.z })), false));
  const green = of('plant'), pot = (p: Prop) => ({ x: p.x, z: p.y - 0.45, turn: p.x * 2.3 }); g.add(many(plant1.scene, green.filter((p) => p.v === 0).map((p) => ({ ...pot(p), size: 0.95 }))), many(plant2.scene, green.filter((p) => p.v === 1).map((p) => ({ ...pot(p), size: 1.25 }))));
  for (const p of of('board')) { const x = p.x, z = p.y - 0.4, chalk = drawn(256, 384, (c) => { c.fillStyle = '#1f2723'; c.fillRect(0, 0, 256, 384); c.fillStyle = '#efe9da'; c.textAlign = 'center'; c.font = '700 40px Georgia, serif'; c.fillText('Пролет', 128, 62); c.font = '26px Georgia, serif'; ['Еспресо', 'Макијато', 'Турско кафе', 'Чај', 'Скопско'].forEach((t, i) => c.fillText(t, 128, 130 + i * 46)); }); beams.tint('#7a4e2c'); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.86), new THREE.MeshStandardMaterial({ map: chalk, roughness: 0.9 })); m.position.set(x, 0.56, z + s * 0.16); m.rotation.set(s * -0.2, s > 0 ? 0 : Math.PI, 0, 'YXZ'); if (s < 0) m.rotation.x = -0.2; g.add(m); for (const q of [-0.31, 0.31]) beams.pipe([x + q, 0, z + s * 0.27], [x + q, 1.05, z + s * 0.05], 0.022); } }

  const add = (s: Shape, m: THREE.Material, cast = true) => { if (!s.empty) g.add(s.mesh(m, cast)); };
  add(walls, std({ ...plaster })); add(clad, wood); add(bloom, both); add(beams, wood); add(steel, metal); add(misc, both); add(roof, rough); add(cloth, both); add(ground, std({ map: terrazzo(), roughness: 0.4 }), false);
  const pane = panes.mesh(glass, false, false); pane.renderOrder = 5; g.add(pane);
  const film_ = sheets.mesh(new THREE.MeshPhysicalMaterial({ map: nylon(), transparent: true, roughness: 0.12, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5 }), false, false); film_.renderOrder = 6; g.add(film_);
  const rooms = furnish(world, C); g.add(rooms.group);
  return { group: g, tick: rooms.tick, lamps: [...rooms.lamps, ...hang.map((p) => new THREE.Vector3(p.x, C - 0.8, p.z))] };
}
