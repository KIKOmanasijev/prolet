import { expect, test } from 'vitest';
import { CHASER, FIRST } from '../shared/traffic.js';
import { Skids, slides } from '../src/three/skids.js';
import type { Smoke } from '../src/three/smoke.js';

test('cars of the town never smoke or leave lines, however unevenly they move; a player who slides does', () => {
  expect([slides({ id: 0 }), slides({ id: FIRST, names: '' }), slides({ id: FIRST, names: 'A' }), slides({ id: CHASER, names: 'P' })]).toEqual([true, false, true, false]);
  const run = (id: number, names: string) => { let puffs = 0; const s = new Skids({ tyre: () => { puffs++; } } as unknown as Smoke); for (let i = 0, y = 100; i < 120; i++) { y -= i % 8 < 4 ? 0.5 : 0.05; s.update([{ id, names, x: 100, y, a: 0 }], 1 / 60, 100, 100); } return puffs; };
  expect(run(FIRST, '')).toBe(0); expect(run(FIRST, 'A')).toBeGreaterThan(0);
});
