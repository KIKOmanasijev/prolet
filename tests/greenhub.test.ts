import { describe, expect, it } from 'vitest';
import { BASE, CORNERS, DESKS, DOOR, HALL, inHub, into, out, TOILET, TWO } from '../shared/greenhub.js';
import { heightAt, rise } from '../shared/heights.js';
import { toiletAt } from '../shared/needs.js';
import { glide, stuck } from '../shared/solid.js';
import { buildWorld, OX, OY, standPoint } from '../shared/world.js';

const world = buildWorld(), tables = world.tables.filter((t) => t.turn !== undefined);
/** Every spot one gets to on foot from here, on a grid of 20 cm in the house's own metres. */
function reach(from: [number, number]) {
  const seen = new Set<string>(), key = (i: number, j: number) => `${i},${j}`, [u0, v0] = into(...from), a = Math.round(u0 / 0.2), b = Math.round(v0 / 0.2), list = [[a, b]]; seen.add(key(a, b));
  while (list.length) { const [i, j] = list.pop()!; for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + p, j + q); if (seen.has(k) || Math.abs(i) > 90 || Math.abs(j) > 90) continue; const [x, y] = out((i + p) * 0.2, (j + q) * 0.2); if (stuck(world, x + OX, y + OY)) continue; seen.add(k); list.push([i + p, j + q]); } }
  return [...seen].map((k) => k.split(',').map((n) => +n * 0.2));
}

describe('Green Hub', () => {
  it('has its second floor where the house has it', () => {
    const h = CORNERS.map(([x, y]) => heightAt(x + OX, y + OY)), low = Math.min(...h); expect(low + (Math.max(...h) - low) * 0.35).toBeCloseTo(BASE, 1);
    const [x, y] = [HALL[0] + OX, HALL[1] + OY]; expect(heightAt(x, y) + rise(x, y)).toBeCloseTo(BASE + TWO, 5); expect(rise(DOOR[0] + OX, DOOR[1] + OY)).toBe(0);
  });
  it('lets one walk from the door to every desk, the balcony and the toilet, and nowhere out', () => {
    expect(stuck(world, HALL[0] + OX, HALL[1] + OY)).toBe(false); const all = reach(HALL); expect(all.every(([u, v]) => inHub(...(out(u, v).map((n, i) => n + [OX, OY][i]) as [number, number])))).toBe(true);
    for (const d of DESKS) { const [a, b, c, e] = d.box; expect(all.some(([u, v]) => Math.hypot(Math.max(a - u, 0, u - c), Math.max(b - v, 0, v - e)) < 0.6), d.name).toBe(true); }
    for (const d of DESKS) for (const [a, b] of d.seats) expect(all.some(([u, v]) => Math.hypot(u - a, v - b) < 0.45), `${d.name} ${a},${b}`).toBe(true);
    expect(all.some(([u, v]) => u > 9 && v < 1), 'balcony').toBe(true); expect(all.some(([u, v]) => { const [x, y] = out(u, v); return toiletAt(x, y)?.[0] === 'Green Hub'; }), 'toilet').toBe(true); expect(toiletAt(...TOILET)?.[0]).toBe('Green Hub');
  });
  it('is closed to the street except for its door', () => {
    expect(stuck(world, DOOR[0] + OX, DOOR[1] + OY)).toBe(false); expect(reach(DOOR).some(([u, v]) => u > 0.3 && u < 9.7 && v > 0.3 && v < 10.7)).toBe(false);
    for (let i = 0; i <= 10; i++) { const [x, y] = out(i, -1.2), [a, b] = out(i, 2), q = glide(world, x + OX, y + OY, a - x, b - y); expect(into(q.x - OX, q.y - OY)[1], `${i}`).toBeLessThan(0.05); }
  });
  it('has a table with seats for every desk, and one gets up next to them', () => {
    expect(tables.map((t) => t.id)).toEqual(tables.map((_, i) => world.tables.length - tables.length + i)); expect(tables.length).toBe(DESKS.length);
    for (const t of tables) t.seats.forEach((s, i) => { expect(inHub(s.x, s.y)).toBe(true); const p = standPoint(world, t, i); expect(Math.hypot(p.x - s.x, p.y - s.y), `${t.name} ${i}`).toBeLessThan(0.8); expect(inHub(p.x, p.y)).toBe(true); expect(stuck(world, p.x, p.y), `${t.name} ${i}`).toBe(false); });
  });
});
