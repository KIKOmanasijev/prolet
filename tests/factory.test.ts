import { expect, test } from 'vitest';
import { cleanWorks } from '../server/factory.js';
import { cleanFirm, Firms, type Firm } from '../server/firms.js';
import { Purses, type Kept } from '../server/purse.js';
import { momentOf } from '../shared/clock.js';
import { cashOf, normalOf, PRODUCTS, TIERS } from '../shared/economy.js';
import { EXPORT, exportSum, isNight, NIGHT } from '../shared/factory.js';
import { frontOf, isName, nameOf, realOf, STYLES_OF, WORDS } from '../shared/firms.js';
import { xpFor } from '../shared/levels.js';
import { partPrice, topOf } from '../shared/partners.js';
import type { ServerMsg } from '../shared/protocol.js';
import { belongings } from '../shared/standing.js';

const HOUR = 3_600_000, clock = { t: 0 };
function town() {
  clock.t = momentOf(20_817, 12); const purses = new Purses(undefined, () => clock.t), all = new Map<string, { u: Kept; got: ServerMsg[]; x: number; y: number }>(), paid: number[] = [];
  const firms = new Firms({ now: () => clock.t, dice: () => 0.3, purses: () => purses, here: () => [...all].map(([id, o]) => ({ id, name: id, x: o.x, y: o.y, car: null }) as never), purse: (id) => all.get(id)?.u, pay: (id, den) => { const u = all.get(id)!.u; expect(u.coins + den).toBeGreaterThanOrEqual(0); u.coins += den; }, tell: (id, m) => { all.get(id)!.got.push(JSON.parse(JSON.stringify(m))); }, work: (_, _m, _g, _w, boss) => { const den = boss ? Math.min(Math.floor(boss.most), Math.round(500 * boss.v)) : 0; boss?.paid(den); paid.push(den); } }); firms.start(); firms.chance = false;
  const enter = (id: string, level = 90) => {
    const u = purses.open(`${id}-secret-1234567890`), o = { u, got: [] as ServerMsg[], x: 0, y: 0 }; Object.assign(u, { coins: 3_000_000, xp: xpFor(level) }); all.set(id, o); firms.came(id); const to = (s: number) => { const f = frontOf(5, s)!; o.x = f.x; o.y = f.y; }, say = (m: object) => firms.message(id, m as never), at = (s: number) => firms.firms.find((f) => f.kind === 5 && f.spot === s) as Firm;
    return { u, key: purses.keyOf(u)!, say, to, part: (s: number, n: number) => { to(s); firms.side.message(id, { do: 'buy', id: at(s)?.id ?? `5-${s}`, v: [n, partPrice(TIERS[5].price, n)] }); return at(s); }, night: (f: Firm, good = true) => { say({ do: 'night', id: f.id }); for (let i = 0; i < 3; i++) { const a = (firms as any).asks.get(id); if (!a) return false; const r = a.right.at(-1); say({ do: 'say', v: good ? r : (r + 1) % 4 }); } return true; }, books: () => o.got.filter((m) => m.t === 'books').at(-1) as Extract<ServerMsg, { t: 'books' }>, notes: () => o.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | ') };
  };
  return { firms, enter, paid, go: (h: number) => { for (let i = 0; i < h; i++) { clock.t += HOUR; firms.tick(); } } };
}
test('a factory is ten parts of 240,000, from level 85, with an invented name', () => {
  const w = town(), low = w.enter('Low', 84), a = w.enter('Ana'); low.part(0, 3); expect(w.firms.firms).toHaveLength(0); expect(low.notes()).toMatch(/ниво 85/); const f = a.part(0, 3); expect(a.u.coins).toBe(3_000_000 - 720_000); expect(f).toMatchObject({ kind: 5, own: [[a.key, 3]] }); expect(isName(5, f.name)).toBe(true); expect(realOf(5, 0)).toBeUndefined(); for (const s of STYLES_OF[5]) expect(nameOf(s * WORDS.length)).toMatch(/^(Фабрика|Пекара|Пиварница) „/);
  a.part(0, 3); a.part(0, 1); expect(f.own[0][1]).toBe(6); expect(belongings(a.u, [{ kind: 5, share: 0.6, rep: 1, ups: 0, till: 0, owe: 0 }])[1]).toBe(1_296_000); expect(PRODUCTS[5]).toHaveLength(5); expect(cashOf(5, normalOf(5), 1).profit).toBeCloseTo(22_080, 0); w.go(24); expect(f.made).toBeGreaterThan(5000);
});
test('the night shift: only at night, only there, only for whoever holds a part, three a day; the extra comes out of the factory', () => {
  const w = town(), a = w.enter('Ana'), b = w.enter('Bo', 86), f = a.part(1, 3); b.part(1, 3); expect(a.night(f)).toBe(false); expect(a.notes()).toMatch(/почнува во 22/); w.go(11); expect([21, 22, 4, 5].map(isNight)).toEqual([false, true, true, false]); expect(b.night(f)).toBe(false); expect(b.notes()).toMatch(/ниво 87/); const r = f.now.r; for (let i = 0; i < 3; i++) expect(a.night(f)).toBe(true); expect(a.night(f)).toBe(false); expect(w.paid).toEqual([100, 100, 100]); expect(r - f.now.r).toBe(300); expect(100).toBeLessThanOrEqual(topOf(5)); expect(a.books().b.side.works).toMatchObject({ night: true, mine: 3 }); const c = w.enter('Ce'); c.to(1); expect(c.night(f)).toBe(false); expect(NIGHT.extra).toBeLessThan(0.6);
});
test('an order for abroad: twelve good shifts in a week pay once, less pay nothing and cost nothing', () => {
  const { takings, goods, tax } = exportSum(); expect(takings - goods - tax).toBeCloseTo(EXPORT.left, 6); const dear = exportSum(0.12); expect(dear.takings - dear.goods - dear.tax).toBeCloseTo(dear.left, 6); expect(dear.left).toBeLessThan(EXPORT.left); const w = town(), l = ['Ana', 'Bo'].map((n) => w.enter(n)), f = l[0].part(2, 3); l[1].part(2, 3); l[1].say({ do: 'export', id: f.id }); expect(f.exp).toBeUndefined(); l[0].say({ do: 'export', id: f.id }); expect(f.exp).toEqual([w.firms.today() + 6, 0]);
  w.go(11); for (const p of l) p.night(f, false); expect(f.exp![1]).toBe(0); let gained = 0; for (let day = 0; day < 4; day++) { for (const p of l) for (let i = 0; i < 3; i++) { const r = f.now.r; if (p.night(f)) gained += Math.max(0, f.now.r - r); } w.go(24); } expect(f.exp![1]).toBe(EXPORT.shifts); expect(gained).toBeCloseTo(EXPORT.left - 100, 6); l[0].say({ do: 'export', id: f.id }); expect(l[0].notes()).toMatch(/Една нарачка неделно/); expect(l[1].notes()).toMatch(/преку граница/);
  w.go(24 * 4); for (const p of l) w.firms.visits(p === l[0] ? 'Ana' : 'Bo'); l[0].say({ do: 'export', id: f.id }); expect(f.exp![1]).toBe(0); const owe = f.owe; w.go(24 * 8); expect(f.owe).toBe(owe); expect(f.exp![1]).toBe(0);
});
test('out of the file: an order is kept or left out, and a factory of an older town has none', () => {
  expect(cleanWorks({})).toEqual({}); for (const exp of [5, [1], [-1, 2], [1, 99], ['x', 1]]) expect(cleanWorks({ exp }).exp).toBeUndefined(); const f = cleanFirm({ id: 'f1', kind: 5, spot: 2, own: [['abc', 3]], exp: [20_820, 4] })!; expect(f.exp).toEqual([20_820, 4]); expect(cleanFirm({ id: 'f1', kind: 5, spot: 2, own: [['abc', 3]] })).not.toHaveProperty('exp');
});
