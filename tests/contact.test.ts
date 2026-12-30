import { expect, test } from 'vitest';
import { Impact, Walls } from '../src/three/contact.js';

test('stone cap keeps the player clear from either side, including a boosted step', () => {
  const walls = new Walls();
  walls.add(8, 0, 8, 20, 0.46);
  expect(walls.slide(7.4, 5, 8.1, 5).x).toBeCloseTo(7.45);
  expect(walls.slide(8.6, 5, 8.4, 5).x).toBeCloseTo(8.55);
  expect(walls.slide(7.9, 5, 7.95, 5).x).toBeCloseTo(7.45);
});

test('a glancing hit slides, and the path past the end stays open', () => {
  const walls = new Walls();
  walls.add(0, 8, 10, 8, 0.5);
  const p = walls.slide(4, 7.4, 4.2, 7.6);
  expect(p.x).toBeCloseTo(4.2);
  expect(p.y).toBeCloseTo(7.43);
  expect(walls.slide(11, 7.9, 11, 8.1).y).toBe(8.1);
});

test('contact gives one short recoil until the player pulls away', () => {
  const bump = new Impact();
  bump.hit(0, 7);
  expect(bump.recoil(90)).toBeGreaterThan(0.9);
  for (let t = 50; t <= 600; t += 50) bump.hit(t, 7);
  expect(bump.recoil(650)).toBe(0);
  bump.hit(900, 2);
  expect(bump.recoil(990)).toBeGreaterThan(0);
  expect(bump.recoil(1160)).toBe(0);
});
