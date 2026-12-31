/**
 * What stands in the west and is not a house: Споменик на слободата with its mosaics, the painted wall below it, the stadium with its stand,
 * the pool and the slide, the tennis nets, the water in the canal, the graves, the slanted glass of Малена, a tower for the church. See shared/west.ts.
 */
import { heightAt } from '../../shared/heights.js';
import { WEST_REAL } from '../../shared/west-data.js';
import { GRAVES, MONUMENT, MOSAICS, MURAL, NET, PITCH, POOL, SLIDE, STAND, TENNIS, WEST_CANAL, WEST_LANDS, WEST_STREETS } from '../../shared/west.js';
import type { Pt } from '../../shared/world.js';
import { levelled } from './land.js';
import type { V3 } from './shape.js';
import { M, type Kit } from './south.js';

const middle = (p: Pt[]): Pt => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length], dice = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Figures in red, ochre and black on cream, as they wind over the walls there. u along the wall, v up, both in metres. */
function mosaic(u: number, v: number, n: number) {
  const a = Math.sin(u * 1.1 + Math.sin(v * 1.9 + n) * 1.4) + Math.cos(v * 2.3 - Math.sin(u * 0.8) * 1.7), b = Math.abs(a), c = Math.sin(u * 2.9 + v * 1.3 + n * 2);
  return b < 0.2 ? '#231e1b' : a > 1.15 ? '#a5362a' : a > 0.55 ? (c > 0 ? '#c98f3a' : '#a5362a') : a < -1.1 ? '#7a5236' : c > 0.75 ? '#3f5a58' : '#d9c7a0';
}
/** Whatever part of a street this is on: there the canal runs below it. */
const covered = (x: number, y: number) => WEST_STREETS.some(([w, , p]) => p.some((b, i) => { if (!i) return false; const a = p[i - 1]; if (Math.max(a[0], b[0]) < x - 9 || Math.min(a[0], b[0]) > x + 9 || Math.max(a[1], b[1]) < y - 9 || Math.min(a[1], b[1]) > y + 9) return false; const ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(a[0] + ex * t - x, a[1] + ey * t - y) < w / 2 + 2; }));

export function westmarks(k: Kit, mine: (p: Pt) => boolean) {
  if (!GRAVES.length) return;
  const level = (at: Pt, make: () => void) => { if (mine(at)) levelled(k.all, heightAt(...M(at)), make); };
  /* ---- the monument: curved walls of concrete around a light stage, pylons between them ---- */
  level(MONUMENT, () => {
    const [cx, cz] = M(MONUMENT), P = (r: number, t: number, y: number): V3 => [cx + Math.cos(t) * r, y, cz + Math.sin(t) * r];
    const arc = (r: number, a: number, b: number, y0: number, y1: number, d: number, picture: boolean, seed = 0) => {
      const n = Math.max(6, Math.round((b - a) * r / 0.42)), rows = picture ? Math.round((y1 - y0 - 0.5) / 0.4) : 0; k.hard.tint('#a39e92');
      for (let i = 0; i < n; i++) { const s = a + ((b - a) * i) / n, e = a + ((b - a) * (i + 1)) / n; k.hard.tint('#a39e92').quad(P(r, e, y0), P(r, s, y0), P(r, s, y1), P(r, e, y1)); k.hard.tint('#8f8a7f').quad(P(r + d, s, y0), P(r + d, e, y0), P(r + d, e, y1), P(r + d, s, y1)); k.hard.tint('#b5b0a4').quad(P(r, e, y1), P(r, s, y1), P(r + d, s, y1), P(r + d, e, y1));
        for (let j = 0; j < rows; j++) { const v0 = y0 + 0.4 + j * 0.4, u = (s - a) * r; k.hard.tint(mosaic(u, v0, seed)).quad(P(r - 0.03, e, v0), P(r - 0.03, s, v0), P(r - 0.03, s, v0 + 0.4), P(r - 0.03, e, v0 + 0.4)); } }
      for (const [t, f] of [[a, 1], [b, -1]]) { const q = [P(r, t, y0), P(r + d, t, y0), P(r + d, t, y1), P(r, t, y1)]; k.hard.tint('#9a958a'); if (f > 0) k.hard.quad(q[0], q[1], q[2], q[3]); else k.hard.quad(q[1], q[0], q[3], q[2]); }
    };
    MOSAICS.forEach(([r, a, b, h, art], i) => arc(r, a, b, -0.6, h, art ? 0.7 : 0.55, art, i * 3));
    arc(11.45, 1.28, 1.86, 4.3, 6.4, 0.75, true, 7); // the relief on top of the middle one
    for (const [r, t, h] of [[12, 0.84, 5.4], [12, 2.3, 5.4], [15, 0.05, 4.2], [15, 0.79, 4.2], [15, 2.35, 4.2], [15, 3.09, 4.2]]) { const [x, , z] = P(r, t, 0), c = Math.cos(t), s = Math.sin(t); k.hard.tint('#aaa599').beam(x - c * 0.9, z - s * 0.9, x + c * 0.9, z + s * 0.9, 1.1, -0.6, h, 2); k.hard.tint('#989388').beam(x + c * 0.1, z + s * 0.1, x + c * 0.95, z + s * 0.95, 1.14, h, h + 0.7, 2); }
    k.hard.tint('#d8c9b4').lathe(cx, 0, cz, [[8.2, -0.4], [8.2, 0.28], [0, 0.29]], 40); // the stage
    for (const [t, r] of [[3.9, 13], [5.5, 13]]) for (let i = 0; i < 26; i++) { const a = i * 2.399, q = Math.sqrt(i / 26) * 3.2, [x, , z] = P(r, t, 0); k.leaf.tint(i % 3 ? '#4a6a30' : '#7a8a3c').lathe(x + Math.cos(a) * q, 0, z + Math.sin(a) * q, [[0.3, 0], [0.4, 0.2], [0, 0.45]], 5); }
  });
  /* ---- the wall with the paintings, and the basket on its yard ---- */
  { const [a, b] = MURAL, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 0.6), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, S = ['#3f7fc0', '#7a3f9a', '#d8527a', '#e8c23a', '#2f9a7a', '#17181a', '#e86a2a', '#c8dcec'];
    if (mine(a)) for (let i = 0; i < n; i++) { const p = M([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]), q = M([a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n]); k.hard.tint('#c98a6a').beam(p[0], p[1], q[0], q[1], 0.3, -0.4, 2.1, 1);
      if (i > 5) for (let j = 0; j < 5; j++) { const u = i * 0.6, w = Math.floor(i / 11), c = Math.sin(u * 1.7 + j * 1.3 + w * 5) + Math.cos(j * 2.1 - u * 0.9 + w); const o = 0.17; k.hard.tint(Math.abs(c) < 0.22 ? S[5] : S[(w * 3 + (c > 0.9 ? 1 : c > 0 ? 0 : c < -1 ? 7 : 2)) % 8]).quad([p[0] + nx * -o, 0.1 + j * 0.38, p[1] - ny * o], [q[0] + nx * -o, 0.1 + j * 0.38, q[1] - ny * o], [q[0] + nx * -o, 0.48 + j * 0.38, q[1] - ny * o], [p[0] + nx * -o, 0.48 + j * 0.38, p[1] - ny * o]); } }
    level([-397, -410], () => { const [x, z] = M([-398.6, -412]); k.shine.tint('#6f757a').pipe([x, 0, z], [x + 0.3, 2.9, z], 0.06, 0.06, 6); k.shine.pipe([x + 0.3, 2.9, z], [x + 1.3, 3.1, z], 0.05, 0.05, 6); k.hard.tint('#eceae4').box(x + 1.3, 2.75, z - 0.85, x + 1.36, 3.75, z + 0.85); k.shine.tint('#d8562a').lathe(x + 1.65, 3, z, [[0.23, 0], [0.24, 0.03]], 12); }); }
  /* ---- the stadium: goals, the stand with its rows of seats, four masts ---- */
  const g = (o: number, s: number, y = 0): V3 => { const [x, z] = M([PITCH.at[0] + PITCH.u * s - PITCH.v * o, PITCH.at[1] + PITCH.v * s + PITCH.u * o]); return [x, y, z]; };
  for (const s of [-1, 1]) { const e = s * PITCH.long, at = g(0, e); level([at[0] - M([0, 0])[0], at[2] - M([0, 0])[1]], () => { k.shine.tint('#f4f4f2'); k.shine.pipe(g(-3.66, e), g(-3.66, e, 2.44), 0.06, 0.06, 6); k.shine.pipe(g(3.66, e), g(3.66, e, 2.44), 0.06, 0.06, 6); k.shine.pipe(g(-3.66, e, 2.44), g(3.66, e, 2.44), 0.06, 0.06, 6); k.shine.tint('#c9ccce'); for (let o = -3.6; o <= 3.7; o += 0.6) k.shine.pipe(g(o, e, 2.42), g(o, e + s * 1.9), 0.012, 0.012, 3); for (let i = 1; i < 6; i++) k.shine.pipe(g(-3.66, e + (s * 1.9 * i) / 6, 2.42 * (1 - i / 6)), g(3.66, e + (s * 1.9 * i) / 6, 2.42 * (1 - i / 6)), 0.012, 0.012, 3); }); }
  level(middle(STAND), () => {
    const o0 = 39.7, rows = 7; for (let r = 0; r < rows; r++) { const a = g(o0 + r * 1.2 + 0.6, -32), b = g(o0 + r * 1.2 + 0.6, 32); k.hard.tint(r % 2 ? '#b5b1a6' : '#aaa69b').beam(a[0], a[2], b[0], b[2], 1.2, -0.5, 0.45 + r * 0.42, 3); for (let s = -31.4; s < 31; s += 0.62) { if (Math.abs(((s + 80) % 16) - 8) < 0.7) continue; const p = g(o0 + r * 1.2 + 0.75, s), q = g(o0 + r * 1.2 + 0.75, s + 0.44); k.shine.tint(Math.floor((s + 32) / 16) % 2 ? '#e4e6e8' : '#2f62b0').beam(p[0], p[2], q[0], q[2], 0.4, 0.45 + r * 0.42, 0.6 + r * 0.42, 1); } }
    const back = g(o0 + rows * 1.2, -32), end = g(o0 + rows * 1.2, 32); k.shine.tint('#8b9095').pipe([back[0], 4.2, back[2]], [end[0], 4.2, end[2]], 0.03, 0.03, 5);
  });
  for (const [o, s] of [[-40, -46], [-40, 46], [50, -46], [50, 46]]) { const at = g(o, s), p: Pt = [at[0] - M([0, 0])[0], at[2] - M([0, 0])[1]]; level(p, () => { k.shine.tint('#8d979d').pipe([at[0], 0, at[2]], [at[0], 19, at[2]], 0.24, 0.12, 8); const a = g(o - Math.sign(o) * 0.2, s - 1.4), b = g(o - Math.sign(o) * 0.2, s + 1.4); k.shine.beam(a[0], a[2], b[0], b[2], 0.12, 18, 20, 1); const c = g(o - Math.sign(o) * 0.32, s - 1.3), d = g(o - Math.sign(o) * 0.32, s + 1.3); k.glow.tint('#f4f1e6').beam(c[0], c[2], d[0], d[2], 0.06, 18.15, 19.85, 1); }); }
  /* ---- the pool: a rim, green water, a blue slide and a red tower ---- */
  level(middle(POOL), () => {
    const p = POOL.map(M); p.forEach((a, i) => { const b = p[(i + 1) % 4]; k.hard.tint('#dcd9cf').beam(a[0], a[1], b[0], b[1], 0.9, -0.4, 0.32, 2); k.hard.tint('#9fc3cc').beam(a[0], a[1], b[0], b[1], 0.5, 0.32, 0.36, 2); });
    k.mirror.tint('#2f6f62').quad([p[0][0], 0.16, p[0][1]], [p[3][0], 0.16, p[3][1]], [p[2][0], 0.16, p[2][1]], [p[1][0], 0.16, p[1][1]]);
    for (let i = 0; i < 9; i++) { const [x, z] = M([-650 + (i % 3) * 4 - i * 0.3, 868 + i * 3.6]); k.shine.tint('#d8d6cc').pipe([x, 0, z], [x, 2.2, z], 0.03, 0.03, 5); k.leaf.tint(['#2f7fc0', '#e8c23a', '#eceae4'][i % 3]).lathe(x, 2, z, [[1.3, 0], [0, 0.55]], 8); }
  });
  level(SLIDE, () => { const [x, z] = M(SLIDE); k.shine.tint('#b0553a'); for (const a of [-1, 1]) for (const b of [-1, 1]) k.shine.pipe([x + a, 0, z + b], [x + a, 4.6, z + b], 0.08, 0.08, 6); k.hard.tint('#b0553a').box(x - 1.2, 4.2, z - 1.2, x + 1.2, 4.35, z + 1.2); k.shine.tint('#2f6fc0'); let p: V3 = [x - 1.2, 4.4, z]; for (let i = 1; i <= 16; i++) { const t = i / 16, q: V3 = [x - 1.2 - t * 8.5, 4.4 - t * 3.9, z + Math.sin(t * Math.PI * 2) * 2]; k.shine.pipe(p, q, 0.5, 0.5, 10); p = q; } });
  /* ---- tennis ---- */
  for (const c of TENNIS) level(c, () => { const [x, z] = M(c), a: V3 = [x - NET[0], 0, z - NET[1]], b: V3 = [x + NET[0], 0, z + NET[1]]; k.shine.tint('#2a4a3a'); for (const q of [a, b]) k.shine.pipe(q, [q[0], 1.08, q[2]], 0.05, 0.05, 6); k.hard.tint('#f4f4f2').beam(a[0], a[2], b[0], b[2], 0.05, 0.94, 1.02, 1); k.hard.tint('#26302c'); for (let y = 0.15; y < 0.9; y += 0.13) k.hard.pipe([a[0], y, a[2]], [b[0], y, b[2]], 0.008, 0.008, 3); });
  /* ---- the canal: two edges of concrete, water between them ---- */
  for (let i = 1; i < WEST_CANAL.length; i++) { const [a, b] = [WEST_CANAL[i - 1], WEST_CANAL[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 5)), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; for (let s = 0; s < n; s++) { const p: Pt = [a[0] + ((b[0] - a[0]) * s) / n, a[1] + ((b[1] - a[1]) * s) / n], q: Pt = [a[0] + ((b[0] - a[0]) * (s + 1)) / n, a[1] + ((b[1] - a[1]) * (s + 1)) / n]; if (!mine(p) || covered(...middle([p, q])) || Math.abs(p[0]) > 1640) continue;
    const [x, z] = M(p), [u, v] = M(q); for (const e of [-1.5, 1.5]) k.hard.tint(s % 2 ? '#aaa69b' : '#b2aea3').beam(x + nx * e, z + ny * e, u + nx * e, v + ny * e, 0.6, -0.3, 0.42, 2); k.mirror.tint('#2c5a58').quad([x - nx * 1.2, 0.12, z - ny * 1.2], [x + nx * 1.2, 0.12, z + ny * 1.2], [u + nx * 1.2, 0.12, v + ny * 1.2], [u - nx * 1.2, 0.12, v - ny * 1.2]); } }
  /* ---- the graves: dark and light stones with their slabs, crosses, flowers ---- */
  GRAVES.forEach(([gx, gy, kind], i) => { if (!mine([gx, gy])) return; const [x, z] = M([gx, gy]), v = dice(i, 1), h = 0.8 + v * 0.5; k.hard.tint(['#c9c6bd', '#b5b2a8', '#dcdad2'][i % 3]).box(x - 0.55, -0.4, z - 0.3, x + 0.55, 0.2, z + 1.7, 1, 'unsew'); const s = kind < 3 ? k.shine : k.hard; s.tint(['#2a2b2e', '#3a3a3d', '#1f2022', '#d8d5cc', '#eceae4'][kind]).box(x - 0.42, 0.2, z - 0.26, x + 0.42, 0.2 + h, z - 0.12, 1, 'unsew');
    if (kind === 4) { k.hard.box(x - 0.06, 0.2 + h, z - 0.24, x + 0.06, 0.75 + h, z - 0.14); k.hard.box(x - 0.22, 0.45 + h, z - 0.24, x + 0.22, 0.55 + h, z - 0.14); } if (v > 0.62) k.leaf.tint(['#d8322a', '#e8c23a', '#eceae4', '#d8527a'][i % 4]).lathe(x, 0.2, z + 0.1, [[0.12, 0], [0.24, 0.18], [0, 0.34]], 5); });
  /* ---- Малена: the front of blue glass leans over the beige wall ---- */
  { const p = WEST_REAL.find(([n]) => n === 'w802303304')?.[1]; if (p && mine(middle(p))) levelled(k.all, heightAt(...M([-660, 218])), () => { const [a, b] = [M([-657.3, 213]), M([-656, 226])], at = (t: number, y: number, o: number): V3 => [a[0] + (b[0] - a[0]) * t - o, y, a[1] + (b[1] - a[1]) * t + o * 0.1]; for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { const w = (y: number) => 0.5 - 0.5 * (0.35 + 0.65 * Math.sin(((y + 1.2) / 8.6) * Math.PI * 0.62)), y0 = 0.6 + j * 1.2, y1 = y0 + 1.12, e = (t: number, y: number) => w(y) + (1 - 2 * w(y)) * t; k.mirror.tint((i + j) % 3 ? '#5f8fb5' : '#7fb0d0').quad(at(e((i + 0.04) / 8, y0), y0, 0.5), at(e((i + 0.96) / 8, y0), y0, 0.5), at(e((i + 0.96) / 8, y1), y1, 0.5), at(e((i + 0.04) / 8, y1), y1, 0.5)); } }); }
  /* ---- the church in Драчевиќ: a tower over the door with a cross ---- */
  { const p: Pt = [-1339, 606.7]; level(p, () => { const [x, z] = M(p); k.hard.tint('#efe9da').box(x - 1.6, 0, z - 1.6, x + 1.6, 9, z + 1.6); k.hard.tint('#3a3430'); for (const o of [-1.62, 1.62]) { k.hard.box(x - 0.45, 6.6, z + o - 0.02, x + 0.45, 8.3, z + o + 0.02); k.hard.box(x + o - 0.02, 6.6, z - 0.45, x + o + 0.02, 8.3, z + 0.45); } k.hard.tint('#a8492f').lathe(x, 9, z, [[2.4, 0], [0, 2.6]], 4); k.shine.tint('#d8b44a').pipe([x, 11.6, z], [x, 13, z], 0.05, 0.05, 5); k.shine.pipe([x, 12.5, z - 0.35], [x, 12.5, z + 0.35], 0.05, 0.05, 5); }); }
  /* ---- playgrounds: swings and a slide ---- */
  for (const name of ['play', 'parkPlay']) { const l = WEST_LANDS[name]; if (!l) continue; const c = middle(l); level(c, () => { const [x, z] = M(c); k.shine.tint('#d8322a'); for (const s of [-1.8, 1.8]) { k.shine.pipe([x + s, 0, z - 4.6], [x + s, 2.3, z - 4], 0.05, 0.05, 6); k.shine.pipe([x + s, 0, z - 3.4], [x + s, 2.3, z - 4], 0.05, 0.05, 6); } k.shine.pipe([x - 1.8, 2.3, z - 4], [x + 1.8, 2.3, z - 4], 0.05, 0.05, 6); for (const s of [-0.8, 0.8]) { k.shine.tint('#8b9095'); for (const e of [-0.2, 0.2]) k.shine.pipe([x + s + e, 0.5, z - 4], [x + s + e, 2.3, z - 4], 0.012, 0.012, 4); k.hard.tint('#2456a8').box(x + s - 0.24, 0.46, z - 4.13, x + s + 0.24, 0.5, z - 3.87); }
    k.hard.tint('#e8c23a').box(x - 0.6, 1.4, z + 2, x + 0.6, 1.5, z + 3.2); for (const a of [-0.55, 0.55]) for (const b of [2.05, 3.15]) k.shine.tint('#2f9a4a').pipe([x + a, 0, z + b], [x + a, 2.4, z + b], 0.05, 0.05, 6); k.shine.tint('#d8322a').quad([x + 0.6, 1.48, z + 2.2], [x + 0.6, 1.48, z + 3], [x + 3.2, 0.2, z + 3], [x + 3.2, 0.2, z + 2.2]); }); }
}
