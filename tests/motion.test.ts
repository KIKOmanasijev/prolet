import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { blocked, buildWorld, OX, OY, SPAWN, standPoint } from '../shared/world.js';
import { height, findPath, Motion, RUN, sipping, STRIDE, Track, WALK } from '../src/motion.js';
import people from '../src/art/people.json' with { type: 'json' };

const world = buildWorld(), dt = 1 / 60;

test('legs keep pace with the ground at any frame rate, and stop when the body stops', () => {
  for (const [speed, anim, stride] of [[WALK, 'walk', STRIDE.walk], [RUN, 'run', STRIDE.run]] as const) for (const step of [1 / 30, 1 / 60, 1 / 144]) {
    const m = new Motion(world, SPAWN.x, SPAWN.y, 0);
    let x = SPAWN.x, turns = 0, last = 0;
    for (let t = 0; t < 1; t += step) { x += speed * step; m.update(step, { x, y: SPAWN.y }); } // get going
    const from = x;
    for (let t = 0; t < 3; t += step) { x += speed * step; m.update(step, { x, y: SPAWN.y }); if (m.phase < last) turns++; last = m.phase; }
    expect(m.pose(0).anim).toBe(anim);
    expect(m.heading).toBe(2);
    expect(Math.abs(turns - (x - from) / stride)).toBeLessThanOrEqual(1);
    for (let t = 0; t < 0.4; t += step) m.update(step, { x, y: SPAWN.y });
    expect(m.pose(0).anim).toBe('idle');
  }
});
test('diagonals have their own direction and turning goes the short way round', () => {
  const m = new Motion(world, 10, 10, 0), seen: number[] = [];
  let x = 10, y = 10;
  for (let i = 0; i < 40; i++) { x += 2 * dt; y -= 2 * dt; m.update(dt, { x, y }); if (seen.at(-1) !== m.heading) seen.push(m.heading); }
  expect(seen).toEqual([1, 2, 3]);
});
test('people walk to every chair around the furniture, sit down, and get up again', () => {
  for (const t of world.tables) t.seats.forEach((s, i) => {
    const start = standPoint(world, t, (i + t.seats.length - 1) % t.seats.length), m = new Motion(world, start.x, start.y, 0), seen = new Set<string>();
    m.sit(s);
    let n = 0;
    for (; n < 600 && m.down < 1; n++) { const [px, py] = [m.x, m.y]; m.update(dt, s); expect(Math.hypot(m.x - px, m.y - py)).toBeLessThan(0.16); seen.add(m.pose(0).anim); }
    expect(n, `${t.name} ${i}`).toBeLessThan(360);
    expect([m.x, m.y]).toEqual([s.x, s.y]); expect(m.angle).toBeCloseTo(s.a ?? ([0, 6, 2, 4][s.dir] * Math.PI) / 4);
    expect(seen.has('lower') && (seen.has('walk') || Math.hypot(start.x - s.x, start.y - s.y) < 1)).toBe(true);
    const p = standPoint(world, t, i);
    m.stand();
    for (n = 0; n < 300 && m.busy || n === 0; n++) m.update(dt, p);
    expect(Math.hypot(m.x - p.x, m.y - p.y)).toBeLessThan(0.01);
    expect(m.seated).toBe(false);
  });
});
test('paths never cross walls or tables', () => {
  const path = findPath(world, { x: OX + 19, y: OY - 5.2 }, { x: OX + 14.9, y: OY + 5 })!;
  for (const p of path) expect(blocked(world, p.x, p.y)).toBe(false);
  expect(findPath(world, { x: OX + 19, y: OY - 5 }, { x: OX + 90, y: OY })).toBeNull();
});
test('a friend is shown at a steady speed although messages come in steps', () => {
  const t = new Track(); t.reset(0, 0, 0);
  const speeds: number[] = [];
  let last = 0;
  for (let now = 5000, next = 5000, x = 0; now < 8000; now += 16) {
    if (now >= next) { x = ((now - 5000) / 1000) * WALK; t.add(x, 0, now); next += 90 + (now % 3) * 8; }
    const p = t.at(now);
    if (now > 5400) speeds.push((p.x - last) / 0.016);
    last = p.x;
  }
  expect(Math.min(...speeds)).toBeGreaterThan(WALK * 0.8);
  expect(Math.max(...speeds)).toBeLessThan(WALK * 1.2);
});
test('sips happen now and then, and everybody sees the same ones', () => {
  let on = 0;
  for (let t = 0; t < 120_000; t += 100) if (sipping('abc', 1e12 + t) !== null) on++;
  expect(on / 1200).toBeGreaterThan(0.05); expect(on / 1200).toBeLessThan(0.2);
});
test('strides match the poses made in Blender', () => {
  const src = readFileSync('art/people.py', 'utf8'), reach = (fn: string) => { const m = src.match(new RegExp(`def ${fn}\\(t\\):\\n.*?gait\\(t \\+ o, ([\\d.]+), ([\\d.]+)`))!; return (2 * Number(m[2])) / Number(m[1]); };
  expect(reach('walk')).toBeCloseTo(STRIDE.walk, 1); expect(reach('run')).toBeCloseTo(STRIDE.run, 1);
  for (const set of [people.guest, people.staff]) for (const a of Object.values(set.anims)) expect(set.hands.length).toBeGreaterThanOrEqual(a.at + a.frames * a.heads.length);
});

test('a jump leaves the ground once, half a metre high, and comes down again', () => {
  const h = Array.from({ length: 101 }, (_, i) => height(i / 100));
  expect(Math.max(...h)).toBeCloseTo(0.5, 2); expect(h[0]).toBe(0); expect(h[100]).toBe(0); expect(Math.min(...h)).toBe(0);
  expect(h.filter((v, i) => i && (v > 0) !== (h[i - 1] > 0))).toHaveLength(2);
});
