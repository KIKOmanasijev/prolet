/** Houses and trees that nobody measured, in a few letters each: there are thousands of them. Metres from Prolet. */
import type { Pt } from './world.js';

export const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', X0 = -400, Y0 = -1100;
const put = (v: number, n: number) => { let s = ''; for (let i = 0; i < n; i++) { s = B64[v & 63] + s; v >>= 6; } return s; }, get = (s: string, i: number, n: number) => { let v = 0; for (let k = 0; k < n; k++) v = v * 64 + B64.indexOf(s[i + k]); return v; };
/** x, y in half metres; face: 120 steps round, its front looks to the left of that way; width and depth in half metres. Nine letters. */
const LONG = 9, SMALL = 7;
export const packHouse = (x: number, y: number, face: number, w: number, d: number) => put(Math.round((x - X0) * 2), 3) + put(Math.round((y - Y0) * 2), 2) + put(face, 2) + put(Math.round(w * 2), 1) + put(Math.round(d * 2), 1);
/** The first two corners are the ends of its front. */
export function unpackHouses(s: string): Pt[][] {
  const r1 = (v: number) => Math.round(v * 100) / 100;
  return Array.from({ length: s.length / LONG }, (_, i) => { const o = i * LONG, x = get(s, o, 3) / 2 + X0, y = get(s, o + 3, 2) / 2 + Y0, a = (get(s, o + 5, 2) * 3 * Math.PI) / 180, w = get(s, o + 7, 1) / 4, d = get(s, o + 8, 1) / 4, c = Math.cos(a), q = Math.sin(a); return ([[-w, -d], [w, -d], [w, d], [-w, d]] as Pt[]).map(([u, v]): Pt => [r1(x + c * u - q * v), r1(y + q * u + c * v)]); });
}
export const packTree = (x: number, y: number, kind: number) => put(Math.round((x - X0) * 5), 3) + put(Math.round((y - Y0) * 5), 3) + put(kind, 1);
export const unpackTrees = (s: string): [number, number, number][] => Array.from({ length: s.length / SMALL }, (_, i) => { const o = i * SMALL; return [get(s, o, 3) / 5 + X0, get(s, o + 3, 3) / 5 + Y0, get(s, o + 6, 1)]; });
