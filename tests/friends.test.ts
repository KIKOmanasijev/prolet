import { expect, test } from 'vitest';
import { Room } from '../server/room.js';
import { DONUT } from '../shared/bag.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { SPAWN } from '../shared/world.js';

/** The same as together.test.ts, but through the messages a browser sends, and the ones a broken or bad one might. */
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} all<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t) as Extract<ServerMsg, { t: K }>[]; } }
let clock = 5_000_000;
function town() {
  const room = new Room('a', () => {}, () => [], () => clock, () => 0.5);
  const enter = (name: string, x: number, items: object = { donut: 2 }) => {
    const c = new Fake(); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 6, key: name.padEnd(20, 'x'), purse: name.padEnd(24, 'x'), name, look: [], bag: items })); const say = (m: unknown) => { clock += 1500; room.message(c, JSON.stringify(m)); };
    say({ t: 'move', x: SPAWN.x + x, y: SPAWN.y, d: 0, m: false }); return { c, say, id: c.all('welcome')[0].id, coins: () => c.all('purse').at(-1)!.coins, bag: () => c.all('bag').at(-1)!.items };
  };
  return { room, enter };
}

test('money and things go from one to the other, and none appears', () => {
  const { enter } = town(), a = enter('Ana', 0), b = enter('Bo', 1.2), had = [a.coins(), b.coins()], sum = had[0] + had[1];
  a.say({ t: 'act', what: 'money', to: b.id, den: 50 }); expect([a.coins(), b.coins()]).toEqual([had[0] - 50, had[1] + 50]);
  for (const den of [-50, 0, 1.5, 1e9, '20', null, NaN, undefined]) a.say({ t: 'act', what: 'money', to: b.id, den });
  a.say({ t: 'act', what: 'money', to: a.id, den: 10 }); a.say({ t: 'act', what: 'money', to: 'nobody', den: 10 }); expect(a.coins() + b.coins()).toBe(sum); expect(a.coins()).toBe(had[0] - 50);
  a.say({ t: 'act', what: 'thing', to: b.id, item: 'donut' }); const n = b.c.all('offer').at(-1)!.n; expect(a.bag().donut).toBe(2);
  a.say({ t: 'reply', n, yes: true }); expect(b.bag().donut).toBe(2); // only who was asked can answer
  b.say({ t: 'reply', n, yes: true }); b.say({ t: 'reply', n, yes: true }); expect([a.bag().donut, b.bag().donut]).toEqual([1, 3]);
});

test('nobody eats what they gave away', () => {
  const { enter } = town(), a = enter('Ana', 0, { donut: 1 }), b = enter('Bo', 1.2);
  a.say({ t: 'act', what: 'thing', to: b.id, item: 'donut' }); b.say({ t: 'reply', n: b.c.all('offer').at(-1)!.n, yes: true }); expect(a.bag().donut ?? 0).toBe(0);
  const eaten = (p: typeof a) => { p.say({ t: 'hand', hand: DONUT }); p.say({ t: 'deed', what: 'eat', x: SPAWN.x, y: SPAWN.y }); return p.c.all('deed').filter((m) => m.id === p.id && m.what === 'eat').length; };
  expect(eaten(a)).toBe(0); expect(eaten(b)).toBe(1); expect([a.bag().donut ?? 0, b.bag().donut]).toEqual([0, 2]);
});

test('nonsense does no harm', () => {
  const { room, enter } = town(), a = enter('Ana', 0, { donut: 1e9, nonsense: 5, __proto__: 3 }), b = enter('Bo', 1.2), before = a.coins() + b.coins(); expect(a.bag().donut).toBeLessThanOrEqual(99); expect(a.bag()).not.toHaveProperty('nonsense');
  const odd = [undefined, null, 1, -1, 1.5, '', 'x'.repeat(500), {}, [], true, '__proto__', 'constructor'];
  expect(() => { for (const v of odd) for (const t of ['act', 'reply', 'pick', 'block', 'part']) for (const what of ['money', 'thing', 'drink', 'rps', 'walk', v]) { a.say({ t, what, to: b.id, den: v, item: v, drink: v, n: v, hand: v, yes: v, id: v, on: v }); a.say({ t, what, to: v }); } room.tick(); }).not.toThrow();
  expect(a.coins() + b.coins()).toBe(before);
});
