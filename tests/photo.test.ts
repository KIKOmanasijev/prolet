import { expect, test } from 'vitest';
import { develop, GRADES, inPicture, SHOT } from '../shared/photo.js';

test('who is in the picture: in front, not behind, beside or far away', () => {
  const at = (id: string, x: number, y: number) => ({ id, x, y }), me = at('me', 0, 0), all = [me, at('far', 0, SHOT.reach + 1), at('two', 1, 8), at('one', 0, 3), at('behind', 0, -3), at('beside', 5, 0)];
  expect(inPicture(me, 0, 1, all).map((p) => p.id)).toEqual(['one', 'two']);
  expect(inPicture(me, 0, 0, all)).toEqual([]); expect(inPicture(me, NaN, 1, all)).toEqual([]);
  expect(inPicture(me, 1, 0, Array.from({ length: 30 }, (_, i) => at(`p${i}`, 5, i / 50)))).toHaveLength(SHOT.most);
});
test('films: colour changes nothing, black and white has no colour', () => {
  const one = (k: number) => { const px = new Uint8ClampedArray([200, 100, 50, 255]); develop(px, GRADES[k]); return [...px]; };
  expect(one(0)).toEqual([200, 100, 50, 255]); const [r, g, b, a] = one(1); expect([g, b, a]).toEqual([r, r, 255]); expect(one(2)[0]).toBeGreaterThan(one(2)[2]);
});
