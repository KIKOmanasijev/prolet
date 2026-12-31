import { expect, test } from 'vitest';
import { Room } from '../server/room.js';
import { Purses } from '../server/purse.js';
import { KIT } from '../shared/ajvar.js';
import { ITEMS, STALLS } from '../shared/bag.js';
import { parkedCars } from '../shared/cars.js';
import { heightAt } from '../shared/heights.js';
import { autumn, BUYER, FIRST, from, inMarket, MARKET_GATE, MARKET_LOT, MARKET_STALLS, marketStallAt, PEPPERS, priceNow } from '../shared/market.js';
import { findPath } from '../src/motion.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { housed } from '../shared/solid.js';
import { blocked, buildWorld, idx, OX, OY, stallAt, T } from '../shared/world.js';

const world = buildWorld();
test('the green market stands on free ground, every stall can be reached, and its counters are solid', () => {
  for (const [x, y] of MARKET_LOT) expect(housed(x + OX, y + OY)).toBe(false);
  expect(new Set(MARKET_STALLS.map((s) => s.v))).toEqual(new Set(Array.from({ length: BUYER - FIRST + 1 }, (_, i) => FIRST + i))); expect(MARKET_STALLS).toHaveLength(STALLS.length - FIRST);
  expect(blocked(world, MARKET_GATE.x, MARKET_GATE.y)).toBe(false);
  for (const s of MARKET_STALLS) {
    const [a, b] = from(s, 0, 1.05), x = a + OX, y = b + OY; expect(blocked(world, x, y), `before ${STALLS[s.v].name}`).toBe(false); expect(blocked(world, s.x + OX, s.y + OY)).toBe(true); expect(stallAt(x, y)?.v).toBe(s.v); expect(marketStallAt(x, y)).toBe(s); expect(inMarket(x, y)).toBe(true);
    expect(findPath(world, MARKET_GATE, { x, y }, 60)).toBeTruthy(); const [c, d] = from(s, 0, -1.05); expect(housed(c + OX, d + OY)).toBe(false); expect(world.tiles[idx(Math.floor(x), Math.floor(y))]).toBe(T.Paver);
    const h = [-1.5, 1.5].map((u) => { const [p, q] = from(s, u, 0.5); return heightAt(p + OX, q + OY); }); expect(Math.abs(h[0] - h[1])).toBeLessThan(0.45);
  }
  for (const c of parkedCars()) expect(inMarket(c.x, c.y, 1.5)).toBe(false);
});
test('peppers are cheaper in autumn, everything for ајвар is sold there, and no stall buys for more than it sells', () => {
  const oct = Date.UTC(2026, 9, 10), dec = Date.UTC(2026, 11, 31), aug31 = Date.UTC(2026, 7, 31, 12), sep = Date.UTC(2026, 7, 31, 23), nov30 = Date.UTC(2026, 10, 30, 12); expect([oct, dec, aug31, sep, nov30].map(autumn)).toEqual([true, false, false, true, true]);
  expect(priceNow('peppers', PEPPERS.usual, oct)).toBe(PEPPERS.autumn); expect(priceNow('peppers', PEPPERS.usual, dec)).toBe(PEPPERS.usual); expect(priceNow('oil', 60, oct)).toBe(60);
  const sold = new Map(STALLS.slice(FIRST).flatMap((s) => s.sells)); for (const k of KIT) expect(sold.has(k)).toBe(true); expect(sold.get('peppers')).toBe(PEPPERS.usual); for (const s of STALLS) for (const [id] of s.sells) expect(ITEMS[id]).toBeDefined();
});
test('one buys at a stall what the season asks', () => {
  for (const [clock, den] of [[Date.UTC(2026, 9, 10, 9), PEPPERS.autumn], [Date.UTC(2026, 11, 30, 9), PEPPERS.usual]]) {
    const got: ServerMsg[] = [], c = { send: (t: string) => { got.push(JSON.parse(t)); }, sound() {}, close() {} }, room = new Room('a', () => {}, () => [], () => clock, () => 0.5); room.purses = new Purses(undefined, () => clock); const secret = 'purse-Ana'.padEnd(24, 'x'), u = room.purses.open(secret); u.coins = 1000; const [a, b] = from(MARKET_STALLS[0], 0, 1.05);
    room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: 'Ana'.padEnd(20, 'x'), purse: secret, name: 'Ana', look: [], bag: {}, x: a + OX, y: b + OY, dir: 0 })); room.message(c, JSON.stringify({ t: 'move', x: a + OX, y: b + OY, d: 0, m: false })); room.message(c, JSON.stringify({ t: 'buy', id: 'peppers' }));
    expect(got.filter((m) => m.t === 'bought')).toHaveLength(1); expect(u.coins).toBe(1000 - den); expect(u.bag?.peppers).toBe(1);
  }
});
