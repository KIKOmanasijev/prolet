/** What stands along ул. Тодосија Паунов only once: the petrol stations, the round front of the gym, Autowelt, the gate of the school, the silos. */
import * as THREE from 'three';
import { heightAt } from '../../shared/heights.js';
import { BOLLARDS, BUS_YARD, CANOPIES, FLAGS, PYLONS, SOUTH_BUILDINGS } from '../../shared/south.js';
import { spot } from '../../shared/paunov.js';
import type { Pt } from '../../shared/world.js';
import { Side, sides } from './facade.js';
import { floorOf, levelled } from './land.js';
import type { V3 } from './shape.js';
import { M, picture, wall, type Kit } from './south.js';

/** The corners of a plot, rounded. */
function round(p: Pt[], r: number, n = 6): Pt[] { return p.flatMap((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], u = (q: Pt): Pt => { const l = Math.hypot(q[0] - b[0], q[1] - b[1]); return [b[0] + ((q[0] - b[0]) / l) * r, b[1] + ((q[1] - b[1]) / l) * r]; }, s = u(a), e = u(c); return Array.from({ length: n + 1 }, (_, k): Pt => { const t = k / n; return [s[0] * (1 - t) ** 2 + 2 * b[0] * t * (1 - t) + e[0] * t * t, s[1] * (1 - t) ** 2 + 2 * b[1] * t * (1 - t) + e[1] * t * t]; }); }); }
const middle = (p: Pt[]): Pt => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const grown = (p: Pt[], k: number): Pt[] => { const [x, y] = middle(p); return p.map(([a, b]) => { const l = Math.hypot(a - x, b - y) || 1; return [a + ((a - x) / l) * k, b + ((b - y) / l) * k]; }); };

/** Builds what stands on this piece of land. Returns the houses that need nothing else. */
export function landmarks(k: Kit, mine: (p: Pt) => boolean): Set<string> {
  const done = new Set<string>(), house = (id: string) => { const h = SOUTH_BUILDINGS.find(([n]) => n === id)!; return mine(middle(h[1])) ? h[1].map(M) : null; };
  const level = (p: Pt[], make: () => void, up = 0) => levelled(k.all, heightAt(...middle(p)) + up, make);
  const lid = (s: Kit['hard'], p: Pt[], y: number, down = false) => { const v = p.map(([x, z]) => new THREE.Vector2(x, z)); for (const t of THREE.ShapeUtils.triangulateShape(v, [])) { const [a, b, c] = t.map((i): V3 => [p[i][0], y, p[i][1]]), up = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]) < 0; if (up !== down) s.tri(a, b, c); else s.tri(a, c, b); } };
  const band = (s: Kit['hard'], p: Pt[], y0: number, y1: number) => { for (const w of sides(p)) w.rect(s, 0, y0, w.l, y1, 0); };

  /* ---- petrol stations: a roof on posts, pumps below it ---- */
  for (const [id, { roof, posts, pumps }] of Object.entries(CANOPIES)) if (mine(middle(roof))) {
    const p = roof.map(M), luk = id === 'lukoil', y = luk ? 5 : 4.6, tall = luk ? 1.05 : 0.9;
    level(p, () => {
      k.shine.tint(luk ? '#f4f4f2' : '#7f95aa'); lid(k.shine, p, y + tall); lid(k.shine, p, y, true);
      for (const w of sides(p)) { const n = Math.max(1, Math.round(w.l / 9)); for (let i = 0; i < n; i++) w.rect(k.names, (w.l * i) / n, y, (w.l * (i + 1)) / n, y + tall, 0.02, picture(luk ? 'canopy' : 'canopy2')); }
      for (const q of posts) { const [x, z] = M(q); k.shine.tint(luk ? '#f2f2f0' : '#2f5fae').box(x - 0.22, 0, z - 0.22, x + 0.22, y, z + 0.22); k.shine.tint(luk ? '#d8232a' : '#f08a24').box(x - 0.24, 0, z - 0.24, x + 0.24, 1.1, z + 0.24); }
      for (const q of pumps) { const [x, z] = M(q); k.hard.tint('#c9c6bd').box(x - 1.5, 0, z - 0.75, x + 1.5, 0.16, z + 0.75); k.shine.tint(luk ? '#d8232a' : '#2f5fae').box(x - 0.95, 0.16, z - 0.3, x + 0.95, 1.95, z + 0.3); k.shine.tint('#f2f2f0'); for (const s of [-1, 1]) { k.shine.box(x - 0.8, 0.5, z + s * 0.31 - 0.02, x + 0.8, 1.7, z + s * 0.31 + 0.02); k.mirror.tint('#14181c').box(x - 0.55, 1.15, z + s * 0.335 - 0.01, x + 0.55, 1.6, z + s * 0.335 + 0.01); k.hard.tint('#1c1d1f'); for (const e of [-0.86, 0.86]) k.hard.pipe([x + e, 1.5, z + s * 0.36], [x + e * 1.12, 0.6, z + s * 0.44], 0.035, 0.035, 5); } }
      k.glow.tint('#ffffff'); for (const q of [...posts, ...pumps]) { const [x, z] = M(q); k.glow.box(x - 0.9, y - 0.05, z + 0.6, x + 0.9, y - 0.02, z + 1.1); }
    });
  }
  /* ---- the bus station: the blue passage beside Жито, the long white roof, the buses, yellow bays for the taxis ---- */
  if (mine(middle(BUS_YARD.passage))) { const p = BUS_YARD.passage.map(M); level(p, () => {
    k.shine.tint('#1c5fa8'); for (const [x, z] of p) k.shine.box(x - 0.11, -0.3, z - 0.11, x + 0.11, 3.7, z + 0.11); k.hard.tint('#d8d6ce'); lid(k.hard, p, 3.7); lid(k.hard, p, 2.95, true);
    for (const [a, b, s] of [[p[2], p[3], 1], [p[0], p[1], -1]] as const) { const at = ([x, z]: Pt, y: number): V3 => [x + 0.15 * s, y, z - 0.15 * s]; k.shine.beam(a[0], a[1], b[0], b[1], 0.2, 2.95, 3.7, 1); k.names.quad(at(a, 3.02), at(b, 3.02), at(b, 3.63), at(a, 3.63), picture('bus')); }
  }); }
  if (mine(middle(BUS_YARD.roof))) { const p = BUS_YARD.roof.map(M); level(p, () => { k.shine.tint('#f1f1ee'); lid(k.shine, p, 4.5); lid(k.shine, p, 4.2, true); band(k.shine, p, 4.2, 4.5); k.shine.tint('#9aa2a6'); for (const q of BUS_YARD.posts) { const [x, z] = M(q); k.shine.pipe([x, -1, z], [x, 4.2, z], 0.1, 0.1, 8); } }); }
  BUS_YARD.buses.forEach(([bx, by, deg, l], i) => { if (!mine([bx, by])) return; const [x, z] = M([bx, by]), a = deg * Math.PI / 180, fx = Math.sin(a), fz = -Math.cos(a), h = l < 7 ? 0.72 : 1, at = (u: number, v: number, y: number): V3 => [x + fx * u - fz * v, y, z + fz * u + fx * v];
    const long = (s: Kit['hard'], c: string, u0: number, u1: number, w: number, y0: number, y1: number) => { const p = at(u0, 0, 0), q = at(u1, 0, 0); s.tint(c).beam(p[0], p[2], q[0], q[2], w, y0 * h, y1 * h, 1); };
    level([[x, z]], () => {
      const e = l / 2, w = 2.45 * (h < 1 ? 0.82 : 1); long(k.shine, '#eeeeea', -e, e, w, 0.4, 1.4); long(k.shine, ['#2f5fae', '#c8322f', '#2f8f3a', '#e08a24'][i % 4], -e + 0.05, e - 0.05, w + 0.03, 0.85, 1.05); long(k.mirror, '#1d262c', -e + 0.08, e - 0.03, w - 0.08, 1.4, 2.5); long(k.shine, '#eeeeea', -e, e, w, 2.5, 2.95); long(k.hard, '#25272a', -e + 0.1, e - 0.1, w - 0.1, 0.28, 0.4);
      for (let u = -e + 0.06; u < e - 0.5; u += 1.45) long(k.shine, '#dcdcd8', u, u + 0.12, w, 1.4, 2.5);
      for (const u of [-e * 0.55, e * 0.62]) for (const v of [-1, 1]) { k.hard.tint('#1b1c1e').pipe(at(u, v * (w / 2 - 0.26), 0.48 * h), at(u, v * (w / 2 + 0.02), 0.48 * h), 0.48 * h, 0.48 * h, 14, true); k.shine.tint('#b4b8bb').pipe(at(u, v * (w / 2), 0.48 * h), at(u, v * (w / 2 + 0.035), 0.48 * h), 0.24 * h, 0.24 * h, 10, true); }
      for (const v of [-0.38, 0.38]) for (const [u, c] of [[e, '#fff4d8'], [-e, '#c8322f']] as const) { const p = at(u - 0.02, v * w - 0.16, 0), q = at(u - 0.02, v * w + 0.16, 0); (u > 0 ? k.glow : k.shine).tint(c).beam(p[0], p[2], q[0], q[2], 0.08, 0.62 * h, 0.8 * h, 1); }
    }); });
  for (const s of [139, 145, 151, 157]) { const a = spot(s, -8.9), b = spot(s, -11.2), c = spot(s + 6, -8.9); if (!mine(a)) continue; const line = (p: Pt, q: Pt) => { const [x, z] = M(p), [u, w] = M(q); k.hard.tint('#d9b02a').beam(x, z, u, w, 0.12, 0, 0.018, 1); }; line(a, b); if (s < 157) line(a, c); }

  /* ---- the glazed café beside the shop of Лукоил ---- */
  { const p = house('lukoil-cafe'); if (p) level(p, () => { const w = wall(p, 7); for (let s = 0; s < w.l; s += 2) { const a = w.p(s, 0, 2.8), b = w.p(Math.min(w.l, s + 2), 0, 2.8); k.hard.tint('#5a4232').beam(a[0], a[2], b[0], b[2], 0.4, 0, 0.5, 1); k.leaf.tint(s % 4 ? '#46692c' : '#8a3a4a').beam(a[0], a[2], b[0], b[2], 0.34, 0.5, 0.82, 1); } k.shine.tint('#26272a'); for (const s of [0.1, w.l / 2, w.l - 0.1]) k.shine.pipe(w.p(s, 0, 2.7), w.p(s, 2.8, 2.7), 0.05, 0.05, 5); w.box(k.shine, 0, 2.8, w.l, 2.95, 0, 2.9); }); }

  /* ---- Premium Gym: three floors with round corners, silver bands and green mirrors, a gable of glass on top ---- */
  { const p = house('premium'); if (p) level(p, () => {
    const q = round(grown(p, 0.5), 4.2), glass = round(grown(p, 0.15), 4);
    for (const y of [3.45, 6.65, 9.85]) { k.shine.tint('#dfe3e6'); band(k.shine, q, y, y + 1.15); lid(k.shine, q, y + 1.15); lid(k.shine, q, y, true); }
    for (const y of [4.55, 7.75]) { k.mirror.tint('#2f6a58'); band(k.mirror, glass, y, y + 2.15); k.shine.tint('#9aa2a6'); for (const w of sides(glass)) if (w.l > 1.5) for (let s = 0; s <= w.l; s += 1.55) k.shine.pipe(w.p(s, y, 0.03), w.p(s, y + 2.15, 0.03), 0.035, 0.035, 4); }
    const f = wall(p, 7), a = f.l * 0.16, b = f.l * 0.84, top: [number, number][] = [[a, 11], [b, 11], [b, 12.2], [(a + b) / 2, 14.2], [a, 12.2]], front = top.map(([s, y]) => f.p(s, y, -1.2)), back = top.map(([s, y]) => f.p(s, y, -11));
    k.mirror.tint('#3f8068').tri(front[0], front[1], front[2]); k.mirror.tri(front[0], front[2], front[3]); k.mirror.tri(front[0], front[3], front[4]); k.shine.tint('#c4c9cc'); for (const [i, j] of [[1, 2], [2, 3], [3, 4], [4, 0]]) k.shine.quad(front[i], back[i], back[j], front[j]); k.shine.tri(back[1], back[0], back[2]); k.shine.tri(back[0], back[3], back[2]); k.shine.tri(back[0], back[4], back[3]);
    k.shine.tint('#e6e9eb'); for (const [i, j] of [[4, 3], [3, 2], [0, 4], [1, 2], [0, 1]]) k.shine.pipe(front[i], front[j], 0.11, 0.11, 5); for (const s of [0.33, 0.5, 0.67]) k.shine.pipe(f.p(f.l * s, 11, -1.15), f.p(f.l * s, 12.2 + (s === 0.5 ? 2 : 1), -1.15), 0.05, 0.05, 4);
    f.rect(k.names, f.l / 2 - 1.6, 4.6, f.l / 2 + 1.6, 7.6, 0.6, picture('gym')); f.box(k.shine.tint('#121214'), f.l / 2 - 1.7, 4.5, f.l / 2 + 1.7, 7.7, 0.1, 0.58);
    for (let i = 0; i < 4; i++) { const c = f.p(2.6 + i * (f.l - 5.2) / 3, 0, 5); k.shine.tint('#e9e9e6').pipe(c, [c[0], 2.5, c[2]], 0.03, 0.03, 5); k.hard.tint(['#2f5fae', '#c8322f'][i % 2]).lathe(c[0], 2.15, c[2], [[1.6, 0], [0, 0.6]], 8); } // sunshades
  }); }

  /* ---- ТехноМаркет: balconies with a wavy edge on every floor ---- */
  { const p = house('w1044339039'); if (p) level(p, () => { for (const face of [144, 54]) { const w = wall(p, face); for (const y of [4.25, 7.65, 11.05]) { const n = 36, e = (i: number) => 1.15 + Math.sin((i / n) * w.l * 0.62 + y) * 0.62, at = (i: number, h: number, o: number) => w.p((w.l * i) / n, h, o); for (let i = 0; i < n; i++) { k.hard.tint('#f2f1ec').quad(at(i, y, e(i)), at(i + 1, y, e(i + 1)), at(i + 1, y + 0.55, e(i + 1)), at(i, y + 0.55, e(i))); k.hard.quad(at(i, y + 0.55, e(i)), at(i + 1, y + 0.55, e(i + 1)), at(i + 1, y + 0.55, 0), at(i, y + 0.55, 0)); k.hard.quad(at(i, y, 0), at(i + 1, y, 0), at(i + 1, y, e(i + 1)), at(i, y, e(i))); if (y < 11) { k.shine.tint('#b9bec2').pipe(at(i, y + 1.35, e(i) - 0.08), at(i + 1, y + 1.35, e(i + 1) - 0.08), 0.03, 0.03, 4); if (i % 3 === 0) k.shine.pipe(at(i, y + 0.5, e(i) - 0.08), at(i, y + 1.35, e(i) - 0.08), 0.022, 0.022, 4); } } } } }); }

  /* ---- Admiral: one low floor at the corner, black with blue letters, a wall of flat stones with a white leaf, cypresses in boxes ---- */
  { const p = house('admiral'); if (p) { done.add('admiral'); level(p, () => {
    const north = wall(p, 10), east = wall(p, 100), H = 3.25; k.shine.tint('#15161b'); for (const w of sides(p)) w.rect(k.shine, 0, -1.5, w.l, H, 0);
    const roof = grown(p, 0.75); k.hard.tint('#3c3a37'); lid(k.hard, roof, H + 0.42); lid(k.hard, roof, H, true); k.shine.tint('#26241f'); band(k.shine, roof, H, H + 0.42); k.shine.tint('#6b6a66'); for (const w of sides(roof)) w.box(k.shine, 0, H + 0.36, w.l, H + 0.46, -0.05, 0.04);
    for (const w of [north, east]) { // seen from outside: the letters at the corner, the stones farther on
      const flip = w === north, S = (s: number) => (flip ? s : w.l - s), at = (a: number, b: number): [number, number] => { const u = S(a), v = S(b); return u < v ? [u, v] : [v, u]; };
      const put = (a: number, b: number, y0: number, y1: number, key: string, o = 0.05) => { const [u, v] = at(a, b); w.rect(k.names, u, y0, v, y1, o, picture(key)); };
      put(0.15, 3.35, 1.95, 3.2, 'admiral'); put(1.35, 2.3, 0, 1.92, 'admiral-door', 0.04); put(0.3, 1.1, 0.75, 1.75, 'club', 0.04);
      put(3.5, 7.2, 0, H - 0.15, 'leaf', 0.08);
      if (w.l > 9) { const [u, v] = at(7.5, w.l - 0.4); k.mirror.tint('#0f1318'); w.rect(k.mirror, u, 0.5, v, 2.7, 0.03); k.shine.tint('#2b4fae'); w.rect(k.shine, u, 2.75, v, 2.95, 0.05); }
      const [u, v] = at(3.1, Math.min(w.l, 9)); w.box(k.hard.tint('#4b4742'), u, -0.2, v, 0.34, 1.15, 1.75);
      for (let s = u + 0.4, i = 0; s < v - 0.2; s += 0.72, i++) { const [x, , z] = w.p(s, 0, 1.45), h = 1.35 + ((i * 7) % 5) * 0.14; k.leaf.tint(['#3f6a2a', '#4a7a30', '#386024'][i % 3]).lathe(x, 0.3, z, [[0.1, 0], [0.3, 0.25], [0.31, h * 0.5], [0.19, h * 0.82], [0, h]], 8); }
    }
    const c = north.p(north.l * 0.7, 0, -5); k.shine.tint('#b9bcbd').box(c[0] - 0.7, H + 0.42, c[2] - 0.5, c[0] + 0.7, H + 1.2, c[2] + 0.5);
  }); } }
  /* ---- the posts along the kerb there: grey, each leaning its own way ---- */
  BOLLARDS.forEach((q, i) => { if (!mine(q)) return; const [x, z] = M(q), a = i * 2.4, t = i % 4 === 1 ? 0.2 : 0.09; level([q].map(M), () => { const top: V3 = [x + Math.cos(a) * t, 0.86, z + Math.sin(a) * t]; k.shine.tint('#4a5157').pipe([x, -0.1, z], top, 0.062, 0.062, 8, true); k.hard.tint('#c9c6bb').lathe(x, 0, z, [[0.13, 0], [0.1, 0.035], [0, 0.04]], 7); }); });
  /* ---- the shops with the pale green top: closed shutters, half of them painted on ---- */
  { const h = SOUTH_BUILDINGS.find(([n]) => n === 'zhito'), p = h && mine(middle(h[1])) ? h[1].map(M) : null; if (p) levelled(k.all, floorOf(p), () => { const w = wall(p, 90); for (let s = 0.7, i = 0; s < w.l - 3; s += 3.6, i++) { if (i % 4 === 2) continue; w.box(k.shine.tint('#9a968c'), s - 0.12, 0.1, s + 3.12, 2.75, 0, 0.12); w.rect(k.names, s, 0.15, s + 3, 2.6, 0.14, picture(i % 2 ? 'shutter2' : 'shutter')); } const o = w.p(w.l * 0.55, 3.2, 0.3); k.shine.tint('#e6e7e4').box(o[0] - 0.3, 3, o[2] - 0.42, o[0] + 0.3, 3.6, o[2] + 0.42); }); }

  /* ---- Autowelt: a cube of black glass at the left end of the grey hall ---- */
  { const p = house('w710997472'); if (p) level(p, () => {
    const w = wall(p, 7), a = -0.35, b = 11.5;
    w.box(k.mirror.tint('#101215'), a, 0, b, 6.3, 0.02, 1.5); k.shine.tint('#3a3d42'); for (let s = a; s <= b + 0.01; s += (b - a) / 5) k.shine.pipe(w.p(s, 0, 1.53), w.p(s, 6.3, 1.53), 0.05, 0.05, 4); for (const y of [2.9, 6.3]) k.shine.pipe(w.p(a, y, 1.53), w.p(b, y, 1.53), 0.05, 0.05, 4);
    w.rect(k.names, (a + b) / 2 - 1.15, 3.4, (a + b) / 2 + 1.15, 5.7, 1.62, picture('logo')); k.shine.tint('#7d828a'); for (let y = 0.4; y < 5; y += 0.42) for (const s of sides(p)) s.box(k.shine, 0, y, s.l, y + 0.05, 0, 0.03);
  }); }
  if (mine([1450, 152])) { const at = (x: number, y: number, h: number): V3 => { const [a, b] = M([x, y]); return [a, h, b]; }; for (let i = 0; i < 2; i++) { const x = 1418 + i * 34; k.names.quad(at(x, 147.8 + i * 4.04, 0.55), at(x + 30, 151.36 + i * 4.04, 0.55), at(x + 30, 151.36 + i * 4.04, 1.42), at(x, 147.8 + i * 4.04, 1.42), picture('banner')); } }

  /* ---- the school: a brown roof over the way in ---- */
  { const p = house('w184147932'); if (p) level([M([2122, 124]), M([2130, 124])], () => { const [x, z] = M([2122, 124]); k.hard.tint('#6d4632').box(x - 0.5, 3.1, z - 5, x + 6.5, 3.45, z + 5); k.hard.tint('#e6e2d8'); for (const u of [5.6]) for (const v of [-4.4, 0, 4.4]) k.hard.box(x + u, 0, z + v - 0.18, x + u + 0.36, 3.1, z + v + 0.18); }); }

  /* ---- Жито Ориз: a tower of rough concrete, five silos of steel, a black roof over the yard ---- */
  { const p = house('w1044334662'); if (p) { done.add('w1044334662'); level(p, () => { k.hard.tint('#938d80'); band(k.hard, p, -1, 24); lid(k.hard, p, 24); for (let y = 2.5; y < 24; y += 3.1) { k.hard.tint(y % 2 > 1 ? '#857f72' : '#9c9688'); for (const s of sides(p)) s.box(k.hard, 0, y, s.l, y + 0.16, 0, 0.05); } const [x, z] = middle(p); k.hard.tint('#8a8478').box(x - 5, 24, z - 4, x + 5, 28, z + 4); k.shine.tint('#6d7174'); for (const e of [-3, 3]) k.shine.pipe([x + e, 28, z], [x + e, 34, z], 0.05, 0.03, 5); k.mirror.tint('#2c3338'); const f = wall(p, 0); for (let y = 5; y < 22; y += 6.2) for (const s of [0.2, 0.8]) f.rect(k.mirror, f.l * s - 0.7, y, f.l * s + 0.7, y + 1.3, 0.04); }); } }
  { const p = house('w1044334663'); if (p) { done.add('w1044334663'); level(p, () => { const [x0, z0] = M([500, 423]); for (let i = 0; i < 5; i++) { const x = x0 + 4 + i * 8, z = z0 - 0.2 * i; k.shine.tint(i % 2 ? '#c4c9cc' : '#b9bec2').lathe(x, 0, z, [[3.8, 0], [3.8, 13.5], [0.6, 16.6], [0, 16.7]], 24); k.shine.tint('#a5abaf'); for (let y = 1.2; y < 13; y += 1.2) k.shine.lathe(x, y, z, [[3.82, 0], [3.86, 0.05], [3.82, 0.1]], 24); } k.shine.tint('#d8dadb').box(x0, 16.6, z0 - 0.9, x0 + 45, 18.2, z0 + 0.5); }); } }
  if (mine([600, 424])) { const [x, z] = M([585, 424]); levelled(k.all, heightAt(x, z), () => { k.shine.tint('#232528'); for (let u = 0; u <= 30; u += 6) { for (const v of [0, 11]) k.shine.pipe([x + u, 0, z - 2 + v + u * 0.09], [x + u, 6, z - 2 + v + u * 0.09], 0.11, 0.11, 5); for (let v = 0; v < 11; v += 2.2) { k.shine.pipe([x + u, 6, z - 2 + v + u * 0.09], [x + u, 6.9, z - 0.9 + v + u * 0.09], 0.05, 0.05, 4); k.shine.pipe([x + u, 6.9, z - 0.9 + v + u * 0.09], [x + u, 6, z + 0.2 + v + u * 0.09], 0.05, 0.05, 4); } } k.shine.tint('#3a3d40').quad([x - 0.5, 7, z + 9.4], [x + 30.5, 7, z + 12.2], [x + 30.5, 7.3, z + 0.3], [x - 0.5, 7.3, z - 2.5]); }); }

  /* ---- flags, and signs on posts of their own ---- */
  for (const f of FLAGS) if (mine([f.x, f.y])) { const [x, z] = M([f.x, f.y]), white = f.c === '#f4f4f2', h = white ? 5.6 : 7.2; k.shine.tint('#d4d7d9').pipe([x, 0, z], [x, h, z], 0.05, 0.03, 6); if (white) k.names.quad([x, h - 3.8, z], [x + 0.95, h - 3.8, z + 0.12], [x + 0.95, h - 0.1, z + 0.12], [x, h - 0.1, z], picture('welt')); else { k.hard.tint(f.c); for (let i = 0; i < 4; i++) { const at = (n: number): [number, number] => [x + n * 0.42, z + Math.sin(n * 1.5 + x) * 0.14], [a, b] = at(i), [c, d] = at(i + 1); k.hard.quad([a, h - 1.25 - i * 0.05, b], [c, h - 1.3 - i * 0.05, d], [c, h - 0.12 - i * 0.05, d], [a, h - 0.07 - i * 0.05, b]); } } }
  for (const s of PYLONS) if (mine([s.x, s.y])) {
    const [x, z] = M([s.x, s.y]), cx = Math.cos(s.turn), cz = -Math.sin(s.turn), side = (w: number): [Side, Side] => { const a: Pt = [x - (cx * w) / 2, z - (cz * w) / 2], b: Pt = [x + (cx * w) / 2, z + (cz * w) / 2]; return [new Side(a, b), new Side(b, a)]; };
    /** A flat board with the same picture on both sides. */
    const board = (key: string, w: number, y0: number, y1: number, deep: number, edge: string) => { for (const q of side(w)) { q.rect(k.names, 0, y0, w, y1, deep / 2 + 0.01, picture(key)); q.box(k.shine.tint(edge), 0, y0 - 0.03, w, y1 + 0.03, -deep / 2, deep / 2); } }, post = (o: number, h: number, r: number, c: string) => k.shine.tint(c).pipe([x + cx * o, 0, z + cz * o], [x + cx * o, h, z + cz * o], r, r, 7);
    levelled(k.all, heightAt(x, z), () => {
      if (s.id === 'lukoil') board('lukoil', 2.3, 0.4, 7.4, 0.42, '#e6e6e4'); else if (s.id === 'autowelt') board('autowelt', 1.5, 0, 6, 0.36, '#141416');
      else if (s.id === 'stokomak') { post(0, 6.6, 0.12, '#9a9da0'); board('stokomak', 4.6, 5, 6.55, 0.2, '#8f9294'); } else if (s.id === 'gym') { for (const o of [-1.1, 1.1]) post(o, 3, 0.07, '#26282a'); board('gym', 2.6, 1.3, 3.9, 0.16, '#121214'); }
      else if (s.id === 'mak') { post(0, 6, 0.13, '#2f5fae'); board('mak', 2, 4.6, 6.9, 0.2, '#1f4f9a'); } else if (s.id === 'tigar') { for (const o of [-1.2, 1.2]) post(o, 2.7, 0.05, '#c4c6c8'); board('tigar', 2.6, 1.5, 2.6, 0.06, '#d8232a'); } else if (s.id === 'keramika') { for (const o of [-1, 1]) post(o, 4, 0.06, '#8a8d8f'); board('keramika', 2.8, 2.6, 4.7, 0.1, '#c79a1f'); } else if (s.id === 'orev') { for (const o of [-1, 1]) post(o, 3, 0.06, '#5a4636'); board('orev', 2.4, 1.6, 2.9, 0.08, '#256a30'); }
      else if (s.id === 'gate') { // two lattice towers and an arched sheet of metal between them
        for (const o of [-4.4, 4.4]) { const px = x + cx * o, pz = z + cz * o; k.shine.tint('#e4e4e0'); for (const [a, b] of [[-0.25, -0.25], [0.25, -0.25], [0.25, 0.25], [-0.25, 0.25]]) k.shine.pipe([px + a, 0, pz + b], [px + a, 5.4, pz + b], 0.035, 0.035, 4); for (let y = 0.2; y < 5.2; y += 0.5) { k.shine.pipe([px - 0.25, y, pz - 0.25], [px + 0.25, y + 0.5, pz - 0.25], 0.018, 0.018, 4); k.shine.pipe([px + 0.25, y, pz + 0.25], [px - 0.25, y + 0.5, pz + 0.25], 0.018, 0.018, 4); } }
        const n = 12, [u0, v0, u1, v1] = picture('gate'), up = (t: number) => 4.4 + Math.sin(t * Math.PI) * 1.1; for (const [d, flip] of [[0.04, 1], [-0.04, 0]] as const) for (let i = 0; i < n; i++) { const P = (t: number, h: number): V3 => { const o = (t - 0.5) * 8.8; return [x + cx * o - cz * d, up(t) + h, z + cz * o + cx * d]; }, a = i / n, b = (i + 1) / n; if (flip) k.names.quad(P(a, 0), P(b, 0), P(b, 1), P(a, 1), [u0 + (u1 - u0) * a, v0, u0 + (u1 - u0) * b, v1]); else k.names.quad(P(b, 0), P(a, 0), P(a, 1), P(b, 1), [u0 + (u1 - u0) * (1 - b), v0, u0 + (u1 - u0) * (1 - a), v1]); }
      } else { // the bus shelter of yellow and green metal
        const at = (o: number, y: number, d: number): V3 => [x + cx * o - cz * d, y, z + cz * o + cx * d]; k.shine.tint('#c9b83a'); for (const o of [-1.9, 1.9]) for (const d of [-0.7, 0.7]) k.shine.pipe(at(o, 0, d), at(o, 2.4, d), 0.05, 0.05, 5); k.shine.tint('#5f8a4a').quad(at(-1.9, 0.2, 0.7), at(1.9, 0.2, 0.7), at(1.9, 2.2, 0.7), at(-1.9, 2.2, 0.7)); for (const o of [-1.9, 1.9]) k.shine.quad(at(o, 0.2, -0.5), at(o, 0.2, 0.7), at(o, 2.2, 0.7), at(o, 2.2, -0.5)); k.shine.tint('#c9b83a').quad(at(-2.1, 2.42, 0.95), at(2.1, 2.42, 0.95), at(2.1, 2.55, -1), at(-2.1, 2.55, -1)); k.hard.tint('#8a5a30'); const a = at(-1.6, 0, 0.35), b = at(1.6, 0, 0.35); k.hard.beam(a[0], a[2], b[0], b[2], 0.4, 0.42, 0.48, 1);
      }
    });
  }
  return done;
}
