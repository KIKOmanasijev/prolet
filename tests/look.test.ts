import { expect, test } from 'vitest';
import { cleanLook, isGirl, LOOK_SIZES, randomLook } from '../shared/look.js';
import { girlName } from '../shared/names.js';

test('names of girls are recognised, in both alphabets', () => {
  for (const n of ['Bojana', 'bojana', 'Бојана', 'Ана', 'Ana Marija', 'Билјана', 'Весна', 'Ќерка', 'Živka', 'Meri', 'Ines', 'BOJANA_99']) expect(girlName(n), n).toBe(true);
  for (const n of ['Emil', 'Bojan', 'Бојан', 'Никола', 'Nikola', 'Luka', 'Илија', 'Tomica', 'Goce', 'Kiko', 'Saša', 'Саша', 'Ѓорѓи', '', 'a', '123', '☕']) expect(girlName(n), n).toBe(false);
});

test('looks: old ones keep the body they had, girls have no beard, nonsense becomes a valid look', () => {
  expect(cleanLook([1, 1, 1, 1, 1, 1, 1])).toEqual([1, 1, 1, 1, 1, 0, 1, 1]);
  expect(cleanLook([1, 5, 0, 0, 0, 0, 0])[7]).toBe(1);
  expect(cleanLook([1, 0, 0, 0, 0, 1, 0])).toEqual([1, 0, 0, 0, 0, 1, 0, 0]);
  expect(cleanLook([1, 1, 0, 0, 0, 1, 0, 0])).toEqual([1, 1, 0, 0, 0, 1, 0, 0]); // a boy with long hair, by choice
  expect(cleanLook([0, 0, 0, 0, 0, 1, 0, 3])[5]).toBe(0);
  for (const bad of [null, [], 'x', [9, 99, -1, 1.5, '2', {}, null, 44]]) expect(cleanLook(bad)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  const many = Array.from({ length: 500 }, randomLook), girls = many.filter(isGirl).length;
  expect(girls).toBeGreaterThan(150); expect(girls).toBeLessThan(350);
  for (const l of many) { expect(l).toHaveLength(LOOK_SIZES.length); expect(cleanLook(l)).toEqual(l); }
});
