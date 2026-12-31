import { expect, test } from 'vitest';
import { falls, limit, lower, type Note } from '../src/fall.js';

const MIN = 60_000, note = (o: Partial<Note> = {}): Note => ({ v: '1', open: true, from: 0, at: MIN, n: 0, ...o });
test('a page that ended without a goodbye counts, and the game gets lighter each time until the map', () => {
  expect(falls(null, '1', 5)).toBe(0);
  let n = 0; const seen = [limit(n)]; for (let i = 0; i < 4; i++) { n = falls(note({ n }), '1', MIN + 3000); seen.push(limit(n)); }
  expect(seen).toEqual(['high', 'middle', 'light', 'map', 'map']);
});
test('leaving, or coming back much later, is no fall', () => {
  expect(falls(note({ open: false }), '1', MIN + 3000)).toBe(0); expect(falls(note(), '1', MIN * 20)).toBe(0);
  expect(falls(note({ open: false, n: 2 }), '1', MIN + 3000)).toBe(2); // and what was learned stays for a day
  expect(falls(note({ open: false, n: 2 }), '1', 26 * 60 * MIN)).toBe(0);
});
test('a long good visit and a new version start anew', () => {
  expect(falls(note({ n: 2, at: 10 * MIN }), '1', 10 * MIN + 3000)).toBe(1); expect(falls(note({ n: 2 }), '2', MIN + 3000)).toBe(0);
});
test('never above what the player chose', () => { expect(lower('high', 'light')).toBe('light'); expect(lower('light', 'middle')).toBe('light'); });
