import { expect, test } from 'vitest';
import { bracePose, stagger } from '../src/car-hit.js';
import type { Pose } from '../src/three/pose.js';

const pose: Pose = { hip: 0.82, feet: [[0.1, 0, 0, 0], [0.1, 0, 0, 0]], arms: [{ swing: [0, 0] }, { swing: [0, 0] }] };
const impact = (vx: number, vy: number, ms: number) => stagger({ vx, vy, at: 1000 }, 1000 + ms);

test('a harder hit bends the knees more, then the pose returns to normal', () => {
  const soft = impact(3, 0, 100)!, hard = impact(14, 0, 100)!;
  expect(soft.brace).toBeGreaterThan(0);
  expect(bracePose(pose, hard, 0, false).hip).toBeLessThan(bracePose(pose, soft, 0, false).hip);
  expect(impact(50, 0, 100)).toEqual(hard);
  expect(impact(0, 0, 100)).toBeUndefined();
  expect(impact(14, 0, 720)).toBeUndefined();
  expect(impact(3, 0, 500)).toBeUndefined();
});

test('the planted foot follows travel direction, independent of which way the person faces', () => {
  const hit = impact(14, 0, 180)!;
  const side = bracePose(pose, hit, 0, false), along = bracePose(pose, hit, Math.PI / 2, false);
  expect(side.sway).toBeLessThan(0);
  expect(side.feet[1][2]).toBeGreaterThan(0);
  expect(along.lean).toBeGreaterThan(0);
  expect(bracePose(pose, impact(-14, 0, 180)!, Math.PI / 2, false).lean).toBeLessThan(0);
  expect(bracePose(pose, hit, 0, true).feet).toEqual(pose.feet);
  expect(pose.feet[1][2]).toBe(0);
});
