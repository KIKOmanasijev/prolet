import { expect, test } from 'vitest';
import { CENTRE_LAMPS } from '../shared/centre.js';
import { along, INNO_CARS, INNO_POLES, INNO_ROW, TRACK } from '../shared/innoverse.js';
import { NAMES } from '../shared/looks.js';
import { buildWorld, idx, OX, OY, T, W, type Pt } from '../shared/world.js';

const world = buildWorld(), cell = ([x, y]: Pt) => idx(Math.floor(x + OX), Math.floor(y + OY));
/** All squares that can be reached from there; wide: only where a square and its neighbours are free, as a car needs it. */
function reach(from: Pt, wide: boolean) {
  const shut = wide ? world.solid : world.walking, ok = (k: number) => k % W < OX + 112 && k > W && k < W * (OY + 130) && !shut[k] && (!wide || (!shut[k - 1] && !shut[k + 1] && !shut[k - W] && !shut[k + W])), seen = new Set([cell(from)]), queue = [...seen];
  for (const k of queue) for (const d of [1, -1, W, -W]) if (!seen.has(k + d) && ok(k + d)) { seen.add(k + d); queue.push(k + d); }
  return seen;
}

test('one can walk and drive from Prolet to InnoVerse and on to the end of the street', () => {
  const foot = reach([14.5, -8], false), car = reach([5, 65], true);
  expect(foot.has(cell([-233, -121]))).toBe(true); // in front of its door
  for (let t = 0; t < 70; t += 2) { expect(foot.has(cell(along(t))), `on foot at ${t} m`).toBe(true); expect(car.has(cell(along(t))), `by car at ${t} m`).toBe(true); }
});
test('the street and the track behind it have no gap', () => {
  for (let t = 0; t < 71; t++) expect(world.tiles[cell(along(t))], `${t} m`).toBe(T.Road);
  for (let i = 1; i < TRACK.length; i++) for (let k = 0; k <= 20; k++) { const [a, b] = [TRACK[i - 1], TRACK[i]], c = cell([a[0] + ((b[0] - a[0]) * k) / 20, a[1] + ((b[1] - a[1]) * k) / 20]); expect([T.Gravel, T.Road, T.Concrete], `${i} ${k}`).toContain(world.tiles[c]); expect(world.solid[c]).toBe(0); }
});
test('the parked cars stand on something hard and leave the lane free', () => {
  expect(INNO_ROW.length).toBeGreaterThan(4);
  for (const [x, y] of INNO_CARS) { expect([T.Road, T.Concrete]).toContain(world.tiles[cell([x, y])]); expect(world.solid[cell([x, y])]).toBe(0); for (let t = 0; t < 72; t += 0.5) { const [a, b] = along(t); expect(Math.hypot(a - x, b - y)).toBeGreaterThan(3); } }
});
test('the shops of the street have their names', () => { for (const n of ['PRIME', 'HAPPY BELLY', 'STIHL', 'MOZZART BET']) expect(NAMES.some((s) => s.text === n)).toBe(true); });
test('no pole stands on the road, and every lamp there has its pole', () => {
  for (const p of [...INNO_POLES.concrete, ...INNO_POLES.orange]) expect(world.tiles[cell(p)], `${p}`).not.toBe(T.Road);
  const near = (l: Pt, p: Pt) => Math.hypot(l[0] + 0.5 - p[0], l[1] + 0.5 - p[1]) < 0.01; // drawn half a metre further, see furniture.ts
  for (const p of INNO_POLES.concrete.slice(0, 2)) expect(CENTRE_LAMPS.some((l) => near(l, p))).toBe(true);
});
