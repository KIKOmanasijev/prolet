import { expect, test } from 'vitest';
import { cleanWork } from '../server/career.js';
import type { Kept } from '../server/purse.js';
import { Room } from '../server/room.js';
import { CAREERS, RANKS, type CareerTold } from '../shared/careers.js';
import { FOOD_PRICES, FOODS } from '../shared/food.js';
import { ashes, cooked, DISHES, dishOf, OFFER, opened, PASS, slips, STOVE, turned, verdict, WAITS, wide, type KitchenTold } from '../shared/kitchen.js';
import { nextOpens } from '../shared/levels.js';
import { EAT, MEALS } from '../shared/needs.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { atBar, blocked, buildWorld, OX, OY } from '../shared/world.js';

/* ---------- the rules ---------- */
test('the windows of every dish at the rank where it opens, on both sides', () => {
  // raw until, poor until, good until, great from and to, good until, poor until; as in the plan
  const table = [[3, 4.5, 5.4, 6.6, 7.5, 9], [5, 6.5, 7.4, 8.6, 9.5, 11], [7.2, 8.6, 9.4, 10.6, 11.4, 12.8], [9, 10.5, 11.4, 12.6, 13.5, 15], [11.1, 12.5, 13.4, 14.6, 15.5, 16.9], [15.1, 16.6, 17.4, 18.6, 19.4, 20.9], [19.2, 20.6, 21.4, 22.6, 23.4, 24.8], [23.3, 24.6, 25.5, 26.5, 27.4, 28.7]], sides = [3, 2, 1, 0, 1, 2, 3];
  table.forEach((edges, d) => edges.forEach((s, i) => { const r = DISHES[d].opens; expect(cooked(d, r, s - 0.1), `${DISHES[d].name} before ${s}`).toBe(sides[i]); expect(cooked(d, r, s + 0.1), `${DISHES[d].name} after ${s}`).toBe(sides[i + 1]); }));
  for (const [s, g] of [[2.95, 3], [3.05, 2], [4.45, 2], [4.55, 1], [5.35, 1], [5.45, 0], [6.55, 0], [6.65, 1], [7.45, 1], [7.55, 2], [8.95, 2], [9.05, 3]]) expect(cooked(0, 1, s)).toBe(g);
  expect([2, 4, 6, 8, 10].map((s) => verdict(0, 1, s))).toEqual(['raw', 'under', 'right', 'over', 'burnt']); expect(2 * 0.6 * wide(0, 10)).toBeCloseTo(1.74); expect(ashes(0, 1)).toBe(9);
});
test('things in order, and turning in the middle', () => {
  expect(slips(0, [0, 1, 2])).toBe(0); expect(slips(0, [1, 0, 1, 2])).toBe(1); expect(slips(0, [0, 2, 0, 1, 2])).toBe(2); for (const bad of [[0, 1], [0, 1, 2, 2], 'x', undefined, Array(40).fill(1)]) expect(slips(0, bad)).toBeNull();
  expect([7, 5.8, 5, 1].map((s) => turned(4, 4, s))).toEqual([0, 0, 1, 2]); expect(turned(4, 4)).toBe(2);
});
test('what the hall orders can be cooked; the newest career promises nothing that is not there', () => {
  expect(FOODS.map((_, i) => dishOf(i))).toEqual([3, 4, 5]); expect(opened(1)).toEqual([0, 1]); for (const d of DISHES) expect(new Set(d.things).size).toBe(d.things.length); expect(nextOpens(20, 9).map((o) => o.text)).not.toContain('Доверба и контроли');
});
test('the hatch can be reached, and is not at the bar', () => { expect(blocked(buildWorld(), STOVE.x, STOVE.y)).toBe(false); expect(atBar(STOVE.x, STOVE.y, 1)).toBe(false); });

/* ---------- in town ---------- */
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
type State = Extract<KitchenTold, { rank: number }>;
const secret = (n: string) => `purse-${n}`.padEnd(24, 'x'), K = CAREERS.indexOf('kitchen');
function town(dice = 0.5) {
  let clock = Date.UTC(2026, 11, 30, 9); const room = new Room('a', () => {}, () => [], () => clock, () => dice), wait = (s: number) => { for (let i = 0; i < Math.round(s * 20); i++) { clock += 50; room.drive(); } };
  const enter = (name: string, rank = 0) => {
    const c = new Fake(), u: Kept = room.purses.open(secret(name)); if (rank) { u.xp = 1000; u.work = cleanWork({ on: [K], r: CAREERS.map((_, i) => (i === K ? rank : 0)), s: CAREERS.map((_, i) => (i === K ? RANKS[rank - 1] * 100 : 0)) }); }
    const hello = (more = {}) => room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [], ...more })); hello(); const say = (m: object) => room.message(c, JSON.stringify(m)), state = () => c.last('cook') as State;
    const a = {
      c, u, hello, say, state, id: c.last('welcome')!.id, go: (x: number, y: number) => say({ t: 'move', x, y, d: 0, m: false }), graded: () => c.last('graded') as Extract<CareerTold, { t: 'graded' }>, grades: () => c.got.filter((m) => m.t === 'graded') as Extract<CareerTold, { t: 'graded' }>[],
      cook: (what: string, i = 0, more = {}) => say({ t: 'cook', do: what, n: state().n, i, ...more }), start: () => { a.go(STOVE.x, STOVE.y); say({ t: 'cook', do: 'take' }); a.ready(); }, ready: () => { for (let k = 0; k < 200 && state().wait !== undefined; k++) wait(0.5); },
      on: (i = 0, o?: number[]) => a.cook('on', i, { o: o ?? DISHES[state().pans[i]!.dish].things.map((_, k) => k) }), notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | '),
    }; return a;
  };
  return { room, enter, wait, now: () => clock };
}
test('a toast: from the hatch to the pay, great, burnt and raw', () => {
  const { enter, wait, room } = town(0.1), a = enter('Ana'), b = enter('Bojan'); b.go(OX + 9, OY + 1.5); a.start(); expect(room.players().find((p) => p.id === a.id)!.cook).toBe(1);
  expect(a.state().pans).toHaveLength(1); const p = a.state().pans[0]!, s = DISHES[p.dish].s; a.on(); expect(a.state().pans[0]!.at).toBe(0); wait(s); a.cook('off', 0, { s }); expect(a.state().pans[0]).toMatchObject({ is: 'right', g: 0 }); wait(2); a.cook('pass'); expect(a.graded()).toMatchObject({ c: K, g: 0, den: 56 }); expect(a.state().wait).toBeGreaterThan(0); expect(a.u.work!.s[K]).toBeGreaterThan(0);
  a.ready(); a.on(); wait(14); expect(a.graded()).toMatchObject({ g: 3, den: 0 }); expect(a.graded().why).toContain('изгоре'); expect(b.c.last('cook')).toHaveProperty('smoke');
  a.ready(); a.on(); wait(1); const had = a.u.coins; a.cook('off', 0, { s: 1 }); expect(a.graded().why).toContain('сирово'); expect(a.u.coins).toBe(had);
});
test('a browser cannot say that it was in time, a slow line gets a little patience', () => {
  const { enter, wait } = town(0.4), a = enter('Ana'); a.start(); expect(a.state().pans[0]!.dish).toBe(0);
  a.on(); wait(8.5); a.cook('off', 0, { s: 6 }); expect(a.state().pans[0]).toMatchObject({ is: 'over', g: 2 }); a.cook('pass'); expect(a.graded().g).toBe(2);
  a.ready(); a.on(); wait(6.8); a.cook('off', 0, { s: 6.58 }); expect(a.state().pans[0]!.g).toBe(0); a.cook('pass');
  a.ready(); a.on(); wait(6.95); a.cook('off', 0, { s: 6.5 }); expect(a.state().pans[0]!.g).toBe(1); a.cook('pass'); // 0.45 s is too much here
  a.ready(); a.on(); wait(0.5); a.cook('here'); wait(6.45); a.cook('off', 0, { s: 6.5 }); expect(a.state().pans[0]!.g).toBe(0); // but not on a line that needs half a second
});
test('the wrong order, and a plate that waits too long, cost a grade', () => {
  const { enter, wait } = town(0.4), a = enter('Ana'); a.start(); a.cook('on', 0, { o: [0, 1] }); expect(a.state().pans[0]!.at).toBeUndefined(); const make = (o: number[], rest: number) => { a.ready(); a.on(0, o); wait(6); a.cook('off', 0, { s: 6 }); wait(rest); a.cook('pass'); return a.graded().g; };
  expect(make([1, 0, 1, 2], 1)).toBe(1); expect(a.graded().why).toContain('по ред'); expect(make([1, 2, 0, 1, 2], 1)).toBe(2); expect(make([0, 1, 2], PASS / 1000 + 1)).toBe(1); expect(make([0, 1, 2], WAITS / 1000 + 1)).toBe(1);
});
test('a grill has two sides, and the worse one counts', () => {
  const { enter, wait } = town(0.34), a = enter('Ana', 2); a.start(); expect(DISHES[a.state().pans[0]!.dish].name).toBe('Скара'); a.on(); wait(10); a.cook('turn', 0, { s: 10 }); expect(a.state().pans[0]).toMatchObject({ side: 1, at: 0 }); wait(9); a.cook('off', 0, { s: 9 }); a.cook('pass'); expect(a.graded().g).toBe(1);
  a.ready(); a.on(); wait(8); a.cook('turn', 0, { s: 8 }); wait(10); a.cook('off', 0, { s: 10 }); expect(a.state().pans[0]).toMatchObject({ is: 'under', g: 2 }); a.cook('pass'); a.ready(); a.on(); wait(10); a.cook('off', 0, { s: 10 }); expect(a.graded().g).toBe(3); // never turned
});
test('two pans from rank 3 on, each with its own time; and a pizza is turned once', () => {
  const { enter, wait } = town(0.34), a = enter('Ana', 4); a.start(); expect(a.state().pans.map((p) => DISHES[p!.dish].name)).toEqual(['Пица', 'Пица']); a.on(0); wait(3); a.on(1); wait(4); a.cook('turn', 0, { s: 7 }); wait(7); a.cook('off', 0, { s: 14 }); expect(a.state().pans[1]!.at).toBe(11_000);
  a.cook('pass', 0); expect(a.graded().g).toBe(0); expect(a.state().pans[0]).toBeNull(); expect(a.state().wait).toBeUndefined(); wait(3); a.cook('off', 1, { s: 14 }); a.cook('pass', 1); expect(a.graded().g).toBe(2); expect(a.graded().why).toContain('половина'); expect(a.state().wait).toBeDefined();
});
test('a real guest never waits and pays once; a great dish does them more good, a burnt one no harm', () => {
  const { enter, wait } = town(0.34), a = enter('Ana', 5), b = enter('Bojan'), order = (food: number) => { b.u.needs = [0, 50, 50, 50]; b.u.coins = 1000; b.say({ t: 'meal', food }); expect(b.u.coins).toBe(1000 - FOOD_PRICES[food]); expect(b.c.last('player')!.p).toMatchObject({ food }); };
  a.go(STOVE.x, STOVE.y); a.say({ t: 'cook', do: 'take' }); b.say({ t: 'sit', table: 0, mic: false }); order(0); expect(b.u.needs![EAT]).toBe(0); a.ready(); const i = a.state().pans.findIndex((p) => p!.real); expect(a.state().pans[i]).toMatchObject({ who: 'Bojan', dish: 3 });
  a.on(i); wait(12); a.cook('off', i, { s: 12 }); const had = b.u.needs![EAT]; a.cook('pass', i); expect(a.graded().g).toBe(0); expect(b.u.needs![EAT]).toBe(had); const hungry = had; for (let i = 0; i < 3; i++) b.say({ t: 'swallow', what: 'food' }); expect(b.u.needs![EAT]).toBeCloseTo(hungry + MEALS[0][EAT] * 1.1, 0); expect(b.u.coins).toBe(1000 - FOOD_PRICES[0]); expect(b.notes()).toContain('од раката на Ana');
  wait(130); b.say({ t: 'stand' }); b.say({ t: 'sit', table: 0, mic: false }); order(1); wait(OFFER / 1000 + 1); expect(b.c.last('player')!.p.food ?? 1).toBe(1);
});
test('below rank 5 nobody cooks for real people', () => { const { enter, wait } = town(0.34), a = enter('Ana', 4), b = enter('Bojan'); a.go(STOVE.x, STOVE.y); a.say({ t: 'cook', do: 'take' }); b.say({ t: 'sit', table: 0, mic: false }); b.say({ t: 'meal', food: 0 }); wait(1); a.ready(); expect(a.state().pans.some((p) => p!.real)).toBe(false); });
test('leaving is free before the fire, poor and unpaid after it; walking away and another job end it too', () => {
  const { enter, wait } = town(0.4), a = enter('Ana'); a.start(); a.say({ t: 'cook', do: 'leave' }); expect(a.c.last('cook')).toEqual({ t: 'cook', n: -1 }); expect(a.grades()).toHaveLength(0);
  a.start(); a.on(); wait(2); const had = a.u.coins; a.go(STOVE.x - 4, STOVE.y - 3); wait(0.2); expect(a.c.last('cook')).toEqual({ t: 'cook', n: -1 }); expect(a.graded()).toMatchObject({ g: 2, den: 0 }); expect(a.u.coins).toBe(had);
  a.go(STOVE.x - 4, STOVE.y); a.say({ t: 'cook', do: 'take' }); expect(a.c.last('cook')).toEqual({ t: 'cook', n: -1 }); // too far away
});
test('the line is down while something is on the fire: forgiven, and it goes on after that', () => {
  const { room, enter, wait } = town(0.4), a = enter('Ana'); a.start(); a.on(); wait(2); room.closed(a.c); wait(10); a.hello({ again: true, x: STOVE.x, y: STOVE.y }); expect(a.graded()?.g ?? 3).toBe(3); wait(0.2); expect(a.state().n).toBeGreaterThan(0); a.ready(); expect(a.state().pans[0]).toBeTruthy(); expect(a.u.now!.n).toBe(1); expect(a.u.work!.k[K]).toBe(0);
});
test('nobody is faster than the clock, and a flood of presses does nothing', () => {
  const { enter, wait, now } = town(0.4), a = enter('Ana'), t = now(); a.start(); for (let i = 0; i < 12; i++) { a.ready(); a.on(); wait(6); a.cook('off', 0, { s: 6 }); a.cook('pass'); } expect(a.grades().every((g) => g.g === 0)).toBe(true); expect(a.u.coins - 300).toBeLessThanOrEqual(140 * ((now() - t) / 60_000 + 0.5) + 5); expect(a.u.coins - 300).toBeGreaterThan(480);
  a.ready(); a.on(); for (let i = 0; i < 40; i++) a.cook('here'); a.cook('off', 0, { s: 6 }); expect(a.state().pans[0]!.at).toBeDefined(); for (const m of [{}, { do: 'on', i: 9 }, { do: 'off', i: -1 }, { do: 'off', i: 0, s: 'x', n: null }]) { wait(1); a.say({ t: 'cook', ...m }); } expect(a.state().pans[0]!.at).toBeDefined();
});
