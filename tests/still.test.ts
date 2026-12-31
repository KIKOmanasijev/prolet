import { expect, it } from 'vitest';
import { FOLLOW, middle } from '../src/three/still.js';

it('the shadows stay where they are for a few steps, then follow at once', () => {
  expect(middle(10, 10, 10.5, 10.5)).toEqual([10, 10]); expect(middle(10, 10, 10 + FOLLOW, 10)).toEqual([10 + FOLLOW, 10]); expect(middle(0, 0, 400, -80)).toEqual([400, -80]);
});
