import { expect, test } from 'vitest';
import { heightAt, legs, rise, slope } from '../shared/heights.js';
import { crashes, drive, TOP, type Car } from '../shared/cars.js';
import { pitInto, pitSpot } from '../shared/pit.js';
import { HIGH, LENGTH, LOW, spot } from '../shared/steps.js';
import { along, headingAt } from '../shared/innoverse.js';
import { STREET_END } from '../shared/vlahov.js';
import { BAR, blocked, buildWorld, OX, OY, H, W, TOWN } from '../shared/world.js';

const h = (x: number, y: number) => heightAt(x + OX, y + OY);
test('Prolet and its terrace are level', () => {
  for (let x = BAR.x0 - 5; x <= BAR.x1 + 6; x++) for (let y = BAR.y0 - 6; y <= BAR.y1 + 5; y++) expect(Math.abs(heightAt(x, y))).toBeLessThan(0.01);
});
test('ул. АСНОМ beside Тошо Комерц climbs like the real one: seven metres in thirty, right from the crossing', () => {
  expect(h(94, -120) - h(34, -117)).toBeGreaterThan(8.5); expect(h(64, -118.5) - h(34, -117)).toBeGreaterThan(6.3);
  const g = slope(50 + OX, -118 + OY, 1, 0); expect(g).toBeGreaterThan(0.2); expect(g).toBeLessThan(0.3); expect(slope(50 + OX, -118 + OY, -1, 0)).toBeCloseTo(-g, 5);
});
test('ул. Тодосија Паунов along the park and the boulevard are level', () => {
  for (const [x, y] of [[30, -116], [38, -75], [46, -41], [53, -9]]) expect(Math.abs(h(x, y) - 0.3)).toBeLessThan(0.3);
  for (let y = -100; y < 30; y += 5) expect(Math.abs(slope(32.5 + (y + 105) * 0.215 + OX, y + OY, 0.21, 1))).toBeLessThan(0.04);
  for (let x = -60; x < 80; x += 5) expect(Math.abs(slope(x + OX, 74 + OY, 1, 0))).toBeLessThan(0.03);
});
test('ул. Димитар Влахов is level from its corner in the north to the roundabout', () => {
  for (let t = 1; t < STREET_END; t += 3) { const [x, y] = along(t), a = headingAt(t); expect(Math.abs(h(x, y) - 3.2)).toBeLessThan(0.5); expect(Math.abs(slope(x + OX, y + OY, Math.sin(a), -Math.cos(a)))).toBeLessThan(0.03); }
});
test('the yard of Autowelt lies about five metres below the street, right behind the wall, and one can drive down to it', () => {
  const at = (s: number, o: number) => h(...pitSpot(s, o));
  for (let s = 18; s < 90; s += 4) { expect(at(s, 8) - at(s, 9.5)).toBeGreaterThan(3.8); expect(at(s, 8) - at(s, 9.5)).toBeLessThan(6); expect(Math.abs(at(s, 8) - at(s, 0))).toBeLessThan(0.4); }
  const way = [[1334, 150], [1339, 166], [1346, 178], [1364, 183], [1397, 181], [1419, 181.5], [1452, 185.5], [1484, 191.5]];
  for (let i = 1; i < way.length; i++) for (let t = 0; t < 1; t += 0.1) { const [a, b] = way[i - 1], [c, d] = way[i]; expect(Math.abs(slope(a + (c - a) * t + OX, b + (d - b) * t + OY, c - a, d - b))).toBeLessThan(0.2); }
  const w = buildWorld(); for (let s = 5; s < 106; s += 0.5) expect(blocked(w, pitSpot(s, 8.6)[0] + OX, pitSpot(s, 8.6)[1] + OY)).toBe(true);
});
test('there are no steps or cliffs in the ground', () => {
  // Behind the centre there are real banks beside the street
  for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) { const [s, o] = pitInto(x, y); if (s > -50 && s < 110 && o > 6 && o < 22) continue; /* the wall and the bank at Autowelt */ if (x > OX - 120 && x < OX - 107 && y > OY - 173 && y < OY - 163) continue; /* under the steps at the south end of the arcade */ if (x < TOWN.x || x > TOWN.x + TOWN.w || y < TOWN.y || y > TOWN.y + TOWN.h) { expect(Math.abs(heightAt(x + 1, y) - heightAt(x, y))).toBeLessThan(0.75); expect(Math.abs(heightAt(x, y + 1) - heightAt(x, y))).toBeLessThan(0.75); continue; } expect(Math.abs(heightAt(x + 1, y) - heightAt(x, y))).toBeLessThan(0.45); expect(Math.abs(heightAt(x, y + 1) - heightAt(x, y))).toBeLessThan(0.45); }
  expect(Number.isFinite(heightAt(-1e4, 1e4))).toBe(true);
});
test('legs are slower uphill, a little faster downhill, and the same on the level', () => {
  expect(legs(0)).toBe(1); expect(legs(0.16)).toBeLessThan(0.65); expect(legs(-0.05)).toBeGreaterThan(1); expect(legs(-0.05)).toBeLessThan(1.1); expect(legs(-0.3)).toBeLessThan(1);
});
test('cars feel the hill, but still get up it and do not roll away when they stand', () => {
  const go = (grade: number, gas: number, v = 0, brake = false) => { const c: Car = { id: 0, x: 0, y: 0, a: 0, v, at: 0, color: 0 } as Car; for (let i = 0; i < 600; i++) drive(c, 1 / 60, gas, 0, brake, grade); return c.v; };
  expect(go(0.17, 1)).toBeGreaterThan(5); expect(go(0.17, 1)).toBeLessThan(go(0, 1)); expect(go(-0.17, 1)).toBeLessThanOrEqual(TOP);
  expect(go(0.27, 1)).toBeGreaterThan(3); expect(go(0.17, 0)).toBe(0); expect(Math.abs(go(-0.17, 0, 8, true))).toBeLessThan(0.05);
});
test('people climb the stairs beside the exchange office, cars do not, and both ends meet the ground', () => {
  const world = buildWorld(), at = (s: number, o: number): [number, number] => { const [x, y] = spot(s, o); return [x + OX, y + OY]; };
  for (let s = -2; s < LENGTH + 2; s += 0.2) expect(blocked(world, ...at(s, 0))).toBe(false);
  for (let s = 0; s < LENGTH; s += 0.2) for (const o of [-1.4, 0, 1.4]) expect(Math.abs(rise(...at(s, o)))).toBeLessThan(1.2);
  const h = (s: number) => heightAt(...at(s, 0)) + rise(...at(s, 0));
  expect(h(0.01)).toBeCloseTo(LOW, 0); expect(h(LENGTH - 0.01)).toBeCloseTo(HIGH, 0); expect(Math.abs(h(LENGTH + 0.05) - HIGH)).toBeLessThan(0.3); expect(Math.abs(h(-0.05) - LOW)).toBeLessThan(0.3);
  for (let s = 1; s < LENGTH; s += 1) expect(crashes(world, [], -1, ...at(s, 0), 0.6)).toBe(true);
});
