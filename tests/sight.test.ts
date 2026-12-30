import { expect, it } from 'vitest';
import { nextSight } from '../src/sight.js';

it('goes from the own eyes over the shoulder to the map and round again', () => {
  expect(nextSight('first')).toBe('3d');
  expect(nextSight('3d')).toBe('map');
  expect(nextSight('map')).toBe('first');
});
