/** What stands only in the north: goals, baskets, ramps, swings and machines of Бавчалк, tables of the café, the panels of the water works, poles with cables. See shared/upper.ts. */
import { BAV, MACHINES, POLES, RAMPS, SLIDE, spotIn, SWINGS, TABLES, WORKS } from '../../shared/upper.js';
import { heightAt } from '../../shared/heights.js';
import type { Pt } from '../../shared/world.js';
import { levelled } from './land.js';
import type { V3 } from './shape.js';
import { M, type Kit } from './south.js';

const middle = (p: Pt[]): Pt => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
export function uppermarks(k: Kit, mine: (p: Pt) => boolean) {
  const level = (p: Pt, make: () => void) => { if (mine(p)) levelled(k.all, heightAt(...M(p)), make); }, up = (p: Pt, y: number): V3 => { const [x, z] = M(p); return [x, y, z]; };
  /* ---- the pitch: goals of white pipe with a net; the court: two boards ---- */
  for (const [e, b] of [[0.02, 0], [0.98, 1]]) level(spotIn(BAV.big, e, 0.5), () => {
    const g = (o: number, y: number, s = e) => up(spotIn(BAV.big, s, o), y), t = b ? 1.002 : -0.002, [l, r] = [0.43, 0.57]; k.shine.tint('#f4f4f2'); k.shine.pipe(g(l, 0), g(l, 2), 0.05, 0.05, 6); k.shine.pipe(g(r, 0), g(r, 2), 0.05, 0.05, 6); k.shine.pipe(g(l, 2), g(r, 2), 0.05, 0.05, 6);
    k.shine.tint('#c9ccce'); for (let i = 0; i <= 8; i++) k.shine.pipe(g(l + ((r - l) * i) / 8, 2), g(l + ((r - l) * i) / 8, 0, t), 0.012, 0.012, 3); for (let i = 1; i < 6; i++) k.shine.pipe(g(l, 2 - i / 3, e + ((t - e) * i) / 6), g(r, 2 - i / 3, e + ((t - e) * i) / 6), 0.012, 0.012, 3);
  });
  for (const [e, s] of [[0.02, 1], [0.98, -1]]) level(spotIn(BAV.basket, e, 0.5), () => { const g = (d: number, o: number, y: number) => up(spotIn(BAV.basket, e + s * d, 0.5 + o), y); k.shine.tint('#3f5f8a').pipe(g(0, 0, 0), g(0, 0, 3.2), 0.08, 0.08, 8); k.shine.pipe(g(0, 0, 3.2), g(0.035, 0, 3.4), 0.05, 0.05, 6);
    const [a, b] = [g(0.036, -0.05, 0), g(0.036, 0.05, 0)]; k.hard.tint('#eceae4').beam(a[0], a[2], b[0], b[2], 0.06, 2.9, 3.95, 1); const c = g(0.05, 0, 3.05); k.shine.tint('#d8562a').lathe(c[0], 3.03, c[2], [[0.23, 0], [0.24, 0.03]], 12); });
  for (const p of [BAV.big, BAV.basket]) for (const [s, o] of [[0, 0], [0, 1], [1, 0], [1, 1]]) level(spotIn(p, s, o), () => { const a = spotIn(p, s, o), q = spotIn(p, s ? 0.96 : 0.04, o ? 0.94 : 0.06); k.shine.tint('#8d979d').pipe(up(a, 0), up(a, 8), 0.09, 0.06, 7); k.glow.tint('#f4f1e6').pipe(up(a, 7.9), [up(a, 0)[0] * 0.8 + up(q, 0)[0] * 0.2, 7.7, up(a, 0)[2] * 0.8 + up(q, 0)[2] * 0.2], 0.16, 0.16, 6, true); });
  /* ---- skaters: two ramps and a rail ---- */
  RAMPS.forEach((c, i) => level(c, () => { const a = spotIn(BAV.skate, 0.12, i ? 0.98 : 0.02), b = spotIn(BAV.skate, 0.88, i ? 0.98 : 0.02), d = spotIn(BAV.skate, 0.88, i ? 0.7 : 0.3), e = spotIn(BAV.skate, 0.12, i ? 0.7 : 0.3); k.hard.tint('#a9a69c'); const q = [up(a, 1.1), up(b, 1.1), up(d, 0.02), up(e, 0.02)]; k.hard.quad(q[0], q[1], q[2], q[3]); k.hard.quad(q[3], q[2], q[1], q[0]); k.hard.beam(q[0][0], q[0][2], q[1][0], q[1][2], 0.3, -0.3, 1.12, 2);
    k.shine.tint('#6f757a').pipe(q[0], q[1], 0.03, 0.03, 6); }));
  level(middle(BAV.skate), () => { const a = spotIn(BAV.skate, 0.3, 0.42), b = spotIn(BAV.skate, 0.3, 0.6); k.shine.tint('#d8a82a').pipe(up(a, 0.4), up(b, 0.4), 0.04, 0.04, 6); for (const q of [a, b]) k.shine.pipe(up(q, 0), up(q, 0.4), 0.03, 0.03, 5); });
  /* ---- machines in the open air: blue and yellow ---- */
  MACHINES.forEach((c, i) => level(c, () => { const [x, z] = M(c); k.shine.tint('#2f62b0').pipe([x, 0, z], [x, 1.9, z], 0.07, 0.07, 8); k.shine.tint('#e8b82a'); if (i % 2) { k.shine.pipe([x - 0.7, 1.7, z], [x + 0.7, 1.7, z], 0.03, 0.03, 6); k.shine.pipe([x, 0.6, z], [x + 0.8, 0.45, z], 0.04, 0.04, 6); k.hard.tint('#26282b').box(x + 0.6, 0.45, z - 0.2, x + 1, 0.52, z + 0.2); } else for (const s of [-1, 1]) { k.shine.pipe([x + s * 0.12, 1.3, z], [x + s * 0.3, 0.25, z + s * 0.35], 0.03, 0.03, 6); k.hard.tint('#26282b').box(x + s * 0.3 - 0.1, 0.2, z + s * 0.35 - 0.18, x + s * 0.3 + 0.1, 0.25, z + s * 0.35 + 0.18); } }));
  /* ---- the playground: swings and a slide ---- */
  level(middle(SWINGS), () => { const [a, b] = SWINGS, d = (t: number, o: number, y: number): V3 => up([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + o], y); k.shine.tint('#c8322a'); for (const t of [0, 1]) for (const o of [-0.9, 0.9]) k.shine.pipe(d(t, o, 0), d(t, 0, 2.3), 0.05, 0.05, 6); k.shine.tint('#e8b82a').pipe(d(0, 0, 2.3), d(1, 0, 2.3), 0.05, 0.05, 6);
    for (const t of [0.27, 0.73]) { k.shine.tint('#8b9095'); for (const s of [-0.04, 0.04]) k.shine.pipe(d(t + s, 0, 2.3), d(t + s, 0, 0.5), 0.012, 0.012, 4); const q = d(t, 0, 0.48); k.hard.tint('#26282b').box(q[0] - 0.24, 0.46, q[2] - 0.1, q[0] + 0.24, 0.5, q[2] + 0.1); } });
  level(SLIDE, () => { const [x, z] = M(SLIDE); k.shine.tint('#2f62b0'); for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) k.shine.pipe([x + a, 0, z + b], [x + a, 2.4, z + b], 0.05, 0.05, 6); k.hard.tint('#e8b82a').box(x - 0.55, 1.3, z - 0.55, x + 0.55, 1.38, z + 0.55); k.hard.tint('#c8322a').lathe(x, 2.3, z, [[0.95, 0], [0, 0.7]], 4); k.shine.tint('#e8622a').quad([x - 0.25, 0.2, z + 3], [x + 0.25, 0.2, z + 3], [x + 0.25, 1.38, z + 0.5], [x - 0.25, 1.38, z + 0.5]); for (const s of [-0.27, 0.27]) k.shine.pipe([x + s, 0.32, z + 3], [x + s, 1.5, z + 0.5], 0.04, 0.04, 6); });
  /* ---- tables of the café under white umbrellas ---- */
  TABLES.forEach((c) => level(c, () => { const [x, z] = M(c); k.hard.tint('#6a4a34').lathe(x, 0, z, [[0.05, 0], [0.05, 0.7], [0.42, 0.72], [0.42, 0.76], [0, 0.76]], 12); k.shine.tint('#d8d6cc').pipe([x, 0.7, z], [x, 2.3, z], 0.025, 0.025, 5); k.leaf.tint('#efece2').lathe(x, 2.1, z, [[1.35, 0], [0, 0.5]], 8); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.6, u = x + Math.cos(a) * 0.85, v = z + Math.sin(a) * 0.85; k.hard.tint('#8a6a48').box(u - 0.2, 0.4, v - 0.2, u + 0.2, 0.46, v + 0.2); k.hard.beam(u + Math.cos(a) * 0.2 - Math.sin(a) * 0.2, v + Math.sin(a) * 0.2 + Math.cos(a) * 0.2, u + Math.cos(a) * 0.2 + Math.sin(a) * 0.2, v + Math.sin(a) * 0.2 - Math.cos(a) * 0.2, 0.04, 0, 0.9, 1); } }));
  /* ---- solar panels in rows on both halls of the water works ---- */
  for (const p of WORKS) level(middle(p), () => { const q = p[0], l = Math.hypot(p[1][0] - q[0], p[1][1] - q[1]), n = Math.floor(l / 3.2); for (let i = 1; i < n; i++) for (const [o0, o1] of [[0.08, 0.47], [0.53, 0.92]]) { const s = i / n, d = 1.7 / l, a = up(spotIn(p, s, o0), 5.75), b = up(spotIn(p, s, o1), 5.75), c = up(spotIn(p, s + d, o1), 6.45), e = up(spotIn(p, s + d, o0), 6.45); k.shine.tint('#1f3358').quad(a, b, c, e); k.shine.quad(e, c, b, a); } });
  /* ---- poles with their cables: these follow the slope ---- */
  for (const row of POLES) row.forEach((p, i) => { if (!mine(p)) return; const [x, z] = M(p); k.hard.tint('#6f5a44').pipe([x, -0.3, z], [x, 7.4, z], 0.13, 0.09, 7); const n = row[i + 1], b = n ? M(n) : null; k.hard.tint('#5a4a3a').box(x - 0.6, 6.9, z - 0.05, x + 0.6, 7, z + 0.05); if (!b || Math.hypot(b[0] - x, b[1] - z) > 40) return;
    k.hard.tint('#26282b'); for (const o of [-0.5, 0, 0.5]) { let q: V3 = [x + o, 7.02, z]; for (let j = 1; j <= 5; j++) { const t = j / 5, r: V3 = [x + o + (b[0] - x) * t, 7.02 - 2.6 * t * (1 - t), z + (b[1] - z) * t]; k.hard.pipe(q, r, 0.012, 0.012, 3); q = r; } } });
}
