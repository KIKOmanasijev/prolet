/** The way on foot from one spot to another: along pavements and paths, over the road where it is short, never through a wall, a fence or a table. */
import { CROSSINGS } from '../shared/looks.js';
import { ZEBRA_AT } from '../shared/mends.js';
import { stuck } from '../shared/solid.js';
import { blocked, idx, inMap, OX, OY, T, type World } from '../shared/world.js';

type Pt = [number, number];
/** How dear a metre is: nobody walks along a road, and nobody tramples the grass without a need. */
const COST: Partial<Record<T, number>> = { [T.Road]: 5, [T.Grass]: 1.8, [T.Bank]: 4, [T.Pitch]: 2 }, ZEBRA = 1.2;
/** So many squares are looked at before it gives up: about a tenth of a second on a slow machine. */
const MOST = 60_000;
const ALL = [...CROSSINGS, ...ZEBRA_AT], OPEN = new WeakMap<World, Map<number, number>>();
/** What a square costs; 0: closed. Looked up once. */
function cost(w: World, x: number, y: number) {
  let all = OPEN.get(w); if (!all) OPEN.set(w, (all = new Map())); const k = idx(x, y), had = all.get(k); if (had !== undefined) return had;
  const t = w.tiles[k] as T, c = !inMap(x, y) || blocked(w, x + 0.5, y + 0.5) || stuck(w, x + 0.5, y + 0.5) ? 0 : t === T.Road && ALL.some(([a, b]) => Math.hypot(a + OX - x, b + OY - y) < 4.5) ? ZEBRA : COST[t] ?? 1;
  all.set(k, c); return c;
}
/** The closest square one can stand on. */
export function openAt(w: World, x: number, y: number, far = 6): Pt | null {
  let best: Pt | null = null, d = far; for (let j = -far; j <= far; j++) for (let i = -far; i <= far; i++) { const a = Math.floor(x) + i, b = Math.floor(y) + j, e = Math.hypot(a + 0.5 - x, b + 0.5 - y); if (e < d && inMap(a, b) && cost(w, a, b)) { d = e; best = [a, b]; } } return best;
}
/** Straight on without touching anything, and not dearer than the way around: what that costs, or Infinity. */
function straight(w: World, a: Pt, b: Pt, shut: (x: number, y: number) => boolean) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 0.15); let sum = 0;
  for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, y = a[1] + ((b[1] - a[1]) * i) / n, c = cost(w, Math.floor(x), Math.floor(y)); if (!c || shut(x, y) || stuck(w, x, y)) return Infinity; sum += (c * d) / (n + 1); } return sum;
}
/** From here to there in world metres, as few points as possible, or null. `shut`: what stands there only now, like a car or somebody. */
export function wayTo(w: World, from: { x: number; y: number }, to: { x: number; y: number }, shut: (x: number, y: number) => boolean = () => false): Pt[] | null {
  const a = openAt(w, from.x, from.y, 3), b = openAt(w, to.x, to.y); if (!a || !b) return null;
  const at = new Map<number, { g: number; by: number; c: number; done?: true }>(), heap: [number, number][] = [], goal = idx(...b), first = idx(...a), W = idx(0, 1), far = (k: number) => 1.2 * Math.hypot((k % W) - b[0], Math.floor(k / W) - b[1]);
  const push = (f: number, k: number) => { let i = heap.push([f, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; for (let i = 0; ;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top[1]; };
  at.set(first, { g: 0, by: -1, c: 1 }); push(far(first), first); let seen = 0;
  while (heap.length) {
    const k = pop(), here = at.get(k)!; if (here.done) continue; here.done = true; if (k === goal) break; if (++seen > MOST) return null; const x = k % W, y = Math.floor(k / W);
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const c = cost(w, x + i, y + j); if (!c || (i && j && (!cost(w, x + i, y) || !cost(w, x, y + j))) || shut(x + i + 0.5, y + j + 0.5) || stuck(w, x + 0.5 + i / 2, y + 0.5 + j / 2)) continue;
      const q = idx(x + i, y + j), g = here.g + ((c + here.c) / 2) * (i && j ? Math.SQRT2 : 1), was = at.get(q); if (was && was.g <= g) continue; at.set(q, { g, by: k, c }); push(g + far(q), q);
    }
  }
  if (!at.get(goal)?.done) return null; const l: { p: Pt; g: number }[] = []; for (let k = goal; k >= 0; k = at.get(k)!.by) l.unshift({ p: [(k % W) + 0.5, Math.floor(k / W) + 0.5], g: at.get(k)!.g });
  // Corners that are not needed go
  const out: Pt[] = [l[0].p]; for (let i = 0; i < l.length - 1;) { let j = i + 1; for (let k = Math.min(l.length - 1, i + 40); k > i + 1; k--) if (straight(w, l[i].p, l[k].p, shut) <= (l[k].g - l[i].g) * 1.03 + 0.1) { j = k; break; } out.push(l[j].p); i = j; }
  if (Math.hypot(out[0][0] - from.x, out[0][1] - from.y) > 0.05 && straight(w, [from.x, from.y], out[0], shut) < Infinity) out.unshift([from.x, from.y]); return out;
}
