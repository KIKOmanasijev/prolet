import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { CASES, FIXES } from '../server/customers.js';
import { cleanFirm, Firms, INVENTED, timeOf, type Firm } from '../server/firms.js';
import { Purses, type Kept } from '../server/purse.js';
import { Room } from '../server/room.js';
import { parkedCars, SHOWN } from '../shared/cars.js';
import { CENTRE_PATHS, CENTRE_QUAYS, CENTRE_WALKS } from '../shared/centre.js';
import { momentOf } from '../shared/clock.js';
import { cashOf, forecast, hash, HOURS, IDLE, likes, mixOf, night, normalOf, noticed, PRICE, priceOf, PRODUCTS, REP, RESALE, SEATS, servedOf, slotsOf, starsOf, SUPPLY, TICKET, TIERS, tipOf, valueOf, wealthTax, type Stand } from '../shared/economy.js';
import { BODY, frontOf, isName, nameOf, nearOf, rivalOf, RIVALS, SPOTS, STYLES_OF, WORDS, type Task } from '../shared/firms.js';
import { FISHING } from '../shared/fish.js';
import { STOPS } from '../shared/jobs.js';
import { JOINS, OROS } from '../shared/oro.js';
import { xpFor } from '../shared/levels.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { stuck } from '../shared/solid.js';
import { ASK_REACH, ASKERS } from '../shared/streets.js';
import { PROMENADES, WALKS } from '../shared/town.js';
import { ways } from '../shared/traffic.js';
import { buildWorld, DOOR, idx, OX, OY, PARK_PATHS, PAVED_PATHS, SPAWN, STATION, T, type Pt } from '../shared/world.js';

/* ---------- the arithmetic, against the simulation ---------- */
test('a normal day: 1,855, 5,870 and 14,879 come in, and a cart leaves 362', () => {
  [1855, 5870, 14_879].forEach((den, k) => expect(Math.round(normalOf(k))).toBe(den)); expect(cashOf(0, normalOf(0), 1).profit).toBeGreaterThan(362 * 0.99); expect(cashOf(0, normalOf(0), 1).profit).toBeLessThan(362 * 1.01);
  expect(HOURS.reduce((a, b) => a + b, 0)).toBe(100); for (const k of [0, 1, 2]) { let sum = 0; for (const h of HOURS) sum += cashOf(k, 1.1 * normalOf(k), 1.05, { part: h / 100 }).profit; expect(sum).toBeCloseTo(cashOf(k, 1.1 * normalOf(k), 1.05).profit, 6); }
});
/** The function `diary` of the simulation: a small café with a steady quality, day by day. The order: price, night, quarrel, customers. */
function diary(days: { p?: number; quarrels?: number }[]) {
  const me: Stand = { q: 1.03, p: 1, seen: 1, rep: 1 + REP.good * 0.08 }, him = 13 * likes({ q: 0.92, seen: 1, rep: 1 + REP.good * (0.92 - 0.95) });
  return days.map(({ p = 1, quarrels = 0 }) => { me.p = p; noticed(me); me.rep = Math.max(REP.least, me.rep - REP.quarrel * quarrels); const served = servedOf(2, likes(me), him, 14); return { guests: served / TICKET[2], stars: starsOf(me.rep), profit: cashOf(2, served, p).profit }; });
}
const month = (some: { p?: number; quarrels?: number }) => Array.from({ length: 31 }, (_, d) => (d >= 1 && d <= 10 ? some : {})), left = (l: { profit: number }[]) => l.reduce((s, d) => s + d.profit, 0), plain = diary(month({}));
test('too dear for ten days: the first day looks great, the stars go from 4.1 to 3.1, and 22,190 are missing after a month', () => {
  const dear = diary(month({ p: 1.4 })); expect(dear[0].stars.toFixed(1)).toBe('4.1'); expect(dear[10].stars.toFixed(1)).toBe('3.1'); expect(dear[1].profit).toBeGreaterThan(plain[1].profit + 3000);
  const lost = left(plain) - left(dear); expect(lost).toBeGreaterThan(22_190 * 0.98); expect(lost).toBeLessThan(22_190 * 1.02); [150, 118, 91, 81, 72, 88, 140, 149].forEach((g, i) => expect(Math.abs(dear[[0, 1, 3, 5, 10, 11, 18, 30][i]].guests - g)).toBeLessThan(1.5));
});
test('ten quarrels cost 13,945', () => { const lost = left(plain) - left(diary(month({ quarrels: 1 }))); expect(lost).toBeGreaterThan(13_945 * 0.98); expect(lost).toBeLessThan(13_945 * 1.02); });
test('the goods are 42 of 100 parts, and prices of single things cannot trick the street', () => {
  PRODUCTS.forEach((l, k) => { expect(l.reduce((s, x) => s + x.cost * x.often, 0) / l.reduce((s, x) => s + x.price * x.often, 0)).toBeCloseTo(SUPPLY, 9); for (const p of [0.7, 1, 1.35]) { const m = mixOf(k, p); expect(m.cost).toBeCloseTo(1, 9); expect(m.units.reduce((s, u, i) => s + u * l[i].price * p, 0)).toBeCloseTo(p, 9); } });
  for (let i = 0; i < 300; i++) { const k = i % 3, each = PRODUCTS[k].map((_, j) => 0.7 + 0.9 * hash(i, j)), p = priceOf(k, each), m = mixOf(k, p, each); expect(p).toBeGreaterThanOrEqual(PRICE.least); expect(p).toBeLessThanOrEqual(PRICE.most); expect(m.units.reduce((s, u, j) => s + u * PRODUCTS[k][j].price * each[j], 0)).toBeCloseTo(p, 9); expect(m.cost).toBeGreaterThan(0.93); }
});
test('looking ahead: too dear hurts, and the advice names what helps most', () => {
  const st = { kind: 2, others: 13 * likes({ q: 0.92, seen: 1, rep: 0.964 }), places: 14, near: 1, more: 1 }, s: Stand = { p: 1, seen: 1, q: 1.03, rep: 1.09 }, plan = { p: 1, att: 1, rank: 1, ups: 0, goods: 1, poster: false, man: false }, o = { level: 32, owe: 0, care: false };
  const f = forecast(s, st, { ...plan, p: 1.4 }, 10); expect(f[0].profit).toBeGreaterThan(f[9].profit * 1.5); expect(f[9].guests).toBeLessThan(f[0].guests * 0.7);
  expect(tipOf(s, st, { ...plan, p: 1.4 }, o)).toMatchObject({ what: 'dear' }); expect(tipOf(s, st, { ...plan, p: 0.75 }, o)).toMatchObject({ what: 'cheap' }); expect(tipOf(s, st, { ...plan, p: 1.05, att: 0.35 }, { ...o, level: 12 }).what).toBe('round'); expect(tipOf(s, st, plan, { ...o, owe: 50 }).what).toBe('owe'); expect(tipOf(s, st, plan, { ...o, care: true }).what).toBe('care');
});
test('how many places, what they are worth, and what the rich give', () => {
  expect([11, 12, 29, 30, 45, 100].map((l) => slotsOf(l))).toEqual([0, 1, 1, 2, 3, 7]); expect(slotsOf(100, 61)).toBe(3); expect(valueOf(0, 0)).toBe(12_000); expect(wealthTax(299_999)).toBe(0); expect(wealthTax(400_000)).toBeCloseTo(100); expect(wealthTax(2_400_000)).toBeCloseTo(1700 + 1000);
});

/* ---------- a town with an own clock ---------- */
const START = momentOf(20_817, 6); // six in the morning, the 30th of December
interface One { id: string; u: Kept; key: string; got: ServerMsg[]; here: boolean; x: number; y: number }
function town(purses = new Purses(undefined, () => clock.t), file?: string) {
  const all = new Map<string, One>(), work: [string, number, string][] = []; let dice = () => 0.3;
  const firms = new Firms({
    now: () => clock.t, dice: () => dice(), purses: () => purses, here: () => [...all.values()].filter((o) => o.here).map((o) => ({ id: o.id, name: o.id, x: o.x, y: o.y, car: null }) as never), purse: (id) => all.get(id)?.u,
    pay: (id, den) => { const u = all.get(id)!.u; expect(Number.isInteger(den)).toBe(true); expect(u.coins + den).toBeGreaterThanOrEqual(0); u.coins += den; purses.touch(); }, tell: (id, m) => { all.get(id)!.got.push(JSON.parse(JSON.stringify(m))); }, work: (id, _, g, why) => { work.push([id, g, why]); },
  }); firms.start(file); firms.chance = false;
  const enter = (id: string, coins = 20_000, level = 12) => {
    let o = all.get(id); if (!o) { const u = purses.open(`${id}-secret-1234567890`); u.coins = coins; u.xp = xpFor(level); o = { id, u, key: purses.keyOf(u)!, got: [], here: true, x: 0, y: 0 }; all.set(id, o); } o.here = true; firms.came(id); const me = o;
    const last = <K extends ServerMsg['t']>(t: K) => me.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }>;
    const say = (m: object) => firms.message(id, m as never), to = (k: number, s: number) => { const f = frontOf(k, s)!; me.x = f.x; me.y = f.y; };
    return { o: me, u: me.u, key: me.key, last, say, to, leave: () => { me.here = false; firms.left(id); }, buy: (k: number, s: number, v: unknown = TIERS[k].price) => { to(k, s); say({ do: 'buy', id: `${k}-${s}`, v }); return firms.firms.find((f) => f.kind === k && f.spot === s) as Firm; }, notes: () => me.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | '), task: () => last('task').task as Task };
  };
  return { firms, purses, work, enter, all, dice: (f: () => number) => { dice = f; }, go: (hours: number, step = hours) => { for (let h = 0; h < hours - 1e-9; h += step) { clock.t += step * 3_600_000; firms.tick(); } } };
}
const clock = { t: START };
const sums = (f: Firm) => [f.till, f.now.r, f.made, f.q, f.rep, f.seen, f.owe, f.now.s];

test('counting every minute or once after three days gives the same money', () => {
  const run = (step: number, away: boolean) => { clock.t = START; const w = town(), a = w.enter('Ana'); w.firms.chance = true; const f = a.buy(0, 0); if (away) a.leave(); if (step < 1) { const end = clock.t + 72 * 3_600_000; while (clock.t < end) { clock.t += 60_000; w.firms.settle(); } } else { clock.t += 72 * 3_600_000; w.firms.settle(); } const was = sums(f); w.firms.settle(); expect(sums(f)).toEqual(was); return was; };
  const [often, once] = [run(1 / 60, true), run(72, true)]; often.forEach((v, i) => expect(v).toBeCloseTo(once[i], 6)); expect(often[2]).toBeGreaterThan(100);
});
test('gone: 40 % of the first day, nothing of the next two, then it waits; losses stay losses, and nobody gets more than the limit', () => {
  clock.t = START; const w = town(), a = w.enter('Ana', 200_000, 32), f = a.buy(2, 0); w.go(22, 1); a.leave(); w.go(1); const whole = f.last.at(-1)![2]; expect(whole).toBeGreaterThan(3000); const day = () => { const m = f.made; w.go(24); return f.made - m; };
  const rep = f.rep; const first = day(), full = f.was!.r; expect(first).toBeCloseTo(full * 0.4, 4); expect(day()).toBe(0); expect(day()).toBe(0); expect(f.last.at(-1)![0]).toBeGreaterThan(0); expect(day()).toBe(0); expect(f.last.at(-1)![0]).toBe(0); const q = f.q; expect(day()).toBe(0); expect(f.q).toBe(q); expect(rep).toBeGreaterThan(0);
  const had = a.u.coins, till = Math.floor(f.till); w.enter('Ana'); expect(a.u.coins).toBe(had + till); w.go(3); expect(f.visit).toBe(timeOf(Math.floor(clock.t / 3_600_000)).day); expect(f.now.s).toBeGreaterThan(0);
  // The limit, over all places of one person
  clock.t = START; const v = town(), b = v.enter('Bo', 2_000_000, 100); const l = [0, 1, 2, 3, 4, 5].map((s) => b.buy(2, s)); v.go(22, 1); b.leave(); v.go(1); const sum = () => l.reduce((s, x) => s + x.made, 0), m = sum(); v.go(24); expect(sum() - m).toBeLessThanOrEqual(IDLE(100) + 0.01); expect(sum() - m).toBeGreaterThan(IDLE(100) * 0.6);
  // Too cheap: a loss of the second day is still a loss
  clock.t = START; const c = town(), d = c.enter('Ce', 200_000, 32), g = d.buy(2, 13); d.say({ do: 'price', id: g.id, v: 0.7 }); c.go(22, 1); d.leave(); c.go(73); expect(g.owe).toBeGreaterThan(500); const owe = g.owe; c.go(96); expect(g.owe).toBe(owe); expect(g.care).toBeUndefined();
});
test('four owners at once: never more than the street has, never more than the seats', () => {
  clock.t = START; const w = town(), l = [0, 1, 2, 3].map((i) => w.enter(`P${i}`, 200_000, 40)), f = l.map((p, i) => p.buy(2, i)); f.forEach((x) => { x.q = 1.4; x.rep = 1.3; }); w.go(23); const n = normalOf(2), part = f.map((x) => x.last.at(-1)![0] * TICKET[2]); for (const s of part) expect(s).toBeLessThanOrEqual(SEATS * n * 1.001);
  const like = likes({ q: 1.3, seen: 0.8, rep: 1.3 }), all = [1, 1, 1, 1].map(() => servedOf(2, like, 3 * like, 4)); expect(all.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(4 * n * 1.25); for (const s of all) expect(s).toBeLessThanOrEqual(SEATS * n);
});
test('buying twice in the same second takes the money once; a stranger, a beginner or somebody far away buys nothing', () => {
  clock.t = START; const w = town(), a = w.enter('Ana', 30_000), b = w.enter('Bo', 30_000), low = w.enter('Ce', 30_000, 11), poor = w.enter('De', 11_999); a.to(0, 3); for (let i = 0; i < 4; i++) a.say({ do: 'buy', id: '0-3', v: 12_000 }); expect(a.u.coins).toBe(18_000); expect(w.firms.firms).toHaveLength(1);
  b.buy(0, 3); low.buy(0, 4); poor.buy(0, 4); a.buy(0, 4); b.buy(0, 5, 11_000); b.buy(1, 0); b.to(0, 0); b.say({ do: 'buy', id: '0-6', v: 12_000 }); for (const id of ['0-99', '3-1', '__proto__', 7, null, 'f999']) b.say({ do: 'buy', id, v: 12_000 }); expect(w.firms.firms).toHaveLength(1); expect([b.u.coins, low.u.coins, poor.u.coins, a.u.coins]).toEqual([30_000, 30_000, 11_999, 18_000]);
  const id = w.firms.firms[0].id; for (const m of [{ do: 'price', v: 1.6 }, { do: 'till' }, { do: 'sell' }, { do: 'see' }, { do: 'up' }]) b.say({ id, ...m }); expect(w.firms.firms[0]).toMatchObject({ p: 1, ups: 0 }); expect(b.u.coins).toBe(30_000); expect(b.last('books')).toBeUndefined();
});
test('nonsense from a browser changes nothing', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), f = a.buy(0, 0), had = JSON.stringify(f), coins = a.u.coins; for (const v of [NaN, Infinity, '1', null, {}, [1], [1, 1, 1, 1, 1, 'x'], -1, 99]) for (const d of ['goods', 'poster', 'name', 'round', 'say', 'manager']) a.say({ do: d, id: f.id, v }); for (const v of [NaN, '1', null, {}, [1], [1, 1, 1, 1, 1, null]]) a.say({ do: 'price', id: f.id, v }); for (const v of [NaN, 5, -1, '1', null, [1]]) a.say({ do: 'sell', id: f.id, v }); expect(JSON.stringify(f)).toBe(had); expect(a.u.coins).toBe(coins); a.say({ do: 'price', id: f.id, v: 50 }); expect(f.p).toBe(PRICE.most); a.say({ do: 'price', id: f.id, v: -50 }); expect(f.p).toBe(PRICE.least);
});
test('the takings go out once, also while the day is still running; nothing is made or lost on the way', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), f = a.buy(0, 0); let had = a.u.coins; for (let i = 0; i < 200; i++) { w.go(0.5); if (i % 3 === 0) { a.say({ do: 'till', id: f.id }); a.say({ do: 'till', id: f.id }); } } a.say({ do: 'till', id: f.id });
  expect(Math.abs(a.u.coins - had - (f.made + f.now.r))).toBeLessThan(1); expect(f.till + f.now.r - f.got).toBeLessThan(1); expect(a.u.coins - had).toBeGreaterThan(1000); had = a.u.coins; const more = Math.floor(f.till + f.now.r - f.got); a.say({ do: 'sell', id: f.id }); a.say({ do: 'sell', id: f.id }); expect(a.u.coins).toBe(had + 12_000 * RESALE + more); expect(w.firms.firms).toHaveLength(0);
});
test('a dear day is noticed even when the price goes down again just before the night', () => {
  const run = (trick: boolean) => { clock.t = START; const w = town(), a = w.enter('Ana'), f = a.buy(0, 0); for (let d = 0; d < 10; d++) { a.say({ do: 'price', id: f.id, v: 1.5 }); w.go(22.5, 1.5); if (trick) a.say({ do: 'price', id: f.id, v: 1 }); w.go(1.5); } return f; };
  const [t, h] = [run(true), run(false)]; expect(t.seen).toBeGreaterThan(1.45); expect(t.rep).toBeCloseTo(h.rep, 1);
});
test('from one player to another: the price goes over once, the seller may be asleep; the smallest makes room for something bigger', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), b = w.enter('Bo', 50_000), f = a.buy(0, 0); a.say({ do: 'sell', id: f.id, v: 1.3 }); expect(f.sale).toBe(15_600); a.leave(); const sum = a.u.coins + b.u.coins; b.to(0, 0); b.say({ do: 'buy', id: f.id, v: 12_000 }); expect(f.own[0][0]).toBe(a.key); b.say({ do: 'buy', id: f.id, v: 15_600 }); b.say({ do: 'buy', id: f.id, v: 15_600 }); expect(f.own).toEqual([[b.key, 10]]); expect(f.sale).toBeUndefined(); expect([a.u.coins, b.u.coins]).toEqual([23_600, 34_400]); expect(a.u.coins + b.u.coins).toBe(sum); w.enter('Ana'); expect(a.notes()).toMatch(/го купи/);
  b.u.xp = xpFor(20); b.u.coins = 40_000; b.buy(1, 0); expect(w.firms.firms).toHaveLength(1); b.buy(1, 0, [45_000, 1]); expect(w.firms.firms).toHaveLength(1); expect(w.firms.firms[0]).toMatchObject({ kind: 1, spot: 0 }); expect(b.u.coins).toBe(40_000 + 8400 - 45_000); b.u.coins = 10_000; b.buy(1, 1, [45_000, 1]); expect(w.firms.firms[0].spot).toBe(0);
});
test('unpaid bills: three nights, then in care, where anybody may help; two weeks later it is sold, and 300 always stay', () => {
  const broke = () => { clock.t = START; const w = town(), a = w.enter('Ana', 12_400), f = a.buy(0, 0); a.say({ do: 'price', id: f.id, v: 0.7 }); f.q = 0.4; f.rep = 0.4; for (let i = 0; i < 100 && f.care === undefined; i++) w.go(12); return { w, a, f }; };
  { const { a, f, w } = broke(); expect(f.care).toBe(0); expect(a.notes()).toMatch(/затворено/); const n = f.owe; w.go(24); expect(f.owe).toBe(n); a.u.coins = 350; a.say({ do: 'bills', id: f.id }); expect(a.u.coins).toBe(300); expect(f.owe).toBeCloseTo(n - 50); const b = w.enter('Bo', 9000, 12); b.say({ do: 'bills', id: f.id }); expect(b.u.coins).toBe(9000); b.to(0, 0); b.say({ do: 'bills', id: f.id }); expect(b.u.coins).toBe(9000 - Math.ceil(n - 50)); expect(f).toMatchObject({ owe: 0 }); expect(f.care).toBeUndefined(); expect(a.notes()).toMatch(/Пак работи/); }
  { const { w, a, f } = broke(), had = a.u.coins, owe = f.owe; w.go(24 * 15, 12); expect(w.firms.firms).toHaveLength(0); expect(a.u.coins).toBe(had + Math.floor(8400 - owe)); }
});

/* ---------- the three things of the day ---------- */
const solve = (w: ReturnType<typeof town>, a: ReturnType<ReturnType<typeof town>['enter']>, right: boolean) => { for (let i = 0; i < 6; i++) { const t = a.task(), ask = (w.firms as unknown as { asks: Map<string, { right: number[] }> }).asks.get('Ana'); if (!ask || t.what === 'over') return; if (t.what === 'case') a.say({ do: 'say', v: right ? (ask.right[0] ? 2 : 1) : 3 }); else if (t.what === 'order') a.say({ do: 'say', v: ask.right.map((r) => (right ? r : (r + 1) % 4)) }); else { const n = ask.right.at(-1)!; a.say({ do: 'say', v: right ? n : (n + 1) % 3 }); } } };
test('three things a day, each paid once as work; without them the quality goes down', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), f = a.buy(0, 0); let seed = 5; w.dice(() => (seed = (seed * 48_271) % 2_147_483_647) / 2_147_483_647);
  for (const v of [0, 1, 2, 0, 1, 2]) { a.say({ do: 'round', id: f.id, v }); solve(w, a, true); } expect(f.done).toBe(7); expect(w.work.map(([, g]) => g)).toEqual([0, 0, 0]); w.go(24); expect(f.att).toBe(1); expect(f.done).toBe(0); expect(f.q).toBeGreaterThan(0.92); const q = f.q; w.go(48, 12); expect(f.q).toBeLessThan(q);
  a.to(0, 5); a.say({ do: 'round', id: f.id, v: 0 }); expect(a.notes()).toMatch(/самото место/); expect(w.work).toHaveLength(3); for (let i = 0; i < 40; i++) { a.to(0, 0); a.say({ do: 'round', id: f.id, v: i % 3 }); const t = a.task(); if (t.what === 'order') for (const r of t.rows) { expect(new Set(r.opts).size).toBe(4); expect(r.opts).toContain(Math.round(r.sold * (1 + r.more / 100)) - r.left); } solve(w, a, i % 2 === 0); w.go(8); }
});
test('arguments: calm costs nothing, firm is right only when the guest is wrong, rude never is, and silence counts as calm', () => {
  for (const [i, c] of CASES.entries()) for (const v of [0, 1, 2, 3, -1]) {
    clock.t = START; const w = town(), a = w.enter('Ana'), f = a.buy(0, 0); let n = 0; w.dice(() => (n++ === 0 ? 0.1 : (i + 0.5) / CASES.length)); a.say({ do: 'round', id: f.id, v: 1 }); const t = a.task(); if (t.what !== 'case') throw new Error('no case'); expect(t.say).toBe(c.say); expect(JSON.stringify(t)).not.toContain('wrong'); const rep = f.rep, q = f.now.r;
    if (v < 0) { w.go(0.002); expect(a.task().what).toBe('case'); w.go(0.003); expect(a.task().what).toBe('wait'); } else a.say({ do: 'say', v }); if (v === 0 || v < 0) { expect(a.task().what).toBe('wait'); expect(w.work).toHaveLength(0); w.go(0.002); }
    expect(a.task().what).toBe('over'); expect(w.work).toHaveLength(1); const by = v <= 0 ? 0 : v === 1 ? (c.wrong ? 0 : 0.01) : v === 2 && c.wrong ? 0.01 : -0.03; expect(f.rep - rep).toBeCloseTo(by, 9); expect(f.now.r - q).toBe(v === 1 ? -PRODUCTS[0][0].cost : 0); expect(f.calm > clock.t).toBe(v === 2 && c.wrong);
  }
  expect(CASES.filter((c) => c.wrong).length).toBe(CASES.length / 2);
});

/* ---------- the file ---------- */
const folder = () => join(mkdtempSync(join(tmpdir(), 'firms-')), 'purses.json'), read = (f: string) => JSON.parse(readFileSync(f, 'utf8')) as Record<string, { coins: number }>;
const money = (all: Record<string, unknown>) => Object.entries(all).reduce((s, [k, v]) => s + (k.startsWith('town:') ? 0 : (v as Kept).coins), 0);
test('an old file loads as it was, a copy is made first, and money and places are written together', () => {
  clock.t = START; const file = folder(), old = { abc: { coins: 12_345, xp: 5000, drinks: [1, 2, 3, 0, 0, 0, 0, 0], seen: 20_800, laps: [61_000], unknown: { a: 1 } }, 'account:x': { coins: 7, xp: 0, drinks: [0, 0, 0, 0, 0, 0, 0, 0], seen: 20_800 } }; writeFileSync(file, JSON.stringify(old));
  const w = town(new Purses(file, () => clock.t), file); expect(read(`${file}.before-firms`)).toEqual(old); expect(read(file)).toEqual(old); const a = w.enter('Ana', 30_000), f = a.buy(0, 2); const now = read(file); expect(now.abc).toMatchObject(old.abc); expect(now[a.key].coins).toBe(18_000); expect((now['town:firms'] as unknown as { firms: Firm[] }).firms).toHaveLength(1);
  w.go(30, 1); a.say({ do: 'till', id: f.id }); w.purses.save(); const had = money(read(file)), p2 = new Purses(file, () => clock.t), w2 = town(p2, file); expect(p2.aside).toEqual({}); expect(money(Object.fromEntries(p2.entries()))).toBe(had); expect(sums(w2.firms.firms[0])).toEqual(sums(f)); expect(w2.firms.firms[0]).toEqual(JSON.parse(JSON.stringify(f))); expect(read(`${file}.before-firms`)).toEqual(old);
  w.go(5, 1); clock.t += 0; w2.firms.settle(); sums(w2.firms.firms[0]).forEach((v, i) => expect(v).toBeCloseTo(sums(f)[i], 6));
});
test('without a copy nobody trades, and the purses are saved as before', () => {
  clock.t = START; const file = folder(); writeFileSync(file, '{"abc":{"coins":5,"xp":1,"drinks":[],"seen":1}}'); mkdirSync(`${file}.before-firms.part`); const w = town(new Purses(file, () => clock.t), file), a = w.enter('Ana'); expect(w.firms.on).toBe(false); a.buy(0, 0); expect(a.u.coins).toBe(20_000); expect(a.notes()).toMatch(/затворени/); expect(w.purses.save()).toBe(true); expect(read(file)).toMatchObject({ abc: { coins: 5 } }); expect(read(file)['town:firms']).toBeUndefined();
  const bad = folder(); writeFileSync(bad, '{"half'); expect(town(new Purses(bad, () => clock.t), bad).firms.on).toBe(false); expect(existsSync(bad)).toBe(false);
});
test('a broken entry never loses a purse, and what cannot be read is kept', () => {
  clock.t = START; const good = { coins: 777, xp: 5000, drinks: [], seen: 1 }, firm = { id: 'f7', kind: 0, spot: 1, own: [['abc', 10]] };
  for (const bad of ['x', 5, null, [], { firms: 'no' }, { at: 'x', n: [1e9, -4], firms: [null, 7, { id: 'f1', kind: 5, spot: 2, own: [['abc', 3]] }, { id: 'f2', kind: 0, spot: 0, own: [] }, firm, { ...firm, id: 'f8' }, { ...firm, spot: 1e9 }], later: { a: 1 } }]) {
    const file = folder(); writeFileSync(file, JSON.stringify({ abc: good, broken: null, 'town:bills': { z: 1 }, 'town:firms': bad })); const w = town(new Purses(file, () => clock.t), file); expect(w.purses.broken).toBe(false); expect(w.purses.get('abc')!.coins).toBe(777); expect(w.firms.on).toBe(true); const a = w.enter('Ana', 30_000); a.buy(0, 5); w.purses.save(); const now = read(file) as Record<string, any>; expect(now.abc.coins).toBe(777); expect(now['town:bills']).toEqual({ z: 1 }); expect(now[a.key].coins).toBe(18_000);
    if (typeof bad === 'object' && bad && 'later' in bad) { expect(now['town:firms'].later).toEqual({ a: 1 }); expect(now['town:firms'].firms).toHaveLength(8); expect(w.firms.firms.map((f) => f.id)).toEqual(['f7', 'f8']); } else if (typeof bad !== 'object' || !bad || Array.isArray(bad)) expect(Object.keys(now).some((k) => k.startsWith('town:firms.broken-'))).toBe(true);
  }
  expect(cleanFirm({ ...firm, p: 'x', q: null, rep: 1e9, till: -5, now: 3, last: [[1], [1, 2, 3, 4]] })).toMatchObject({ p: 1, rep: REP.most, till: 0, last: [[1, 2, 3, 4]] });
});
test('a guest who makes an account keeps the cart, and a purse with a cart is never tidied away', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), f = a.buy(0, 0); w.purses.claim('Ana-secret-1234567890', 'acc1'); expect(f.own).toEqual([['account:acc1', 10]]); expect(w.purses.ofAccount('acc1')).toBe(a.u); a.say({ do: 'price', id: f.id, v: 1.2 }); expect(f.p).toBe(1.2); expect(w.firms.owns('account:acc1')).toBe(true); expect(w.firms.owns(a.key)).toBe(false);
  const p = new Purses(undefined, () => clock.t), v = town(p), b = v.enter('Bo', 20_000); b.buy(0, 0); b.u.xp = 0; clock.t += 90 * 86_400_000; for (let i = 0; i < 20_010; i++) p.open(`somebody-${i}-0123456789`); expect(p.get(b.key)).toBe(b.u);
});
test('no message holds a key of an owner', () => {
  clock.t = START; const w = town(), l = ['Ana', 'Bo', 'Ce'].map((n) => w.enter(n, 60_000, 30)); l.forEach((p, i) => { const f = p.buy(0, i); p.say({ do: 'see', id: f.id }); p.say({ do: 'round', id: f.id, v: 2 }); p.say({ do: 'sell', id: f.id, v: 1 }); }); w.go(50, 1); l[0].to(0, 1); l[0].say({ do: 'buy', id: w.firms.firms[1].id, v: 12_000 }); const all = JSON.stringify([...w.all.values()].map((o) => o.got)); expect(all.length).toBeGreaterThan(5000); for (const p of l) expect(all).not.toContain(p.key); expect(all).not.toContain('"own"');
  l[1].say({ do: 'see' }); const mine = l[1].last('firms').list; expect(mine.filter((f) => f.me)).toHaveLength(w.firms.firms.filter((f) => f.own[0][0] === l[1].key).length); expect(mine).toHaveLength(56);
});
test('the rich get a letter first, then a small part goes, out of cash and never below nothing', () => {
  clock.t = START; const w = town(), a = w.enter('Ana', 1_300_000), b = w.enter('Bo', 299_000), day = () => w.go(24, 12); day(); expect(a.notes()).toMatch(/300\.000/); expect(b.notes()).not.toMatch(/300\.000/); for (let i = 0; i < 12; i++) day(); expect(a.u.coins).toBe(1_300_000); for (let i = 0; i < 3; i++) day(); expect(a.u.coins).toBeLessThan(1_300_000 - 1900); expect(a.u.coins).toBeGreaterThan(1_300_000 - 4000); expect(b.u.coins).toBe(299_000);
  a.leave(); b.leave(); const had = a.u.coins; day(); const once = a.u.coins; day(); day(); expect(a.u.coins).toBe(once); expect(had - once).toBeLessThanOrEqual(1001); // nobody in town, nothing taken
});
test('there is always something to buy', () => {
  clock.t = START; const w = town(), n = TIERS[0].n; for (let i = 0; i < n; i++) w.enter(`P${i}`).buy(0, i); expect(w.firms.firms).toHaveLength(n); w.go(48, 12); const l = w.enter('Late'), free = l.last('firms').list.filter((f) => f.kind === 0 && f.name < 0); expect(free).toHaveLength(2); l.o.x = l.o.y = 0; l.say({ do: 'buy', id: free[0].id, v: 12_000 }); expect(w.firms.firms).toHaveLength(n + 1); // in the side street, from anywhere
});

/* ---------- on the map ---------- */
test('every place stands on free ground: no road, no door, no path, and one can stand in front of it', () => {
  const world = buildWorld(), cars = [...parkedCars(), ...SHOWN], paths: Pt[][] = [...PARK_PATHS, ...PAVED_PATHS, ...WALKS, ...PROMENADES, ...CENTRE_WALKS, ...CENTRE_PATHS, ...CENTRE_QUAYS], tile = (x: number, y: number) => world.tiles[idx(Math.floor(x), Math.floor(y))];
  const off = (x: number, y: number, p: Pt[]) => { let d = 1e9; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, e] = p[i], l = (c - a) ** 2 + (e - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / l)); d = Math.min(d, Math.hypot(a + (c - a) * t - x, b + (e - b) * t - y)); } return d; };
  const doors: Pt[] = [[(DOOR.x0 + DOOR.x1) / 2, SPAWN.y + 3], [SPAWN.x, SPAWN.y], [STATION.x, STATION.y], ...STOPS.map(([, [x, y]]): Pt => [x + OX, y + OY]), ...FISHING.map(({ at: [x, y] }): Pt => [x + OX, y + OY]), ...ASKERS.map((a): Pt => [a.x, a.y]), ...world.tables.map((t): Pt => [t.x + t.w / 2, t.y + t.h / 2])];
  SPOTS.forEach((l, k) => { expect(l).toHaveLength(TIERS[k].n); expect(l.reduce((s, o) => s + o.near, 0) / l.length).toBeCloseTo(1, 9); l.forEach((s, i) => {
    const name = `${k}-${i}`, x = s.x + OX, y = s.y + OY, f = frontOf(k, i)!; expect(s.near, name).toBeGreaterThanOrEqual(0.8); expect(s.near, name).toBeLessThanOrEqual(1.2); expect(stuck(world, f.x, f.y, cars), `${name} front`).toBe(false); expect(tile(f.x, f.y), name).not.toBe(T.Road); for (const [a, b] of doors) expect(Math.hypot(a - f.x, b - f.y), `${name} ${a - OX},${b - OY}`).toBeGreaterThan(2); for (const a of ASKERS) expect(Math.hypot(a.x - f.x, a.y - f.y), name).toBeGreaterThan(ASK_REACH + 1); for (const w of ways) for (let j = 0; j < w.n; j += 2) expect(Math.hypot(w.x[j] - f.x, w.y[j] - f.y), `${name} front on a street`).toBeGreaterThan(3.5);
    for (const [k2, l2] of SPOTS.entries()) l2.forEach((o, j) => { if (k !== k2 || i !== j) expect(Math.hypot(o.x - s.x, o.y - s.y), name).toBeGreaterThan(6); }); const b = BODY[k]; if (!b) return;
    // Bodies: nothing in them, and free ground all around, so that nobody's way is closed
    const at = (u: number, v: number): Pt => [x + u * Math.cos(s.a) + v * Math.sin(s.a), y - u * Math.sin(s.a) + v * Math.cos(s.a)]; for (let u = -b[0]; u <= b[0]; u += 0.2) for (let v = -b[1]; v <= b[1]; v += 0.2) { const t = tile(...at(u, v)); expect([T.Grass, T.Gravel, T.Paver, T.Concrete, T.Plaza], name).toContain(t); }
    for (let g = 0; g < 40; g++) { const a = (g / 40) * Math.PI * 2, r = 1 / Math.max(Math.abs(Math.cos(a)) / (b[0] + 0.45), Math.abs(Math.sin(a)) / (b[1] + 0.45)), [px, py] = at(Math.cos(a) * r, Math.sin(a) * r); expect(stuck(world, px, py, cars), `${name} around`).toBe(false); } expect(stuck(world, x, y), name).toBe(true);
    for (const { at: [a, b] } of OROS) expect(Math.hypot(a - s.x, b - s.y), `${name} where people dance`).toBeGreaterThan(JOINS + 1.5);
    for (const p of world.props) { const d = Math.hypot(p.x - x, p.y - 0.45 - y); if (p.kind === 'tree' || p.kind === 'pine') { const least = p.kind === 'pine' ? 4.5 : 3.4; expect(d, `${name} under a tree`).toBeGreaterThan(least); expect(Math.hypot(p.x - f.x, p.y - 0.45 - f.y), `${name} tree in front`).toBeGreaterThan(least - 1); } if (p.kind === 'bush') { expect(d, `${name} in a bush`).toBeGreaterThan(1.5); expect(Math.hypot(p.x - f.x, p.y - 0.45 - f.y), `${name} bush in front`).toBeGreaterThan(1); } }
    for (const p of paths) expect(off(s.x, s.y, p), `${name} on a path`).toBeGreaterThan(1.7); for (const w of ways) for (let j = 0; j < w.n; j += 2) expect(Math.hypot(w.x[j] - x, w.y[j] - y), `${name} on a street`).toBeGreaterThan(4);
  }); });
});
test('names are safe, invented and distinct', () => {
  expect(WORDS).toHaveLength(60); expect(new Set(WORDS).size).toBe(60); expect(new Set(INVENTED).size).toBe(14); for (const l of STYLES_OF) for (const s of l) for (let i = 0; i < 60; i++) expect(nameOf(s * 60 + i)).toMatch(/^[Ѐ-ӿ „“]+$/); expect(isName(0, 60 * 5)).toBe(false); expect(isName(0, -1)).toBe(false); expect(isName(0, 1.5)).toBe(false);
  for (const k of [0, 1, 2]) { const p = SPOTS[k].map((_, i) => rivalOf(k, i)).map((r) => (r.follows ? 0.94 : r.p)), mean = p.reduce((a, b) => a + b, 0) / p.length; expect(mean).toBeGreaterThan(0.95); expect(mean).toBeLessThan(1.02); expect(nearOf(k, 99)).toBeLessThan(1); } expect(RIVALS.filter((r) => r.follows)).toHaveLength(1);
  for (const f of FIXES) expect(new Set(f.opts).size).toBe(3); for (const l of PRODUCTS) expect(new Set(l.map((x) => x.wish)).size).toBe(l.length);
  const s: Stand = { p: 1, seen: 1, q: 0.92, rep: 0.964 }; for (let i = 0; i < 60; i++) night(s, { att: 1, rank: 1, ups: 0, quality: 0 }); expect(s.q).toBeGreaterThan(1.02);
});

/* ---------- in the real town ---------- */
test('in town: buy, look into the books, leave and come back, and nothing before the file is read', () => {
  class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
  clock.t = START; const room = new Room('a', () => {}, () => [], () => clock.t), secret = 'Ana'.padEnd(24, 'x'), enter = () => { const c = new Fake(); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: 'Ana'.padEnd(20, 'x'), purse: secret, name: 'Ana', look: [] })); return { c, say: (m: object) => { clock.t += 1000; room.message(c, JSON.stringify(m)); } }; };
  Object.assign(room.purses.open(secret), { coins: 50_000, xp: xpFor(20) }); const a = enter(); expect(a.c.last('firms')).toBeUndefined(); a.say({ t: 'firm', do: 'buy', id: '0-0', v: 12_000 }); expect(room.purses.open(secret).coins).toBe(50_000);
  room.firms.start(); const f = frontOf(0, 0)!; a.say({ t: 'move', x: f.x, y: f.y, d: 0, m: false }); a.say({ t: 'firm', do: 'buy', id: '0-0', v: 12_000 }); expect(a.c.last('purse')!.coins).toBe(38_000); expect(a.c.last('books')!.b).toMatchObject({ kind: 0, spot: 0, p: 1 }); expect(a.c.last('firms')!.list[0]).toMatchObject({ me: true, owner: 'Ana' });
  a.say({ t: 'firm', do: 'round', id: room.firms.firms[0].id, v: 0 }); const t = a.c.last('task')!.task!; expect(t.what).toBe('order'); a.say({ t: 'firm', do: 'say', v: [0, 0, 0] }); expect(a.c.last('graded')!.c).toBe(5); expect(a.c.last('career')!.on).toContain(5);
  for (let i = 0; i < 12; i++) { clock.t += 1_800_000; room.tick(); } const id = room.firms.firms[0].id; a.say({ t: 'firm', do: 'see', id }); const b = a.c.last('books')!.b; expect(b.now.guests).toBeGreaterThan(5); expect(b.rows.reduce((s, r) => s + r.sold * r.price, 0)).toBeCloseTo(b.now.takings, 4); expect(b.rows.reduce((s, r) => s + r.sold * r.cost, 0)).toBeCloseTo(b.now.goods, 4); expect(b.share).toBeGreaterThan(0.05); expect(b.street).toHaveLength(4);
});
