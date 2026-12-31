import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { cleanStore } from '../server/goods.js';
import type { Firm } from '../server/firms.js';
import { Purses } from '../server/purse.js';
import { Room } from '../server/room.js';
import { momentOf } from '../shared/clock.js';
import { hash, normalOf, PRODUCTS, SUPPLY, TIERS, valueOf } from '../shared/economy.js';
import { SHED_AT } from '../shared/field.js';
import { frontOf } from '../shared/firms.js';
import { BACK, backFor, BOX, boxProfit, buysAt, COOL, costOf, dealAt, FROM_STORE, KITCHEN, MARKET, moved, NEEDS, partOf, RECIPES, RENT, WARES, type GoodsAsk } from '../shared/goods.js';
import { LIVE, OPENS, xpFor } from '../shared/levels.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';

const HOUR = 3_600_000, START = momentOf(20_900, 12), clock = { t: START }, secret = (n: string) => `purse-${n}`.padEnd(24, 'x');
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
/** The real town. `plain`: as it was before there were goods. */
function town(o: { file?: string; fresh?: boolean; plain?: boolean } = {}) {
  if (o.fresh !== false) clock.t = START; const room = new Room('a', () => {}, () => [], () => clock.t, () => 0.5); room.purses = new Purses(o.file, () => clock.t); room.firms.start(o.file); room.firms.chance = false; if (!o.plain) room.goods.start(o.file); const { goods, firms } = room;
  const enter = (n: string, coins?: number, level = 60) => {
    const u = room.purses.open(secret(n)); if (coins !== undefined) Object.assign(u, { coins, xp: xpFor(level) }); let c = new Fake(); const hello = () => { c = new Fake(); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: n.padEnd(20, 'x'), purse: secret(n), name: n, look: [] })); }; hello();
    const raw = (m: object, ms = 1000) => { clock.t += ms; room.message(c, JSON.stringify(m)); }, say = (m: Partial<GoodsAsk>) => raw({ t: 'goods', ...m }), id = () => c.last('welcome')!.id, key = room.purses.keyOf(u)!, go = (x: number, y: number) => Object.assign(room.players().find((p) => p.id === id())!, { x, y });
    const own = (kind: number, spot: number): Firm => { const f = frontOf(kind, spot)!; go(f.x, f.y); if (kind < 3) raw({ t: 'firm', do: 'buy', id: `${kind}-${spot}`, v: TIERS[kind].price }); else raw({ t: 'side', do: 'buy', id: `${kind}-${spot}`, v: [3, (TIERS[kind].price * 3) / 10] }); return firms.firms.find((x) => x.kind === kind && x.spot === spot)!; };
    return { u, key, id, hello, raw, say, go, own, store: () => goods.stores[key], state: () => c.last('goods')!, conn: () => c, notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | '), leave: () => raw({ t: 'bye' }), buy: (w: number, n = 1e6, seen = 1e9) => say({ do: 'buy', v: [w, n, seen] }), have: (w: number) => goods.have(goods.stores[key], w) };
  };
  return { room, goods, firms, enter, wait: (h: number) => { for (let i = 0; i < h; i++) { clock.t += HOUR; room.tick(); } }, /** until just after the next morning */ morning: () => { const d = firms.today(); for (let i = 0; i < 25 && firms.today() === d; i++) { clock.t += HOUR; room.tick(); } } };
}
type Town = ReturnType<typeof town>;
/** Everything there is: purses, offers, tills, places at full value; goods only for what the town would give. */
const wealth = (w: Town) => [...w.room.purses.entries()].reduce((s, [k, u]) => s + u.coins + w.firms.side.held(k), 0) + w.firms.firms.reduce((s, f) => s + (valueOf(f.kind, f.ups) * f.own.reduce((a, [, n]) => a + n, 0)) / 10 + f.till + f.now.r - f.got - f.owe + Object.values(f.cut ?? {}).reduce((a, c) => a + c.t, 0), 0) + Object.values(w.goods.stores).reduce((s, o) => s + o.till + o.l.reduce((a, [q, n]) => a + n * WARES[q].price * BACK, 0), 0);

/* ---------- the arithmetic ---------- */
test('recipes never cost more than the thing itself, and never more than a place spends', () => {
  RECIPES.forEach((l, k) => l.forEach((r, i) => expect(r.reduce((s, [, d]) => s + d, 0), `${k}-${i}`).toBeLessThanOrEqual(PRODUCTS[k][i].cost))); expect(RECIPES).toHaveLength(PRODUCTS.length); for (const k of [0, 1, 2, 3]) { expect(RECIPES[k]).toHaveLength(PRODUCTS[k].length); expect(partOf(k)).toBeGreaterThan(0.85); expect(partOf(k)).toBeLessThanOrEqual(1 + 1e-9); expect(NEEDS[k].reduce((s, n, w) => s + n * WARES[w].price, 0)).toBeLessThanOrEqual(normalOf(k) * SUPPLY + 1e-6); }
  expect(BOX.reduce((s, [, d]) => s + d, 0)).toBe(KITCHEN.goods); expect(boxProfit(KITCHEN.most) * 45).toBeLessThan(KITCHEN.cost); // not a gold mine
});
test('the town never gives as much as the best buyer ever paid', () => {
  WARES.forEach((_, w) => { const low = Math.min(buysAt(MARKET.least, w, { direct: true, lorry: true }), dealAt(MARKET.least)); expect(BACK).toBeLessThan(low); for (const n of [0.05, 0.1, 0.33, 1, 7.77, 123.45]) expect(backFor(w, n)).toBeLessThanOrEqual(costOf(w, n, low)); });
  for (const p of [0.8, 1, 1.25]) { expect(dealAt(p)).toBeLessThan(buysAt(p, 3)); expect(dealAt(p)).toBeGreaterThan(BACK * 1.05); }
});
test('prices move a little, stay between their limits, come back, and a harvest makes rice cheaper', () => {
  let p = 1; const all: number[] = []; for (let d = 0; d < 4000; d++) { const q = moved(p, d, d % 6, (hash(d, 1) - 0.5) * 4e4); expect(Math.abs(q / p - 1)).toBeLessThanOrEqual(MARKET.day + 0.002); expect(q).toBeGreaterThanOrEqual(MARKET.least); expect(q).toBeLessThanOrEqual(MARKET.most); p = q; all.push(q); }
  const mean = all.reduce((a, b) => a + b, 0) / all.length; expect(mean).toBeGreaterThan(0.96); expect(mean).toBeLessThan(1.04); expect(Math.max(...all)).toBeGreaterThan(1.06); expect(Math.min(...all)).toBeLessThan(0.94); expect(moved(1, 5, 0, 0, 2)).toBeLessThan(moved(1, 5, 0, 0, 0)); expect(moved(1, 5, 1, 0, 2)).toBe(moved(1, 5, 1, 0, 0)); expect(moved(1, 5, 1, 1e9)).toBeGreaterThan(moved(1, 5, 1, -1e9));
});
test('levels promise only what is there', () => { expect(LIVE.has(11)).toBe(true); expect(OPENS.filter((o) => o.release === 11).map((o) => o.level)).toEqual([10, FROM_STORE.direct, FROM_STORE.house, FROM_STORE.kitchen, FROM_STORE.all, FROM_STORE.sell, FROM_STORE.lorry]); });

/* ---------- in town ---------- */
test('whoever does nothing has exactly what they had before there were goods', () => {
  const run = (plain: boolean) => { const w = town({ plain }), a = w.enter('Ana', 500_000), f = a.own(2, 1); w.wait(24 * 9); return [a.u.coins, f.till, f.now, f.last, f.q, f.rep, f.owe]; }; expect(run(false)).toEqual(run(true));
});
test('bought cheaper, the difference is mine; the books of the place stay the same to the denar', () => {
  const books = (stock: boolean) => { const w = town(), a = w.enter('Ana', 500_000, 40), f = a.own(2, 1), had = a.u.coins; w.goods.p = WARES.map(() => 0.9); if (stock) for (let i = 0; i < WARES.length; i++) a.buy(i); const paid = had - a.u.coins; w.wait(20); return { sums: JSON.stringify([f.now, f.was, f.last, f.till]), a, w, paid, came: a.u.coins - had + paid, f }; };
  const no = books(false), yes = books(true); expect(yes.sums).toBe(no.sums); expect(no.came).toBe(0); expect(yes.paid).toBeGreaterThan(8000); const used = yes.a.store().day[2] + yes.a.store().saved; expect(used).toBeGreaterThan(0); const s = yes.a.store(), left = s.l.reduce((x, [, n, , c]) => x + n * c, 0); expect(yes.came + s.till).toBeCloseTo((yes.paid - left) / 0.9, -1); expect(s.saved).toBeCloseTo(yes.came + s.till - (yes.paid - left), 4); expect(s.saved).toBeGreaterThan(200); expect(yes.a.state().shelves[0].pays).toBe(60);
});
test('a contract for goods is honoured: what has to be taken is not paid twice, and the shelf gets the contract price', () => {
  const w = town(), a = w.enter('Ana', 900_000, 60), f = a.own(2, 1); a.raw({ t: 'side', do: 'supply', id: f.id, v: 2 }); w.goods.p = WARES.map(() => 0.8); for (let i = 0; i < 6; i++) a.buy(i); const c = a.u.coins; w.wait(18); const got = a.u.coins - c + a.store().till, goods = f.now.g + (f.was?.g ?? 0); expect(got).toBeGreaterThan(0); expect(got).toBeLessThan(goods - 0.9 * 0.92 * normalOf(2) * SUPPLY * 0.6); expect(a.state().shelves[1].pays).toBeCloseTo(40 * 0.92, 6);
});
test('nonsense, old prices, full shelves and empty pockets buy nothing', () => {
  const w = town(), a = w.enter('Ana', 60_000, 30); a.buy(0); expect(a.notes()).toMatch(/свое место/); expect(a.u.coins).toBe(60_000); a.own(1, 0); const had = a.u.coins; for (const v of [undefined, 5, [], [0], [0, 1], [9, 1, 1e9], [-1, 1, 1e9], [1, NaN, 1e9], [1, -5, 1e9], [1, 1e308, NaN], ['1', 1, 1e9], [1, 5, 1], [0.5, 1, 1e9]]) a.say({ do: 'buy', v: v as never }); expect(a.u.coins).toBe(had); expect(a.store()).toBeUndefined(); expect(a.notes()).toMatch(/Цената сега е/);
  a.buy(1); const once = a.u.coins; expect(once).toBeLessThan(had); expect(a.have(1)).toBeCloseTo(NEEDS[1][1] * 2, 1); a.buy(1); expect(a.u.coins).toBe(once); expect(a.notes()).toMatch(/полни/); a.u.coins = 5; a.buy(2); expect(a.have(2)).toBe(0); expect(a.u.coins).toBe(5);
  for (const d of ['house', 'cool', 'lorry', 'kitchen', 'fill', 'ask'] as const) a.say({ do: d, v: 1 }); expect(a.u.coins).toBe(5); expect(a.store()).not.toMatchObject({ house: 1 }); expect(a.store().ask).toBeUndefined(); expect(a.notes()).toMatch(/ниво 52/); a.say({ do: 'nothing' as never }); w.room.message(a.conn(), JSON.stringify({ t: 'goods' }));
});
test('the shelf serves one place, from level 56 all of them; straight from the field only at the field', () => {
  const w = town(), a = w.enter('Ana', 900_000, 50), f = a.own(0, 0), g = a.own(2, 1); w.goods.p = WARES.map(() => 0.9); a.say({ do: 'see' }); expect(a.state().at!.id).toBe(g.id); a.say({ do: 'at', id: f.id }); expect(a.state().at!.id).toBe(f.id); a.say({ do: 'at', id: 'f99' }); expect(a.state().at!.id).toBe(f.id); const small = a.state().shelves[1].room; a.go(SHED_AT.x, SHED_AT.y); a.say({ do: 'see' }); expect(a.state().shelves[1].price).toBeCloseTo(36, 6);
  a.u.xp = xpFor(56); a.say({ do: 'see' }); expect(a.state().shelves[1].room).toBeGreaterThan(small * 2); expect(a.state().shelves[1].price).toBeCloseTo(36 * 0.92, 6); expect(a.state().shelves[2].price).toBeCloseTo(270, 6); const had = a.u.coins; a.say({ do: 'fill', v: 10 }); expect(a.u.coins).toBe(had); a.say({ do: 'fill', v: 1e6 }); expect(WARES.every((_, i) => a.have(i) > 0)).toBe(true); expect(a.u.coins).toBeLessThan(had); a.go(0, 0); w.wait(8); expect(f.now.g + g.now.g).toBeGreaterThan(0); expect(a.store().day[2]).toBeGreaterThan(0);
});
test('goods that go bad say so two days before, cooling helps, and nothing spoils once the places rest because one is away', () => {
  const w = town(), a = w.enter('Ana', 900_000, 60); a.own(2, 1); a.say({ do: 'house' }); expect(a.store().house).toBe(1); a.buy(2); a.buy(0); a.store().l.find((l) => l[0] === 2)![1] *= 5; w.morning(); expect(a.notes()).not.toMatch(/расипува/); w.morning(); w.morning(); expect(a.notes()).toMatch(/за два дена се расипува: месо/); expect(a.have(2)).toBeGreaterThan(0); w.morning(); w.morning(); expect(a.have(2)).toBe(0); expect(a.notes()).toMatch(/прасињата/); expect(a.have(0)).toBeGreaterThan(0);
  a.buy(2); a.say({ do: 'cool' }); expect(a.store().cool).toBe(1); for (let i = 0; i < 5; i++) { a.store().l.find((l) => l[0] === 2)![1] = 50; w.morning(); } expect(a.have(2)).toBeGreaterThan(0); a.leave(); for (let i = 0; i < 4; i++) w.morning(); const n = a.have(2); for (let i = 0; i < 9; i++) w.morning(); expect(a.have(2)).toBe(n); expect(n).toBeGreaterThan(0);
});
test('rent every morning; without money the warehouse goes, the goods stay, and 300 are left', () => {
  const w = town(), a = w.enter('Ana', 900_000, 60); a.own(2, 1); a.say({ do: 'house' }); const c = a.u.coins; w.morning(); expect(a.u.coins).toBe(c - RENT); a.buy(1); a.u.coins = 320; a.store().l = a.store().l.map((l) => [l[0], l[1], l[2], l[3]]); w.firms.firms[0].spot; a.store().at = undefined; a.store().till = 0; for (let i = 0; i < 40 && a.store().house; i++) { a.u.coins = 320; a.store().till = 0; w.wait(1); } expect(a.store().house).toBeUndefined(); expect(a.u.coins).toBeGreaterThanOrEqual(300);
});
test('between owners: money and goods change hands once, also when the seller sleeps, and nobody sees a key', () => {
  const w = town(), a = w.enter('Ana', 900_000, 60), b = w.enter('Bo', 300_000, 40); a.own(2, 1); b.own(2, 2); w.goods.p = WARES.map(() => 1); a.buy(1); const n = a.have(1); b.say({ do: 'see' }); expect(b.state().offers).toEqual([]); a.say({ do: 'ask', v: 1 }); b.say({ do: 'see' }); const [o] = b.state().offers; expect(o).toMatchObject({ who: 'Ana', ware: 1 }); expect(o.price).toBeCloseTo(36.8, 6); a.leave(); const sum = a.u.coins + b.u.coins;
  b.say({ do: 'deal', v: [o.n, 1, 2, 1] }); expect(b.have(1)).toBe(0); b.say({ do: 'deal', v: [o.n, 1, 2, 1000] }); expect(b.have(1)).toBeCloseTo(2, 6); expect(a.have(1)).toBeCloseTo(n - 2, 6); expect(a.u.coins + b.u.coins).toBe(sum); b.say({ do: 'deal', v: [o.n, 1, 1e6, 1e6] }); b.say({ do: 'deal', v: [o.n, 1, 1e6, 1e6] }); expect(a.u.coins + b.u.coins).toBe(sum); expect(a.have(1) + b.have(1)).toBeCloseTo(n, 6); for (const v of [[o.n, 0, 1, 1e6], [99, 1, 1, 1e6], ['x', 1, 1, 1], []]) b.say({ do: 'deal', v: v as never }); expect(a.u.coins + b.u.coins).toBe(sum);
  a.hello(); expect(a.notes()).toMatch(/купи .* од тебе/); const all = JSON.stringify([a.conn().got, b.conn().got]); for (const p of [a, b]) expect(all).not.toContain(p.key);
});
test('a kitchen that delivers: residents every day, shared by all kitchens, and a part of what real players order, but not from oneself', () => {
  const w = town(), a = w.enter('Ana', 900_000, 60), b = w.enter('Bo', 900_000, 60); a.say({ do: 'kitchen' }); expect(a.notes()).toMatch(/свое место/); a.own(2, 1); a.say({ do: 'kitchen' }); a.say({ do: 'kitchen' }); expect(a.store().kit).toBe(1); const c = a.u.coins; w.morning(); const [n, den] = a.store().box!; expect(n).toBeGreaterThan(12); expect(n).toBeLessThan(20); expect(den).toBeGreaterThan(400); expect(den).toBeLessThan(700); expect(a.u.coins - c).toBeGreaterThanOrEqual(den - 1);
  const eat = (p: typeof a) => { const had = [a.u.coins, b.u.coins]; p.go(286.5, 342); p.raw({ t: 'food', do: 'order', food: 2 }); for (let i = 0; i < 400 && p.u.meal; i++) { clock.t += 1000; w.room.drive(); } expect(p.u.meal).toBeUndefined(); clock.t += 61_000; w.room.tick(); return [a.u.coins - had[0], b.u.coins - had[1]]; }; const [x, y] = eat(b); expect(y).toBeLessThan(-150); expect(x).toBe(87); expect(eat(a)[0]).toBeLessThan(-150);
  b.own(2, 2); b.say({ do: 'kitchen' }); for (const o of ['Ce', 'De']) { const p = w.enter(o, 900_000, 60); p.own(2, o === 'Ce' ? 3 : 4); p.say({ do: 'kitchen' }); } w.morning(); expect(a.store().box![0]).toBeLessThan(n);
});

/* ---------- no circle brings money ---------- */
test('two to four players, thousands of random trades within one day: together they never have more', () => {
  for (const seed of [3, 11, 29]) {
    const w = town(); let q = seed; const r = () => (q = (q * 48_271) % 2_147_483_647) / 2_147_483_647, l = ['Ana', 'Bo', 'Ce', 'De'].slice(0, 2 + (seed % 3)).map((n) => w.enter(n, 2_000_000, 90)); l.forEach((p, i) => { p.own(2, i + 1); p.own(0, i); p.say({ do: 'house' }); p.say({ do: 'lorry' }); }); w.goods.p = WARES.map((_, i) => [0.8, 1.25, 0.9, 1.1, 0.8, 1][i]); let sum = wealth(w); const day = w.firms.today();
    for (let i = 0; i < 1500; i++) {
      const p = l[Math.floor(r() * l.length)], o = l[Math.floor(r() * l.length)], ware = Math.floor(r() * 6), k = Math.floor(r() * 10), n = r() * 20; if (r() < 0.3) p.go(SHED_AT.x, SHED_AT.y); else if (r() < 0.3) p.go(0, 0);
      clock.t = START + 60_000 + i * 2; const say = (m: object) => { (w.room as never as { locals: Map<string, { chatTokens: number }> }).locals.get(p.id())!.chatTokens = 5; p.raw({ t: 'goods', ...m }, 0); };
      if (k < 3) say({ do: 'buy', v: [ware, n, 1e9] }); else if (k < 4) say({ do: 'fill', v: 1e9 }); else if (k < 5) say({ do: 'back', v: ware }); else if (k < 6) say({ do: 'ask', v: ware }); else if (k < 9) say({ do: 'deal', v: [w.goods.stores[o.key]?.n, ware, n, 1e9] }); else say({ do: 'at', id: w.firms.led(p.key)[0]?.id });
      const now = wealth(w); expect(now).toBeLessThanOrEqual(sum + 1e-6); sum = now;
    } expect(w.firms.today()).toBe(day); expect(sum).toBeLessThan(2_000_000 * l.length - 1000);
  }
});
test('weeks of random trade, contracts and parts: all of it brings less than the places spent on goods', () => {
  const w = town(); let q = 77; const r = () => (q = (q * 48_271) % 2_147_483_647) / 2_147_483_647, l = ['Ana', 'Bo', 'Ce'].map((n) => w.enter(n, 3_000_000, 90)); l.forEach((p, i) => { p.own(2, i + 1); p.own(3, i + 1); p.say({ do: 'house' }); }); let paid = 0, back = 0, spent = 0; const pay = (w.goods as any).h.pay, was = new Map<string, number>();
  // What moves through the hands of this file, and what the places paid for goods in the same time
  (w.goods as any).h.pay = (id: string, den: number, xp: number, what: string) => { if (den < 0) paid -= den; else back += den; pay(id, den, xp, what); }; const gives = w.firms.gives.bind(w.firms); w.firms.gives = (k, den, t, what) => { if (what === 'Продадена стока') back += den; else if (/магацин/.test(what)) paid -= den; gives(k, den, t, what); };
  const goodsOf = () => { for (const f of w.firms.firms) { const n = f.now.g, had = was.get(f.id) ?? 0; spent += n >= had ? n - had : n; was.set(f.id, n); } };
  for (let i = 0; i < 24 * 25; i++) { goodsOf(); clock.t += HOUR; w.room.tick(); for (let j = 0; j < 2; j++) { const p = l[Math.floor(r() * 3)], o = l[Math.floor(r() * 3)], ware = Math.floor(r() * 6), k = Math.floor(r() * 9), f = w.firms.led(p.key)[0]; clock.t += 1500; if (k < 3) p.buy(ware); else if (k < 4) p.say({ do: 'fill', v: 1e9 }); else if (k < 5) p.say({ do: 'back', v: ware }); else if (k < 6) p.say({ do: 'ask', v: ware }); else if (k < 8) p.say({ do: 'deal', v: [w.goods.stores[o.key]?.n ?? 0, ware, r() * 30, 1e9] }); else if (f) p.raw({ t: 'side', do: 'supply', id: f.id, v: r() < 0.5 ? -1 : Math.floor(r() * 3) }); } }
  goodsOf(); const till = Object.values(w.goods.stores).reduce((s, o) => s + o.till, 0); expect(paid).toBeGreaterThan(100_000); expect(back + till - paid).toBeLessThan(spent * 0.2); for (const p of l) expect(p.u.coins).toBeGreaterThan(0); for (const s of Object.values(w.goods.stores)) for (const [, n, , c] of s.l) { expect(n).toBeGreaterThan(0); expect(c).toBeGreaterThan(0); }
});
test('each den counts once: in standing, in the wealth tax, in the list of what I have', () => {
  const w = town(), a = w.enter('Ana', 900_000, 60); a.own(2, 1); w.goods.p = WARES.map(() => 1); const before = w.firms.worth(a.key, a.u), score = w.room.standing.score(a.u).worth; for (let i = 0; i < 6; i++) a.buy(i); const goods = a.store().l.reduce((s, [q, n]) => s + n * WARES[q].price, 0); expect(w.goods.held(a.key)).toBe(Math.floor(goods * BACK)); expect(w.firms.worth(a.key, a.u) - before).toBeCloseTo(goods * (BACK - 1), -1); expect(w.room.standing.score(a.u).worth - score).toBeCloseTo(goods * (BACK - 1), -1);
  a.say({ do: 'house' }); a.say({ do: 'cool' }); expect(w.goods.held(a.key)).toBe(Math.floor(goods * BACK) + COOL.cost / 2);
});

/* ---------- the file ---------- */
const folder = () => join(mkdtempSync(join(tmpdir(), 'goods-')), 'purses.json'), read = (f: string) => JSON.parse(readFileSync(f, 'utf8')) as Record<string, any>;
const old = { abc: { coins: 12_345, xp: 5000, drinks: [1, 2, 3, 0, 0, 0, 0, 0], seen: 20_800, unknown: { a: 1 } }, 'town:homes': { v: 1, homes: [], later: 5 } };
test('an old file loads as it was, a copy is made first, and goods, places and money go into one write', () => {
  const file = folder(); writeFileSync(file, JSON.stringify(old)); const w = town({ file }); expect(read(`${file}.before-goods`)).toEqual(old); const a = w.enter('Ana', 900_000, 60); a.own(2, 1); a.buy(1); a.say({ do: 'house' }); w.room.goods.paddy.worked(); w.wait(30); w.room.purses.save(); const now = read(file); expect(now.abc).toMatchObject(old.abc); expect(now['town:homes']).toEqual(old['town:homes']); expect(now['town:firms'].firms).toHaveLength(1); expect(now['town:goods'].stores[a.key].house).toBe(1); expect(now[a.key].coins).toBe(a.u.coins);
  const v = town({ file, fresh: false }); expect(v.goods.save()).toEqual(JSON.parse(JSON.stringify(w.goods.save()))); expect(v.goods.paddy.save()).toEqual(w.goods.paddy.save()); expect(read(`${file}.before-goods`)).toEqual(old); v.firms.settle(); expect(v.goods.stores[a.key].saved).toBeCloseTo(a.store().saved, 6);
});
test('without a copy the town brings everything, and the purses are saved as before', () => { const file = folder(); writeFileSync(file, JSON.stringify(old)); mkdirSync(`${file}.before-goods.part`); const w = town({ file }), a = w.enter('Ana', 900_000, 60); a.own(2, 1); expect(w.goods.on).toBe(false); const c = a.u.coins; a.buy(1); expect(a.u.coins).toBe(c); expect(a.notes()).toMatch(/Градот ти носи/); w.wait(20); expect(w.room.purses.save()).toBe(true); expect(read(file).abc.coins).toBe(12_345); expect(read(file)['town:goods']).toBeUndefined(); });
test('a broken entry never loses a purse, and what cannot be read is kept', () => {
  const ok = { n: 4, w: 'A', l: [[1, 5, 20_890, 30], [77, 3, 1, 1], 'x', [1, -4, 1, 1]], till: 12, saved: 3, day: [1, 2, 3], v: 20_890, later: 1 };
  for (const bad of ['x', 5, null, [], { stores: 'no' }, { p: [9, 'a', -1], was: 3, flow: null, field: { s: 99, n: -4, at: 'x' }, stores: { abc: ok, def: 7, ghi: { n: 0 } }, later: { a: 1 } }]) {
    const file = folder(); writeFileSync(file, JSON.stringify({ ...old, 'town:goods': bad })); const w = town({ file }); expect(w.goods.on).toBe(true); const a = w.enter('Ana', 900_000, 60); a.own(2, 1); a.buy(1); w.wait(30); w.room.purses.save(); const now = read(file); expect(now.abc.coins).toBe(12_345); expect(now['town:goods'].p.every((x: number) => x >= 0.8 && x <= 1.25)).toBe(true);
    if (bad && typeof bad === 'object' && 'later' in bad) { const s = now['town:goods']; expect(s.later).toEqual({ a: 1 }); expect(s.stores.def).toBe(7); expect(s.stores.ghi).toEqual({ n: 0 }); expect(s.stores.abc).toMatchObject({ n: 4, later: 1, odd: [[77, 3, 1, 1], 'x', [1, -4, 1, 1]] }); expect(s.stores[a.key].n).toBe(5); } else if (!bad || typeof bad !== 'object' || Array.isArray(bad)) expect(Object.keys(now).some((k) => k.startsWith('town:goods.broken-'))).toBe(true);
  }
  expect(cleanStore({ ...ok, l: [[1, 1e9, 1, 1]], till: -5, saved: 'x' })).toMatchObject({ l: [], till: 0, saved: 0 });
});
test('a guest who makes an account keeps the shelves; whoever sells the last place can still give the goods back', () => {
  const w = town(), a = w.enter('Ana', 900_000, 60), f = a.own(2, 1); a.buy(1); const n = a.have(1); w.room.purses.claim(secret('Ana'), 'acc1'); expect(w.goods.stores['account:acc1'].l[0][1]).toBe(n); expect(w.goods.owns('account:acc1')).toBe(true); expect(w.goods.owns(a.key)).toBe(false); a.raw({ t: 'firm', do: 'sell', id: f.id }); expect(w.firms.firms).toEqual([]); const c = a.u.coins; a.say({ do: 'back', v: 1 }); a.say({ do: 'back', v: 1 }); expect(a.u.coins).toBe(c + backFor(1, n)); w.wait(30);
});
test('whoever deletes their account leaves no store and no name behind', () => {
  const w = town(), a = w.enter('Ana', 900_000, 60); a.own(2, 1); a.buy(1); w.room.purses.claim(secret('Ana'), 'acc1'); w.room.purses.eraseAccount('acc1'); expect(w.goods.owns('account:acc1')).toBe(false); expect(JSON.stringify(w.goods.save())).not.toMatch(/Ana|acc1/);
});
