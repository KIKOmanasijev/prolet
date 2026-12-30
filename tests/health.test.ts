import { expect, test } from 'vitest';
import { inJail } from '../shared/station.js';
import { Room } from '../server/room.js';
import { blow, crashHurts, DOCTOR, FIST, fullOf, jumpHurts, runOver } from '../shared/health.js';
import { parkedCars } from '../shared/cars.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { SPAWN } from '../shared/world.js';
import { CHASER, ways } from '../shared/traffic.js';
import { heats, STOP } from '../shared/heat.js';
import { LAW } from '../shared/jobs.js';

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
let clock = 9_000_000;
function town() {
  const room = new Room('a', () => {}, () => [], () => clock, () => 0.5);
  const enter = (name: string) => { const c = new Fake(); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 6, key: name.padEnd(20, 'x'), purse: name.padEnd(24, 'x'), name, look: [] })); const say = (m: object) => { clock += 500; room.message(c, JSON.stringify(m)); }; return { c, say, go: (x: number, y: number) => say({ t: 'move', x, y, d: 0, m: false }), hp: () => c.last('health')!.hp, me: () => c.got.filter((m) => m.t === 'player' && m.p.name === name).map((m) => (m as Extract<ServerMsg, { t: 'player' }>).p).at(-1)! }; };
  /** The town goes on for so many seconds. */
  const wait = (s: number) => { for (let i = 0; i < s * 8; i++) { clock += 125; room.drive(); if (i % 8 === 0) room.tick(); } };
  return { room, enter, wait };
}
const car = parkedCars()[13], w = ways[1], at = 150; // a straight piece of road to the east
const onRoad = (p: ReturnType<ReturnType<typeof town>['enter']>, v: number) => { p.go(car.x - 1.8, car.y); p.say({ t: 'board', c: car.id }); p.say({ t: 'drive', c: car.id, x: w.x[at], y: w.y[at], a: w.a[at], v }); };
const cars = (c: Fake) => c.got.flatMap((m) => (m.t === 'cars' ? m.c : [])).filter((s) => s[0] === car.id);

test('whoever gets out of a moving car leaves it rolling, and jumping hurts', () => {
  const slow = town(), a = slow.enter('Ana'); onRoad(a, 2.5); a.say({ t: 'alight' }); expect(a.me().car).toBeNull(); expect(a.hp()).toBe(100);
  slow.wait(4); const end = cars(a.c).at(-1)!; expect(end[4]).toBe(0); expect(Math.hypot(end[1] - w.x[at], end[2] - w.y[at])).toBeGreaterThan(0.8);
  const fast = town(), b = fast.enter('Bo'); onRoad(b, 12); b.say({ t: 'alight' }); expect(b.hp()).toBe(100 - jumpHurts(12));
  fast.wait(1); expect(cars(b.c).at(-1)![4]).toBeGreaterThan(8); fast.wait(9); const rest = cars(b.c).at(-1)!; expect(rest[4]).toBe(0); expect(Math.hypot(rest[1] - w.x[at], rest[2] - w.y[at])).toBeGreaterThan(5);
});

test('crashes hurt, rest heals, and nobody is lost: they wake up at Prolet and pay the doctor', () => {
  const { enter, wait } = town(), a = enter('Ana'); onRoad(a, 5);
  a.say({ t: 'crash', v: 2 }); expect(a.hp()).toBe(100); expect(crashHurts(4)).toBeGreaterThan(0); a.say({ t: 'crash', v: 15 }); const hp = 100 - crashHurts(15); expect(a.hp()).toBe(hp);
  a.say({ t: 'drive', c: car.id, x: w.x[at], y: w.y[at], a: 0, v: 0 }); wait(8); expect(a.hp()).toBe(hp); wait(12); expect(a.hp()).toBeGreaterThan(hp); expect(a.hp()).toBeLessThan(100);
  const had = () => a.c.last('purse')!.coins; let before = had(); for (let i = 0; i < 6 && !a.c.last('faint'); i++) { before = had(); a.say({ t: 'crash', v: 25 }); }
  expect(a.c.last('faint')).toMatchObject({ x: SPAWN.x, y: SPAWN.y }); expect(a.hp()).toBeGreaterThanOrEqual(60); expect(a.me().car).toBeNull(); expect(before - had()).toBeGreaterThanOrEqual(DOCTOR); expect(a.c.last('town')!.town.from.doctor).toBe(DOCTOR);
});

test('a car that hits somebody on foot hurts once, not every moment; one that rolls slowly does not', () => {
  const { enter, wait } = town(), a = enter('Ana'), b = enter('Bo'); onRoad(a, 10); b.go(w.x[at] + 0.3, w.y[at]); wait(0.5); expect(b.hp()).toBe(100 - runOver(10)); expect(b.c.last('health')!.why).toBe('Те удри кола!');
  const hit = b.c.last('carHit')!;
  expect(hit.id).toBe(b.me().id);
  expect(hit.vx).toBeCloseTo(Math.sin(w.a[at]) * 10, 1);
  expect(hit.vy).toBeCloseTo(-Math.cos(w.a[at]) * 10, 1);
  wait(1); expect(b.hp()).toBe(100 - runOver(10)); expect(a.hp()).toBe(100);
  expect(b.c.got.filter(m => m.t === 'carHit')).toHaveLength(1);
  expect(a.c.last('carHit')).toEqual(hit);
});
test('a slowly rolling car does not trigger a reaction and reversing flips the impact', () => {
  for (const v of [2, -5]) {
    const { enter, wait } = town(), driver = enter('Ana'), walker = enter('Bo'), far = enter('Petar');
    onRoad(driver, v); walker.go(w.x[at], w.y[at]); far.go(w.x[at] + 90, w.y[at]); wait(0.5);
    expect(far.c.last('carHit')).toBeUndefined();
    const hit = walker.c.last('carHit');
    if (v === 2) { expect(hit).toBeUndefined(); expect(walker.hp()).toBe(100); }
    else {
      expect(hit?.id).toBe(walker.me().id);
      expect(hit?.vx).toBeCloseTo(Math.sin(w.a[at]) * v, 1);
      expect(hit?.vy).toBeCloseTo(-Math.cos(w.a[at]) * v, 1);
    }
  }
});

test('a fight: blows hurt, the third in a row is a strong one, a jump dodges, and tables are peaceful', () => {
  const { room, enter } = town(), a = enter('Ana'), b = enter('Bo'), c = enter('Cy'), x = SPAWN.x, y = SPAWN.y; a.go(x, y); b.go(x + 1.2, y); c.go(x, y + 30);
  const hit = () => { a.say({ t: 'punch' }); clock += 100; return a.c.last('punch'); }, soft = blow(1, 0.5, false), hard = blow(1, 0.5, true);
  expect(hit()).toMatchObject({ n: soft, strong: false, dx: 2.2 }); clock -= 300; a.say({ t: 'punch' }); expect(b.hp()).toBe(100 - soft); // too soon
  hit(); expect(hit()).toMatchObject({ n: hard, strong: true }); expect(b.hp()).toBe(100 - soft * 2 - hard); expect(b.c.last('health')!.why).toBe('Ana те удри!'); expect(c.hp()).toBe(100);
  b.say({ t: 'jump' }); expect(hit()!.n).toBe(0); expect(b.hp()).toBe(100 - soft * 2 - hard);
  b.say({ t: 'sit', table: 0, mic: false }); const n = a.c.got.filter((m) => m.t === 'punch').length; hit(); expect(a.c.got.filter((m) => m.t === 'punch')).toHaveLength(n); b.say({ t: 'stand' }); b.go(x + 1.2, y);
  for (let i = 0; i < 40 && !b.c.last('faint'); i++) hit(); expect(b.c.last('faint')).toBeTruthy(); expect(a.c.last('purse')!.xp).toBe(FIST.xp); expect(c.c.got.some((m) => m.t === 'note' && m.text === 'Ana нокаутира: Bo')).toBe(true);
  const hp = b.hp(); b.go(x + 1.2, y); clock += 1000; hit(); expect(b.hp()).toBe(hp); expect(a.c.last('note')!.text).toContain('доктор');
  room.purses.open('Cy'.padEnd(24, 'x')).xp = 400; c.say({ t: 'crash', v: 1 }); expect(fullOf(5, 1000)).toBe(158); expect(fullOf(1, 300)).toBe(100); expect(fullOf(8, 1e6)).toBeGreaterThan(200);
});

/** Drives along the second half of the way at this speed for so many seconds; from is where on it. */
const along = (t: ReturnType<typeof town>, p: ReturnType<ReturnType<typeof town>['enter']>, from: number, v: number, s: number) => { let m = from; for (let i = 0; i < s * 8; i++) { m += v / 8; const k = Math.floor(m) % w.n; clock += 125; p.c.got.length > 4000 && p.c.got.splice(0, 2000); (t.room as any).message(p.c, JSON.stringify({ t: 'drive', c: car.id, x: w.x[k], y: w.y[k], a: w.a[k], v })); t.room.drive(); if (i % 8 === 0) t.room.tick(); } return m; };
test('speeding adds up over several stretches, then the town police comes; stopping costs a fine', () => {
  const t = town(), a = t.enter('Ana'); onRoad(a, 0); const patrol = () => (t.room as any).cars[CHASER], home = { x: patrol().x, y: patrol().y }, notes = () => a.c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' ');
  let m = along(t, a, at, 13, 3); expect(a.c.last('heat')).toBeUndefined(); m = along(t, a, m, 20, 6); const heat = () => (t.room as any).jobs.heat.read((t.room as any).players()[0].id) as number, first = heat(); expect(a.c.last('heat')!.n).toBeGreaterThan(0); expect(first).toBeGreaterThanOrEqual(20);
  m = along(t, a, m, 5, 5); expect(heat()).toBeLessThan(first); expect(heat()).toBeGreaterThan(first - 8); // it does not start from nothing again
  for (let i = 0; i < 6 && !notes().includes('Полиција зад тебе'); i++) { m = along(t, a, m, 20, 5); if (!notes().includes('Полиција')) m = along(t, a, m, 5, 3); }
  expect(notes()).toContain('Полиција зад тебе'); expect(Math.hypot(patrol().x - home.x, patrol().y - home.y)).toBeGreaterThan(5);
  const had = a.c.last('purse')!.coins; along(t, a, m, 0, 9); expect(a.c.last('purse')!.coins).toBe(had - STOP.fine); expect(t.room.chest.read().from.fines).toBe(STOP.fine);
  const gap = Math.hypot(patrol().x - w.x[Math.floor(m) % w.n], patrol().y - w.y[Math.floor(m) % w.n]); expect(gap).toBeGreaterThan(4.2); expect(gap).toBeLessThan(17); t.wait(14); expect(patrol().x).toBeCloseTo(home.x, 1);
  expect(heats(LAW.limit)).toBe(0); expect(100 / heats(LAW.limit + 1)).toBeLessThan(35);
});
test('caught by the town police for the second time: behind bars', () => {
  const t = town(); t.room.purses.open('Ana'.padEnd(24, 'x')).caught = 1; const a = t.enter('Ana'), b = t.enter('Bo'); b.go(car.x - 1.8, car.y); onRoad(a, 0); b.go(w.x[at] + 1.5, w.y[at] + 1.5); b.say({ t: 'board', c: car.id }); let m = at;
  for (let i = 0; i < 9 && !a.c.got.some((q) => q.t === 'note' && q.text.includes('Police behind')); i++) m = along(t, a, m, 20, 3);
  const had = a.c.last('purse')!.coins; along(t, a, m, 0, 9); expect(a.c.last('jail')!.left).toBe(LAW.jail); expect(a.me().car).toBeNull(); expect(inJail(a.me().x, a.me().y)).toBe(true); expect(a.c.last('purse')!.coins).toBe(had - STOP.fine);
  expect(b.c.last('jail')!.left).toBe(LAW.jail); expect(inJail(b.me().x, b.me().y)).toBe(true);
  t.wait(LAW.jail / 1000 + 2); expect(a.c.last('jail')!.left).toBe(0);
});
test('whoever keeps running from the police gets a bill', () => {
  const t = town(), a = t.enter('Ana'); onRoad(a, 0); along(t, a, at, 20, 110); expect(a.c.last('purse')!.bills).toMatchObject([{ den: STOP.fled * 0.9 }]);
});
