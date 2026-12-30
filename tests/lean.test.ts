import { MeshoptSimplifier as M } from 'three/addons/libs/meshopt_simplifier.module.js';
import { beforeAll, expect, test } from 'vitest';
import { ERRORS, simpler, type Job } from '../src/three/lean-shape.js';

beforeAll(() => M.ready);
/** A post of 24 sides and 10 rings; its corners are not shared, as in Shape. */
function post(r: number, h: number, unit = 1): Job {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], index: number[] = [], N = 24, K = 10;
  for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const o = pos.length / 3; for (const [a, b] of [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]]) { const t = ((a % N) / N) * Math.PI * 2; pos.push(Math.cos(t) * r, (b / K) * h, Math.sin(t) * r); nor.push(Math.cos(t), 0, Math.sin(t)); uv.push(0, 0); } index.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  return { id: 0, index: Uint32Array.from(index), pos: Float32Array.from(pos), nor: Float32Array.from(nor), uv: Float32Array.from(uv), col: null, at: null, weld: true, unit };
}
/** How wide a shape is in x and how high, in its own units. */
const size = (j: Job, l: Uint32Array) => { const x = [...l].map((v) => j.pos[v * 3]), y = [...l].map((v) => j.pos[v * 3 + 1]); return [Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)]; };
test('each version is simpler than the one before and still as big', () => {
  const j = post(0.2, 5), r = simpler(M, j, () => 0); expect(r.parts.length).toBe(ERRORS.length + 1); expect(r.parts[0]).toEqual([0, j.index.length]);
  for (let i = 1; i < r.parts.length; i++) expect(r.parts[i][1]).toBeLessThanOrEqual(r.parts[i - 1][1]);
  expect(r.parts[2][1]).toBeLessThan(j.index.length / 4);
  for (const [i, e] of ERRORS.entries()) { if (e > 0.1) break; const [o, n] = r.parts[i + 1], [w, h] = size(j, r.index.slice(o, o + n)); expect(Math.abs(w - 0.4)).toBeLessThan(e * 2.5); expect(Math.abs(h - 5)).toBeLessThan(e * 2.5); }
});
test('a small model that is drawn big keeps more', () => { const n = (u: number) => simpler(M, post(0.02, 0.5, u), () => 0).parts[2][1]; expect(n(10)).toBeGreaterThan(n(1)); });
test('a flat road keeps the corners where the ground bends', () => {
  const pos: number[] = [], index: number[] = [], up = (x: number) => Math.max(0, x - 50) * 0.2; for (let i = 0; i <= 20; i++) pos.push(i * 5, 0, 0, i * 5, 0, 4); for (let i = 0; i < 20; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  const j: Job = { id: 0, index: Uint32Array.from(index), pos: Float32Array.from(pos), nor: null, uv: null, col: null, at: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], weld: true, unit: 1 }, r = simpler(M, j, up), [o, n] = r.parts[2], xs = new Set([...r.index.slice(o, o + n)].map((v) => pos[v * 3]));
  expect(n).toBeLessThan(index.length / 3); expect(xs.has(50)).toBe(true);
});
