/** How far it really is on foot from the bar of Prolet: around houses, walls and over the bridges, not as the crow flies. Looked at once for the whole middle of the town. */
import { blocked, OX, OY, type World } from '../shared/world.js';

/** Metres between two points that are looked at; how far around Prolet; how close to somebody is close enough; when there is no way at all, so many times the straight line. */
const STEP = 0.5, AROUND = 340, NEAR = 5, N = (2 * AROUND) / STEP + 1;
export const DETOUR = 1.6;
const known = new WeakMap<World, Float32Array>();
const col = (x: number) => Math.round((x - OX + AROUND) / STEP), row = (y: number) => Math.round((y - OY + AROUND) / STEP);

/** Metres from the bar to every point. */
function field(world: World, from: { x: number; y: number }): Float32Array {
  const old = known.get(world); if (old) return old;
  const free = new Uint8Array(N * N), far = new Float32Array(N * N).fill(Infinity), rings: number[][] = [];
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) free[j * N + i] = blocked(world, OX - AROUND + i * STEP, OY - AROUND + j * STEP) ? 0 : 1;
  const put = (k: number, d: number) => { far[k] = d; (rings[Math.round(d * 10)] ??= []).push(k); };
  // where one stands may lie between two points
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const k = (row(from.y) + j) * N + col(from.x) + i; if (free[k]) put(k, Math.hypot(i, j) * STEP); }
  for (let q = 0; q < rings.length; q++) for (const k of rings[q] ?? []) {
    const d = far[k]; if (Math.round(d * 10) < q) continue;
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = k + j * N + i, e = d + (i && j ? STEP * Math.SQRT2 : STEP); if (free[n] && (!i || !j || (free[k + i] && free[k + j * N])) && e < far[n] - 1e-3) put(n, e); }
  }
  known.set(world, far); return far;
}
/** Metres on foot from the bar to somebody. */
export function wayTo(world: World, bar: { x: number; y: number }, to: { x: number; y: number }): number {
  const far = field(world, bar), c = col(to.x), r = row(to.y), n = NEAR / STEP; let best = Infinity;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (Math.hypot(i, j) <= n && r + j >= 0 && r + j < N && c + i >= 0 && c + i < N) best = Math.min(best, far[(r + j) * N + c + i] + Math.hypot(i, j) * STEP);
  const line = Math.hypot(to.x - bar.x, to.y - bar.y); return best < Infinity ? Math.max(line, best) : line * DETOUR;
}
