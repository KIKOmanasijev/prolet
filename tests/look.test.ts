import { expect, test } from 'vitest';
import { cleanLook, isGirl, isPig, isPress, PRESS, PRESS_LOOK, LOOK_SIZES, PIG, randomLook } from '../shared/look.js';
import { girlName, lookFor, pigName, pressName } from '../shared/names.js';

test('names of girls are recognised, in both alphabets', () => {
  for (const n of ['Bojana', 'bojana', 'Бојана', 'Ана', 'Ana Marija', 'Билјана', 'Весна', 'Ќерка', 'Živka', 'Meri', 'Ines', 'BOJANA_99']) expect(girlName(n), n).toBe(true);
  for (const n of ['Emil', 'Bojan', 'Бојан', 'Никола', 'Nikola', 'Luka', 'Илија', 'Tomica', 'Goce', 'Kiko', 'Saša', 'Саша', 'Ѓорѓи', '', 'a', '123', '☕']) expect(girlName(n), n).toBe(false);
});

test('one name is a pig', () => {
  for (const n of ['Martin Dimitrov', ' martin  dimitrov ', 'Мартин Димитров']) expect(pigName(n), n).toBe(true);
  for (const n of ['Martin', 'Dimitrov', 'Martina Dimitrova', 'Martin Dimitrovski', '']) expect(pigName(n), n).toBe(false);
  const pig = lookFor('Martin Dimitrov', cleanLook([0, 1, 2, 3, 4, 1, 1, 0]));
  expect(pig).toEqual([0, 1, 2, 3, 4, 0, 1, PIG]); expect(isPig(pig)).toBe(true); expect(isGirl(pig)).toBe(false);
  expect(isPig(lookFor('Emil', cleanLook([0, 1, 2, 3, 4, 1, 1, PIG])))).toBe(false); expect(LOOK_SIZES[7]).toBe(PIG); // nobody can choose it
  expect(Array.from({ length: 300 }, randomLook).some(isPig)).toBe(false);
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

test('the photographer has one look, and nobody else can have it', () => {
  for (const n of ['vkr', 'VKR', ' Vkr ', 'вкр']) { expect(pressName(n), n).toBe(true); expect(lookFor(n, cleanLook([3, 1, 2, 3, 4, 0, 1, 2]))).toEqual(PRESS_LOOK); }
  for (const n of ['vkr2', 'vk', 'vkr foto', '']) { expect(pressName(n), n).toBe(false); expect(isPress(lookFor(n, cleanLook([0, 0, 0, 0, 0, 0, 0, PRESS]))), n).toBe(false); }
  expect(isGirl(PRESS_LOOK)).toBe(false); expect(Array.from({ length: 300 }, randomLook).some(isPress)).toBe(false);
});
