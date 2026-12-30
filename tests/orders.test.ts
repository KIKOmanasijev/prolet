import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { cleanWork } from '../server/career.js';
import { Purses, type Kept } from '../server/purse.js';
import { Room } from '../server/room.js';
import { CALLED, type FoodTold } from '../shared/acts.js';
import { CAREERS, RANKS, type CareerId } from '../shared/careers.js';
import { FOOD_PRICES } from '../shared/food.js';
import type { Job } from '../shared/jobs.js';
import { DISHES, STOVE, type KitchenTold } from '../shared/kitchen.js';
import { EAT } from '../shared/needs.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { atBar, blocked, buildWorld, OX, OY, SPAWN } from '../shared/world.js';

const world = buildWorld(), secret = (n: string) => `purse-${n}`.padEnd(24, 'x'), COST = FOOD_PRICES[0] + CALLED.fee;
const bar = (() => { for (let y = OY - 4; y < OY + 14; y++) for (let x = OX - 4; x < OX + 23; x++) if (atBar(x + 0.5, y + 0.5) && !blocked(world, x + 0.5, y + 0.5)) return { x: x + 0.5, y: y + 0.5 }; throw new Error('no bar'); })();
const lucky = (seed = 5) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
type State = Extract<KitchenTold, { rank: number }>;
function town(purses?: Purses) {
  let clock = Date.UTC(2026, 10, 18, 9); const room = new Room('a', () => {}, () => [], () => clock, lucky()), inner = room as any; if (purses) room.purses = purses;
  const wait = (s: number) => { for (let i = 0; i < Math.round(s * 4); i++) { clock += 250; room.drive(); if (i % 4 === 3) room.tick(); } };
  const enter = (name: string, ranks: Partial<Record<CareerId, number>> = {}, coins = 1000) => {
    const c = new Fake(), u: Kept = room.purses.open(secret(name)); if (!u.xp) { u.xp = 1000; u.coins = coins; u.work = cleanWork({ on: Object.keys(ranks).map((k) => CAREERS.indexOf(k as CareerId)), r: CAREERS.map((q) => ranks[q] ?? 0), s: CAREERS.map((q) => (ranks[q] ? RANKS[ranks[q]! - 1] * 100 : 0)) }); }
    room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [] })); const say = (m: object, s = 0.5) => { wait(s); room.message(c, JSON.stringify(m)); }, id = c.last('welcome')!.id;
    const a = {
      c, u, id, say, go: (x: number, y: number) => say({ t: 'move', x, y, d: 0, m: false }), job: () => c.last('job')?.job as Job | null, order: (food = 0) => say({ t: 'food', do: 'order', food }), meal: () => (c.got.filter((m) => m.t === 'food' && 'on' in m).at(-1) as Extract<FoodTold, { on: unknown }> | undefined)?.on ?? null, asked: () => (c.got.filter((m) => m.t === 'food' && 'carry' in m).at(-1) as any)?.carry,
      notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | '), until: (what: () => unknown, s = 120) => { for (let i = 0; i < s && !what(); i++) wait(1); expect(what()).toBeTruthy(); }, cook: () => c.last('cook') as State, player: () => room.players().find((p) => p.id === id)!,
      stove: () => { a.go(STOVE.x, STOVE.y); a.say({ t: 'cook', do: 'take' }); },
      /** Cooks what is there for somebody by phone, `off` seconds beside the best moment. */
      make: (off = 0) => { a.until(() => a.cook().wait === undefined && a.cook().pans?.some((p) => p?.phone)); const n = a.cook().n, i = a.cook().pans.findIndex((p) => p?.phone), d = DISHES[a.cook().pans[i]!.dish], press = (what: string, more = {}) => a.say({ t: 'cook', do: what, n, i, ...more }, 0.25); press('on', { o: d.things.map((_, k) => k) }); if (d.turn === 'middle') { wait(d.s / 2 - 0.25); press('turn', { s: d.s / 2 }); wait(d.s / 2 + off - 0.25); } else wait(d.s + off - 0.25); press('off', { s: d.s + off }); press('pass'); },
    }; return a;
  };
  return { room, inner, enter, wait };
}

test('alone in town: residents cook and bring it, one pays once, eats, and always knows what happens', () => {
  const { enter } = town(), a = enter('Ana'); a.u.needs = [10, 50, 50, 50]; a.order(); expect(a.u.coins).toBe(1000 - COST); expect(a.u.meal).toBe(COST); expect(a.meal()).toMatchObject({ stage: 'cooking', food: 0 }); expect(a.meal()!.who).toBeTruthy(); a.order(1); expect(a.u.coins).toBe(1000 - COST);
  a.until(() => a.meal()?.stage === 'way', 20); expect(a.meal()!.ms).toBeGreaterThan(5000); a.until(() => !a.meal()); expect(a.u.needs![EAT]).toBeGreaterThan(30); expect(a.u.coins).toBe(1000 - COST); expect(a.u.meal).toBeUndefined(); expect(a.notes()).toContain('Пријатно');
});
test('without the money, at the wheel or with nonsense nothing is ordered', () => {
  const { enter } = town(), a = enter('Ana', {}, COST - 1); a.order(); expect(a.u.coins).toBe(COST - 1); expect(a.meal()).toBeNull(); a.u.coins = 1000; for (const food of [-1, 9, 'x', 0.5, undefined]) a.say({ t: 'food', do: 'order', food }, 1.5); a.player().car = 0; a.order(); a.player().car = null; for (const d of ['carry', 'no', 'x']) a.say({ t: 'food', do: d }, 1.5); expect(a.u.coins).toBe(1000);
});
test('whoever walks away finds it at the door for a while', () => {
  const { enter, wait } = town(), a = enter('Ana'), at = { x: a.player().x, y: a.player().y }; a.order(); a.go(at.x + 100, at.y); a.until(() => a.meal()?.stage === 'door'); expect(a.notes()).toContain('те чека кај'); a.go(at.x, at.y); wait(1); expect(a.meal()).toBeNull(); expect(a.notes()).toContain('Пријатно');
  a.order(); a.go(at.x + 100, at.y); a.until(() => a.meal()?.stage === 'door'); wait(CALLED.door / 1000 + 2); expect(a.meal()).toBeNull(); expect(a.u.meal).toBeUndefined(); expect(a.u.coins).toBe(1000 - 2 * COST);
});
test('leaving the town and a restart give the money back, exactly once', () => {
  { const { room, enter, wait } = town(), a = enter('Ana'); a.order(); room.message(a.c, JSON.stringify({ t: 'bye' })); expect(a.u.coins).toBe(1000); expect(a.u.meal).toBeUndefined(); wait(30); expect(a.u.coins).toBe(1000); }
  const file = join(mkdtempSync(join(tmpdir(), 'meal-')), 'p.json'), one = town(new Purses(file)), a = one.enter('Ana'); a.order(); one.room.purses.save(); const two = town(new Purses(file)), b = two.enter('Ana'); expect(b.u.coins).toBe(1000); expect(b.u.meal).toBeUndefined(); expect(b.notes()).toContain('вратени'); two.wait(60); expect(b.u.coins).toBe(1000);
});
test('a real cook has the first word, then a real courier; both are paid as always, nothing comes out of nowhere', () => {
  const { enter, wait } = town(), k = enter('Kiro', { kitchen: 5 }), d = enter('Dora', { courier: 5 }), a = enter('Ana'); a.go(SPAWN.x + 12, SPAWN.y - 12); a.u.needs = [10, 50, 50, 50]; k.stove(); a.order(); expect(a.meal()!.stage).toBe('cook'); a.until(() => a.meal()?.stage === 'cooking', 20); expect(a.meal()).toMatchObject({ who: 'Kiro', real: true });
  d.go(bar.x, bar.y); d.say({ t: 'work', k: 'deliver' }); expect(d.job()!.hands!.some((h) => h.who === 'Ana')).toBe(false); k.make(); expect(k.c.last('graded')!.g).toBe(0); expect(k.c.last('graded')!.den).toBeLessThanOrEqual(Math.round(DISHES[3].min * 155 * 1.4)); expect(a.meal()!.stage).toBe('courier'); expect(d.notes()).toContain('Нарачката е на шанк');
  const jobs = (d as any).c && d.job()!; expect(jobs).toBeTruthy(); d.say({ t: 'quit' }); d.say({ t: 'work', k: 'deliver' }); expect(a.meal()).toMatchObject({ stage: 'way', who: 'Dora', real: true }); const h = d.job()!; expect(h.text).toContain('Ana'); wait(8); d.go(h.x, h.y); d.say({ t: 'work' }); expect(d.c.last('graded')!.g).toBeLessThan(2); expect(a.meal()).toBeNull(); expect(a.u.coins).toBe(1000 - COST); expect(a.notes()).toContain('одлично');
});
test('what a real cook burns is cooked again, and a courier who gives up is replaced', () => {
  const { enter } = town(), k = enter('Kiro', { kitchen: 5 }), a = enter('Ana'); k.stove(); a.order(); a.until(() => a.meal()?.real, 20); k.make(6); expect(k.c.last('graded')!.g).toBe(3); expect(a.notes()).toContain('прави ново'); expect(a.meal()).toMatchObject({ stage: 'cooking' }); expect(a.meal()!.real).toBeUndefined(); k.say({ t: 'cook', do: 'leave' });
  const d = enter('Dora', { courier: 5 }); d.go(bar.x, bar.y); d.say({ t: 'work', k: 'deliver' }); a.until(() => a.meal()?.stage === 'courier', 20); d.say({ t: 'quit' }); d.say({ t: 'work', k: 'deliver' }); expect(a.meal()!.real).toBe(true); d.say({ t: 'quit' }); expect(a.notes()).toContain('Доаѓа друг'); expect(a.meal()!.real).toBeUndefined(); a.until(() => !a.meal()); expect(a.u.coins).toBe(1000 - COST);
});
test('a parcel that breaks on the way brings the money back', () => {
  const { enter, inner, wait } = town(), d = enter('Dora', { courier: 5 }), a = enter('Ana'); d.go(bar.x, bar.y); d.say({ t: 'work', k: 'deliver' }); a.go(SPAWN.x + 12, SPAWN.y - 12); a.order(); a.until(() => a.meal()?.stage === 'courier', 20); d.say({ t: 'quit' }); d.say({ t: 'work', k: 'deliver' }); inner.jobs.doing.get(d.id).hands[0].cond = 5; const h = d.job()!; wait(8); d.go(h.x, h.y); d.say({ t: 'work' }); expect(d.c.last('graded')!.g).toBe(3); expect(a.u.coins).toBe(1000); expect(a.meal()).toBeNull(); expect(a.u.meal).toBeUndefined();
});
test('a courier and a cook in one: alone in town residents call, and the dish goes from the stove to the door', () => {
  const { enter, inner, wait } = town(), k = enter('Kiro', { kitchen: 5, courier: 5 }); k.stove(); wait(25); k.say({ t: 'cook', do: 'leave' }); k.stove(); k.make(); expect(k.asked()).toBeTruthy(); k.say({ t: 'food', do: 'carry' }); expect(k.cook().n).toBe(-1); const h = k.job()!; expect(h).toMatchObject({ k: 'deliver' }); expect(h.text).toContain(k.asked().name); expect(inner.jobs.doing.get(k.id).hands[0].more).toBe(0.05); wait(15); k.go(h.x, h.y); k.say({ t: 'work' }); expect(k.c.last('graded')).toMatchObject({ c: CAREERS.indexOf('courier') }); expect(k.c.last('graded')!.den).toBeGreaterThan(0); expect(inner.orders.meals).toHaveLength(0);
});
test('nobody is cook or courier for their own order', () => {
  const { enter } = town(), a = enter('Ana', { kitchen: 5, courier: 5 }); a.stove(); a.order(); expect(a.meal()).toMatchObject({ stage: 'cooking' }); expect(a.meal()!.real).toBeUndefined(); a.until(() => a.meal()?.stage === 'way', 30); expect(a.meal()!.real).toBeUndefined();
});
test('from rank 5 on a waiter brings a drink to a real guest, who does not wait and pays once', () => {
  const { enter } = town(), w = enter('Wera', { prolet: 5 }), a = enter('Ana'); a.say({ t: 'sit', table: 0, mic: false }); w.go(bar.x, bar.y); a.say({ t: 'order', drink: 1 }); const had = a.u.coins; w.say({ t: 'work', k: 'waiter' }); expect(w.job()!.text).toContain('Ana, вистински гост'); w.say({ t: 'work' }, 1); w.go(w.job()!.x, w.job()!.y); w.say({ t: 'work' }, 1); expect(w.c.last('graded')!.g).toBe(0); expect(a.notes()).toContain('Wera ти го донесе'); expect(a.u.coins).toBe(had);
});
test('locked up: nobody delivers there', () => { const { enter, inner, wait } = town(), a = enter('Ana'); a.order(); inner.jobs.jail(a.id); wait(1); expect(a.meal()).toBeNull(); expect(a.u.coins).toBe(1000); a.order(); expect(a.u.coins).toBe(1000); });
