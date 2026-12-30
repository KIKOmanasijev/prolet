import { expect, test } from 'vitest';
import { distance, ranked, type Row } from '../src/board.js';

const row = (id: string, level: number, me = false): Row => ({ id, name: id, me, level, title: '', doing: '', far: 0, mic: 'on', talking: false, muted: false, call: null });
test('the highest level stands on top, me before others of the same level', () => {
  expect(ranked([row('b', 1), row('a', 1), row('c', 5), row('z', 1, true)]).map((r) => r.id)).toEqual(['c', 'z', 'a', 'b']);
});
test('distances are short to read', () => { expect(distance(34.6)).toBe('35 m'); expect(distance(1240)).toBe('1.2 km'); });
