import { afterEach, expect, test } from 'vitest';
import { indoors } from '../shared/bag.js';
import { crashes } from '../shared/cars.js';
import { heightAt } from '../shared/heights.js';
import { spot } from '../shared/paunov.js';
import { DEEP, FLOOR, FRONT, inStation, into, out, RISE, rise, shut, spotAt } from '../shared/station.js';
import { blocked, buildWorld, H, OX, OY, SPAWN, W } from '../shared/world.js';

const world = buildWorld(), step = 0.25, key = (x: number, y: number) => Math.round(y / step) * 20000 + Math.round(x / step);
/** Everywhere one can walk to from this spot. */
function walk(x0: number, y0: number, small = false) {
  const seen = new Set([key(x0, y0)]), todo: [number, number][] = [[x0, y0]];
  while (todo.length) { const [x, y] = todo.pop()!; for (const [a, b] of [[step, 0], [-step, 0], [0, step], [0, -step]]) { const X = x + a, Y = y + b, k = key(X, Y); if (seen.has(k) || X > OX + 420 || X < OX - 300 || Y < OY - 200 || blocked(world, X, Y) || (small && !inStation(X, Y))) continue; seen.add(k); todo.push([X, Y]); } }
  return seen;
}
const town = walk(SPAWN.x, SPAWN.y), at = (u: number, v: number) => { const [x, y] = out(u, v); return { x: x + OX, y: y + OY }; };
const reach = (seen: Set<number>, u: number, v: number) => { const { x, y } = at(u, v); for (let j = -0.5; j <= 0.5; j += step) for (let i = -0.5; i <= 0.5; i += step) if (seen.has(key(x + i, y + j))) return true; return false; };
afterEach(() => shut.clear());

test('the metres of the station turn back into themselves', () => { const [u, v] = into(...out(12.5, 3)); expect(u).toBeCloseTo(12.5); expect(v).toBeCloseTo(3); });
test('one walks from Prolet through the front door into the hall, the office and both cells', () => {
  for (const [u, v] of [[21.4, 2.5], [17, 2.5], [26, 3], [5, 3], [3, 7], [8.4, 7], [28, 0.7]]) expect(reach(town, u, v), `${u},${v}`).toBe(true);
});
test('but not behind the counter or the desk, and through no wall', () => {
  for (const [u, v] of [[17, 8], [27, 8.5], [14, 0.7]]) expect(reach(town, u, v), `${u},${v}`).toBe(false);
  for (let u = 1; u < FRONT; u += 0.5) if (Math.abs(u - 21.4) > 1.2 && Math.abs(u - 27.8) > 1.3) { const p = at(u, 0.15); expect(blocked(world, p.x, p.y), `front ${u}`).toBe(true); }
});
test('everything there is to use can be stood in front of', () => {
  const found = new Set<string>(); for (const k of town) { const d = spotAt((k % 20000) * step, Math.floor(k / 20000) * step); if (d) found.add(d.what + (d.what === 'cell' ? d.cell : '')); }
  expect([...found].sort()).toEqual(['bell', 'board', 'booth', 'cell0', 'cell1', 'ticket']);
});
test('a cell one has shut keeps one in, and lets one out again', () => {
  const p = at(3, 7); expect(reach(walk(p.x, p.y, true), 17, 2.5)).toBe(true);
  shut.add(0); expect(reach(walk(p.x, p.y, true), 17, 2.5)).toBe(false);
  shut.delete(0); expect(reach(walk(p.x, p.y, true), 17, 2.5)).toBe(true);
});
test('the street goes on past the station, for people and cars, and ends inside the map', () => {
  for (const s of [20, 40, 60, 75]) for (const o of [0, 8]) { const [x, y] = spot(s, o); let ok = false; for (let i = -2; i <= 2; i += step) for (let j = -2; j <= 2; j += step) ok ||= town.has(key(x + OX + i, y + OY + j)); expect(ok, `${s},${o}`).toBe(true); }
  for (const s of [20, 50, 75]) for (const o of [0, -7]) { const [x, y] = spot(s, o); expect(crashes(world, [], -1, x + OX, y + OY, Math.PI - 0.755), `${s},${o}`).toBe(false); }
  let x = 0, y = 0; for (const k of town) { x = Math.max(x, (k % 20000) * step); y = Math.max(y, Math.floor(k / 20000) * step); } expect(x).toBeLessThan(W - 1); expect(y).toBeLessThanOrEqual(H);
});
test('its floor is level, it counts as indoors, and no car fits in', () => {
  for (const [u, v] of [[0, 0], [FRONT, 0], [0, DEEP], [FRONT, DEEP], [17, 5]]) { const p = at(u, v); expect(heightAt(p.x, p.y)).toBeCloseTo(FLOOR, 2); }
  const p = at(17, 3); expect(indoors(p.x, p.y)).toBe(true); expect(crashes(world, [], -1, p.x, p.y, 0)).toBe(true);
});
test('steps and ramp lead up to the floor without a jump', () => {
  const up = (u: number, v: number) => { const p = at(u, v); return rise(p.x, p.y); };
  for (const [u, from] of [[21.4, -2.6], [27.8, -3.8]]) { expect(up(u, from)).toBe(0); for (let v = from; v < 1; v += 0.1) expect(Math.abs(up(u, v + 0.1) - up(u, v))).toBeLessThan(0.08); expect(up(u, 1)).toBe(RISE); }
  expect(up(10, -1)).toBe(0);
});
