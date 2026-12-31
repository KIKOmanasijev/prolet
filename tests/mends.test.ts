import { expect, it } from 'vitest';
import { blocked, buildWorld, OX, OY } from '../shared/world.js';
import { DIRT, FLIGHTS, LANES, SHEDS, WALKS } from '../shared/mends-data.js';
import { MEND_LOOKS } from '../shared/mends.js';

const world = buildWorld();
it('the ways that were missing in the centre can be walked', () => {
  const shut: string[] = [];
  for (const [kind, list] of Object.entries({ LANES, DIRT, FLIGHTS, WALKS })) for (const [, p] of list) { let n = 0, bad = 0; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], k = Math.ceil(Math.hypot(c - a, d - b) * 2); for (let s = 0; s <= k; s++) { n++; if (blocked(world, a + ((c - a) * s) / k + OX, b + ((d - b) * s) / k + OY)) bad++; } } if (bad / n > 0.25) shut.push(`${kind} ${p[0]} … ${p[p.length - 1]}: ${bad} of ${n}`); }
  expect(shut).toEqual([]);
});
it('the sheds have a look', () => { for (const [id] of SHEDS) expect(MEND_LOOKS[id], id).toBeTruthy(); });
