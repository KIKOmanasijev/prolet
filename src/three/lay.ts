/** The slow part of the ground, without anything of three.js in it: runs in a worker (lay.worker.ts), or here when there is none. */
import { ALLEY } from '../../shared/looks.js';
import { layGround, OX, T, type Pt, TOWN, TX, TY } from '../../shared/world.js';

/** Only the centre: ул. Тодосија Паунов behind it is made of sheets.ts and south.ts. */
const { w: W, h: H } = TOWN;

/** The dark slabs on the square: one more kind of ground. */
export const SLATE = 17;
const TURN = (10 * Math.PI) / 180, C = Math.cos(TURN), S = Math.sin(TURN);
function along(p: Pt[], x: number, y: number) {
  let best = { d: 1e9, at: 0 }, run = 0;
  for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], l = Math.hypot(bx - ax, by - ay), t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (l * l))), d = Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y); if (d < best.d) best = { d, at: run + t * l }; run += l; }
  return best;
}
/** Is there a dark slab here? The square is a grid, in line with the culture centre; the alley has borders and cross bands. */
export function slate(x: number, y: number) {
  if (x < -145 && x > -178 && y < -170 && y > -262) { // the square with the rice fountain: dark slabs, bands of light stone, a light ring around the pool
    if (Math.hypot((x + 164) / 7, (y + 246) / 11) < 1) return false; const m = (q: number) => ((q % 8) + 8) % 8; return m(x + 164.4) >= 0.8 && m(y + 246.4) >= 0.8;
  }
  if (y < -62 && y > -104 && x > -26 && x < 33) {
    const dx = x - 0.5, dy = y + 78.9, u = dx * C + dy * S, v = -dx * S + dy * C, a = Math.abs(u), b = Math.abs(v);
    if (a < 6.6 && b < 6.5) return a > 5.5 || b > 5.4; // a frame around the fountain
    const m = (q: number, n: number) => ((q % n) + n) % n; return m(u + 0.55, 7.4) < 1.1 || m(v + 0.55, 7.4) < 1.1;
  }
  if (x < -4 || x > 24 || y > -26 || y < -74) return false;
  const { d, at } = along(ALLEY, x, y); if (d < 3) return d > 2.1 || at % 7 < 1;
  const r = Math.hypot(x - 17, y + 34); return r < 7.2 && (r > 6.3 || (r > 2.6 && r < 3.3));
}


/** Never exactly a value of the field, or a line would break there. */
const EDGE = 0.5037;
export function outline(field: Float32Array, w: number, h: number) {
  // Marching squares, with the lines joined into long ones
  const next = new Map<string, [number, number][]>(), key = (p: number[]) => `${Math.round(p[0] * 100)},${Math.round(p[1] * 100)}`;
  const cut = (a: number, b: number) => (EDGE - a) / (b - a);
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const a = field[y * w + x], b = field[y * w + x + 1], c = field[(y + 1) * w + x + 1], d = field[(y + 1) * w + x], m = (a > EDGE ? 1 : 0) | (b > EDGE ? 2 : 0) | (c > EDGE ? 4 : 0) | (d > EDGE ? 8 : 0);
    if (!m || m === 15) continue;
    const n: [number, number] = [x + cut(a, b), y], e: [number, number] = [x + 1, y + cut(b, c)], s: [number, number] = [x + cut(d, c), y + 1], q: [number, number] = [x, y + cut(a, d)];
    // the river on the right hand side when walking along
    const way: Record<number, [number, number][]> = { 1: [q, n], 2: [n, e], 3: [q, e], 4: [e, s], 5: [q, n, e, s], 6: [n, s], 7: [q, s], 8: [s, q], 9: [s, n], 10: [n, e, s, q], 11: [s, e], 12: [e, q], 13: [e, n], 14: [n, q] };
    const l = way[m];
    for (let i = 0; i < l.length; i += 2) { const k = key(l[i]); next.set(k, [l[i], l[i + 1]]); }
  }
  const lines: [number, number][][] = [], heads = new Set([...next.values()].map((v) => key(v[1])));
  const follow = (k: string) => { const p: [number, number][] = []; let v = next.get(k); while (v) { if (!p.length) p.push(v[0]); p.push(v[1]); next.delete(k); k = key(v[1]); v = next.get(k); } return p; };
  for (const k of [...next.keys()]) if (!heads.has(k) && next.has(k)) lines.push(follow(k));
  while (next.size) lines.push(follow(next.keys().next().value!));
  return lines;
}
/** One sheet of the ground behind the centre: SHEET metres wide, with a RIM around it that its neighbours have, too. */
export const SHEET = 128, RIM = 2;
export interface Sheet { id: Uint8Array<ArrayBuffer>; /** the edge of the asphalt, in tiles of the map */ kerbs: [number, number][][] }
export function laySheet(S: number, x: number, y: number): Sheet {
  const n = SHEET + 2 * RIM, { tiles } = layGround(S, { x: x - RIM, y: y - RIM, w: n, h: n }), w = n * 2, raw = new Float32Array(w * w), field = new Float32Array(w * w), F = S / 2, row = n * S;
  for (let j = 0; j < row; j++) for (let i = 0; i < row; i++) if (tiles[j * row + i] === T.Road) raw[Math.floor(j / F) * w + Math.floor(i / F)] += 1 / (F * F * 9);
  for (let j = 1; j < w - 1; j++) for (let i = 1; i < w - 1; i++) { let s = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += raw[(j + b) * w + i + a]; field[j * w + i] = s; }
  return { id: tiles, kerbs: outline(field, w, w).filter((l) => l.length > 7).map((l) => l.map(([a, b]) => [(a + 0.5) / 2 + x - RIM, (b + 0.5) / 2 + y - RIM])) };
}
export interface Laid { /** what lies where, S x S per tile */ id: Uint8Array<ArrayBuffer>; /** how much of the river is in each half tile */ hole: Uint8Array<ArrayBuffer>; lines: [number, number][][]; /** bumps of the water */ waves: Uint8ClampedArray<ArrayBuffer> }
export function lay(S: number): Laid {
  const { tiles } = layGround(S), F = S / 2, w = W * S, h = H * S;
  // Where the river is, slightly blurred so its edge is a smooth line
  const fw = W * 2, fh = H * 2, raw = new Float32Array(fw * fh), field = new Float32Array(fw * fh), id = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, t = tiles[i], wet = t === T.Bank || t === T.Water; id[i] = wet ? T.Paver : t === T.Basin && x < (TX - 100) * S ? T.Plaza : t === T.Plaza && slate((x + 0.5) / S - OX, (y + 0.5) / S - TY) ? SLATE : t; if (wet) raw[Math.floor(y / F) * fw + Math.floor(x / F)] += 1 / (F * F); }
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    let s = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) s += raw[Math.max(0, Math.min(fh - 1, y + j)) * fw + Math.max(0, Math.min(fw - 1, x + i))];
    field[y * fw + x] = s / 25;
  }
  const N = 256, waves = new Uint8ClampedArray(N * N * 4), hgt = new Float32Array(N * N);
  const ripples = Array.from({ length: 26 }, (_, i) => { const n = 2 + i * 0.8, t = i * 2.399; return [Math.round(Math.cos(t) * n), Math.round(Math.sin(t) * n * 0.7), i * 1.9, 1.5 / n]; });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (const [a, b, p, k] of ripples) s += Math.sin(((x * a + y * b) / N) * Math.PI * 2 + p) * k; hgt[y * N + x] = s; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const g = (X: number, Y: number) => hgt[(Y & 255) * N + (X & 255)]; waves.set([128 - (g(x + 1, y) - g(x - 1, y)) * 170, 128 - (g(x, y + 1) - g(x, y - 1)) * 170, 230, 255], (y * N + x) * 4); }
  return { id, hole: Uint8Array.from(field, (v) => Math.round(v * 255)), lines: outline(field, fw, fh), waves };
}
