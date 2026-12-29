/** The slow part of the ground, without anything of three.js in it: runs in a worker (lay.worker.ts), or here when there is none. */
import { H, layGround, T, W } from '../../shared/world.js';

/** Never exactly a value of the field, or a line would break there. */
const EDGE = 0.5037;
function outline(field: Float32Array, w: number, h: number) {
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
export interface Laid { /** what lies where, S x S per tile */ id: Uint8Array<ArrayBuffer>; /** how much of the river is in each half tile */ hole: Uint8Array<ArrayBuffer>; lines: [number, number][][]; /** bumps of the water */ waves: Uint8ClampedArray<ArrayBuffer> }
export function lay(S: number): Laid {
  const { tiles } = layGround(S), F = S / 2, w = W * S, h = H * S;
  // Where the river is, slightly blurred so its edge is a smooth line
  const fw = W * 2, fh = H * 2, raw = new Float32Array(fw * fh), field = new Float32Array(fw * fh), id = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, t = tiles[i], wet = t === T.Bank || t === T.Water; id[i] = wet ? T.Paver : t; if (wet) raw[Math.floor(y / F) * fw + Math.floor(x / F)] += 1 / (F * F); }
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
