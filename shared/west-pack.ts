/** Outlines and middle lines of the west in a few letters each: there are thousands of points. Tenths of a metre from Prolet. */
import type { Pt } from './world.js';
import { B64 } from './east-pack.js';

const X0 = -1800, Y0 = -1200, HALF = 2048;
const put = (v: number, n: number) => { let s = ''; for (let i = 0; i < n; i++) { s = B64[v & 63] + s; v >>= 6; } return s; };
const CODE = new Map([...B64].map((c, i) => [c, i]));
/** How many points, the first one, then each as a step from the one before. A step is less than 200 metres. */
export function packShape(p: Pt[]) {
  let [x, y] = p[0].map((v) => Math.round(v * 10)), s = put(p.length, 1) + put(x - X0 * 10, 3) + put(y - Y0 * 10, 3); if (p.length > 63) throw new Error('too many points');
  for (const q of p.slice(1)) { const [a, b] = q.map((v) => Math.round(v * 10)); if (Math.max(Math.abs(a - x), Math.abs(b - y)) >= HALF) throw new Error('too long a step'); s += put(a - x + HALF, 2) + put(b - y + HALF, 2); x = a; y = b; } return s;
}
export function unpackShapes(s: string): Pt[][] {
  const out: Pt[][] = []; let i = 0; const get = (n: number) => { let v = 0; while (n--) v = v * 64 + CODE.get(s[i++])!; return v; };
  while (i < s.length) { const n = get(1); let x = get(3) + X0 * 10, y = get(3) + Y0 * 10; const p: Pt[] = [[x / 10, y / 10]]; for (let k = 1; k < n; k++) { x += get(2) - HALF; y += get(2) - HALF; p.push([x / 10, y / 10]); } out.push(p); } return out;
}
const SMALL = 7;
export const packPlant = (x: number, y: number, kind: number) => put(Math.round((x - X0) * 5), 3) + put(Math.round((y - Y0) * 5), 3) + put(kind, 1);
export const unpackPlants = (s: string): [number, number, number][] => Array.from({ length: s.length / SMALL }, (_, i) => { const get = (o: number, n: number) => { let v = 0; for (let k = 0; k < n; k++) v = v * 64 + CODE.get(s[i * SMALL + o + k])!; return v; }; return [get(0, 3) / 5 + X0, get(3, 3) / 5 + Y0, get(6, 1)]; });
