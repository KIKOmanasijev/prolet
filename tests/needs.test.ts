import { expect, test } from 'vitest';
import { Room } from '../server/room.js';
import { BITES, cleanNeeds, EAT, FRESH, later, MEALS, pace, plus, REST, SIP, SIPS, STARVES, toiletAt, TOILETS, WC, type Needs } from '../shared/needs.js';
import { DRINKS } from '../shared/drinks.js';
import { FOODS } from '../shared/food.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { blocked, buildWorld, OX, OY } from '../shared/world.js';

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
let clock = 9_000_000;
const world = buildWorld(), table = world.tables.findIndex((t) => !t.cafe && !t.tall && t.seats.length > 2), seat = world.tables[table].seats[0];
function town() {
  const room = new Room('a', () => {}, () => [], () => clock, () => 0.5);
  const enter = (name: string) => {
    const c = new Fake(); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 6, key: name.padEnd(20, 'x'), purse: name.padEnd(24, 'x'), name, look: [] }));
    const say = (m: object) => { clock += 500; room.message(c, JSON.stringify(m)); };
    return { c, say, go: (x: number, y: number) => say({ t: 'move', x, y, d: 0, m: false }), n: () => c.last('needs')!.n, hp: () => c.last('health')!.hp, coins: () => c.last('purse')!.coins, notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])) };
  };
  const wait = (minutes: number) => { for (let i = 0; i < minutes * 60; i++) { clock += 1000; room.tick(); } };
  return { enter, wait };
}
test('needs go down with time, slower on a chair, where one rests', () => {
  const on = later([80, 80, 80, 40], 60_000, false), sat = later([80, 80, 80, 40], 60_000, true);
  for (const i of [EAT, SIP, WC]) { expect(on[i]).toBeLessThan(80); expect(sat[i]).toBeGreaterThan(on[i]); } expect(on[REST]).toBeLessThan(40); expect(sat[REST]).toBeGreaterThan(60);
  expect(later([1, 1, 1, 1], 3_600_000, false)).toEqual([0, 0, 0, 0]); expect(plus([90, 0, 5, 0], [50, 0, -20, 0])).toEqual([100, 0, 0, 0]);
  expect(cleanNeeds('nonsense')).toEqual(FRESH); expect(cleanNeeds([1, 2, 3])).toEqual(FRESH); expect(cleanNeeds([-5, 500, 3, 4])).toEqual([0, 100, 3, 4]);
  expect(MEALS.length).toBe(FOODS.length); expect(SIPS.length).toBe(DRINKS.length); expect(pace(null)).toBe(1); expect(pace([50, 50, 0, 50])).toBe(1); expect(pace([0, 50, 50, 0] as Needs)).toBeLessThan(0.8);
});
test('whatever one drinks, the thirst is gone', () => {
  for (const by of [...SIPS, BITES[3], BITES[4]]) expect(plus([50, 0, 50, 50], by)[SIP]).toBe(100);
  const { enter, wait } = town(), a = enter('Eva'); a.go(seat.x, seat.y); a.say({ t: 'sit', table, mic: false });
  for (let drink = 0; drink < DRINKS.length; drink++) { wait(4); const dry = a.n()[SIP]; expect(dry).toBeLessThan(100); a.say({ t: 'order', drink }); expect(a.n()[SIP]).toBe(dry); expect(a.c.last('needs')!.sip).toBe(true); a.say({ t: 'swallow', what: 'drink' }); expect(a.n()[SIP], DRINKS[drink]).toBe(100); expect(a.c.last('needs')!.sip).toBeUndefined(); }
  wait(5); const dry = a.n()[SIP]; a.say({ t: 'swallow', what: 'drink' }); expect(a.n()[SIP]).toBe(dry); // one drink, once
  a.say({ t: 'order', drink: 1 }); a.say({ t: 'stand' }); a.say({ t: 'swallow', what: 'drink' }); expect(a.n()[SIP]).toBe(dry); // left standing on the table
});
test('every toilet can be walked to', () => { for (const [name, [x, y]] of TOILETS) { expect(blocked(world, x + OX, y + OY), name).toBe(false); expect(toiletAt(x, y)?.[0]).toBe(name); } expect(toiletAt(0, 0)).toBeUndefined(); });
test('a meal fills, a drink quenches and has to come out again, and only a toilet helps with that', () => {
  const { enter, wait } = town(), a = enter('Ana'); expect(a.n()).toEqual(FRESH); wait(8); const low = a.n(); expect(low[EAT]).toBeLessThan(FRESH[EAT] - 15);
  a.go(seat.x, seat.y); a.say({ t: 'sit', table, mic: false }); a.say({ t: 'meal', food: 1 }); expect(a.n()[EAT]).toBe(low[EAT]); a.say({ t: 'swallow', what: 'food' }); const third = a.n()[EAT] - low[EAT]; expect(third).toBeCloseTo(MEALS[1][EAT] / 3, -1); for (let i = 0; i < 5; i++) a.say({ t: 'swallow', what: 'food' }); expect(a.n()[EAT]).toBe(Math.min(100, low[EAT] + MEALS[1][EAT])); const before = a.n(); a.say({ t: 'order', drink: 7 }); expect(a.n()[SIP]).toBe(before[SIP]); a.say({ t: 'swallow', what: 'drink' }); expect(a.n()[SIP]).toBeGreaterThan(before[SIP] + 30); expect(a.n()[WC]).toBeLessThan(before[WC] - 20);
  a.say({ t: 'wc' }); a.say({ t: 'stand' }); a.say({ t: 'wc' }); expect(a.n()[WC]).toBeLessThan(80); const [, [x, y]] = TOILETS[0]; a.go(x + OX, y + OY); a.say({ t: 'wc' }); expect(a.n()[WC]).toBe(100);
});
test('too late costs the laundry once, and starving weakens but never knocks out', () => {
  const { enter, wait } = town(), a = enter('Cy'); const had = a.coins(); wait(31); expect(a.notes().filter((t) => /не стигна до тоалет/.test(t)).length).toBe(1); expect(a.coins()).toBe(had - 20); expect(a.n()[WC]).toBeGreaterThan(40);
  wait(30); expect(a.n()[EAT]).toBe(0); expect(a.hp()).toBeLessThan(100); expect(a.hp()).toBeGreaterThanOrEqual(100 * STARVES.floor); expect(a.c.last('faint')).toBeUndefined();
});
