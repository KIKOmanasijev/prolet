import { expect, test } from 'vitest';
import { heightAt, legs, slope } from '../shared/heights.js';
import { drive, TOP, type Car } from '../shared/cars.js';
import { BAR, OX, OY, H, W } from '../shared/world.js';

const h = (x: number, y: number) => heightAt(x + OX, y + OY);
test('Prolet and its terrace are level', () => {
  for (let x = BAR.x0 - 5; x <= BAR.x1 + 6; x++) for (let y = BAR.y0 - 6; y <= BAR.y1 + 5; y++) expect(Math.abs(heightAt(x, y))).toBeLessThan(0.01);
});
test('ул. АСНОМ beside Тошо Комерц climbs like the real one, about 16 in 100', () => {
  expect(h(94, -120) - h(36, -117)).toBeGreaterThan(8); expect(h(94, -120) - h(36, -117)).toBeLessThan(11);
  const g = slope(65 + OX, -119 + OY, 1, 0); expect(g).toBeGreaterThan(0.14); expect(g).toBeLessThan(0.19); expect(slope(65 + OX, -119 + OY, -1, 0)).toBeCloseTo(-g, 5);
});
test('there are no steps or cliffs in the ground', () => {
  for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) { expect(Math.abs(heightAt(x + 1, y) - heightAt(x, y))).toBeLessThan(0.3); expect(Math.abs(heightAt(x, y + 1) - heightAt(x, y))).toBeLessThan(0.3); }
  expect(Number.isFinite(heightAt(-1e4, 1e4))).toBe(true);
});
test('legs are slower uphill, a little faster downhill, and the same on the level', () => {
  expect(legs(0)).toBe(1); expect(legs(0.16)).toBeLessThan(0.65); expect(legs(-0.05)).toBeGreaterThan(1); expect(legs(-0.05)).toBeLessThan(1.1); expect(legs(-0.3)).toBeLessThan(1);
});
test('cars feel the hill, but still get up it and do not roll away when they stand', () => {
  const go = (grade: number, gas: number, v = 0, brake = false) => { const c: Car = { id: 0, x: 0, y: 0, a: 0, v, at: 0, color: 0 } as Car; for (let i = 0; i < 600; i++) drive(c, 1 / 60, gas, 0, brake, grade); return c.v; };
  expect(go(0.17, 1)).toBeGreaterThan(5); expect(go(0.17, 1)).toBeLessThan(go(0, 1)); expect(go(-0.17, 1)).toBeLessThanOrEqual(TOP);
  expect(go(0.17, 0)).toBe(0); expect(Math.abs(go(-0.17, 0, 8, true))).toBeLessThan(0.05);
});
