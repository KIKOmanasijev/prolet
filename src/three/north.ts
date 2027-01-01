/** What stands between the houses north of the centre and is not a house: the two medieval towers, the minaret, the roofs and tables of the market, benches, the plates of the bridges, the pencils at the school. See shared/north.ts. */
import { heightAt } from '../../shared/heights.js';
import { BRIDGES, OLD_WALL, STALLS } from '../../shared/north.js';
import { NORTH_BENCHES, SOUTH_BUILDINGS } from '../../shared/south.js';
import type { Pt } from '../../shared/world.js';
import { levelled } from './land.js';
import type { V3 } from './shape.js';
import { M, type Kit } from './south.js';

const middle = (p: Pt[]): Pt => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const STONES = ['#a89a80', '#9c8e76', '#b3a68c', '#8f836d', '#aba088'];

export function northmarks(k: Kit, mine: (p: Pt) => boolean, done: Set<string>) {
  const level = (at: Pt, make: () => void) => levelled(k.all, heightAt(...M(at)), make);
  /* ---- the towers: square, of rough stone, no roof, a high door and slits ---- */
  for (const [id, h] of [['w184307286', 17.5], ['w184313963', 14]] as [string, number][]) {
    const p = SOUTH_BUILDINGS.find(([n]) => n === id)?.[1]; if (!p || !mine(middle(p))) continue; done.add(id);
    const q = p.map(M), c = middle(q);
    level(middle(p), () => {
      for (let i = 0; i < 4; i++) {
        const a = q[i], b = q[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (t: number, y: number, out = 0): V3 => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, d = Math.hypot(x - c[0], z - c[1]) || 1, f = 1 + out / d; return [c[0] + (x - c[0]) * f, y, c[1] + (z - c[1]) * f]; };
        // Courses of stone, each a little different; the top is broken
        const rows = Math.round(h / 0.7), n = Math.max(4, Math.round(l / 1.1));
        for (let r = -2; r < rows; r++) for (let s = 0; s < n; s++) {
          const v = (r * 7 + s * 13 + i * 5 + (r * s) % 3 + 40) % STONES.length, y0 = r * (h / rows), y1 = Math.min(h - ((s * 5 + i * 3) % 4) * 0.22, (r + 1) * (h / rows)); if (y1 <= y0) continue;
          k.hard.tint(STONES[v]).quad(at(s / n, y0), at((s + 1) / n, y0), at((s + 1) / n, y1), at(s / n, y1));
        }
        k.hard.tint('#1d1a17'); for (const y of [h * 0.42, h * 0.68]) k.hard.quad(at(0.48, y, 0.06), at(0.52, y, 0.06), at(0.52, y + 1.3, 0.06), at(0.48, y + 1.3, 0.06));
        if (i === 1) { k.hard.tint('#1d1a17').quad(at(0.42, 3.4, 0.06), at(0.58, 3.4, 0.06), at(0.58, 5.4, 0.06), at(0.42, 5.4, 0.06)); }
      }
      const t = h - 1; k.hard.tint('#7d725f').quad([q[0][0], t, q[0][1]], [q[1][0], t, q[1][1]], [q[2][0], t, q[2][1]], [q[3][0], t, q[3][1]]);
    });
  }
  /* ---- the mosque: a white minaret with a pointed grey roof ---- */
  const minaret: Pt = [-198.6, -1001.4]; if (mine(minaret)) level(minaret, () => {
    const [x, z] = M(minaret); k.hard.tint('#f2f1ec').lathe(x, -0.4, z, [[1.5, 0], [1.5, 6], [1.15, 7.2], [1.1, 19], [1.75, 20], [1.75, 21.2], [1, 21.2], [0.95, 25], [1.15, 25.2]], 14);
    k.shine.tint('#8a9196').lathe(x, 24.8, z, [[1.2, 0], [0.7, 2.4], [0, 6.4]], 14); k.shine.tint('#d8b44a').pipe([x, 31, z], [x, 32.2, z], 0.06, 0.02, 6);
  });
  /* ---- the market: concrete tables with orange sides, grey corrugated roofs on posts ---- */
  for (const [x0, y0, a, b] of STALLS) if (mine([x0, y0])) level([x0, y0], () => {
    const [x, z] = M([x0, y0]);
    for (const o of [-1.5, 1.5]) { k.hard.tint('#c9c6bd').box(x + o - 0.5, 0.82, z - a + 0.3, x + o + 0.5, 0.92, z + a - 0.3); for (let s = -a + 0.4, i = 0; s < a; s += 2.2, i++) k.hard.tint(i % 3 === 2 ? '#34463a' : '#c9592e').box(x + o - 0.44, 0, z + s - 0.08, x + o + 0.44, 0.82, z + s + 0.08); }
    k.shine.tint('#7f858a'); for (let s = -a + 0.3; s <= a; s += (2 * a - 0.6) / 4) k.shine.pipe([x, 0, z + s], [x, 3.1, z + s], 0.07, 0.07, 6);
    for (const [u, v] of [[-b, 0], [0, b]]) for (let s = -a, i = 0; s < a; s += 0.5, i++) { const e = Math.min(a, s + 0.5); k.shine.tint(i % 2 ? '#8d9397' : '#a3a9ac').quad([x + u, u ? 2.75 : 3.25, z + s], [x + v, v ? 2.75 : 3.25, z + s], [x + v, v ? 2.75 : 3.25, z + e], [x + u, u ? 2.75 : 3.25, z + e]); }
    // What is sold there
    const FRUIT = ['#c8322a', '#e8902a', '#5f9a3a', '#e8d04a', '#7a2f5a', '#f0e6d0']; for (const o of [-1.5, 1.5]) for (let s = -a + 1, i = Math.round(a); s < a - 1; s += 1.05, i++) { if (i % 4 === 3) continue; k.hard.tint('#8a6a45').box(x + o - 0.4, 0.92, z + s, x + o + 0.4, 1.04, z + s + 0.8); k.hard.tint(FRUIT[(i * 5 + (o > 0 ? 2 : 0)) % FRUIT.length]).box(x + o - 0.34, 1.02, z + s + 0.06, x + o + 0.34, 1.14, z + s + 0.74); }
  });
  /* ---- the old wall in the grove: field stone with courses of red brick, broken at the top ---- */
  if (mine(OLD_WALL[0])) level([(OLD_WALL[0][0] + OLD_WALL[1][0]) / 2, (OLD_WALL[0][1] + OLD_WALL[1][1]) / 2], () => {
    const [x0, z0] = M(OLD_WALL[0]), [x1, z1] = M(OLD_WALL[1]), n = 11, w = (z1 - z0) / n, C = 0.32, TOP = [2.6, 3.1, 3.5, 3.9, 4, 3.8, 4, 3.7, 3.3, 3.2, 2.3];
    for (let s = 0; s < n; s++) for (let r = -1; r * C < TOP[s]; r++) { const brick = r % 5 === 3, e = ((s * 3 + r * 5 + 10) % 4) * 0.025; k.hard.tint(brick ? '#a5543a' : STONES[(r * 7 + s * 13 + 20) % STONES.length]).box(x0 + e, r * C, z0 + s * w, x1 - e, Math.min(TOP[s], (r + 1) * C), z0 + (s + 1) * w, 1, s && s < n - 1 ? 'uew' : 'unsew'); }
  });
  /* ---- long red-brown benches above the river ---- */
  for (const q of NORTH_BENCHES) if (mine([q.x, q.y])) level([q.x, q.y], () => {
    const [x, z] = M([q.x, q.y]), u = q.ux * 0.95, v = q.uy * 0.95; k.hard.tint('#8a4a34').beam(x - u, z - v, x + u, z + v, 0.46, 0.4, 0.47, 1); k.hard.beam(x - u - q.uy * 0.24, z - v + q.ux * 0.24, x + u - q.uy * 0.24, z + v + q.ux * 0.24, 0.06, 0.6, 0.9, 1); k.hard.tint('#4a4c4f'); for (const t of [-0.8, 0.8]) k.hard.beam(x + u * t - 0.04, z + v * t, x + u * t + 0.04, z + v * t, 0.4, 0, 0.4, 1);
  });
  /* ---- below the bridges: the plate one walks on, and two girders ---- */
  for (const [p, w] of BRIDGES) if (mine(middle(p))) { const [a, b] = [M(p[0]), M(p[1])], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; k.hard.tint('#9a968c').beam(a[0], a[1], b[0], b[1], w, -0.45, -0.06, 4); k.hard.tint('#6f6b63'); for (const s of [-0.3, 0.3]) k.hard.beam(a[0] + nx * w * s, a[1] + nz * w * s, b[0] + nx * w * s, b[1] + nz * w * s, 0.45, -1, -0.45, 4); }
  /* ---- the fence of the school: coloured pencils ---- */
  const PEN = ['#d8322a', '#e8902a', '#f0d03a', '#4f9a3a', '#2f6fb0', '#7a3a8a']; for (let i = 0; i < 56; i++) { const s: Pt = [-154.6 - i * 0.034, -876.6 - i * 0.68]; if (i > 24 && i < 31) continue; if (mine(s)) level(s, () => { const [x, z] = M(s); k.hard.tint(PEN[i % 6]).lathe(x, 0, z, [[0.13, 0], [0.13, 1.25]], 6); k.hard.tint('#e8cfa0').lathe(x, 1.25, z, [[0.13, 0], [0.03, 0.22], [0, 0.28]], 6); }); }
}
