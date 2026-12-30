import { expect, test } from 'vitest';
import { blocked, buildWorld } from '../shared/world.js';
import { bark, whine } from '../src/bark.js';
import { BARKS, Dog, HAUNTS, ROUND } from '../src/dog.js';

const world = buildWorld();
const guest = (id: string, table: number, seat = 0) => ({ id, table, ...world.tables[table].seats[seat] });

test('he can stand everywhere he likes to be', () => { for (const h of HAUNTS) expect(blocked(world, h.x, h.y), JSON.stringify(h)).toBe(false); });

test('he strolls without jumps or walls, visits, barks and leaves again', () => {
  let barks = 0, visits = 0, away = 0, now = 0;
  const from = 20_000 * ROUND, rounds = 14, guests = [guest('a', 0), guest('b', 10, 1)], dog = new Dog(world, from, () => barks++);
  let was = false, near = 0;
  for (let t = 0; t < rounds * ROUND; t += 50) {
    const { x, y } = dog; now += 50;
    dog.update(0.05, now, from + t, guests);
    expect(Math.hypot(dog.x - x, dog.y - y)).toBeLessThan(0.17);
    if (!blocked(world, x, y)) expect(blocked(world, dog.x, dog.y)).toBe(false);
    const p = dog.pose(now);
    if (p.anim === 'bark') { const d = Math.min(...guests.map((g) => Math.hypot(g.x - dog.x, g.y - dog.y))); expect(d).toBeLessThan(2.2); was = true; near++; }
    else if (was && Math.min(...guests.map((g) => Math.hypot(g.x - dog.x, g.y - dog.y))) > 3.5) { was = false; away++; }
  }
  visits = barks / BARKS.length;
  expect(Number.isInteger(visits)).toBe(true);
  expect(visits).toBeGreaterThan(5); expect(visits).toBeLessThan(13); // sometimes, not every round
  expect(away).toBeGreaterThanOrEqual(visits - 1);
}, 20_000);
test('with nobody at a table he keeps quiet', () => {
  let barks = 0; const from = 20_000 * ROUND, dog = new Dog(world, from, () => barks++);
  for (let t = 0; t < 5 * ROUND; t += 50) dog.update(0.05, t, from + t, []);
  expect(barks).toBe(0);
});
test('two friends see him at the same table, even when one came later', () => {
  const from = 20_000 * ROUND, guests = [guest('a', 0), guest('b', 10, 1), guest('c', 5)];
  const one = new Dog(world, from), two = new Dog(world, from + 30_000);
  let both = 0;
  for (let t = 0; t < 8 * ROUND; t += 50) {
    one.update(0.05, t, from + t, guests);
    if (t >= 30_000) two.update(0.05, t, from + t, [...guests].reverse());
    if (one.pose(t).anim === 'bark' && t > 30_000) { expect(Math.hypot(one.x - two.x, one.y - two.y)).toBeLessThan(2.5); both++; }
  }
  expect(both).toBeGreaterThan(0);
});
test('the bark is a short, clean sound', () => {
  const s = bark(48_000);
  expect(s.length / 48_000).toBeCloseTo(0.24, 2);
  expect(s.every((v) => Number.isFinite(v) && Math.abs(v) <= 1)).toBe(true);
  expect(Math.abs(s[0])).toBeLessThan(0.05); expect(Math.abs(s.at(-1)!)).toBeLessThan(0.01);
});

test('yelled at, he stops barking, whines once, slinks away and forgives', () => {
  const from = 20_000 * ROUND, g = guest('a', 10, 1);
  let barks = 0, whines = 0, yelled = -1, sadSeen = false, slinkSeen = false, forgave = 0, extra = 0;
  const dog = new Dog(world, from, () => { barks++; if (yelled >= 0 && !forgave) extra++; }, () => whines++);
  for (let t = 0; t < 14 * ROUND; t += 50) {
    const { x, y } = dog;
    dog.update(0.05, t, from + t, [g]);
    expect(Math.hypot(dog.x - x, dog.y - y)).toBeLessThan(0.17);
    if (barks === 2 && yelled < 0) { yelled = t; dog.yell(g, t); dog.yell(g, t); expect(dog.sad).toBe(true); }
    if (yelled < 0) continue;
    const { anim } = dog.pose(t);
    if (anim === 'sad') { sadSeen = true; expect(dog.x).toBe(x); }
    if (anim === 'slink') slinkSeen = true;
    if (!forgave && !dog.sad) { forgave = t; expect(Math.hypot(dog.x - g.x, dog.y - g.y)).toBeGreaterThan(5); }
  }
  expect([sadSeen, slinkSeen, whines, extra]).toEqual([true, true, 1, 0]);
  expect(forgave - yelled).toBeGreaterThan(3000); expect(forgave - yelled).toBeLessThan(45_000);
  expect(barks).toBeGreaterThan(2); // and one day he comes back
}, 20_000);
test('he can be scolded on a stroll too, anywhere he goes', () => {
  for (let r = 0; r < 12; r++) {
    const from = (30_000 + r) * ROUND, dog = new Dog(world, from); let done = 0;
    for (let t = 0; t < 60_000 && !done; t += 50) { dog.update(0.05, t, from + t, []); if (t === 3000 + r * 900) dog.yell({ x: dog.x + 1, y: dog.y }, t); if (t > 3000 + r * 900 && !dog.sad) done = t; }
    expect(done, `round ${r}`).toBeGreaterThan(0);
  }
});
test('the whine is thin and sinks at the end, unlike the bark', () => {
  const rate = 48_000, s = whine(rate);
  expect(s.every((v) => Number.isFinite(v) && Math.abs(v) <= 1)).toBe(true);
  const pitch = (a: number, b: number) => { let n = 0; for (let i = Math.floor(a * rate) + 1; i < b * rate; i++) if (s[i - 1] < 0 && s[i] >= 0) n++; return n / (b - a); };
  expect(pitch(0.7, 0.8)).toBeGreaterThan(900); expect(pitch(1.15, 1.25)).toBeLessThan(700);
  expect(Math.abs(s[0])).toBeLessThan(0.05); expect(Math.abs(s.at(-1)!)).toBeLessThan(0.05);
});
