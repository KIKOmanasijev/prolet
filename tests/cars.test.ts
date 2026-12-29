import { expect, test } from 'vitest';
import { crashes, door, drive, parkedCars, SEATS } from '../shared/cars.js';
import { blocked, buildWorld } from '../shared/world.js';

const world = buildWorld(), cars = parkedCars();

test('every parked car stands free, can move off, and can be left', () => {
  for (const c of cars) {
    expect(crashes(world, cars, c.id, c.x, c.y, c.a), `car ${c.id}`).toBe(false);
    const goes = [1, -1].some((s) => !crashes(world, cars, c.id, c.x + Math.sin(c.a) * s, c.y - Math.cos(c.a) * s, c.a));
    expect(goes, `car ${c.id} is boxed in`).toBe(true);
    for (let s = 0; s < SEATS; s++) { const o = door(world, c, cars, s); expect(blocked(world, o.x, o.y)).toBe(false); }
  }
});

test('gas goes forward, reverse goes back, and steering turns only a moving car', () => {
  const run = (gas: number, steer: number, s = 2) => { const c = { ...cars[0], a: 0, v: 0 }; for (let i = 0; i < s * 60; i++) drive(c, 1 / 60, gas, steer, false); return c; };
  expect(run(1, 0).v).toBeGreaterThan(5);
  expect(run(-1, 0).v).toBeLessThan(-2);
  expect(run(0, 1).a).toBe(0);
  const right = run(1, 1, 0.5).a; expect(right).toBeGreaterThan(0); expect(right).toBeLessThan(Math.PI);
});
