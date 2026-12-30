/**
 * The house of the coworking space Green Hub on ул. 22ри Октомври, after street pictures of June 2026 (looked at only, see
 * art/town-notes.md). Seen: the bare grey gable, the round bay, the open corner beside it, the sign, the roof from above. The rest is a guess.
 */
import * as THREE from 'three';
import { CORNERS, LOGGIA } from '../../shared/greenhub.js';
import { heightAt } from '../../shared/heights.js';
import { GREENHUB_SEAT } from '../../shared/maalo.js';
import { OX, OY, type Pt } from '../../shared/world.js';
import { drawn } from './assets.js';
import { type Builder, Side, tiled } from './facade.js';
import { levelled } from './land.js';
import { Shape, type V3 } from './shape.js';
import type { Lit } from './town.js';

const WALL = '#b3aba7', EDGE = '#c6bfb9', FRAME = '#e9ebeb', TILES = '#74493f', RAIL = '#3c3d41', PIPE = '#8d8f92';
/** Floors at 0, ONE and TWO, eaves at TOP, the ridge at RIDGE. The bay stands OUT of the wall, the open corners go DEEP into it. */
const ONE = 3.4, TWO = 6.4, TOP = 9.2, RIDGE = 12.6, OUT = 1, DEEP = LOGGIA, OVER = 0.6;
const at = (i: number): Pt => [CORNERS[i][0] + OX, CORNERS[i][1] + OY], wall = (a: number, b: number) => new Side(at(a), at(b));

export function greenhub(b: Builder) {
  const front = wall(0, 1), east = wall(1, 2), north = wall(2, 3), west = wall(3, 0), L = front.l, S0 = 2.3, S1 = L - 2.3, mid = L / 2;
  const flat = (p: V3): Pt => [p[0], p[2]], between = (p: Pt, q: Pt) => new Side(flat(front.p(p[0], 0, p[1])), flat(front.p(q[0], 0, q[1])));

  /* ---- ground floor: a glass door under the bay, wide windows ---- */
  const low = [{ s0: 0.7, y0: 0.95, s1: 2.9, y1: 2.6 }, { s0: mid - 0.75, y0: 0.06, s1: mid + 0.75, y1: 2.6 }, { s0: L - 2.9, y0: 0.95, s1: L - 0.7, y1: 2.6 }];
  b.wall(front, 0, L, 0, ONE, low, WALL); b.window(front, low[0], 'wide', FRAME, EDGE); b.window(front, low[1], 'glassdoor', '#d8dadb', EDGE, { sill: false, bright: 0.8 }); b.window(front, low[2], 'wide', FRAME, EDGE, { bright: 0.7 });
  front.box(b.trim.tint(EDGE), mid - 1.1, -0.1, mid + 1.1, 0.06, 0, 0.7, 'fts'); b.cooler(front, L - 0.62 - 0.2, 2.72);

  /* ---- the sides: nothing on the gable that one sees from the bridge ---- */
  b.wall(east, 0, east.l, 0, ONE, [], WALL); b.wall(east, DEEP, east.l, ONE, TOP, [], WALL);
  const wl = west.l - DEEP, some = (n: number, l: number, y: number) => Array.from({ length: n }, (_, i) => { const m = (l * (i + 0.5)) / n; return { s0: m - 0.6, y0: y + 0.95, s1: m + 0.6, y1: y + 2.35 }; });
  for (const [s, l, n] of [[west, wl, 2], [north, north.l, 3]] as const) for (const [y0, y1] of [[0, ONE], [ONE, TWO], [TWO, TOP]]) { const holes = some(n, l, y0); b.wall(s, 0, s === west && y0 !== ONE ? west.l : l, y0, y1, holes, WALL); for (const h of holes) b.window(s, h, 'curtain', FRAME, EDGE); }
  for (const s of [front, east, north, west]) s.box(b.trim.tint('#8f8a84'), 0, 0, s === front ? mid - 1.1 : s.l, 0.4, 0, 0.03, 'ft'); front.box(b.trim, mid + 1.1, 0, L, 0.4, 0, 0.03, 'ft');

  /* ---- open corners: a solid parapet, a door behind. On the second floor only the eastern one, with dark glass on the parapet; the other is a room ---- */
  { const hole = { s0: 0.5, y0: TWO + 1.15, s1: 1.95, y1: TWO + 2.4 }; b.wall(front, 0, S0, TWO, TOP, [hole], WALL); b.window(front, hole, 'wide', FRAME, EDGE, { bright: 0.6 }); }
  for (const y of [ONE, TWO]) for (const [s0, s1, end, e0, e1] of [[0, S0, west, wl, west.l], [S1, L, east, 0, DEEP]] as const) {
    if (y === TWO && !s0) continue;
    const top = y === ONE ? TWO : TOP, back = new Side(flat(front.p(s0, 0, -DEEP)), flat(front.p(s1, 0, -DEEP))), hole = { s0: 0.55, y0: y + 0.02, s1: back.l - 0.45, y1: y + 2.25 };
    b.wall(back, 0, back.l, y, top, y === ONE ? [hole] : [], WALL); if (y === ONE) b.window(back, hole, 'balcony', FRAME, EDGE, { sill: false, depth: 0.08, bright: 0.6 });
    b.trim.tint('#a9a49e').sheet(front.p(s0, y, 0), front.p(s1, y, 0), front.p(s1, y, -DEEP), front.p(s0, y, -DEEP), 3); b.trim.tint(EDGE).sheet(front.p(s0, top - 0.16, -DEEP), front.p(s1, top - 0.16, -DEEP), front.p(s1, top - 0.16, 0), front.p(s0, top - 0.16, 0), 3);
    for (const [w, a, z] of [[front, s0, s1], [end, e0, e1]] as const) {
      w.box(b.walls.tint(WALL), a, y - 0.16, z, y + 0.92, -0.12, 0.02, 'ftbs'); const inner = new Side(flat(w.p(z, 0, -0.12)), flat(w.p(a, 0, -0.12))); inner.rect(b.walls, 0, y, inner.l, y + 0.92);
      if (y === TWO) { w.box(b.trim.tint('#b9b4ab'), a, y + 0.92, z, y + 0.95, -0.15, 0.05, 'ftbs'); w.box(b.metal.tint('#46525a'), a, y + 0.98, z, y + 1.17, -0.055, -0.045, 'fb'); }
      if (y === TWO) for (const h of [1.04, 1.2]) b.metal.tint(RAIL).pipe(w.p(a, y + h, -0.05), w.p(z, y + h, -0.05), 0.022, 0.022, 6);
      if (y === TWO) for (let k = 0, n = Math.round((z - a) / 0.7); k <= n; k++) { const s = a + ((z - a) * k) / n; b.metal.pipe(w.p(s, y + 0.9, -0.05), w.p(s, y + 1.2, -0.05), 0.016, 0.016, 5); }
      w.box(b.walls.tint(WALL), a, TOP - 0.3, z, TOP, -0.12, 0.02, 'fb');
    }
  }

  /* ---- the round bay over both floors ---- */
  const N = 4, arc = (s: number, dir: number): Pt[] => Array.from({ length: N + 1 }, (_, k) => { const t = (k / N) * (Math.PI / 2); return [s + dir * (1 - Math.cos(t)) * OUT, Math.sin(t) * OUT]; });
  const line: Pt[] = [[S0, -DEEP], ...arc(S0, 1), ...arc(S1, -1).reverse(), [S1, -DEEP]];
  for (let k = 1; k < line.length; k++) {
    const w = between(line[k - 1], line[k]), side = k === 1 || k === line.length - 1, straight = k === N + 2;
    for (const [y0, y1, a, z] of [[ONE, TWO, 4.35, 6], [TWO, TOP, 6.9, 8.6]]) {
      if (k === 1 && y0 === TWO) continue; // inside the room
      if (side && k > 1 && y0 === TWO) { b.wall(w, 0, w.l, y0, y1, [{ s0: 1.05, y0: TWO + 0.01, s1: 1.9, y1: TWO + 2.2 }], WALL); continue; } // the door to the balcony is drawn with the rooms
      const n = side ? 0 : straight ? 4 : 1, gap = straight ? 0.09 : 0.03, holes = Array.from({ length: n }, (_, i) => ({ s0: (w.l * i) / n + gap, y0: a, s1: (w.l * (i + 1)) / n - gap, y1: z })), on = 0.55;
      b.wall(w, 0, w.l, y0, y1, holes, WALL); for (const h of holes) b.window(w, h, 'tall', FRAME, EDGE, { sill: false, depth: 0.07, bright: on });
      if (!side) for (const y of [a - 0.12, y0 === ONE ? ONE : TWO - 0.02]) w.box(b.trim.tint(EDGE), -0.02, y, w.l + 0.02, y + 0.1, 0, 0.07, 'ftb');
    }
  }
  const under = line.slice(1, -1); for (let k = 1; k < under.length; k++) b.trim.tint(EDGE).tri(front.p(mid, ONE, 0), front.p(...[under[k - 1][0], ONE, under[k - 1][1]] as V3), front.p(...[under[k][0], ONE, under[k][1]] as V3), 3);

  /* ---- the roof: two slopes, and over the bay half a cone that runs into the front one ---- */
  const half = east.l / 2, P = (s: number, d: number, y: number): V3 => { const l = west.p(west.l - d, 0), r = east.p(d, 0), k = s / L; return [l[0] + (r[0] - l[0]) * k, y, l[2] + (r[2] - l[2]) * k]; };
  const slope = (RIDGE - TOP) / half, G = 0.18, R = b.roof, D = east.l, eave = TOP - OVER * slope + 0.12, ridge = RIDGE + 0.12;
  const both = (a: V3, c: V3, d: V3, e: V3) => { R.color = tiled(TILES); R.sheet(a, c, d, e, 2.4); const lower = ([x, y, z]: V3): V3 => [x, y - 0.12, z]; b.trim.tint(EDGE).sheet(lower(c), lower(a), lower(e), lower(d), 3); };
  both(P(-G, -OVER, eave), P(L + G, -OVER, eave), P(L + G, half, ridge), P(-G, half, ridge)); both(P(L + G, D + OVER, eave), P(-G, D + OVER, eave), P(-G, half, ridge), P(L + G, half, ridge));
  R.color = tiled(TILES); R.pipe(P(-G, half, ridge), P(L + G, half, ridge), 0.12, 0.12, 6);
  for (const s of [L + G, -G]) for (const d of [-OVER, D + OVER]) { const a = P(s, d, eave), r = P(s, half, ridge), dn = ([x, y, z]: V3, h: number): V3 => [x, y - h, z], q: [V3, V3, V3, V3] = [dn(a, 0.17), dn(r, 0.17), r, a]; b.trim.tint('#5b4038').quad(...q); b.trim.quad(q[1], q[0], q[3], q[2]); }
  for (const w of [east, west]) b.walls.tint(WALL).tri(w.p(0, TOP), w.p(w.l, TOP), w.p(w.l / 2, RIDGE), 3);
  // Eaves of the bay follow its curve
  const hang = 0.42, rim: Pt[] = [[S0 - hang - 0.1, OVER], ...arc(S0, 1).slice(1).map(([s, o], k): Pt => { const t = ((k + 1) / N) * (Math.PI / 2); return [s - Math.cos(t) * hang, o + Math.sin(t) * hang]; }), ...arc(S1, -1).slice(1).map(([s, o], k): Pt => { const t = ((k + 1) / N) * (Math.PI / 2); return [s + Math.cos(t) * hang, o + Math.sin(t) * hang]; }).reverse(), [S1 + hang + 0.1, OVER]];
  const E = (q: Pt, y: number) => front.p(q[0], y, q[1]), apex = P(mid, 3, TOP + 3 * slope + 0.2), inner = [[S0, OVER], ...under.slice(1, -1), [S1, OVER]] as Pt[];
  for (let k = 1; k < rim.length; k++) {
    const a = rim[k - 1], c = rim[k], y = eave - 0.02; R.color = tiled('#83564a'); R.tri(E(a, y), E(c, y), apex, 2.4);
    b.trim.tint(EDGE).quad(E(a, y - 0.16), E(c, y - 0.16), E(c, y), E(a, y)); b.trim.sheet(E(inner[k - 1], y - 0.16), E(inner[k], y - 0.16), E(c, y - 0.16), E(a, y - 0.16), 3);
    b.metal.tint(PIPE).pipe(front.p(a[0], y - 0.04, a[1] + 0.05), front.p(c[0], y - 0.04, c[1] + 0.05), 0.06, 0.06, 6);
  }
  for (const [u, v] of [[-G, rim[0][0]], [rim[rim.length - 1][0], L + G]]) b.metal.pipe(P(u, -OVER - 0.05, eave - 0.05), P(v, -OVER - 0.05, eave - 0.05), 0.06, 0.06, 6); b.metal.pipe(P(-G, D + OVER + 0.05, eave - 0.05), P(L + G, D + OVER + 0.05, eave - 0.05), 0.06, 0.06, 6);
  { const y = eave - 0.1, e: Pt = [S1 + 0.08, 0.1]; b.metal.pipe(front.p(S1 + hang, y, OVER), front.p(e[0], y - 0.5, e[1]), 0.045, 0.045, 6); b.metal.pipe(front.p(e[0], y - 0.5, e[1]), front.p(e[0], 0.1, e[1]), 0.045, 0.045, 6); }
  { const [x, , z] = P(3.4, half - 2.8, 0), y = RIDGE - 2.8 * slope; b.trim.tint('#a5583e').box(x - 0.28, y - 0.3, z - 0.24, x + 0.28, y + 0.62, z + 0.24, 3, 'unsew'); b.trim.tint('#8b8880').box(x - 0.34, y + 0.62, z - 0.3, x + 0.34, y + 0.7, z + 0.3, 3); }
}

/** White lines on black: a chair, a desk with a laptop and a plant, what there is inside, and the name around it. */
export function badge(c: CanvasRenderingContext2D, ink = '#0d0e10', white = '#ffffff') {
  const ring = (r: number, w: number) => { c.lineWidth = w; c.beginPath(); c.arc(256, 256, r, 0, 7); c.stroke(); }, box = (x: number, y: number, w: number, h: number) => c.fillRect(x, y, w, h), poly = (...p: number[]) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); };
  c.clearRect(0, 0, 512, 512); c.fillStyle = ink; c.beginPath(); c.arc(256, 256, 252, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = white; ring(236, 16); ring(150, 6);
  /** Letters around the middle; up: along the top, otherwise along the bottom. */
  const around = (s: string, size: number, r: number, wide: number, up: boolean) => { c.font = `800 ${size}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; [...s].forEach((l, i) => { const t = ((i + 0.5) / s.length - 0.5) * wide; c.save(); c.translate(256, 256); c.rotate(up ? t : -t); c.fillText(l, 0, up ? -r : r); c.restore(); }); };
  around('GREEN HUB', 58, 190, 1.55, true); around('COWORKING SPACE & BAR', 36, 190, 2.3, false);
  c.lineCap = 'round'; c.lineWidth = 13; c.beginPath(); c.moveTo(176, 160); c.lineTo(196, 236); c.lineTo(246, 236); c.moveTo(218, 236); c.lineTo(218, 278); c.moveTo(190, 288); c.lineTo(248, 288); c.stroke();
  box(232, 206, 136, 11); poly(270, 217, 286, 217, 268, 292, 252, 292); poly(320, 217, 336, 217, 354, 292, 338, 292); c.beginPath(); c.roundRect(254, 158, 66, 46, 6); c.fill(); box(336, 184, 22, 22); c.lineWidth = 5; c.beginPath(); c.moveTo(347, 184); c.lineTo(338, 160); c.moveTo(347, 184); c.lineTo(358, 162); c.stroke();
  c.save(); c.beginPath(); c.arc(256, 256, 232, 0, 7); c.clip(); box(20, 306, 472, 40); c.restore(); c.fillStyle = c.strokeStyle = ink; c.lineWidth = 4; c.lineCap = 'butt';
  c.beginPath(); c.arc(140, 320, 8, 0, 7); c.fill(); poly(133, 324, 147, 324, 140, 340); box(168, 312, 28, 28); c.fillStyle = white; c.font = '800 24px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', 182, 327); c.fillStyle = ink;
  for (const r of [7, 14, 21]) { c.beginPath(); c.arc(228, 338, r, -2.4, -0.74); c.stroke(); } box(258, 312, 28, 18); box(270, 330, 4, 9); box(306, 318, 20, 18); c.beginPath(); c.arc(328, 326, 6, -1.5, 1.5); c.stroke(); box(346, 326, 30, 10); poly(346, 322, 374, 310, 376, 315, 350, 326); box(394, 320, 30, 14); box(400, 311, 18, 7); box(400, 334, 18, 6);
}
const picture = () => drawn(512, 512, (c) => badge(c));
/** The round sign on its arm beside the bay, readable from both ends of the street. */
export function greenSign(lit: Lit[], floor: (p: Pt) => number) {
  const g = new THREE.Group(), iron = new Shape(), face = new Shape(), front = wall(0, 1), s = front.l - 0.25, y = TWO, r = 0.33, o = 0.62, w = 0.05;
  levelled([iron, face], floor(at(0)), () => {
    const c = (k: number, up: number, out: number): V3 => front.p(s + k, y + up, o + out);
    face.quad(c(w, -r, r), c(w, -r, -r), c(w, r, -r), c(w, r, r)); face.quad(c(-w, -r, -r), c(-w, -r, r), c(-w, r, r), c(-w, r, -r));
    iron.tint('#17181a').pipe(c(-w + 0.004, 0, 0), c(w - 0.004, 0, 0), r * 0.985, r * 0.985, 28); for (const h of [-0.13, 0.13]) iron.pipe(c(0, h, -r + 0.05), front.p(s, y + h, 0), 0.022, 0.022, 6); front.box(iron, s - 0.05, y - 0.3, s + 0.05, y + 0.3, 0, 0.06);
  });
  // A round black chair of cords beside the entrance
  const x = GREENHUB_SEAT[0] + OX, z = GREENHUB_SEAT[1] + OY;
  levelled([iron], heightAt(x, z), () => {
    iron.tint('#1b1c1f').lathe(x, 0.4, z - 0.02, [[0, 0], [0.24, 0.01], [0.3, 0.05], [0.29, 0.06], [0.22, 0.03], [0, 0.025]], 18);
    const back = (t: number): V3 => [x + Math.sin(t) * 0.36, 0.46 + 0.46 * Math.max(0, Math.cos(t)) ** 0.6, z - 0.04 - Math.cos(t) * 0.33]; for (let k = -6; k < 6; k++) iron.pipe(back((k / 6) * 1.57), back(((k + 1) / 6) * 1.57), 0.014, 0.014, 6);
    for (let k = -5; k <= 5; k++) { const t = (k / 6) * 1.57, b = back(t); iron.pipe([x + Math.sin(t) * 0.24, 0.43, z - 0.02 - Math.cos(t) * 0.24], b, 0.006, 0.006, 4); }
    for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) iron.pipe([x + a * 0.17, 0.42, z + c * 0.17], [x + a * 0.25, 0, z + c * 0.25], 0.013, 0.013, 6);
  });
  const map = picture(), m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.4, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0 }); lit.push({ material: m, day: 0.05, night: 1.1 });
  g.add(iron.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.4 })), face.mesh(m, false)); return g;
}
