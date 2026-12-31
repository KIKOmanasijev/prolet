import { expect, it } from 'vitest';
import { bruise } from '../src/bruise.js';
it('a blow colours somebody for a couple of seconds, and a new one starts it again', () => {
  expect(bruise(undefined, 5000)).toBe(0); expect(bruise(1000, 1000)).toBe(1); expect(bruise(1000, 2500)).toBe(1);
  expect(bruise(1000, 3000)).toBeCloseTo(0.5); expect(bruise(1000, 3500)).toBe(0); expect(bruise(3000, 3500)).toBe(1);
});
