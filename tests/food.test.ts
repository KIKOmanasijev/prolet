import { expect, test } from 'vitest';
import { Room } from '../server/room.js';
import { FOOD_PRICES, FOODS, MEAL_HEALS, PLATE } from '../shared/food.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { buildWorld } from '../shared/world.js';

const world = buildWorld();
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
function town() {
  let clock = 5_000_000; const room = new Room('a', () => {}, () => [], () => clock), c = new Fake();
  const hello = (extra = {}) => room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 6, key: 'Ana'.padEnd(20, 'x'), purse: 'Ana'.padEnd(24, 'x'), name: 'Ana', look: [], ...extra }));
  hello(); return { room, c, hello, wait: (ms: number) => { clock += ms; room.tick(); }, say: (m: object) => { clock += 1000; room.message(c, JSON.stringify(m)); }, me: () => room.players()[0], coins: () => c.last('purse')!.coins };
}

test('a meal is ordered at a table in Prolet, costs money, does good, and is eaten up after a while', () => {
  const t = town(); t.say({ t: 'meal', food: 1 }); expect(t.me().food ?? null).toBeNull(); expect(t.coins()).toBe(300);
  const kept = t.room.purses.open('Ana'.padEnd(24, 'x')); kept.hp = 40;
  t.say({ t: 'sit', table: 0, mic: false }); t.say({ t: 'laptop', on: true }); t.say({ t: 'meal', food: FOODS.length }); expect(t.me().food ?? null).toBeNull(); t.say({ t: 'meal', food: 1 });
  expect(t.me()).toMatchObject({ food: 1, laptop: false }); expect(t.coins()).toBe(300 - FOOD_PRICES[1]); expect(kept.hp).toBe(40); t.say({ t: 'swallow', what: 'food' }); expect(t.c.last('health')!.hp).toBe(40 + MEAL_HEALS);
  t.say({ t: 'meal', food: 0 }); expect(t.me().food).toBe(1); expect(t.coins()).toBe(300 - FOOD_PRICES[1]); expect(t.c.last('note')!.text).toContain('изеди'); t.say({ t: 'laptop', on: true }); expect(t.me().laptop).toBe(false);
  t.wait(PLATE + 5000); expect(t.me().food).toBeNull(); t.say({ t: 'meal', food: 2 }); expect(t.me().food).toBe(2); expect(t.coins()).toBe(300 - FOOD_PRICES[1] - FOOD_PRICES[2]);
  t.wait(PLATE + 5000); t.say({ t: 'meal', food: 0 }); expect(t.me().food).toBeNull(); expect(t.c.last('note')!.text).toContain('чини'); // no money left
});

test('the plate goes when somebody gets up, and there is no kitchen at the other cafes', () => {
  const t = town(); t.say({ t: 'sit', table: 0, mic: false }); t.say({ t: 'meal', food: 0 }); t.say({ t: 'stand' }); expect(t.me().food).toBeNull();
  t.say({ t: 'sit', table: world.tables.find((q) => q.cafe && !q.bench)!.id, mic: false }); expect(t.me().table).not.toBeNull(); t.say({ t: 'meal', food: 0 }); expect(t.me().food ?? null).toBeNull();
});
