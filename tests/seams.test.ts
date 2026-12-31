import { describe, expect, it } from 'vitest';
import { blocked, buildWorld, OX, OY } from '../shared/world.js';
import { SEAM_HOUSES, SEAM_LOOKS } from '../shared/seams.js';

const world = buildWorld();
const ROUTES: Record<string, [number, number][]> = {
  'АСНОМ': [[60, -117.2], [94, -119], [154, -122], [200, -126]],
  'Балашо': [[79, -231], [108, -227], [122, -221], [137, -211], [146, -197], [149, -182], [154, -122], [161, -1], [177, 6], [191, 10]],
  '8ми Септември': [[98.6, -30], [100, -9], [108, 4], [120, 17], [136, 29], [172, 56], [190, 68]],
  'Кузман Јосифовски Питу': [[150.4, -366], [148, -300], [141, -290], [70, -293], [56, -297], [53.4, -312]],
  'Димитар Влахов, across the old edge': [[-340, 110], [-340, 150], [-343, 172]],
};
describe('the seams between the centre and the rest of the town', () => {
  for (const [name, way] of Object.entries(ROUTES)) it(`${name} can be walked from end to end`, () => {
    const shut: string[] = [];
    for (let i = 1; i < way.length; i++) { const [a, b] = way[i - 1], [c, d] = way[i], n = Math.ceil(Math.hypot(c - a, d - b) * 2); for (let k = 0; k <= n; k++) { const x = a + ((c - a) * k) / n, y = b + ((d - b) * k) / n; if (blocked(world, x + OX, y + OY)) shut.push(`${x.toFixed(1)},${y.toFixed(1)}`); } }
    expect(shut).toEqual([]);
  });
  it('every house has a look', () => { for (const [id] of SEAM_HOUSES) expect(SEAM_LOOKS[id], id).toBeTruthy(); });
});
