import { expect, test } from 'vitest';
import { Shade } from '../src/three/shade.js';

const at = (x: number, id = 1) => [[{ id, x, y: 0 }]];
test('shadows are drawn anew in every picture in which somebody near moves', () => {
  for (const speed of [2.2, 7, 25]) { const s = new Shade(); for (let i = 0; i < 60; i++) expect(s.due(at((i * speed) / 60), 0, 0, 30, 3)).toBe(true); }
});
test('they last for a few pictures while all stand still, or move far away', () => {
  const s = new Shade(), t = new Shade(); s.due(at(5), 0, 0, 30, 2); t.due(at(100), 0, 0, 30, 3);
  expect([1, 2, 3, 4].map(() => s.due(at(5), 0, 0, 30, 2))).toEqual([false, true, false, true]);
  expect([1, 2, 3, 4, 5, 6].map((i) => t.due(at(100 + i), 0, 0, 30, 3)).filter(Boolean)).toHaveLength(2);
});
test('a very slow walk adds up, and whoever turns up gets a shadow at once', () => {
  const s = new Shade(); s.due(at(0), 0, 0, 30, 99); let n = 0; for (let i = 1; i <= 40; i++) if (s.due(at(i * 0.004), 0, 0, 30, 99)) n++;
  expect(n).toBeGreaterThan(10); expect(s.due([[{ id: 2, x: 1, y: 1 }]], 0, 0, 30, 99)).toBe(true);
});
test('a jump on the spot counts, too', () => {
  const s = new Shade(); s.due([[{ id: 1, x: 0, y: 0 }]], 0, 0, 30, 99);
  expect(s.due([[{ id: 1, x: 0, y: 0, air: 0.2 }]], 0, 0, 30, 99)).toBe(true);
});
