/**
 * What stands and flows in the fields south of the railway: the water of Оризарска Река between its stones, the ditches, the silos of
 * the rice mill with their conveyor, bales of straw. See shared/fields.ts.
 */
import { BALES, EARTH, FORD, ORIZARSKA, RICE, SILOS, WATERWAYS } from '../../shared/fields.js';
import { heightAt } from '../../shared/heights.js';
import type { Pt } from '../../shared/world.js';
import { levelled } from './land.js';
import type { V3 } from './shape.js';
import { M, type Kit } from './south.js';

const dice = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const onFord = ([x, y]: Pt) => { const [[a, b], [c, d]] = FORD, ex = c - a, ey = d - b, t = Math.max(0, Math.min(1, ((x - a) * ex + (y - b) * ey) / (ex * ex + ey * ey))); return Math.hypot(a + ex * t - x, b + ey * t - y) < 2.6; };

/** A band of water along a line; it turns with the bends, so that no gaps open. */
function water(k: Kit, mine: (p: Pt) => boolean, p: Pt[], half: number, color: string, y: number) {
  const n = p.map((q, i): Pt => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  for (let i = 1; i < p.length; i++) { const c = Math.max(1, Math.round(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 4)), at = (s: number, o: number): V3 => { const t = s / c, f = (j: 0 | 1) => p[i - 1][j] + (p[i][j] - p[i - 1][j]) * t + (n[i - 1][j] + (n[i][j] - n[i - 1][j]) * t) * o, [x, z] = M([f(0), f(1)]); return [x, y, z]; };
    for (let s = 0; s < c; s++) { const m: Pt = [p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * (s + 0.5)) / c, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * (s + 0.5)) / c]; if (!mine(m) || onFord(m)) continue; k.mirror.tint(color).quad(at(s, -half), at(s, half), at(s + 1, half), at(s + 1, -half));
      if (half > 2) for (const e of [-1, 1]) for (let j = 0; j < 3; j++) { const v = dice(i * 40 + s, j + e * 5), q = at(s + dice(i * 40 + s, j + 9 + e), e * (half + (v - 0.35) * 1.1)), r = 0.18 + v * 0.42; k.hard.tint(['#8f8a7e', '#a39d90', '#7c786e', '#b0aa9c'][(i + j + s) % 4]).lathe(q[0], -0.12, q[2], [[r, 0], [r * 0.85, r * 0.5], [0, r * 0.72]], 6); } } }
}
/** Rows of cut rice or furrows along the longer side of a field, in pieces that follow the ground. */
function rows(k: Kit, mine: (p: Pt) => boolean, [a, b, c, d]: Pt[], gap: number, wide: number, colors: string[]) {
  const to = (p: Pt, q: Pt, t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = Math.hypot(d[0] - a[0], d[1] - a[1]), n = Math.floor(h / gap), m = Math.max(1, Math.round(l / 9));
  for (let i = 1; i < n; i++) for (let j = 0; j < m; j++) { const at = (s: number, e: number): Pt => to(to(a, d, (i + e) / n), to(b, c, (i + e) / n), 0.02 + 0.96 * s), v = dice(i * 31 + j, a[0]); if (v < 0.08 || !mine(at((j + 0.5) / m, 0))) continue;
    const e = wide / gap / 2, q = [at(j / m, -e), at(j / m, e), at((j + 1 - v * 0.05) / m, e), at((j + 1 - v * 0.05) / m, -e)].map((p): V3 => { const [x, z] = M(p); return [x, 0.035, z]; }); k.hard.tint(colors[(i + j) % colors.length]).quad(q[0], q[1], q[2], q[3]); }
}
export function fieldmarks(k: Kit, mine: (p: Pt) => boolean) {
  water(k, mine, ORIZARSKA, 4.5, '#3a5a54', 0.07); for (const p of WATERWAYS) water(k, mine, p, 1.05, '#40605a', 0.07);
  for (const p of RICE) rows(k, mine, p, 1.5, 0.42, ['#a8925c', '#b39c64', '#9c8854']); for (const p of EARTH) rows(k, mine, p, 1.15, 0.5, ['#6a5540', '#735d46', '#5f4c3a']);
  SILOS.forEach(([x, y, r, h], i) => { if (!mine([x, y])) return; levelled(k.all, heightAt(...M([x, y])), () => { const [X, Z] = M([x, y]); k.shine.tint('#a9aeb1').lathe(X, h, Z, [[r + 0.15, 0], [0.5, r * 0.5], [0.5, r * 0.5 + 0.5], [0, r * 0.5 + 0.6]], 16);
    k.shine.tint(i % 2 ? '#9da3a6' : '#b4b9bb'); for (let z = 1.2; z < h; z += 1.4) k.shine.lathe(X, z, Z, [[r + 0.02, 0], [r + 0.07, 0.05], [r + 0.02, 0.1]], 16); }); });
  // The conveyor over the silos, on a frame at its end
  for (const x of [560, 570.4, 580.8]) { const at: Pt = [x, 520]; if (!mine(at)) continue; levelled(k.all, heightAt(...M(at)), () => { const a = M([x, 494]), b = M([x, 543]); k.shine.tint('#6f7579').beam(a[0], a[1], b[0], b[1], 0.9, 15.4, 16.2, 2); k.shine.tint('#8b9095'); for (const y of [494, 543]) for (const s of [-0.6, 0.6]) { const [X, Z] = M([x + s, y]); k.shine.pipe([X, 0, Z], [X, 15.6, Z], 0.08, 0.08, 6); } }); }
  BALES.forEach(([x, y], i) => { if (!mine([x, y])) return; const [X, Z] = M([x, y]), t = dice(i, 1) * Math.PI, u = Math.cos(t) * 0.6, v = Math.sin(t) * 0.6; k.hard.tint(['#cdb06a', '#c2a25c', '#d6bb78'][i % 3]).pipe([X - u, 0.66, Z - v], [X + u, 0.66, Z + v], 0.72, 0.72, 14); k.hard.tint('#b4954f'); for (const e of [-1, 1]) k.hard.pipe([X + u * e, 0.66, Z + v * e], [X + u * 1.03 * e, 0.66, Z + v * 1.03 * e], 0.7, 0.02, 14); });
}
