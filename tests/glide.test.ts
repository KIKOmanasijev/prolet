import { expect, test } from 'vitest';
import { Traffic } from '../server/traffic.js';
import { Beat } from '../shared/beat.js';
import { depth, halfOf } from '../shared/bulk.js';
import { PATROL } from '../shared/cars.js';
import { CHASER, FIRST, townCars, ways } from '../shared/traffic.js';
import { packSteps, readSteps } from '../shared/wire.js';
import { buildWorld } from '../shared/world.js';
import { Glide, Timing } from '../src/glide.js';

const dice = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;

test('a car goes evenly although the messages do not', () => {
  const r = dice(7), time = new Timing(), g = new Glide(time, 125), come: [number, number][] = []; let last = 0;
  for (let t = 0; t < 20_000; t += 125) come.push([(last = Math.max(last, t + 5000 + r() ** 3 * 200)), t]);
  let i = 0, was = NaN; for (let now = 5000; now < 24_000; now += 16) {
    while (come[i]?.[0] <= now) { const t = come[i++][1]; time.hear(t, now); g.push(t, 100 + t / 100, 50, Math.PI / 2, 10); }
    const p = g.at(now); if (!p) continue; const v = ((p.x - was) / 16) * 1000; was = p.x; expect(p.y).toBeCloseTo(50, 5); if (now > 8000) { expect(v).toBeGreaterThan(7); expect(v).toBeLessThan(13); }
  }
});
test('it stops where it stopped, sets off only then, and does not slide across town', () => {
  const time = new Timing(), g = new Glide(time, 75), hear = (t: number, x: number, v: number) => { time.hear(t, t); g.push(t, x, 0, Math.PI / 2, v); };
  for (let t = 0; t <= 750; t += 75) hear(t, t / 100, 10); hear(825, 7.5, 0); for (let now = 0; now <= 3000; now += 16) g.at(now); expect(g.at(3001)!.x).toBeCloseTo(7.5, 2);
  hear(9000, 8, 6); expect(g.at(9001)!.x).toBeLessThan(7.6); for (let now = 9010; now < 9900; now += 16) g.at(now); expect(g.at(9900)!.x).toBeLessThan(9.5);
  hear(10_000, 300, 5); expect(g.at(10_001)!.x).toBeCloseTo(300, 1);
});
test('a driver tells when, and cannot tell just anything', () => {
  const b = new Beat(); expect(b.at(100, 5000)).toBe(5000); expect(b.at(200, 5180)).toBeCloseTo(5100, -1); expect(b.at(99_999_999, 5300)).toBe(5300); expect(b.at(-1e9, 5400)).toBe(5400);
});
test('every car has its own time', () => { const c = readSteps(packSteps([], [[1, 10, 10, 1, 5, 9000], [2, 20, 20, 1, 5, 8950]])).cars; expect(c.map((q) => q[5])).toEqual([9000, 8950]); });

test('cars make way for the siren, into nobody, and go back', () => {
  const run = (on: boolean) => {
    const world = buildWorld(), cars = townCars(); let t = 0, m = 0, v = 0, side = 0; const T = new Traffic(world, cars, () => t, dice(5)), p = cars[PATROL.id], w = ways[0], held = new Set([PATROL.id]), town = cars.slice(FIRST, CHASER);
    const sides = () => (T as unknown as { drivers: { side: number }[] }).drivers.map((d) => d.side), pos = (at: number) => { const k = Math.floor(at) % w.n; return { x: w.x[k] - Math.cos(w.a[k]) * 1.3, y: w.y[k] - Math.sin(w.a[k]) * 1.3, a: w.a[k] }; };
    for (let i = 0; i < 480; i++) { t += 125; T.step(0.125, new Set(), []); }
    for (let i = 0; i < 8 * 120; i++) {
      t += 125; let free = 16; for (let d = 1; d < 16; d++) { const q = pos(m + d); if (town.some((o) => Math.hypot(o.x - q.x, o.y - q.y) < 7 && depth(q, halfOf(p.color), o, halfOf(o.color)) > 0)) { free = d - 1; break; } }
      const want = Math.min(17, Math.sqrt(14 * Math.max(0, free - 1))); v = want > v ? Math.min(want, v + 0.6) : want; m += v * 0.125; Object.assign(p, pos(m), { v }); T.step(0.125, held, [], on ? p : undefined); side = Math.max(side, ...sides());
      for (const a of town) for (const o of cars) if (a !== o && o !== p && Math.hypot(a.x - o.x, a.y - o.y) < 6 && depth(a, halfOf(a.color), o, halfOf(o.color)) > 0.05) throw new Error(`${a.id} in ${o.id}`);
    }
    for (let i = 0; i < 8 * 40; i++) { t += 125; T.step(0.125, held, []); } return { m, side, after: Math.max(...sides()) };
  };
  const a = run(false), b = run(true); expect(a.side).toBe(0); expect(b.side).toBeGreaterThan(1.2); expect(b.m).toBeGreaterThan(a.m * 1.2); expect(b.after).toBeLessThan(0.3);
}, 60_000);
