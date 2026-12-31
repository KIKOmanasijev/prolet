import { describe, expect, it } from 'vitest';
import { blocked, buildWorld, OX, OY } from '../shared/world.js';
import { crashes, parkedCars } from '../shared/cars.js';
import { CORNER, FIELD_CARS, FIELD_HOUSES, FIELD_LOOKS } from '../shared/fields.js';
import { SLOTS } from '../shared/homes.js';

const world = buildWorld();
const ROUTES: Record<string, [number, number][]> = {
  'ул. Индустриска': [[686, 373], [723, 388], [731.8, 411], [726, 421.3], [703.6, 422.8], [649, 416], [590, 411], [418, 390], [399, 404], [390, 474], [394, 567]],
  'ул. Дамјан Груев': [[744, 430], [799, 468], [866, 515], [954, 582], [1031, 638], [1123, 695], [1203, 752], [1285, 822], [1362, 850], [1395, 886], [1430, 929]],
  'the expressway': [[800, 1123.4], [1135, 981], [1440, 844], [1722, 717], [1893, 640], [2091, 552], [2263, 496], [2431, 472]],
  'the old railway': [[775, 416], [1024, 459], [1376, 535], [1669, 609], [1795, 643]],
  'over the river': [[1884, 666], [2007, 698], [2147, 739], [2232, 760], [2262, 769], [2291, 776]],
};
describe('the fields and factories in the south', () => {
  for (const [name, way] of Object.entries(ROUTES)) it(`${name} can be walked from end to end`, () => {
    const shut: string[] = []; for (let i = 1; i < way.length; i++) { const [a, b] = way[i - 1], [c, d] = way[i], n = Math.ceil(Math.hypot(c - a, d - b) * 2); for (let k = 0; k <= n; k++) { const x = a + ((c - a) * k) / n, y = b + ((d - b) * k) / n; if (blocked(world, x + OX, y + OY)) shut.push(`${x.toFixed(1)},${y.toFixed(1)}`); } }
    expect(shut).toEqual([]);
  });
  it('every hall has a look, and the rooms of the homes lie in their corner', () => { for (const [id] of FIELD_HOUSES) expect(FIELD_LOOKS[id], id).toBeTruthy(); for (const s of SLOTS) { expect(s.x - OX).toBeGreaterThan(CORNER.x + 8); expect(s.y - OY).toBeGreaterThan(CORNER.y + 8); } });
  it('the cars there stand free', () => { const cars = parkedCars(); for (const [x, y] of FIELD_CARS) { const c = cars.find((q) => Math.hypot(q.x - OX - x, q.y - OY - y) < 0.2); expect(c && crashes(world, cars, c.id, c.x, c.y, c.a), `${x}, ${y}`).toBe(false); } });
});
