import { expect, test } from 'vitest';
import { parkedCars, type Car } from '../shared/cars.js';
import { slip, SQUEALS, steerOn, still } from '../shared/slide.js';
import { glide, stuck } from '../shared/solid.js';
import { buildWorld, H, idx, OX, OY, W, type World } from '../shared/world.js';

const car = (v: number): Car => ({ ...parkedCars()[0], x: 60, y: 60, a: 0, v });
const run = (c: Car, s: number, o: { gas?: number; steer?: number; hand?: boolean; boost?: boolean; wet?: number }, slide = still()) => {
  let most = 0, angle = 0; for (let i = 0; i < s * 60; i++) { steerOn(c, slide, 1 / 60, o.gas ?? 0, o.steer ?? 0, !!o.hand, 0, !!o.boost, undefined, o.wet); most = Math.max(most, Math.abs(slide.side)); angle = Math.max(angle, Math.abs(Math.atan2(slide.side, Math.max(1, c.v)))); }
  return { most, angle, slide };
};
test('in town traffic the tyres hold, in the rain with the foot down they give a little', () => {
  expect(run(car(13), 2, { gas: 1, steer: 1 }).most).toBeLessThan(0.4);
  const wet = run(car(22), 2, { gas: 1, steer: 1, boost: true, wet: 1 }).most; expect(wet).toBeGreaterThan(SQUEALS); expect(wet).toBeLessThan(12);
});
test('the handbrake brings the tail round but never turns the car backwards, and the tyres catch it again', () => {
  for (const v of [8, 13, 20, 30]) for (const steer of [1, -1]) {
    const c = car(v), r = run(c, 0.8, { steer, hand: true }); expect(r.most, `${v} m/s`).toBeGreaterThan(SQUEALS); expect(r.angle).toBeLessThan(1.55); expect(Math.sign(Math.sin(c.a))).toBe(steer);
    expect(Math.sign(r.slide.side) * steer).toBeLessThanOrEqual(0); // the weight goes straight on
    run(c, 2.5, { gas: 0.3 }, r.slide); expect(Math.abs(r.slide.side)).toBeLessThan(0.1); expect(c.v).toBeGreaterThanOrEqual(0);
  }
});
test('straight ahead the handbrake only stops', () => { const c = car(14), r = run(c, 2, { hand: true }); expect(c.v).toBe(0); expect(c.a).toBe(0); expect(r.most).toBe(0); });
test('it is the same at any frame rate', () => {
  const end = (fps: number) => { const c = car(15), s = still(); for (let i = 0; i < fps; i++) steerOn(c, s, 1 / fps, 0, 1, true, 0, false, undefined); return c.a; };
  expect(Math.abs(end(30) - end(120))).toBeLessThan(0.2);
});
test('a car that slides sideways into a wall stops there', () => {
  const w = buildWorld(), field: World = { ...w, solid: new Uint8Array(W * H), props: [] }; for (let y = 0; y < H; y++) field.solid[idx(100, y)] = 1;
  const c = { ...car(10), x: 96, y: 200 }, s = { side: 8, spin: 0 }; let hit = 0; for (let i = 0; i < 60; i++) hit = Math.max(hit, slip(field, [], c, s, 1 / 60)); expect(hit).toBeCloseTo(8); expect(c.x).toBeLessThan(99.5); expect(s.side).toBeLessThanOrEqual(0);
});

const world = buildWorld();
test('tables and the bar stop a body where they really end, and one slides around a round table', () => {
  const at = (x: number, y: number) => stuck(world, OX + x, OY + y);
  const t = world.tables[8], cx = t.x + 0.5, cy = t.y + 0.5;
  for (let a = 0; a < 6.3; a += 0.3) { const p = (r: number) => stuck(world, cx + Math.cos(a) * r, cy + Math.sin(a) * r); expect(p(0.79)).toBe(false); expect(p(0.66)).toBe(true); }
  expect(at(7.2, 5)).toBe(true); expect(at(7.32, 5)).toBe(false); // beside the counter
  let x = cx - 1, y = cy + 0.15; for (let i = 0; i < 60; i++) ({ x, y } = glide(world, x, y, 0.05, 0)); expect(x).toBeGreaterThan(cx + 0.6);
});
test('whoever stands up from a chair or an armchair stands free', () => {
  for (const t of world.tables) if (!t.bench) for (const s of t.seats) expect(stuck(world, s.x, s.y, [], 0.12), `${t.name} ${s.dir}`).toBe(false);
});
test('backwards it gathers speed evenly', () => {
  const c = car(0), s = still(); let was = 0; for (let i = 0; i < 180; i++) { steerOn(c, s, 1 / 60, -1, 0.3, false, 0, false, undefined); expect(c.v).toBeLessThanOrEqual(was + 1e-9); was = c.v; } expect(c.v).toBeLessThan(-3.5);
});
