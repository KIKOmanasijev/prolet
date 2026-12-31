import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { cleanFirm, Firms, timeOf, type Firm } from '../server/firms.js';
import { Purses, type Kept } from '../server/purse.js';
import { Room } from '../server/room.js';
import { momentOf } from '../shared/clock.js';
import { cashOf, forecast, likes, normalOf, PRODUCTS, RESALE, slotsOf, TIERS, valueOf, type Stand } from '../shared/economy.js';
import { frontOf, isName, nameOf, realOf, STYLES_OF, WORDS } from '../shared/firms.js';
import { LIVE, OPENS, xpFor } from '../shared/levels.js';
import { DUEL, FROM_LEVEL, GONE, GUILD, musicCost, partPrice, STAFF, SUPPLIERS, supplyBreak, topOf } from '../shared/partners.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { HELPER, helperWage, NOTICE, severance } from '../shared/helpers.js';
import { belongings, standing, worthOf } from '../shared/standing.js';

const START = momentOf(20_817, 6), HOUR = 3_600_000, clock = { t: START };
interface One { id: string; u: Kept; key: string; got: ServerMsg[]; here: boolean; x: number; y: number }
/** A town with an own clock. The town's own wage is left out: only what an owner adds moves here. */
function town(purses = new Purses(undefined, () => clock.t), file?: string) {
  const all = new Map<string, One>(), work: [string, number, number][] = []; let dice = () => 0.3, full = 1000;
  const firms = new Firms({
    now: () => clock.t, dice: () => dice(), purses: () => purses, here: () => [...all.values()].filter((o) => o.here).map((o) => ({ id: o.id, name: o.id, x: o.x, y: o.y, car: null }) as never), purse: (id) => all.get(id)?.u,
    pay: (id, den) => { const u = all.get(id)!.u; expect(Number.isInteger(den)).toBe(true); expect(u.coins + den).toBeGreaterThanOrEqual(0); u.coins += den; purses.touch(); }, tell: (id, m) => { all.get(id)!.got.push(JSON.parse(JSON.stringify(m))); },
    work: (id, _, g, _w, boss) => { const den = boss ? Math.min(Math.floor(boss.most), Math.round(full * boss.v)) : 0; if (boss) { boss.paid(den); all.get(id)!.u.coins += den; } work.push([id, g, den]); },
  }); firms.start(file); firms.chance = false;
  const enter = (id: string, coins = 1_000_000, level = 60) => {
    let o = all.get(id); if (!o) { const u = purses.open(`${id}-secret-1234567890`); u.coins = coins; u.xp = xpFor(level); o = { id, u, key: purses.keyOf(u)!, got: [], here: true, x: 0, y: 0 }; all.set(id, o); } o.here = true; firms.came(id); const me = o;
    const last = <K extends ServerMsg['t']>(t: K) => me.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }>, say = (m: object) => firms.message(id, m as never), side = (m: object) => firms.side.message(id, m as never), to = (k: number, s: number) => { const f = frontOf(k, s)!; me.x = f.x; me.y = f.y; };
    const at = (k: number, s: number) => firms.firms.find((f) => f.kind === k && f.spot === s) as Firm;
    return {
      o: me, u: me.u, key: me.key, id, last, say, side, to, leave: () => { me.here = false; firms.left(id); }, notes: () => me.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | '), quiet: () => { me.got.length = 0; }, offers: () => { side({ do: 'see' }); return last('side').offers; },
      buy: (k: number, s: number) => { to(k, s); say({ do: 'buy', id: `${k}-${s}`, v: TIERS[k].price }); return at(k, s); }, part: (k: number, s: number, n: number) => { to(k, s); const f = at(k, s); side({ do: 'buy', id: f?.id ?? `${k}-${s}`, v: [n, partPrice(valueOf(k, f?.ups ?? 0), n)] }); return at(k, s); },
      shift: (f: Firm, right = true, night?: 'night') => { to(f.kind, f.spot); if (night) say({ do: 'night', id: f.id }); else side({ do: 'shift', id: f.id }); for (let i = 0; i < 3; i++) { const a = (firms as unknown as { asks: Map<string, { right: number[] }> }).asks.get(id); if (!a) return; const n = a.right.at(-1)!; say({ do: 'say', v: right ? n : (n + 1) % 4 }); } },
    };
  };
  return { firms, purses, work, enter, all, dice: (f: () => number) => { dice = f; }, wage: (n: number) => { full = n; }, go: (hours: number, step = hours) => { for (let h = 0; h < hours - 1e-9; h += step) { clock.t += step * HOUR; firms.tick(); } } };
}
type Town = ReturnType<typeof town>;
const mine = (f: Firm, key: string) => f.own.find(([k]) => k === key)?.[1] ?? 0, whole = (f: Firm) => f.own.reduce((s, [, n]) => s + n, 0);
/** Everything everybody has together: purses, what is set aside, what waits in the places, and the parts at full value. */
const wealth = (w: Town) => [...w.purses.entries()].reduce((s, [k, u]) => s + u.coins + w.firms.held(k), 0) + w.firms.firms.reduce((s, f) => s + (valueOf(f.kind, f.ups) * whole(f)) / 10 + f.till + f.now.r - f.got - f.owe + Object.values(f.cut ?? {}).reduce((a, c) => a + c.t, 0), 0);

/* ---------- the arithmetic ---------- */
test('the evening of the plan: 89 guests, 57 when the rival opens, and following the lowest price is the worst answer', () => {
  const out = (me: { q?: number; p?: number; ad?: number }, rival: boolean) => { const a = likes({ q: me.q ?? 1, seen: me.p ?? 1, rep: 1.1 }, 1, me.ad ?? 1), b = rival ? likes({ q: 0.9, seen: 0.75, rep: 0.8 }, 1, 1.5) : 0, rest = 2 * likes({ q: 0.95, seen: 1, rep: 1 }, 0.7); return Math.round((260 * a) / (a + b + rest + 0.8)); };
  expect([out({}, false), out({}, true), out({ p: 0.75 }, true), out({ ad: 1.35 }, true), out({ q: 1.12, ad: 1.35 }, true), out({ q: 1.12, ad: 1.35, p: 1.05 }, true)]).toEqual([89, 57, 83, 71, 81, 76]);
});
test('a normal day of a café and a big house; looking ahead knows dues, contracts and helpers', () => {
  expect(cashOf(3, normalOf(3), 1).profit).toBeCloseTo(360_000 * (0.016 - 0.0018), 6); expect(cashOf(4, normalOf(4), 1).profit).toBeCloseTo(1_000_000 * (0.0125 - 0.0018), 6); expect(cashOf(5, normalOf(5), 1).profit).toBeCloseTo(2_400_000 * (0.011 - 0.0018), 6); expect(PRODUCTS).toHaveLength(6);
  const s: Stand = { p: 1, seen: 1, q: 1, rep: 1 }, st = { kind: 2, others: 12, places: 14, near: 1, more: 1 }, plan = { p: 1, att: 1, rank: 1, ups: 0, goods: 1, poster: false, man: false }, sum = (x: object) => forecast(s, st, { ...plan, ...x }, 7).reduce((a, d) => a + d.profit, 0);
  expect(sum({ like: 1.04 })).toBeGreaterThan(sum({})); expect(sum({ cost: 0.95 })).toBeGreaterThan(sum({})); expect(sum({ fee: 0.02 })).toBeLessThan(sum({})); for (const k of [0, 1, 2, 3, 4, 5]) { const day = (x: object) => forecast({ ...s }, { ...st, kind: k }, { ...plan, ...x }, 1)[0].profit; expect(day({ like: 1 + STAFF.like }) - day({})).toBeGreaterThan(topOf(k) * 0.9); } // a shift brings about as much as it can ever cost
});
test('levels promise only what is there', () => {
  expect(LIVE.has(8)).toBe(true); expect(OPENS.filter((o) => o.release === 8).map((o) => o.level)).toEqual([16, 31, 34, 35, 38, 43, 44, 45, 47, 49, 55, 58, 60, 65, 75, 90, 100]); expect([45, 60, 75, 90, 100].map((l) => slotsOf(l))).toEqual([3, 4, 5, 6, 7]); expect([16, 31, 34, 35, 38, 43, 44, 47, 49, 55, 58]).toEqual([FROM_LEVEL.supply, FROM_LEVEL.hire, FROM_LEVEL.work, FROM_LEVEL.partner, FROM_LEVEL.poach, FROM_LEVEL.guild, FROM_LEVEL.card, FROM_LEVEL.music, FROM_LEVEL.take, FROM_LEVEL.second, FROM_LEVEL.chain]);
  expect(realOf(3, 0)).toBeDefined(); expect(nameOf(realOf(3, 0)!)).toBe('Пролет'); expect(realOf(2, 0)).toBeUndefined(); expect(isName(3, realOf(3, 0))).toBe(false); for (const l of STYLES_OF) for (const s of l) for (let i = 0; i < WORDS.length; i++) expect(nameOf(s * WORDS.length + i)).toMatch(/^[Ѐ-ӿ „“]+$/);
});

/* ---------- parts ---------- */
test('a café: three parts open it, six are the most, the last two are for whoever has none, and never more than ten', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), b = w.enter('Bo'), c = w.enter('Ce'), low = w.enter('De', 500_000, 44); expect(a.part(3, 2, 2)).toBeUndefined(); expect(low.part(3, 2, 3)).toBeUndefined(); const f = a.part(3, 2, 3); expect(f.own).toEqual([[a.key, 3]]); expect(a.u.coins).toBe(1_000_000 - 108_000); expect(f.cut).toBeDefined();
  a.part(3, 2, 3); expect(mine(f, a.key)).toBe(6); a.part(3, 2, 1); expect(mine(f, a.key)).toBe(6); expect(a.notes()).toMatch(/најмногу 6/); b.part(3, 1, 3); b.part(3, 2, 2); expect(mine(f, b.key)).toBe(2); b.part(3, 2, 1); expect(mine(f, b.key)).toBe(2); expect(b.notes()).toMatch(/Последните 2/); c.part(3, 2, 3); expect(mine(f, c.key)).toBe(0); c.part(3, 2, 2); expect(mine(f, c.key)).toBe(2); expect(whole(f)).toBe(10);
  const coins = c.u.coins; c.part(3, 2, 1); expect(c.u.coins).toBe(coins); expect(f.own[0][0]).toBe(a.key); b.say({ do: 'see' }); expect(b.last('firms').list.find((x) => x.id === f.id)).toMatchObject({ part: 2, who: [['Ana', 6], ['Bo', 2], ['Ce', 2]] }); expect(b.last('firms').list.find((x) => x.id === f.id)!.lead).toBeUndefined();
});
test('the profit is split without a denar lost or made; nobody takes the part of somebody else', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), b = w.enter('Bo'), c = w.enter('Ce'), f = a.part(3, 2, 5); expect(f).toBeUndefined(); const g = a.part(3, 2, 3); a.part(3, 2, 2); b.part(3, 2, 3); c.part(3, 2, 2); expect(whole(g)).toBe(10); w.go(23, 1); const r = g.was!.r, box = (k: string) => g.cut![k].t; expect(r).toBeGreaterThan(1000); expect(box(a.key) + box(b.key) + box(c.key)).toBeCloseTo(r, 6); expect(box(b.key)).toBeCloseTo(r * 0.3, 6);
  const had = [a, b, c].map((p) => p.u.coins), waits = box(b.key); a.say({ do: 'till', id: g.id }); a.say({ do: 'till', id: g.id }); expect(a.u.coins - had[0]).toBe(Math.floor(r * 0.5)); expect(box(b.key)).toBe(waits); expect(b.u.coins).toBe(had[1]); b.say({ do: 'till', id: g.id }); expect(b.u.coins - had[1]).toBe(Math.floor(r * 0.3));
  // Only whoever runs it decides, and every partner can leave
  for (const m of [{ do: 'price', v: 1.6 }, { do: 'sell' }, { do: 'sell', v: 1 }, { do: 'manager', v: 1 }, { do: 'up' }, { do: 'goods', v: 0 }]) b.say({ id: g.id, ...m }); for (const m of [{ do: 'want', v: 30 }, { do: 'card', v: 1 }, { do: 'music' }, { do: 'supply', v: 2 }]) b.side({ id: g.id, ...m }); expect(g).toMatchObject({ p: 1, man: 0, ups: 0, goods: 1 }); expect([g.want, g.card, g.mus, g.sup, g.sale]).toEqual([undefined, undefined, undefined, undefined, undefined]); a.say({ do: 'sell', id: g.id }); expect(whole(g)).toBe(10);
  const before = b.u.coins; b.side({ do: 'out', id: g.id, v: 3 }); expect(b.u.coins - before).toBe(108_000 * RESALE + Math.floor(waits % 1)); expect(whole(g)).toBe(7); expect(mine(g, a.key)).toBe(5); b.side({ do: 'out', id: g.id, v: 1 }); expect(whole(g)).toBe(7);
});
test('away: the next one runs it after a week and gives it back; after three weeks the parts can be bought at full value', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), b = w.enter('Bo'), c = w.enter('Ce'), f = a.part(3, 3, 3); a.part(3, 3, 3); b.part(3, 3, 2); c.part(3, 3, 2); a.leave(); w.go(24 * 2, 6); const box = f.cut![a.key].t; w.go(24 * 3, 6); expect(f.cut![a.key].t).toBe(box); expect(f.own[0][0]).toBe(a.key); w.go(24 * 3, 6); expect(f.own[0][0]).not.toBe(a.key); expect(f.who).toBe('Bo'); expect(mine(f, a.key)).toBe(6); expect(f.last.at(-1)![2]).toBeGreaterThan(0); w.enter('Ana'); expect(f.own[0][0]).toBe(a.key); expect(a.notes()).toMatch(/сега го води Bo/); expect(f.owe).toBe(0);
  a.leave(); w.go(24 * (GONE.shares - 1), 6); const coins = a.u.coins, had = b.u.coins; b.part(3, 3, 2); expect(mine(f, b.key)).toBe(2); w.go(48, 6); expect(b.last('firms').list.find((x) => x.id === f.id)!.free).toBe(6); b.part(3, 3, 2); expect(mine(f, b.key)).toBe(4); expect(a.u.coins).toBeGreaterThan(coins + 72_000 - 6000); expect(b.u.coins).toBeLessThanOrEqual(had - 72_000 + 60_000); expect(whole(f)).toBe(10);
});
test('a partner in a small place: only with a yes, only for a fair price, and the owner keeps six; what came in before stays with the old owner', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), b = w.enter('Bo', 100_000), f = a.buy(2, 1); w.go(6, 1); const till = f.now.r; for (const v of [[5, 70_000], [4, 10_000], [4, 1e6], [0, 5], [2.5, 35_000], 'x', [NaN, 1]]) a.side({ do: 'offer', id: f.id, to: 'Bo', v }); a.side({ do: 'offer', id: f.id, to: 'nobody', v: [3, 42_000] }); expect(b.offers()).toEqual([]); a.side({ do: 'offer', id: f.id, to: 'Bo', v: [3, 42_000] }); a.side({ do: 'offer', id: f.id, to: 'Bo', v: [3, 42_000] });
  const [o] = b.offers(); expect(o).toMatchObject({ what: 'share', mine: false, n: 3, den: 42_000, worth: 42_000, owe: 0 }); expect(f.own).toEqual([[a.key, 10]]); a.side({ do: 'yes', id: o.id }); expect(f.cut).toBeUndefined(); const sum = wealth(w); b.side({ do: 'yes', id: o.id }); b.side({ do: 'yes', id: o.id }); expect(f.own).toEqual([[a.key, 7], [b.key, 3]]); expect(b.u.coins).toBe(58_000); expect(wealth(w)).toBeCloseTo(sum, 6); expect(f.cut![a.key].t).toBeCloseTo(till, 6); expect(f.cut![b.key].t).toBe(0);
  // A loss is the place's: it never reaches into a purse
  a.say({ do: 'price', id: f.id, v: 0.7 }); f.q = 0.4; f.rep = 0.4; w.go(24 * 3, 6); expect(f.owe).toBeGreaterThan(0); expect(b.u.coins).toBe(58_000); a.leave(); for (let i = 0; i < 40 && w.firms.firms.length; i++) w.go(24, 6); expect(w.firms.firms).toHaveLength(0); expect(b.u.coins).toBeGreaterThan(58_000 + 20_000); expect(a.u.coins).toBeGreaterThan(900_000);
});
test('a takeover needs a yes; the money waits aside, comes back, and pays bills first', () => {
  clock.t = START; const w = town(), a = w.enter('Ana', 200_000, 32), b = w.enter('Bo', 400_000, 60), f = a.buy(2, 1); a.leave(); b.side({ do: 'take', id: f.id, v: 90_000 }); expect(b.u.coins).toBe(400_000); b.side({ do: 'take', id: f.id, v: 150_000 }); expect(b.u.coins).toBe(250_000); expect(w.firms.held(b.key)).toBe(150_000); expect(f.own[0][0]).toBe(a.key); w.go(24 * 8, 12); expect(b.u.coins).toBe(400_000); expect(f.own[0][0]).toBe(a.key); expect(w.firms.held(b.key)).toBe(0);
  b.side({ do: 'take', id: f.id, v: 150_000 }); w.enter('Ana'); const coins = a.u.coins; f.owe = 5000; const [o] = a.offers(); expect(o).toMatchObject({ what: 'take', den: 150_000, owe: 5000 }); a.side({ do: 'no', id: o.id }); expect(b.u.coins).toBe(400_000); b.side({ do: 'take', id: f.id, v: 150_000 }); a.side({ do: 'yes', id: a.offers()[0].id }); expect(f.own).toEqual([[b.key, 10]]); expect(f.cut).toBeUndefined(); expect(f.owe).toBe(0); expect(a.u.coins - coins).toBeGreaterThanOrEqual(145_000 - 1); expect(a.u.coins - coins).toBeLessThan(147_000); expect(b.u.coins).toBe(250_000);
});

/* ---------- people who work there ---------- */
test('a player works for a player: the owner pays only what was agreed, up to a limit, out of the place, and guests notice', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), b = w.enter('Bo', 1000, 12), low = w.enter('Ce', 1000, 11), f = a.buy(2, 1); a.side({ do: 'want', id: f.id, v: 25 }); expect(f.want).toBeUndefined(); b.side({ do: 'apply', id: f.id }); expect(f.staff).toBeUndefined(); a.side({ do: 'want', id: f.id, v: 20 }); low.side({ do: 'apply', id: f.id }); b.side({ do: 'apply', id: f.id }); b.side({ do: 'apply', id: f.id }); expect(f.staff).toHaveLength(1); expect(b.last('side').jobs[0]).toMatchObject({ v: 20, today: 0, who: 'Ana', open: true });
  w.go(3, 1); const r = f.now.r, coins = b.u.coins; w.wage(400); for (let i = 0; i < 5; i++) b.shift(f); expect(w.work).toEqual([['Bo', 0, 80], ['Bo', 0, 80], ['Bo', 0, 80]]); expect(b.u.coins).toBe(coins + 240); expect(f.now.r).toBeCloseTo(r - 240, 6); w.wage(1e6); w.go(24, 1); b.shift(f); expect(w.work.at(-1)![2]).toBe(topOf(2)); b.shift(f, false); expect(f.turn).toMatchObject({ g: 1, l: [[b.key, 2]] });
  const run = (help: boolean) => { clock.t = START; const v = town(), x = v.enter('Ana'), y = v.enter('Bo', 0, 12), g = x.buy(2, 1); x.side({ do: 'want', id: g.id, v: 0 }); y.side({ do: 'apply', id: g.id }); for (let d = 0; d < 5; d++) { if (help) for (let i = 0; i < 3; i++) y.shift(g); v.go(24, 1); } return g; }; const [yes, no] = [run(true), run(false)]; expect(yes.made).toBeGreaterThan(no.made * 1.1); expect(yes.q).toBeGreaterThan(no.q);
  b.side({ do: 'quit', id: f.id }); expect(f.staff).toBeUndefined(); expect(a.notes()).toMatch(/веќе не работи/); const n = w.work.length; b.shift(f); expect(w.work).toHaveLength(n);
});
test('hiring away: more than now, once a week, a day for the owner to match, and the one who works decides', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), b = w.enter('Bo', 1000, 20), c = w.enter('Ce'), f = a.buy(2, 1), g = c.buy(2, 2); a.side({ do: 'hire', id: f.id, to: 'Bo', v: 10 }); b.side({ do: 'yes', id: b.offers()[0].id }); expect(f.staff![0]).toMatchObject({ w: 'Bo', v: 10 }); c.side({ do: 'hire', id: g.id, to: 'Bo', v: 10 }); expect(b.offers()).toEqual([]); c.side({ do: 'hire', id: g.id, to: 'Bo', v: 20 }); const o = b.offers()[0]; expect(o).toMatchObject({ v: 20, was: 10 }); expect(o.wait).toBeGreaterThan(23 * HOUR); b.side({ do: 'yes', id: o.id }); expect(g.staff).toBeUndefined();
  expect(a.offers()).toMatchObject([{ match: true, name: 'Bo', v: 20 }]); a.side({ do: 'no', id: o.id }); expect(b.offers()).toHaveLength(1); a.side({ do: 'match', id: o.id }); expect(f.staff![0].v).toBe(20); b.side({ do: 'no', id: o.id }); expect(f.staff).toHaveLength(1); c.side({ do: 'hire', id: g.id, to: 'Bo', v: 30 }); expect(b.offers()).toEqual([]); w.go(24 * 7, 12); c.side({ do: 'hire', id: g.id, to: 'Bo', v: 30 }); w.go(25, 5); b.side({ do: 'yes', id: b.offers()[0].id }); expect(f.staff).toBeUndefined(); expect(g.staff![0]).toMatchObject({ w: 'Bo', v: 30 });
});
test('a contract for shifts: money of both aside, paid piece by piece; who breaks it pays a fifth of the rest', () => {
  const sign = () => { clock.t = START; const w = town(), a = w.enter('Ana'), b = w.enter('Bo', 10_000, 20), f = a.buy(2, 1); a.u.coins = 100_000; for (const v of [[7, 100, 2], [6, 10, 7], [6, 5000, 7], [99, 100, 14], [6, 100, 99], 'x']) a.side({ do: 'work', id: f.id, to: 'Bo', v }); expect(b.offers()).toEqual([]); a.side({ do: 'work', id: f.id, to: 'Bo', v: [6, 200, 7] }); expect(a.u.coins).toBe(98_800); const sum = wealth(w); b.side({ do: 'yes', id: b.offers()[0].id }); expect(b.u.coins).toBe(10_000 - 240); expect(wealth(w)).toBeCloseTo(sum, 6); return { w, a, b, f }; };
  { const { w, a, b, f } = sign(); for (let i = 0; i < 4; i++) b.shift(f); expect(b.u.coins).toBe(9760 + 600); w.go(24, 6); for (let i = 0; i < 3; i++) b.shift(f); expect(b.u.coins).toBe(10_000 + 1200); expect(w.firms.side.pacts).toEqual([]); expect(w.firms.held(a.key) + w.firms.held(b.key)).toBe(0); }
  { const { w, a, b, f } = sign(); b.shift(f); w.go(24 * 8, 12); const taken = a.u.coins; expect(w.firms.side.pacts).toEqual([]); expect(b.u.coins).toBe(9760 + 200 + 40); expect(taken).toBe(98_800 + 1000 + 200); }
  { const { a, b, w } = sign(); a.side({ do: 'break', id: w.firms.side.pacts[0].id }); expect(b.u.coins).toBe(10_000 + 240); expect(a.u.coins).toBe(100_000 - 240); }
  { const { a, b, f } = sign(); a.say({ do: 'sell', id: f.id }); expect(b.u.coins).toBe(10_240); expect(a.u.coins).toBeGreaterThan(98_800 + 960 + 90_000); }
});

/* ---------- goods, card, music, owners together ---------- */
test('cheaper goods for a promise, a fee for breaking it; music, card and dues do what the page says', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), b = w.enter('Bo'), f = a.buy(2, 1), g = b.buy(2, 2); g.q = f.q; w.go(23, 1); const plain = f.was!; a.side({ do: 'supply', id: f.id, v: 1 }); a.side({ do: 'supply', id: f.id, v: 2 }); expect(f.sup![0]).toBe(1); w.go(24, 1); expect(f.was!.g / f.was!.s).toBeCloseTo((plain.g / plain.s) * (1 - SUPPLIERS[1].off), 3);
  const coins = a.u.coins; a.side({ do: 'supply', id: f.id, v: -1 }); expect(coins - a.u.coins).toBe(supplyBreak(2, 1, 13)); expect(f.sup).toBeUndefined(); a.side({ do: 'supply', id: f.id, v: 0 }); w.go(24 * 8, 12); expect(w.firms.side.gains(f, w.firms.today()).cost).toBe(1);
  const e = f.now.r; clock.t += HOUR; w.firms.tick(); a.side({ do: 'music', id: f.id }); a.side({ do: 'music', id: f.id }); expect(f.now.a).toBeGreaterThanOrEqual(musicCost(2)); expect(f.now.r).toBeLessThan(e + 3000); a.side({ do: 'card', id: f.id, v: 1 }); expect(w.firms.side.gains(f, w.firms.today(), 19).like).toBeCloseTo(1.35 * 1.06); expect(w.firms.side.gains(f, w.firms.today(), 12).like).toBeCloseTo(1.06);
  a.side({ do: 'guild', v: 3 }); expect(w.firms.side.gains(f, w.firms.today()).cost).toBe(1); a.side({ do: 'invite', to: 'Bo' }); b.side({ do: 'yes', id: b.offers()[0].id }); expect(w.firms.side.gains(g, w.firms.today()).cost).toBe(GUILD.goods); expect(a.last('side').guild).toEqual({ name: WORDS[3], who: ['Ana', 'Bo'] }); b.side({ do: 'leave' }); expect(w.firms.side.gains(f, w.firms.today()).cost).toBe(1); expect(w.firms.side.gains(g, 0)).toMatchObject({ cost: 1, like: 1, fee: 0 });
});
test('Пролет stays everybody\'s: its price, its name and its good word; a part of a real drink goes to the owners', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), b = w.enter('Bo'), f = a.part(3, 0, 3); a.say({ do: 'price', id: f.id, v: 1.6 }); expect(f.p).toBe(1.05); a.say({ do: 'price', id: f.id, v: 0.7 }); expect(f.p).toBe(0.9); a.say({ do: 'name', id: f.id, v: [4 * 60, 1] }); expect(nameOf(f.name)).toBe('Пролет'); const r = f.now.r; w.firms.sold(100); expect(f.now.r - r).toBeCloseTo(58); w.firms.sold(-100); expect(f.now.r).toBeCloseTo(r);
  f.owe = 90_000; f.late = 2; f.rep = 0.5; f.q = 0.4; w.go(24, 6); expect(f.owe).toBe(0); expect(f.care).toBeUndefined(); b.say({ do: 'see' }); const seen = b.last('firms').list.find((x) => x.id === f.id)!; expect(seen.open).toBe(true); expect(seen.stars).toBeGreaterThan(3); expect(w.firms.side.best).toEqual({});
});

/* ---------- rivals ---------- */
test('rivals react where one can see it, and can be beaten', () => {
  clock.t = START; const w = town(); w.firms.chance = true; const a = w.enter('Ana'), f = a.buy(2, 1); let moved = 0; for (let d = 0; d < 40 && !f.wins; d++) { f.q = 1.2; f.rep = 1.2; w.go(24, 1); a.say({ do: 'see', id: f.id }); const v = a.last('books').b.side.rival; if (v?.move !== undefined) { moved++; expect(v.days).toBeGreaterThan(0); expect(v.lost).toBeGreaterThanOrEqual(0); } }
  expect(moved).toBeGreaterThan(0); expect(f.wins).toBe(1); expect(a.notes()).toMatch(/Победа!/); const [k, until] = Object.entries(w.firms.side.tired)[0]; expect(w.firms.side.rival(2, Number(k.split('-')[1]), until).like).toBe(DUEL.tired); expect(w.firms.side.rival(2, Number(k.split('-')[1]), until + 1).like).toBe(1); for (let d = 0; d < 8 && !w.firms.side.best[2]; d++) w.go(24, 1); expect(w.firms.side.best[2]).toBe(f.id);
  // Counted once or hour by hour, it is the same
  const run = (step: number) => { clock.t = START; const v = town(); v.firms.chance = true; const x = v.enter('Ana'), g = x.buy(2, 1); g.q = 1.2; x.leave(); v.go(72, step); return JSON.stringify([g.duel, v.firms.side.moves, Math.round(g.made)]); }; expect(run(1)).toBe(run(72));
});

/* ---------- a week away ---------- */
test('a week away: the place is alive, nothing is owed, nobody lost their part or their work', () => {
  clock.t = START; const w = town(); w.firms.chance = true; const a = w.enter('Ana'), b = w.enter('Bo'), c = w.enter('Ce', 5000, 15), f = a.buy(2, 1), g = a.part(3, 4, 3); b.part(3, 4, 3); a.side({ do: 'want', id: f.id, v: 10 }); c.side({ do: 'apply', id: f.id }); const coins = a.u.coins; a.leave(); w.go(24 * 7, 6); w.enter('Ana'); expect(a.u.coins).toBeGreaterThan(coins); expect(f).toMatchObject({ owe: 0 }); expect(f.care).toBeUndefined(); expect(f.own).toEqual([[a.key, 10]]); expect(f.staff).toHaveLength(1); expect(mine(g, a.key)).toBe(3); expect(f.rep).toBeGreaterThan(0.8); expect(w.firms.shut(f, w.firms.today())).toBe(false);
});

/* ---------- standing ---------- */
test('every denar counts once: parts, what waits and what is set aside; a tenth is not a whole place', () => {
  const u = { coins: 1000, xp: 0, held: 500 }, part = (share: number) => ({ kind: 3, rep: 1, ups: 0, share, till: 0, owe: 0 }); expect(worthOf(u, [part(0.6)]) + worthOf({ coins: 0, xp: 0 }, [part(0.4)])).toBe(1500 + 324_000); expect(belongings(u, []).at(-1)).toBe(500);
  expect(standing(u, [part(0.1)], 0, 0).parts[2]).toBeLessThan(standing(u, [part(0.3)], 0, 0).parts[2]); expect(standing(u, [part(0.3)], 0, 0).parts[2]).toBe(standing(u, [part(1)], 0, 0).parts[2]);
  class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }>; } }
  clock.t = START; const room = new Room('a', () => {}, () => [], () => clock.t); room.firms.start(); room.firms.chance = false; const enter = (name: string) => { const c = new Fake(), purse = name.padEnd(24, 'x'); Object.assign(room.purses.open(purse), { coins: 500_000, xp: xpFor(50) }); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse, name, look: [] })); return { c, id: c.last('welcome').id, u: room.purses.open(purse), say: (m: object) => { clock.t += 1100; room.message(c, JSON.stringify(m)); } }; };
  const a = enter('Ana'), b = enter('Bo'), at = frontOf(3, 4)!; for (const p of [a, b]) { p.say({ t: 'move', x: at.x, y: at.y, d: 0, m: false }); p.say({ t: 'side', do: 'buy', id: p === a ? '3-4' : room.firms.firms[0].id, v: [3, 108_000] }); } const f = room.firms.firms[0]; expect(f.own.map(([, n]) => n)).toEqual([3, 3]); a.say({ t: 'side', do: 'work', id: f.id, to: b.id, v: [3, 100, 3] }); expect(a.u.coins).toBe(500_000 - 108_300);
  a.say({ t: 'standing', do: 'see' }); const s = a.c.last('standing'), key = room.purses.keyOf(a.u)!; expect(s.have.at(-1)).toBe(300); expect(s.have[1]).toBe(Math.round(108_000 * (0.6 + 0.3 * f.rep))); expect(room.firms.worth(key, a.u)).toBeCloseTo(s.worth, -1);
  // In the real town the owner's part of the wage is inside the same limit, and leaves the place
  b.say({ t: 'side', do: 'yes', id: room.firms.side.deals[0].id }); for (let i = 0; i < 4; i++) { clock.t += 60_000; room.tick(); } a.say({ t: 'side', do: 'want', id: f.id, v: 30 }); b.say({ t: 'side', do: 'apply', id: f.id }); const r = f.now.r, coins = b.u.coins; b.say({ t: 'side', do: 'shift', id: f.id }); for (let i = 0; i < 3; i++) { const q = (room.firms as unknown as { asks: Map<string, { right: number[] }> }).asks.get(b.id)!; b.say({ t: 'firm', do: 'say', v: q.right.at(-1) }); }
  const pay = b.c.last('graded'); expect(pay).toMatchObject({ c: 5, g: 0 }); expect(b.u.coins - coins).toBe(pay.den + 100); const boss = r - f.now.r; expect(boss).toBe(Math.round(200 * 1.3 * 1.4) - 200 * 1.4); expect(b.c.last('side').jobs[0]).toMatchObject({ today: 1, v: 30 });
});

/* ---------- random people: no circle makes money, and ten parts stay ten ---------- */
const NAMES = ['Ana', 'Bo', 'Ce', 'De', 'Ed'];
test.each([1, 2, 3, 4, 5, 6])('whatever five people do to each other, no denar is made: town %i', (seed) => {
  clock.t = START; let s = seed * 7919; const rnd = () => (s = (s * 48_271) % 2_147_483_647) / 2_147_483_647, pick = <T>(l: readonly T[]) => l[Math.floor(rnd() * l.length)], w = town(); w.dice(rnd); w.firms.chance = seed % 2 === 0; const l = NAMES.map((n) => w.enter(n, 3_000_000, 100)), inn = new Set(NAMES); let made = 0, done = 0, helped = 0;
  const raw = w.firms as unknown as { trade(...a: unknown[]): void; debts(f: Firm, day: number): void }, trade = raw.trade.bind(w.firms), debts = raw.debts.bind(w.firms), sum = () => w.firms.firms.reduce((t, f) => t + f.now.r, 0); raw.trade = (...a) => { const had = sum(); trade(...a); made += sum() - had; }; raw.debts = (f, day) => { if (realOf(f.kind, f.spot) !== undefined) made += f.owe + Math.max(0, -f.till); debts(f, day); }; const works = w.firms.works as unknown as { pays(f: Firm): void }, pays = works.pays.bind(works); works.pays = (f) => { const had = f.now.r; pays(f); made += f.now.r - had; }; // the town pays the bills of the two real ones
  const act = (p: (typeof l)[0]) => {
    const f = pick(w.firms.firms), to = pick(NAMES), own = w.firms.firms.filter((x) => x.own.some(([k]) => k === p.key)), g = pick(own) ?? f, n = 1 + Math.floor(rnd() * 5), deals = w.firms.side.deals, d = pick(deals.filter((x) => x.a === p.key || x.b === p.key).length ? deals.filter((x) => x.a === p.key || x.b === p.key) : deals);
    switch (pick([...Array(30).keys(), 26, 27, 28, 29, 11, 6, 7, 10, 10, 12, 12, 13, 13, 14, 14, 15, 15, 16, 16])) {
      case 0: return p.part(3 + Math.floor(rnd() * 3), Math.floor(rnd() * 2), pick([1, 2, 3, 3, 3])); case 1: return p.buy(Math.floor(rnd() * 3), Math.floor(rnd() * 3)); case 2: return g && p.side({ do: 'out', id: g.id, v: n });
      case 3: case 4: return g && p.side({ do: 'offer', id: g.id, to, v: [n, Math.round((valueOf(g.kind, g.ups) * n * (0.7 + rnd() * 0.6)) / 10)] }); case 5: return f && p.side({ do: 'take', id: f.id, v: Math.round(valueOf(f.kind, f.ups) * (0.7 + rnd() * 0.6)) });
      case 6: case 7: case 8: case 9: return d && p.side({ do: rnd() < 0.8 ? 'yes' : 'no', id: d.id }); case 10: return g && p.side({ do: 'work', id: g.id, to, v: [n, pick([50, 333, 1000]), 3] }); case 11: { const x = pick(w.firms.side.pacts.filter((q) => q.a === p.key || q.b === p.key)); return x && p.side({ do: 'break', id: x.id }); }
      case 12: return g && p.side({ do: pick(['want', 'hire']), id: g.id, to, v: pick(STAFF.steps) }); case 13: return f && p.side({ do: 'apply', id: f.id }); case 14: case 15: case 16: { const x = pick(w.firms.firms.filter((q) => q.staff?.some((h) => h.k === p.key) || w.firms.side.pacts.some((q2) => q2.b === p.key && q2.firm === q.id))); return x && p.shift(x, rnd() < 0.8); }
      case 17: return g && p.say({ do: 'till', id: g.id }); case 18: return g && p.say({ do: 'sell', id: g.id, v: pick([undefined, 0.7, 1.3, 0]) }); case 19: return f?.sale && (p.to(f.kind, f.spot), p.say({ do: 'buy', id: f.id, v: [f.sale, 1] })); case 20: return g && p.say({ do: pick(['up', 'bills']), id: g.id });
      case 21: return g && p.side({ do: pick(['music', 'card', 'supply']), id: g.id, v: pick([-1, 0, 1, 2]) }); case 22: return p.side({ do: pick(['guild', 'invite', 'leave', 'match']), to, id: d?.id, v: n }); case 23: return g && p.say({ do: 'price', id: g.id, v: 0.7 + rnd() * 0.9 }); case 24: case 25: { const x = pick(own.filter((o) => o.kind === 5)); if (!x) return; p.say({ do: 'export', id: x.id }); return p.shift(x, rnd() < 0.8, 'night'); }
      case 26: case 27: return g && p.side({ do: 'helper', id: g.id, v: pick([1, 1, 1, 0]) }); case 28: return g && p.side({ do: 'fire', id: g.id, v: [0, pick([-1, 0, 1, 1])] }); case 29: return g && p.side({ do: 'lower', id: g.id, v: 0 });
    }
  };
  for (let i = 0; i < 6000; i++) {
    const had = wealth(w); made = 0; if (rnd() < 0.06) { const p = pick(l); if (inn.has(p.id)) { p.leave(); inn.delete(p.id); } else { w.enter(p.id); inn.add(p.id); } } else if (rnd() < 0.12) w.go(pick([1, 5, 24, 24]), 1); else { const p = pick(l); if (inn.has(p.id)) { const was = w.firms.firms.length; act(p); if (was !== w.firms.firms.length) done++; } }
    const now = wealth(w); expect(now, `step ${i}`).toBeLessThanOrEqual(had + made + 0.01);
    for (const f of w.firms.firms) { expect(whole(f)).toBeLessThanOrEqual(10); expect(whole(f) + w.firms.side.free(f)).toBe(10); expect(!!f.cut).toBe(!(f.own.length === 1 && f.own[0][1] === 10)); if (f.cut) expect(Object.keys(f.cut).sort()).toEqual(f.own.map(([k]) => k).sort()); for (const [, n] of f.own) { expect(Number.isInteger(n) && n > 0).toBe(true); if (TIERS[f.kind].shares) expect(n).toBeLessThanOrEqual(6); } expect(f.owe).toBeGreaterThanOrEqual(0); expect((f.staff?.length ?? 0) + (f.help ?? 0) <= STAFF.most[f.kind]).toBe(true); if (f.help) helped++; for (const s of f.staff ?? []) expect(STAFF.steps).toContain(s.v); }
    for (const p of l) { expect(Number.isInteger(p.u.coins)).toBe(true); expect(p.u.coins).toBeGreaterThanOrEqual(0); expect(w.firms.firms.filter((f) => f.staff?.some((h) => h.k === p.key)).length).toBeLessThanOrEqual(1); }
  }
  expect(done).toBeGreaterThan(5); expect(helped).toBeGreaterThan(20); const said = [...w.all.values()].flatMap((o) => o.got.flatMap((m) => (m.t === 'note' ? [m.text] : []))).join('|'); for (const t of [/Договорено! Имаш \d од 10/, /Потпишано/, /Добредојде на работа/, /Продадено\. Доби/, /прекинат|пропадна/]) expect(said).toMatch(t); expect(w.work.some(([, , d]) => d > 0)).toBe(true); const text = JSON.stringify([...w.all.values()].map((o) => o.got.slice(-400))); for (const p of l) expect(text).not.toContain(p.key);
  // All of it comes back out of the file as it was
  const kept = JSON.parse(JSON.stringify(w.firms.save())), p2 = new Purses(undefined, () => clock.t); p2.aside['town:firms'] = kept; const v = town(p2); expect(JSON.parse(JSON.stringify(v.firms.save()))).toEqual(JSON.parse(JSON.stringify(w.firms.save())));
}, 60_000);

/* ---------- the file ---------- */
test('an old file loads unchanged, with a copy first; what cannot be read is kept; a guest who makes an account keeps everything', () => {
  clock.t = START; const file = join(mkdtempSync(join(tmpdir(), 'partners-')), 'purses.json'), day = timeOf(Math.floor(START / HOUR)).day, firm = { id: 'f1', kind: 0, spot: 1, name: 5, own: [['abc', 10]], till: 77.5, visit: day, open: day - 3, p: 1.1, strange: { a: 1 } }, broken = { id: 'f2', kind: 3, spot: 1, own: [['abc', 7], ['def', 7]] }, old = { abc: { coins: 500, xp: 5000, drinks: [], seen: 1 }, 'town:firms': { v: 1, at: Math.floor(START / HOUR), n: [12, 10, 14], firms: [firm, broken] } };
  writeFileSync(file, JSON.stringify(old)); const p = new Purses(file, () => clock.t), w = town(p, file); expect(existsSync(`${file}.before-shares`)).toBe(true); expect(w.firms.firms).toHaveLength(1); expect(w.firms.firms[0]).toMatchObject(firm); expect(w.firms.firms[0].cut).toBeUndefined(); const a = w.enter('Ana'), b = w.enter('Bo', 900_000, 60); a.part(3, 2, 3); a.side({ do: 'offer', id: w.firms.firms[1].id, to: 'Bo', v: [1, 36_000] }); p.save();
  const now = JSON.parse(readFileSync(file, 'utf8')); expect(now['town:firms'].firms).toHaveLength(3); expect(now['town:firms'].firms.at(-1)).toEqual(broken); expect(now['town:firms'].deals).toHaveLength(1); now['town:firms'].deals.push({ id: 'd99', what: 'later', held: 5 }); writeFileSync(file, JSON.stringify(now)); const v = town(new Purses(file, () => clock.t), file); expect(v.firms.side.deals).toHaveLength(1); expect((v.firms.save().deals as unknown[]).at(-1)).toEqual({ id: 'd99', what: 'later', held: 5 });
  p.claim('Ana-secret-1234567890', 'acc'); const f = w.firms.firms[1]; expect(f.own).toEqual([['account:acc', 3]]); expect(Object.keys(f.cut!)).toEqual(['account:acc']); b.side({ do: 'yes', id: b.offers()[0].id }); expect(f.own).toEqual([['account:acc', 2], [b.key, 1]]); expect(w.firms.owns('account:acc')).toBe(true);
  for (const own of [[['a', 11]], [['a', 5], ['a', 5]], [['a', 2.5]], [['a', 6], ['b', 5]], [], 'x']) expect(cleanFirm({ id: 'f9', kind: 3, spot: 1, own })).toBeNull(); expect(cleanFirm({ id: 'f9', kind: 3, spot: 1, own: [['a', 3]], staff: 'x', cut: { a: { t: 1e99 }, z: {} }, want: 7, sup: [9, 1], turn: 5, duel: [1], wins: -1 })).toMatchObject({ own: [['a', 3]], cut: { a: { t: 1e9 } } });
});
test('nonsense from a browser changes nothing', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), b = w.enter('Bo'), f = a.buy(2, 1); b.part(3, 1, 3); const had = JSON.stringify(w.firms.save()), coins = [a.u.coins, b.u.coins];
  for (const id of [f.id, '3-1', '3-99', '9-0', '__proto__', null, 7, {}]) for (const v of [undefined, null, NaN, -5, 1e9, 1.5, 'x', [], [1], [1, 1, 1], [NaN, NaN, NaN], [-1, -36_000], {}]) for (const to of [undefined, 'Ana', '__proto__', 5]) for (const d of ['buy', 'out', 'offer', 'take', 'yes', 'no', 'match', 'apply', 'hire', 'raise', 'fire', 'quit', 'shift', 'work', 'break', 'supply', 'guild', 'invite', 'leave', 'x', '__proto__', 5]) { a.side({ do: d, id, v, to }); if (id !== f.id || d !== 'x') b.side({ do: d, id, v, to }); }
  expect([a.u.coins, b.u.coins]).toEqual(coins); expect(JSON.stringify(w.firms.save())).toBe(had);
});

test('whoever deletes their account leaves partners, work, offers and the guild; what others put in comes back', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), b = w.enter('Bo'), c = w.enter('Ce'), f = a.part(3, 2, 3); b.part(3, 2, 4); const own = c.buy(2, 0), had = b.u.coins;
  a.side({ do: 'guild', v: 1 }); w.firms.side.guilds.forEach((g) => g.m.push([b.key, 'Bo'])); own.staff = [{ k: a.key, w: 'Ana', v: 0, s: 0, n: 0 } as never]; w.firms.side.deals.push({ id: 'd900', what: 'share', firm: f.id, a: b.key, an: 'Bo', b: a.key, bn: 'Ana', n: 1, den: 5000, v: 0, days: 0, held: 5000, until: clock.t + 1e9 } as never);
  (w.purses as unknown as { all: Map<string, Kept> }).all.delete(a.key); w.firms.erased(a.key);
  expect(f.own).toEqual([[b.key, 4]]); expect(own.staff).toBeUndefined(); expect(b.u.coins).toBe(had + 5000); expect(w.firms.side.deals).toEqual([]); const left = JSON.stringify(w.firms.save()); expect(left).not.toContain(a.key); expect(left).not.toMatch(/"Ana"/);
});

/* ---------- residents who help, and what an owner may not do ---------- */
test('a helper pays off a little where somebody looks after the place, never where nobody does, and never like a player', () => {
  const plan = { p: 1, att: 1, rank: 3, ups: 0, goods: 1, poster: false, man: false }; for (const kind of [0, 1, 2, 3, 4, 5]) {
    const st = { kind, others: 12, places: 14, near: 1, more: 1 }, day = (s: Stand, x: object) => forecast({ ...s }, st, { ...plan, ...x }, 14).reduce((t, d) => t + d.profit, 0) / 14, help = { like: 1 + HELPER.like, fee: HELPER.fee }, usual = { p: 1, seen: 1, q: 0.95, rep: 1 }, full = { p: 1, seen: 1, q: 1.1, rep: 1.25 }, bad = { p: 1, seen: 1, q: 0.8, rep: 0.7 };
    const more = (s: Stand, x: object, att = 1) => day(s, { ...x, att }) - day(s, { att }); expect(more(usual, help, 0.7)).toBeGreaterThan(0); expect(more(usual, help, 0.7)).toBeLessThan(more(usual, { like: 1 + 3 * STAFF.like }, 0.7) / 3); expect(more(full, help)).toBeLessThan(0); expect(more(bad, help, 0.35)).toBeLessThan(normalOf(kind) * 0.002); expect(more(usual, { fee: HELPER.fee })).toBeLessThan(0); expect(helperWage(kind)).toBeGreaterThan(20);
  }
});
test('a helper takes a free spot, costs every day, helps only when the owner was there, and gives way to a player', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), b = w.enter('Bo'), f = a.buy(1, 1), day = () => w.firms.today(); b.side({ do: 'helper', id: f.id, v: 1 }); expect(f.help).toBeUndefined(); a.side({ do: 'helper', id: f.id, v: 1 }); expect(f.help).toBe(1); expect(w.firms.side.gains(f, day()).like).toBeCloseTo(1 + HELPER.like, 9); expect(w.firms.side.gains(f, day() + 1).like).toBe(1); expect(w.firms.side.gains(f, day() + 1).fee).toBe(HELPER.fee); const had = b.u.coins; w.go(26, 1); expect(b.u.coins).toBe(had); expect(w.work).toEqual([]);
  a.side({ do: 'want', id: f.id, v: 10 }); b.side({ do: 'apply', id: f.id }); expect(f.staff).toHaveLength(1); expect(f.help).toBeUndefined(); expect(a.notes()).toContain('местото на помошникот'); a.side({ do: 'helper', id: f.id, v: 1 }); expect(f.help).toBeUndefined(); expect(cleanFirm(JSON.parse(JSON.stringify({ ...f, help: 1 })))!.help).toBeUndefined(); expect(cleanFirm(JSON.parse(JSON.stringify({ ...f, staff: [], help: 1 })))!.help).toBe(1);
});
test('letting somebody go: a day of notice, or the shifts of this day at once; and it can be taken back', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), b = w.enter('Bo'), f = a.buy(2, 1); a.side({ do: 'want', id: f.id, v: 20 }); b.side({ do: 'apply', id: f.id }); a.side({ do: 'fire', id: f.id, v: 0 }); expect(f.staff).toHaveLength(1); expect(b.notes()).toContain('24 часа'); b.shift(f); expect(f.staff![0].n).toBe(1); a.side({ do: 'fire', id: f.id, v: [0, -1] }); w.go(25, 1); expect(f.staff).toHaveLength(1); a.side({ do: 'fire', id: f.id, v: [0, 0] }); w.go(23, 1); expect(f.staff).toHaveLength(1); w.go(2, 1); expect(f.staff).toBeUndefined();
  a.side({ do: 'want', id: f.id, v: 20 }); b.side({ do: 'apply', id: f.id }); b.shift(f); const sum = a.u.coins + b.u.coins, had = b.u.coins, den = severance(1, 1, 20); a.side({ do: 'fire', id: f.id, v: [0, 1] }); expect(f.staff).toBeUndefined(); expect(b.u.coins - had).toBe(den); expect(a.u.coins + b.u.coins).toBe(sum);
  // Hired and let go in a circle: the shifts of the day stay what they are, and nothing is made
  for (let i = 0; i < 8; i++) { a.side({ do: 'want', id: f.id, v: 20 }); b.side({ do: 'apply', id: f.id }); for (let k = 0; k < 4; k++) b.shift(f); a.side({ do: 'fire', id: f.id, v: [0, 1] }); } expect(w.firms.side.did(f, b.key)).toBe(STAFF.shifts); expect(NOTICE.shifts).toBe(STAFF.shifts); const now = b.u.coins; a.side({ do: 'want', id: f.id, v: 0 }); b.side({ do: 'apply', id: f.id }); a.u.coins = 0; a.side({ do: 'fire', id: f.id, v: [0, 1] }); expect(b.u.coins).toBe(now); // all three are done, so nothing is owed
});
test('a wage goes down one step a week at most, and never for the day it is decided on', () => {
  clock.t = START; const w = town(), a = w.enter('Ana'), b = w.enter('Bo'), f = a.buy(2, 1); a.side({ do: 'want', id: f.id, v: 30 }); b.side({ do: 'apply', id: f.id }); a.side({ do: 'lower', id: f.id, v: 0 }); a.side({ do: 'lower', id: f.id, v: 0 }); expect(f.staff![0].v).toBe(30); expect(cleanFirm(JSON.parse(JSON.stringify(f)))!.staff).toEqual(f.staff); w.go(24, 1); expect(f.staff![0].v).toBe(20); a.side({ do: 'lower', id: f.id, v: 0 }); w.go(48, 1); expect(f.staff![0].v).toBe(20); w.go(24 * 6, 1); a.say({ do: 'see' }); a.side({ do: 'lower', id: f.id, v: 0 }); w.go(24, 1); expect(f.staff![0].v).toBe(10); a.side({ do: 'raise', id: f.id, v: [0, 30] }); w.go(24, 1); expect(f.staff![0].v).toBe(30);
});
