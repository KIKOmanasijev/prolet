import { describe, expect, it } from 'vitest';
import { blocked, buildWorld, OX, OY } from '../shared/world.js';
import { crashes, parkedCars } from '../shared/cars.js';
import { heightAt } from '../shared/heights.js';
import { southLook } from '../shared/south-looks.js';
import { CROSSINGS, UPPER_CARS, UPPER_HOUSES } from '../shared/upper.js';

const world = buildWorld();
const ROUTES: Record<string, [number, number][]> = {
  'from the mosque along the river to the road to the dam': [[-165.2, -1040], [-165.2, -1060]],
  'over the bridge at the market': CROSSINGS[1][0], 'over the bridge at the bend': CROSSINGS[0][0], 'over the bridge at the café': CROSSINGS[2][0], 'over the footbridge of Бавчалк': CROSSINGS[3][0],
};
const walk = (way: [number, number][]) => { const shut: string[] = []; for (let i = 1; i < way.length; i++) { const [a, b] = way[i - 1], [c, d] = way[i], n = Math.ceil(Math.hypot(c - a, d - b) * 2); for (let k = 0; k <= n; k++) { const x = a + ((c - a) * k) / n, y = b + ((d - b) * k) / n; if (blocked(world, x + OX, y + OY)) shut.push(`${x.toFixed(1)},${y.toFixed(1)}`); } } return shut; };
describe('the north up to Бавчалк', () => {
  for (const [name, way] of Object.entries(ROUTES)) it(`one gets ${name}`, () => expect(walk(way)).toEqual([]));
  it('Бавчалк is reached on foot from Prolet, and is level', () => {
    const W = 3400, seen = new Uint8Array(4200 * W), q: [number, number][] = [[-165, -1000]], goal = ([x, y]: [number, number]) => Math.hypot(x + 212, y + 1912) < 3; let found = false;
    for (let i = 0; i < q.length && !found; i++) { const [x, y] = q[i]; if (goal(q[i])) found = true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, k = (X + OX) * W + Y + OY; if (X < -420 || X > 120 || Y > -990 || Y < -2110 || seen[k] || blocked(world, X + OX, Y + OY)) continue; seen[k] = 1; q.push([X, Y]); } }
    expect(found).toBe(true); const h = [[-222, -1955], [-198, -1925], [-207, -1960], [-210, -1885]].map(([x, y]) => heightAt(x + OX, y + OY)); expect(Math.max(...h) - Math.min(...h)).toBeLessThan(1.5);
  });
  it('the cars there stand free', () => { const cars = parkedCars(); for (const [x, y] of UPPER_CARS) { const c = cars.find((q) => Math.hypot(q.x - OX - x, q.y - OY - y) < 0.2); expect(c && crashes(world, cars, c.id, c.x, c.y, c.a), `${x}, ${y}`).toBe(false); } });
  it('every house has a look', () => { for (const [id, p] of UPPER_HOUSES) expect(southLook(id, p), id).toBeTruthy(); });
});
