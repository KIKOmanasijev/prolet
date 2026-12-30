import { expect, test } from 'vitest';
import { MENDED, Wrecks } from '../server/wreck.js';
import { drive, parkedCars } from '../shared/cars.js';
import { ENGINES } from '../shared/speeds.js';
import { broken, dentOf, DONE, fit, fixCosts, fresh, fuelCosts, LIMP, SMOKES, step, stationAt, STATIONS, unstep } from '../shared/wreck.js';

test('the harder the blow the deeper the dent, and it lands on the right side', () => {
  expect(dentOf(1)).toBe(0); expect(dentOf(4)).toBeLessThan(0.15); expect(dentOf(14)).toBeGreaterThan(0.45); expect(dentOf(32)).toBeLessThanOrEqual(1);
  const w = new Wrecks(() => 0); // heading 0 is north, -y
  w.hit(1, 10, 0, 5, 0); expect(w.of(1).d.map(Math.sign)).toEqual([1, 0, 0, 0]); w.hit(2, 10, 0, -5, 0); expect(w.of(2).d.map(Math.sign)).toEqual([0, 1, 0, 0]);
  w.hit(3, 10, 5, 0, 0); expect(w.of(3).d.map(Math.sign)).toEqual([0, 0, 1, 0]); w.hit(4, 10, 5, 0, Math.PI / 2); expect(w.of(4).d.map(Math.sign)).toEqual([0, 1, 0, 0]);
  expect(w.changes().length).toBe(4); expect(w.changes()).toEqual([]); expect(unstep(step(1, w.of(1))).d[0]).toBeCloseTo(w.of(1).d[0], 1);
});
test('a car that took too much smokes, gets slow, and still rolls', () => {
  const w = new Wrecks(() => 0); w.hit(1, 16, 0, 5, 0); expect(broken(w.of(1))).toBeGreaterThan(SMOKES); expect(fit(w.of(1), 25).top).toBeLessThan(25);
  for (let i = 0; i < 6; i++) { w.hit(1, 25, 0, 5, 0); w.hit(1, 25, 5, 0, 0); } expect(broken(w.of(1))).toBeGreaterThanOrEqual(DONE);
  const c = { ...parkedCars()[0], v: 20 }; for (let i = 0; i < 900; i++) drive(c, 1 / 60, 1, 0, false, 0, true, fit(w.of(1), ENGINES.medium.top)); expect(c.v).toBeGreaterThan(LIMP - 1.5); expect(c.v).toBeLessThanOrEqual(LIMP + 0.01);
});
test('petrol runs out, sooner when racing, and is filled for money', () => {
  const w = new Wrecks(() => 0), far = (id: number, v: number) => { let m = 0; while (!w.drove(id, 10, v)) m += 10; return m; };
  expect(far(5, 13)).toBeGreaterThan(far(5 + 50, 30) * 1.5); expect(w.of(5).fuel).toBe(0); expect(fit(w.of(5), 25).top).toBe(LIMP);
  const den = fuelCosts(w.of(5)); expect(w.serve(5, 'fuel', 20)).toBe(20); expect(w.of(5).fuel).toBeCloseTo(20 / den); expect(Math.abs(w.serve(5, 'fuel', 999) - (den - 20))).toBeLessThan(2); expect(w.of(5).fuel).toBe(1); expect(w.serve(5, 'fuel', 999)).toBe(0);
  w.hit(5, 20, 0, 5, 0); expect(fixCosts(w.of(5))).toBeGreaterThan(20); w.serve(5, 'fix', 999); expect(broken(w.of(5))).toBe(0);
  expect(stationAt(STATIONS[0].x + 3, STATIONS[0].y)?.name).toBe('Лукоил'); expect(stationAt(0, 0)).toBeUndefined();
});
test('cars nobody drives are mended after a while', () => {
  let t = 0; const w = new Wrecks(() => t); w.hit(1, 20, 0, 5, 0); w.hit(2, 20, 0, 5, 0); w.changes(); t = MENDED + 1; w.mend((id) => id === 2);
  expect(w.of(1)).toEqual(fresh(1)); expect(broken(w.of(2))).toBeGreaterThan(0); expect(w.changes().map((s) => s[0])).toEqual([1]);
});
