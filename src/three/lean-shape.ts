/** The sums behind lean.ts, without three.js, so that they can run beside the page and in tests. */
import type { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';

/** How far a surface may be from where it belongs, in metres, for each simpler version. */
export const ERRORS = [0.005, 0.015, 0.045, 0.13, 0.38];
export interface Job { id: number; index: Uint32Array; pos: Float32Array; nor: Float32Array | null; uv: Float32Array | null; col: Float32Array | null; /** where it stands, when it stands on the ground of the town by itself: the graphics card lifts every corner by the height there */ at: number[] | null; /** corners that look the same may be one; not for bodies, whose corners also belong to bones */ weld: boolean; /** metres per unit of its corners */ unit: number }
export interface Lean { index: Uint32Array; /** first corner and number of corners of each version, the full one first */ parts: [number, number][] }

/** Every corner gets the number of the first one that is just like it. */
function weld(j: Job) {
  const n = j.pos.length / 3, lists: [Float32Array, number, number][] = [[j.pos, 3, 2000]]; if (j.nor) lists.push([j.nor, 3, 60]); if (j.uv) lists.push([j.uv, 2, 8000]); if (j.col) lists.push([j.col, j.col.length / n, 250]);
  const size = 1 << Math.ceil(Math.log2(n * 1.6 + 2)), table = new Int32Array(size).fill(-1), to = new Uint32Array(n);
  const same = (a: number, b: number) => { for (const [l, k, q] of lists) for (let i = 0; i < k; i++) if (Math.round(l[a * k + i] * q) !== Math.round(l[b * k + i] * q)) return false; return true; };
  for (let v = 0; v < n; v++) {
    let h = 17; for (const [l, k, q] of lists) for (let i = 0; i < k; i++) h = (Math.imul(h, 16777619) ^ Math.round(l[v * k + i] * q)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13;
    let s = h & (size - 1); while (table[s] >= 0 && !same(table[s], v)) s = (s + 1) & (size - 1);
    if (table[s] < 0) table[s] = v; to[v] = table[s];
  }
  return to;
}
export function simpler(M: typeof MeshoptSimplifier, j: Job, heightAt: (x: number, z: number) => number): Lean {
  const all = j.pos.length / 3; let index = j.index;
  if (j.weld) { const to = weld(j); index = index.map((v) => to[v]); }
  // Only the corners in use: twins that nobody uses any more would look like seams
  const own = new Int32Array(all).fill(-1), back: number[] = [], small = index.map((v) => { if (own[v] < 0) { own[v] = back.length; back.push(v); } return own[v]; }), n = back.length;
  const cn = j.col ? j.col.length / all : 0, stride = (j.nor ? 3 : 0) + (j.uv ? 2 : 0) + (j.col ? 3 : 0), pos = new Float32Array(n * 3), attr = new Float32Array(n * Math.max(1, stride)), m = j.at;
  back.forEach((v, i) => {
    let o = i * stride; if (j.nor) for (let k = 0; k < 3; k++) attr[o++] = j.nor[v * 3 + k]; if (j.uv) for (let k = 0; k < 2; k++) attr[o++] = j.uv[v * 2 + k]; if (j.col) for (let k = 0; k < 3; k++) attr[o++] = j.col[v * cn + k];
    const x = j.pos[v * 3], y = j.pos[v * 3 + 1], z = j.pos[v * 3 + 2];
    pos.set([x * j.unit, y * j.unit + (m ? heightAt(m[0] * x + m[4] * y + m[8] * z + m[12], m[2] * x + m[6] * y + m[10] * z + m[14]) : 0), z * j.unit], i * 3);
  });
  const lists: Uint32Array[] = [index]; let last: Uint32Array = small;
  for (const e of ERRORS) {
    const soft = e > 0.02, flags = ['ErrorAbsolute' as const, 'Prune' as const, ...(soft ? ['Permissive' as const] : [])], three = (w: number) => [e * w, e * w, e * w], w = [...(j.nor ? three(soft ? 0.3 : 1.5) : []), ...(j.uv ? [2, 2] : []), ...(j.col ? three(2) : [])];
    const [next] = stride ? M.simplifyWithAttributes(last, pos, 3, attr, stride, w, null, 0, e, flags) : M.simplify(last, pos, 3, 0, e, flags);
    // Hardly simpler: then the same again
    if (next.length < last.length * 0.8) { last = next; lists.push(next.map((v) => back[v])); } else lists.push(lists[lists.length - 1]);
  }
  const parts: [number, number][] = [], out = new Uint32Array(lists.reduce((a, l, i) => a + (i && l === lists[i - 1] ? 0 : l.length), 0)); let o = 0;
  lists.forEach((l, i) => { if (i && l === lists[i - 1]) { parts.push(parts[i - 1]); return; } out.set(l, o); parts.push([o, l.length]); o += l.length; });
  return { index: out, parts };
}
