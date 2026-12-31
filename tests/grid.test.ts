import { expect, test } from 'vitest';
import { crashes } from '../shared/cars.js';
import { Bits, flag, Sectors, spot } from '../shared/grid.js';
import { stuck } from '../shared/solid.js';
import { blocked, buildWorld, compact, H, SPAWN, W } from '../shared/world.js';

test('the small tables say the same as the big ones', () => {
  const from = Uint8Array.from({ length: 1000 }, (_, i) => Number(i % 7 === 0 || i % 31 === 0)), bits = new Bits(from);
  expect(Array.from(from, (_, i) => flag(bits, i))).toEqual([...from]); bits.set(1); expect(bits.get(1)).toBe(1); expect(bits.get(2)).toBe(0);
});
test('a square of the map is worked out once, and only when somebody asks', () => {
  let n = 0; const s = new Sectors((x0, y0, x1, y1, out) => { n++; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) out[spot(x, y)] = Number((x + y) % 3 === 0); });
  expect(n).toBe(0); for (const [x, y] of [[0, 0], [63, 63], [64, 63], [W - 1, H - 1], [1000, 1001]]) expect(s.at(x, y)[spot(x, y)]).toBe(Number((x + y) % 3 === 0)); expect(n).toBe(4);
});
test('walking and driving in the small world is like in the big one', () => {
  const big = buildWorld(), small = compact(buildWorld()); let both = 0;
  for (let i = 0; i < 6000; i++) { const x = SPAWN.x + Math.sin(i * 12.9) * 620, y = SPAWN.y + Math.cos(i * 7.7) * 480; if (x < 4 || y < 4 || x > W - 4 || y > H - 4) continue; const a = [blocked(big, x, y), stuck(big, x, y), crashes(big, [], 0, x, y, i)]; expect([blocked(small, x, y), stuck(small, x, y), crashes(small, [], 0, x, y, i)]).toEqual(a); both += Number(a[0]) + Number(!a[0]); }
  expect(both).toBeGreaterThan(3000);
});
