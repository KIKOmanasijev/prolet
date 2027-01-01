/** What stands along the streets around the park and never moves: gates, the chain in front of the post office, sunshades, bollards. The places are in shared/walk.ts. */
import * as THREE from 'three';
import { OX, OY } from '../../shared/world.js';
import { BILLBOARD, BOLLARDS, FENCES, LANE_BOARD, PERGOLA, RIVER_SHADES, RUBBER, SHADES } from '../../shared/walk.js';
import { bend } from './land.js';
import { many, Shape, type V3 } from './shape.js';

export function walk() {
  const g = new THREE.Group(), iron = new Shape(), stone = new Shape(), cloth = new Shape();

  for (const [kind, [ax, ay], [bx, by]] of FENCES) {
    const l = Math.hypot(bx - ax, by - ay), P = (s: number): [number, number] => [ax + OX + ((bx - ax) * s) / l, ay + OY + ((by - ay) * s) / l], beam = (q: Shape, s0: number, s1: number, w: number, y0: number, y1: number) => { const [x0, z0] = P(s0), [x1, z1] = P(s1); q.beam(x0, z0, x1, z1, w, y0, y1, 2); };
    const wings = (s0: number, s1: number, h: number) => {
      stone.tint('#cfc9bb'); for (const s of [s0, s1]) beam(stone, s - 0.16, s + 0.16, 0.32, 0, h + 0.25);
      iron.tint('#3b3e44'); for (const y of [0.15, h * 0.55, h]) beam(iron, s0 + 0.2, s1 - 0.2, 0.05, y - 0.025, y + 0.025); for (let s = s0 + 0.25; s < s1 - 0.2; s += 0.16) beam(iron, s, s + 0.03, 0.03, 0.12, h + 0.08);
    };
    if (kind === 'steel') { iron.tint('#b9bec2'); for (const y of [0.3, 0.55, 0.8, 1.05]) beam(iron, 0, l, y > 1 ? 0.05 : 0.025, y - (y > 1 ? 0.025 : 0.012), y + (y > 1 ? 0.025 : 0.012)); for (let s = 0; s <= l + 0.01; s += l / Math.round(l / 1.6)) { const [x, z] = P(Math.min(s, l)); iron.pipe([x, 0, z], [x, 1.05, z], 0.025, 0.025, 6); } }
    if (kind === 'gate') wings(0.16, l - 0.16, 1.75);
    if (kind === 'wall') { const m = l / 2; stone.tint('#d3ccbc'); beam(stone, 0, m - 1.5, 0.22, 0, 1.7); beam(stone, m + 1.5, l, 0.22, 0, 1.7); wings(m - 1.5, m + 1.5, 1.7); }
    if (kind === 'slabs') for (let s = 0.4; s < l; s += 1.7) {
      stone.tint('#eeece4'); beam(stone, s, s + 1.05, 0.07, 0.12, 0.62); iron.tint('#5b5f66'); const e = Math.min(l, s + 1.7); if (s + 1.4 < l) { const [x, z] = P(s + 1.38); iron.pipe([x, 0, z], [x, 0.85, z], 0.035, 0.035, 6, true); }
      beam(iron, s - 0.3, e - 0.3, 0.025, 0.66, 0.69);
    }
  }

  /* ---- the cafés on the quay: a square shade, a table and four chairs ---- */
  const shade = new Shape(), seats = new Shape(), N = 4;
  seats.tint('#6b6f75').box(-0.28, 0, -0.28, 0.28, 0.1, 0.28); seats.tint('#8a6644').pipe([0, 0, 0], [0, 2.6, 0], 0.035, 0.035, 6); seats.tint('#4a3a2c').box(-0.45, 0.7, -0.45, 0.45, 0.75, 0.45);
  for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2, x = Math.cos(a) * 0.95, z = Math.sin(a) * 0.95, u = Math.cos(a), v = Math.sin(a); seats.tint('#b08d5e').box(x - 0.22, 0.42, z - 0.22, x + 0.22, 0.47, z + 0.22); for (const [i, j] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) seats.box(x + i - 0.018, 0, z + j - 0.018, x + i + 0.018, 0.42, z + j + 0.018, 1, 'nsew'); seats.beam(x + u * 0.21 - v * 0.21, z + v * 0.21 + u * 0.21, x + u * 0.21 + v * 0.21, z + v * 0.21 - u * 0.21, 0.03, 0.47, 0.88); }
  const C = (k: number, y: number, r: number): V3 => { const t = ((k + 0.5) / N) * Math.PI * 2; return [Math.cos(t) * r, y, Math.sin(t) * r]; };
  shade.tint('#efe6cf'); for (let k = 0; k < N; k++) { shade.tri(C(k + 1, 2.2, 1.95), C(k, 2.2, 1.95), [0, 2.68, 0]); shade.quad(C(k + 1, 2, 1.95), C(k, 2, 1.95), C(k, 2.2, 1.95), C(k + 1, 2.2, 1.95)); }
  const soft = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), hard = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), spots = SHADES.slice(RIVER_SHADES.length).map(([x, y], i) => ({ x: x + OX, z: y + OY, turn: 0.17 + (i % 2) * 0.08 }));
  g.add(many(shade.mesh(soft), spots), many(seats.mesh(hard), spots));

  /* ---- the terrace south of Ginger: wooden posts and cream cloth ---- */
  const corner = PERGOLA.map(([x, y]): [number, number] => [x + OX, y + OY]); stone.tint('#6b4a30'); corner.forEach(([x, z], i) => { stone.box(x - 0.08, 0, z - 0.08, x + 0.08, 2.75, z + 0.08); const [u, w] = corner[(i + 1) % 4]; stone.beam(x, z, u, w, 0.1, 2.6, 2.78, 2); });
  cloth.tint('#efe6cf').quad([corner[3][0], 2.8, corner[3][1]], [corner[2][0], 2.8, corner[2][1]], [corner[1][0], 3.1, corner[1][1]], [corner[0][0], 3.1, corner[0][1]]);

  /* ---- the billboard, and the frame with a banner over the bridge of 22ри Октомври ---- */
  { const x = BILLBOARD[0] + OX, z = BILLBOARD[1] + OY; stone.tint('#a9a59b').box(x - 0.35, 0, z - 0.35, x + 0.35, 3, z + 0.35, 2); iron.tint('#4a4d53').beam(x - 1.6, z + 2, x + 1.6, z - 2, 0.25, 3, 5.7); for (const s of [-1, 1]) { const o = 0.14 * s, q = (u: number, y: number): V3 => [x + 1.52 * u + o * 0.78, y, z - 1.9 * u + o * 0.62]; cloth.tint('#c62a26'); if (s > 0) cloth.quad(q(-1, 3.12), q(1, 3.12), q(1, 5.58), q(-1, 5.58)); else cloth.quad(q(1, 3.12), q(-1, 3.12), q(-1, 5.58), q(1, 5.58)); } }
  { const x = OX - 43.4, a = OY - 66.7, b = OY - 60; iron.tint('#5b5f66'); for (const z of [a, b]) for (const d of [-0.18, 0.18]) iron.pipe([x + d, 0, z], [x + d, 4.4, z], 0.05, 0.05, 6); for (const y of [4.1, 4.4]) iron.pipe([x, y, a], [x, y, b], 0.035, 0.035, 5); cloth.tint('#e9e7e0').quad([x - 0.08, 3.3, a + 1.2], [x - 0.08, 3.3, b - 1.2], [x - 0.08, 4.05, b - 1.2], [x - 0.08, 4.05, a + 1.2]); }

  /* ---- bollards; hardly one of them stands straight ---- */
  { const [[ax, ay], [bx, by]] = LANE_BOARD, [x0, z0, x1, z1] = [ax + OX, ay + OY, bx + OX, by + OY], l = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / l, v = (z1 - z0) / l, q = (s: number, y: number): V3 => [x0 + u * s - v * 0.11, y, z0 + v * s + u * 0.11];
    iron.tint('#8f949a').beam(x0, z0, x1, z1, 0.2, 0.7, 3.4); iron.beam(x0, z0, x0 + u * 0.12, z0 + v * 0.12, 0.14, 0, 0.7); iron.beam(x1 - u * 0.12, z1 - v * 0.12, x1, z1, 0.14, 0, 0.7); for (const [c, a, b, lo, hi] of [['#15171b', 0.1, l - 0.1, 0.8, 3.3], ['#35b6e8', 0.35, l - 0.5, 2.75, 3.1], ['#f2f2ee', 0.5, l * 0.55, 1.5, 1.95], ['#d8432a', l * 0.35, l * 0.55, 2.2, 2.4]] as const) { const f = c === '#15171b' ? 0 : 0.01, r = (s: number, y: number): V3 => { const p = q(s, y); return [p[0] - v * f, p[1], p[2] + u * f]; }; cloth.tint(c).quad(r(a, lo), r(b, lo), r(b, hi), r(a, hi)); } }
  const rubber = new Shape(); rubber.tint('#2a2b2d').lathe(0, 0, 0, [[0.11, 0], [0.11, 0.03], [0, 0.04]], 8); for (const [c, a, b] of [['#d8432a', 0.03, 0.42], ['#f0efea', 0.42, 0.5], ['#d8432a', 0.5, 0.57], ['#f0efea', 0.57, 0.65], ['#d8432a', 0.65, 0.75]] as const) rubber.tint(c).pipe([0, a, 0], [0, b, 0], 0.045, 0.045, 7, b === 0.75); g.add(many(rubber.mesh(hard), RUBBER.map(([x, y]) => ({ x: x + OX, z: y + OY, turn: 0 }))));
  const post = new Shape().tint('#6f757c'); post.pipe([0, 0, 0], [0.09, 0.85, 0.02], 0.055, 0.05, 7, true); g.add(many(post.mesh(hard), BOLLARDS.map(([x, y], i) => ({ x: x + OX, z: y + OY, turn: i * 2.4 }))));

  bend(iron); bend(stone); g.add(iron.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.5 })), stone.mesh(hard), cloth.mesh(soft));
  return g;
}
