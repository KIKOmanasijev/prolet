import { expect, test } from 'vitest';
import { drive, parkedCars } from '../shared/cars.js';
import { backwards, DriveCam } from '../shared/drivecam.js';

const run = (c: DriveCam, v: number, gas: number, steer: number, s: number) => { for (let i = 0; i < s * 60; i++) c.step(v, gas, steer, 1 / 60); };
test('the camera goes back when somebody reverses, and forward again when they drive on', () => {
  const c = new DriveCam(); run(c, 8, 1, 0, 1); expect(c.back).toBe(0);
  run(c, -3, -1, 0, 1.2); expect(c.on).toBe(true); expect(c.back).toBeGreaterThan(0.95);
  run(c, 0, 0, 0, 1); expect(c.on).toBe(true); // a short stop between two moves
  run(c, 2, 1, 0, 2); expect(c.on).toBe(false); expect(c.back).toBe(0);
  run(c, -3, -1, 0, 1); run(c, 0, 0, 0, 3); expect(c.on).toBe(false); // parked
});
test('being thrown back by a crash is not reversing', () => { const c = new DriveCam(); run(c, -3, 0, 0, 1); run(c, -3, 1, 0, 1); expect(c.back).toBe(0); });
test('it looks into the bend, only forward', () => {
  const c = new DriveCam(); run(c, 10, 1, 1, 2); expect(c.lead).toBeGreaterThan(0.15); run(c, 10, 1, -1, 3); expect(c.lead).toBeLessThan(-0.15); run(c, -3, -1, 1, 3); expect(Math.abs(c.lead)).toBeLessThan(0.01);
  c.reset(); expect([c.back, c.lead, c.fast, c.on]).toEqual([0, 0, 0, false]);
});
test('the lines on the road show where the car really goes in reverse', () => {
  for (const steer of [-1, -0.4, 0, 0.7, 1]) for (const a of [0, 1, 4]) {
    const car = { ...parkedCars()[0], x: 100, y: 100, a, v: -1 }; let went = 0;
    while (went < 5) { drive(car, 1 / 120, -1, steer, false); const d = (car.v / 120); car.x += Math.sin(car.a) * d; car.y -= Math.cos(car.a) * d; went -= d; }
    const p = backwards(100, 100, a, steer, went), q = backwards(car.x, car.y, car.a, 0, 0.0001);
    for (const k of ['left', 'right'] as const) expect(Math.hypot(p[k][0] - q[k][0], p[k][1] - q[k][1]), `${steer} ${a} ${k}`).toBeLessThan(0.25);
  }
});
