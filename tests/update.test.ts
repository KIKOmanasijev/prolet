import { expect, test } from 'vitest';
import { quiet } from '../src/update.js';

const s = 1000, at = (sec: number, o: { calm?: boolean; reads?: boolean; was?: number } = {}) => quiet({ now: 1e6 + sec * s, since: 1e6, was: o.was ?? 0, calm: !!o.calm, reads: !!o.reads });

test('a new version waits for an open window, and counts down in full once it is closed', () => {
  for (const t of [1, 33, 60, 280]) expect(at(t, { reads: true })).toBe(0);
  expect(at(100, { calm: true })).toBe(1e6 + 100 * s); // from now on, not from some time ago
  expect(at(104, { reads: true, was: 1e6 + 100 * s })).toBe(0); // and it stops when the next one is opened
});
test('it does not wait for ever, and whoever only walks does not get that long', () => {
  expect(at(293, { reads: true })).toBeGreaterThan(0); expect(at(20)).toBe(0); expect(at(33)).toBeGreaterThan(0); expect(at(35, { calm: true, was: 7 })).toBe(7);
});
