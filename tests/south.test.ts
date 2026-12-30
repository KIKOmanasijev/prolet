import { expect, test } from 'vitest';
import { BOLLARDS, laySouth } from '../shared/south.js';

type Pt = [number, number]; const ROAD = 4;
const off = (p: Pt[], x: number, y: number) => Math.min(...p.slice(1).map((b, i) => { const a = p[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); }));
const inside = (p: Pt[], x: number, y: number) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
/** What lies on the ground there: the last thing drawn over it. */
function ground(x: number, y: number) {
  let on = -1;
  laySouth({ poly: (p, t) => { if (inside(p, x, y)) on = t; }, line: (p, w, t) => { if (off(p, x, y) <= w / 2) on = t; }, disc: (a, b, r, t) => { if (Math.hypot(x - a, y - b) <= r) on = t; } });
  return on;
}
test('the posts stand along the kerb, none of them on the road', () => {
  expect(BOLLARDS.length).toBeGreaterThan(10);
  for (const [x, y] of BOLLARDS) expect(ground(x, y), `the post at ${x.toFixed(1)}, ${y.toFixed(1)}`).not.toBe(ROAD);
});
