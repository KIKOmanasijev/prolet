import { expect, test } from 'vitest';
import { Room } from '../server/room.js';
import { crashHurts, DOCTOR, jumpHurts, runOver } from '../shared/health.js';
import { parkedCars } from '../shared/cars.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { SPAWN } from '../shared/world.js';
import { ways } from '../shared/traffic.js';

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
let clock = 9_000_000;
function town() {
  const room = new Room('a', () => {}, () => [], () => clock, () => 0.5);
  const enter = (name: string) => { const c = new Fake(); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 6, key: name.padEnd(20, 'x'), purse: name.padEnd(24, 'x'), name, look: [] })); const say = (m: object) => { clock += 500; room.message(c, JSON.stringify(m)); }; return { c, say, go: (x: number, y: number) => say({ t: 'move', x, y, d: 0, m: false }), hp: () => c.last('health')!.hp, me: () => c.got.filter((m) => m.t === 'player' && m.p.name === name).map((m) => (m as Extract<ServerMsg, { t: 'player' }>).p).at(-1)! }; };
  /** The town goes on for so many seconds. */
  const wait = (s: number) => { for (let i = 0; i < s * 8; i++) { clock += 125; room.drive(); if (i % 8 === 0) room.tick(); } };
  return { room, enter, wait };
}
const car = parkedCars()[13], w = ways[2], at = 150; // a straight piece of road to the east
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
  a.say({ t: 'crash', v: 4 }); expect(a.hp()).toBe(100); a.say({ t: 'crash', v: 15 }); const hp = 100 - crashHurts(15); expect(a.hp()).toBe(hp);
  a.say({ t: 'drive', c: car.id, x: w.x[at], y: w.y[at], a: 0, v: 0 }); wait(8); expect(a.hp()).toBe(hp); wait(12); expect(a.hp()).toBeGreaterThan(hp); expect(a.hp()).toBeLessThan(100);
  const had = () => a.c.last('purse')!.coins; let before = had(); for (let i = 0; i < 6 && !a.c.last('faint'); i++) { before = had(); a.say({ t: 'crash', v: 25 }); }
  expect(a.c.last('faint')).toMatchObject({ x: SPAWN.x, y: SPAWN.y }); expect(a.hp()).toBe(60); expect(a.me().car).toBeNull(); expect(before - had()).toBeGreaterThanOrEqual(DOCTOR); expect(a.c.last('town')!.town.from.doctor).toBe(DOCTOR);
});

test('a car that hits somebody on foot hurts once, not every moment; one that rolls slowly does not', () => {
  const { enter, wait } = town(), a = enter('Ana'), b = enter('Bo'); onRoad(a, 10); b.go(w.x[at] + 0.3, w.y[at]); wait(0.5); expect(b.hp()).toBe(100 - runOver(10)); expect(b.c.last('health')!.why).toBe('A car hit you!');
  wait(1); expect(b.hp()).toBe(100 - runOver(10)); expect(a.hp()).toBe(100);
});
