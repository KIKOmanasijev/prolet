import { expect, test } from 'vitest';
import { along, headingAt } from '../shared/innoverse.js';
import { Traffic } from '../server/traffic.js';
import { CHASER, FIRST, townCars, ways } from '../shared/traffic.js';
import { FROM_RING, MEDIAN, STREET_END, TO_RING, WEST_CARS, WEST_HOUSES, WEST_RING, WEST_STREETS } from '../shared/vlahov.js';
import { RING } from '../shared/walk.js';
import { buildWorld, idx, OX, OY, T, W, type Pt } from '../shared/world.js';

const world = buildWorld(), cell = ([x, y]: Pt) => idx(Math.floor(x + OX), Math.floor(y + OY));
const points = (p: Pt[]) => p.slice(1).flatMap(([x, y], i): Pt[] => { const [a, b] = p[i], n = Math.ceil(Math.hypot(x - a, y - b)); return Array.from({ length: n + 1 }, (_, k): Pt => [a + ((x - a) * k) / n, b + ((y - b) * k) / n]); });
const inMap = ([x, y]: Pt) => x > 1.5 - OX && y > 1.5 - OY && y < 128;
/** Everything one gets to over free squares; as a car: only where the squares beside it are free as well. */
function reach(from: Pt, wide: boolean) {
  const shut = wide ? world.solid : world.walking, ok = (k: number) => k % W > 0 && k % W < OX + 112 && k > W && k < W * (OY + 130) && !shut[k] && (!wide || (!shut[k - 1] && !shut[k + 1] && !shut[k - W] && !shut[k + W])), seen = new Set([cell(from)]), queue = [...seen];
  for (const k of queue) for (const d of [1, -1, W, -W]) if (!seen.has(k + d) && ok(k + d)) { seen.add(k + d); queue.push(k + d); }
  return seen;
}
/** The way from InnoVerse to Тодосија Паунов as it really is: down the street, round the end of the boulevard, along it, round the next two. */
const route: Pt[] = [...Array.from({ length: Math.floor(STREET_END) }, (_, t) => along(t)), [-346, 76], [-337, 85.3], ...FROM_RING, [-104, 76], [-78, 82], [-66, 88.5], [-45, 78], [43, 78], [58, 80], [RING.x, RING.y + 13], [84, 80]];

test('ул. Димитар Влахов leads over its roundabout and the boulevard to ул. Тодосија Паунов, without a gap', () => {
  const foot = reach([14.5, -8], false), car = reach([5, 65], true);
  for (const p of points(route)) { if (p[0] < -80) expect(world.tiles[cell(p)], `${p}`).toBe(T.Road); expect(car.has(cell(p)), `by car at ${p}`).toBe(true); expect(foot.has(cell(p)), `on foot at ${p}`).toBe(true); }
  for (const p of points(TO_RING)) expect(car.has(cell(p)), `back at ${p}`).toBe(true);
});
test('every new street is asphalt and free from end to end, and no house stands on it', () => {
  for (const [w, line] of WEST_STREETS) for (const p of points(line).filter(inMap)) { expect(world.tiles[cell(p)], `${w} m wide at ${p}`).toBe(T.Road); expect(world.solid[cell(p)], `${p}`).toBe(0); }
  expect(new Set(WEST_HOUSES.map((h) => h[3])).size).toBe(WEST_HOUSES.length);
});
test('the bed between the carriageways leaves both of them free', () => {
  for (const [x, y] of points([...MEDIAN, MEDIAN[0]])) for (const p of points([...TO_RING]).concat(points(FROM_RING))) expect(Math.hypot(p[0] - x, p[1] - y)).toBeGreaterThan(1.8);
});
test('traffic goes down the street and against the clock around the roundabout', () => {
  let down = 0, round = 0;
  for (const w of ways) for (let i = 0; i < w.n; i++) {
    const x = w.x[i] - OX, y = w.y[i] - OY; expect(world.solid[idx(Math.floor(w.x[i]), Math.floor(w.y[i]))], `${x} ${y}`).toBe(0);
    if (x < -250) expect(world.tiles[idx(Math.floor(w.x[i]), Math.floor(w.y[i]))], `${x} ${y}`).toBe(T.Road);
    const dx = x - WEST_RING.x, dy = y - WEST_RING.y;
    if (Math.hypot(dx, dy) < 10.2) { round++; expect(dx * -Math.cos(w.a[i]) - dy * Math.sin(w.a[i]), `${x} ${y}`).toBeLessThan(0); }
    for (let t = 80; t < 225; t += 5) { const [a, b] = along(t); if (Math.hypot(a - x, b - y) < 1) { down++; expect(Math.cos(headingAt(t) - w.a[i])).toBeGreaterThan(0.9); } }
  }
  expect(down).toBeGreaterThan(20); expect(round).toBeGreaterThan(50);
});
test('the parked cars stand on something hard, clear of whoever drives by', () => {
  for (const [x, y] of WEST_CARS) { expect([T.Road, T.Concrete], `${x} ${y}`).toContain(world.tiles[cell([x, y])]); expect(world.solid[cell([x, y])], `${x} ${y}`).toBe(0); for (const w of ways) for (let i = 0; i < w.n; i++) expect(Math.hypot(w.x[i] - OX - x, w.y[i] - OY - y)).toBeGreaterThan(2.4); }
});
test('who is on the roundabout goes first, nobody is stuck there, and nobody drives through anybody', () => {
  let t = 0, seed = 7, stops = 0, on = 0, gone = 0; const cars = townCars(), T = new Traffic(world, cars, () => t, () => (seed = (seed * 16807) % 2147483647) / 2147483647), own = cars.slice(FIRST, CHASER);
  for (let i = 0; i < 8 * 600; i++) {
    t += 125; const was = own.map((c) => [c.x, c.y]); T.step(0.125, new Set(), []);
    own.forEach((c, k) => { if (Math.hypot(c.x - was[k][0], c.y - was[k][1]) > 5) gone++; if (Math.hypot(c.x - OX - WEST_RING.x, c.y - OY - WEST_RING.y) < 10.5) { on++; if (c.v < 0.2) stops++; } });
    for (const [k, a] of own.entries()) for (const b of own.slice(k + 1)) if (a.x < OX - 270 && b.x < OX - 270) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(1.7);
  }
  expect(on).toBeGreaterThan(500); expect(stops / on).toBeLessThan(0.1); expect(gone).toBeLessThan(12);
});
