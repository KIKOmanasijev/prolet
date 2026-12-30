import { expect, test } from 'vitest';
import { Traffic } from '../server/traffic.js';
import { depth, halfOf, SIZES } from '../shared/bulk.js';
import { SHOWN } from '../shared/cars.js';
import { CHASER, FIRST, townCars } from '../shared/traffic.js';
import { buildWorld } from '../shared/world.js';
import { SPECS } from '../src/three/models.js';

test('the sizes are those of the models', () => { for (const [k, [l, w]] of Object.entries(SIZES)) expect([k, l, w]).toEqual([k, SPECS[k as keyof typeof SIZES].len, SPECS[k as keyof typeof SIZES].wid]); });
test('no car stands inside another one', () => {
  for (const list of [townCars(), SHOWN]) for (const a of list) for (const b of list) if (a.id < b.id && Math.hypot(a.x - b.x, a.y - b.y) < 6) expect(depth(a, halfOf(a.color), b, halfOf(b.color)), `${a.id} and ${b.id}`).toBeLessThan(0.02);
});
test('the traffic flows, and nobody drives through anybody', () => {
  let t = 0, seed = 5, gone = 0; const cars = townCars(), T = new Traffic(buildWorld(), cars, () => t, () => (seed = (seed * 16807) % 2147483647) / 2147483647), own = cars.slice(FIRST, CHASER);
  for (let i = 0; i < 20 * 60 * 6; i++) {
    t += 50; T.step(0.05, new Set(), []); for (const a of own) gone += a.v * 0.05; if (i % 5) continue;
    for (const a of own) for (const b of cars) if (a !== b && Math.hypot(a.x - b.x, a.y - b.y) < 6 && depth(a, halfOf(a.color), b, halfOf(b.color)) > 0.03) throw new Error(`${a.id} in ${b.id} at ${t} ms`);
  }
  expect(gone / own.length / 360).toBeGreaterThan(6); // m/s, with all the bends and waiting
});
