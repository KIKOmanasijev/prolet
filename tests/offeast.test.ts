import { expect, it } from 'vitest';
import { EAST_STREETS } from '../shared/east-data.js';
import { offEast, offEastSlow } from '../shared/east.js';

it('asking only the streets near by gives the same answer as asking all', () => {
  let close = 0, seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, all = EAST_STREETS.flatMap(([, , p]) => p), bad: unknown[] = [];
  for (let i = 0; i < 60_000; i++) { const [x0, y0] = all[Math.floor(r() * all.length)], wide = i % 3 ? 30 : 400, x = x0 + (r() - 0.5) * wide, y = y0 + (r() - 0.5) * wide, far = [0, 0.4, 2, 8, 20][i % 5], a = offEast(x, y, far); if (a !== offEastSlow(x, y, far)) bad.push([x, y, far]); if (!a) close++; }
  expect(bad).toEqual([]); expect(close).toBeGreaterThan(5000);
});
