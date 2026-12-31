import { CHASER, FIRST, townCars, ways } from '../shared/traffic.js';
import { Traffic } from '../server/traffic.js';
import { expect, test } from 'vitest';
import { assist, autoOf, crashes, door, drive, GT, lookOf, MODELS, nameOf, PAINTS, parkedCars, PATROL, POLICE, roll, SEATS } from '../shared/cars.js';
import { FRONT, into } from '../shared/station.js';
import { blocked, buildWorld, H, idx, OX, OY, W, type World } from '../shared/world.js';
import things from '../src/packed/things.json' with { type: 'json' };

const world = buildWorld(), cars = parkedCars();

test('every parked car stands free, can move off, and can be left', () => {
  for (const c of cars) {
    expect(crashes(world, cars, c.id, c.x, c.y, c.a), `car ${c.id}`).toBe(false);
    const goes = [1, -1].some((s) => !crashes(world, cars, c.id, c.x + Math.sin(c.a) * s, c.y - Math.cos(c.a) * s, c.a));
    expect(goes, `car ${c.id} is boxed in`).toBe(true);
    for (let s = 0; s < SEATS; s++) { const o = door(world, c, cars, s); expect(blocked(world, o.x, o.y)).toBe(false); }
  }
});

test('gas goes forward, reverse goes back, and steering turns only a moving car', () => {
  const run = (gas: number, steer: number, s = 2) => { const c = { ...cars[0], a: 0, v: 0 }; for (let i = 0; i < s * 60; i++) drive(c, 1 / 60, gas, steer, false); return c; };
  expect(run(1, 0).v).toBeGreaterThan(5);
  expect(run(-1, 0).v).toBeLessThan(-2);
  expect(run(0, 1).a).toBe(0);
  const right = run(1, 1, 0.5).a; expect(right).toBeGreaterThan(0); expect(right).toBeLessThan(Math.PI);
});

/** An empty field with a wall along x = 100 and one lamp. */
const field: World = { ...world, solid: new Uint8Array(W * H), props: [{ kind: 'lamp', x: 50.5, y: 60.95, v: 0 }] };
for (let y = 0; y < H; y++) field.solid[idx(100, y)] = 1;
field.solid[idx(50, 60)] = 1;
const go = (x: number, y: number, a: number, v: number, s: number) => {
  const c = { ...cars[0], x, y, a, v }; let hit = 0, back = 0;
  for (let i = 0; i < s * 60; i++) { const b = c.a; drive(c, 1 / 60, 1, 0, false); hit = Math.max(hit, roll(field, [], c, 1 / 60, b)); back = Math.min(back, c.v); expect(crashes(field, [], c.id, c.x, c.y, c.a)).toBe(false); }
  return { c, hit, back };
};
test('a car slides along a wall, stops at one straight ahead, and never bounces back', () => {
  for (const deg of [5, 12, 20]) { const { c, hit, back } = go(96, 200, (deg * Math.PI) / 180, 10, 3); expect(hit, `${deg} degrees`).toBe(0); expect(back).toBe(0); expect(c.v).toBeGreaterThan(5); expect(c.y).toBeLessThan(180); }
  const front = go(90, 200, Math.PI / 2, 10, 2); expect(front.hit).toBeGreaterThan(7); expect(front.c.v).toBeLessThan(1); expect(front.back).toBe(0);
});
test('a lamp is only as wide as its post, and a car that clips it slips past', () => {
  const near = go(49.3, 90, 0, 8, 4); expect(near.hit).toBe(0); expect(near.c.x).toBeCloseTo(49.3); expect(near.c.y).toBeLessThan(55);
  const clip = go(49.7, 90, 0, 8, 4); expect(clip.hit).toBe(0); expect(clip.c.y).toBeLessThan(55);
});

test('with the aid on, the car goes around a lamp by itself and stops softly at a wall', () => {
  const steerBy = (x: number, y: number, a: number, s: number) => { const c = { ...cars[0], x, y, a, v: 10 }; let hit = 0; for (let i = 0; i < s * 60; i++) { const b = c.a; drive(c, 1 / 60, 1, assist(field, [], c, 1 / 60, 0), false); hit = Math.max(hit, roll(field, [], c, 1 / 60, b)); } return { c, hit }; };
  const lamp = steerBy(50.3, 90, 0, 4); expect(lamp.hit).toBe(0); expect(lamp.c.y).toBeLessThan(55);
  expect(steerBy(80, 200, Math.PI / 2, 4).hit).toBeLessThan(5);
});

test('one Peugeot of the police at the station and one GT at Ginger, and every car has its pictures for the map view', () => {
  const at = (color: number) => { const l = cars.filter((c) => c.color === color); expect(l).toHaveLength(1); return [l[0].x - OX, l[0].y - OY]; };
  const [gx, gy] = at(GT); expect(PATROL.color).toBe(POLICE); expect(cars.filter((c) => c.color === POLICE)).toHaveLength(1);
  const [u, v] = into(PATROL.x - OX, PATROL.y - OY); expect(u).toBeGreaterThan(0); expect(u).toBeLessThan(FRONT); expect(v).toBeLessThan(0); expect(v).toBeGreaterThan(-12); expect(Math.hypot(gx + 64.3, gy + 95.4)).toBeLessThan(4);
  for (const c of cars) for (let h = 0; h < 16; h++) expect(things, `car ${c.id}`).toHaveProperty(autoOf(c.color, (h * Math.PI) / 8));
});

test('many models in many paints, the common ones more often, and three yellow taxis', () => {
  const names = cars.map((c) => nameOf(c.color)), n = (m: string) => names.filter((x) => x === m).length;
  for (const m of Object.values(MODELS)) if (m !== MODELS.eclass) expect(n(m), m).toBeGreaterThan(0); // that one is only the taxi with stickers at the bus station, which nobody drives
  expect(n('taxi')).toBe(3); expect(n('VW Golf')).toBeGreaterThan(n('Yugo 45')); expect(new Set(cars.map((c) => lookOf(c.color)?.paint)).size).toBeGreaterThan(7);
  const paint = (m: string) => new Set(cars.filter((c) => nameOf(c.color) === m).map((c) => lookOf(c.color)!.paint));
  for (const [m, p] of [['BMW E92', 1], ['Peugeot 407', 0], ['BMW 520d', 2], ['Alfa Romeo Giulia', 8]] as const) expect([...paint(m)], m).toEqual([PAINTS[p]]);
});

test('nobody drives south on the one-way street along the park and the river', () => {
  // Its middle, from the roundabout to the bridge
  const mid = [[67, 40], [53, -9], [38, -75], [30, -116], [-12, -186], [-70, -284]];
  for (const w of ways) for (let i = 0; i < w.n; i++) for (let k = 1; k < mid.length; k++) {
    const [ax, ay] = mid[k - 1], [bx, by] = mid[k], x = w.x[i] - OX, y = w.y[i] - OY, l = Math.hypot(bx - ax, by - ay), t = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (l * l);
    if (t < 0 || t > 1 || Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y) > 5) continue;
    expect(Math.sin(w.a[i]) * (bx - ax) - Math.cos(w.a[i]) * (by - ay), `${Math.round(x)}, ${Math.round(y)}`).toBeGreaterThan(0);
  }
});

test('the cars that drive by themselves have a free way all around, keep moving, and stop for people', () => {
  const list = townCars(); for (const w of ways) for (let i = 0; i < w.n; i++) expect(crashes(world, parkedCars(), -1, w.x[i], w.y[i], w.a[i]), `${Math.round(w.x[i] - OX)}, ${Math.round(w.y[i] - OY)}`).toBe(false);
  let t = 0; const traffic = new Traffic(world, list, () => t, () => 0.5), far = new Map<number, number>();
  for (let i = 0; i < 8 * 240; i++) { t += 125; const was = list.map((c) => [c.x, c.y]); traffic.step(0.125, new Set(), []); list.forEach((c, k) => far.set(k, (far.get(k) ?? 0) + Math.hypot(c.x - was[k][0], c.y - was[k][1]))); }
  for (const c of list) if (c.id >= FIRST && c.id < CHASER) expect(far.get(c.id), `car ${c.id}`).toBeGreaterThan(900);
  const c = list[CHASER - 1]; for (let i = 0; i < 80; i++) { t += 125; const i2 = ways[ways.length - 1]; let at = 0; i2.x.forEach((x, k) => { if (Math.hypot(x - c.x, i2.y[k] - c.y) < Math.hypot(i2.x[at] - c.x, i2.y[at] - c.y)) at = k; }); const k = (at + 5) % i2.n; traffic.step(0.125, new Set(), [{ x: i2.x[k], y: i2.y[k] }]); if (i > 20) expect(c.v).toBeLessThan(2); }
  const parked = list[0], x = parked.x; traffic.hit(parked, 6, 0, 0); for (let i = 0; i < 40; i++) { t += 125; traffic.step(0.125, new Set(), []); } expect(crashes(world, list, parked.id, parked.x, parked.y, parked.a)).toBe(false); expect(parked.x).toBeGreaterThanOrEqual(x);
});
