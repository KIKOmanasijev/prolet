import { expect, test, vi } from 'vitest';
vi.mock('../src/rush.css', () => ({}));
import { IDS } from '../shared/bag.js';
import { isSweet, Rush, RUSH } from '../src/rush.js';

test('only sweets from the market make fast, for half a minute, and a second one starts the time anew', () => {
  expect(IDS.filter(isSweet)).toEqual(['donut', 'ginger', 'floss']);
  const r = new Rush(); expect(r.times(0)).toBe(1); expect(r.eat('chestnuts', 0)).toBeNull(); expect(r.eat(undefined, 0)).toBeNull(); expect(r.times(1)).toBe(1);
  expect(r.eat('donut', 1000)).toContain('30 seconds'); expect(r.times(30_999)).toBe(RUSH.times); expect(r.times(31_000)).toBe(1);
  r.eat('floss', 40_000); r.eat('ginger', 60_000); expect(r.left(60_000)).toBe(RUSH.lasts); r.stop(); expect(r.times(60_001)).toBe(1);
});
