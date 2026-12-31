import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { Purses } from '../server/purse.js';
import { Room } from '../server/room.js';
import { FLOWERS } from '../shared/bag.js';
import { momentOf, dayOf } from '../shared/clock.js';
import { mayStart } from '../shared/evening.js';
import { BAR, OROS, spotIn } from '../shared/oro.js';
import { MAP, type Player, type ServerMsg } from '../shared/protocol.js';
import { ALTAR, CATCHERS, CIRCLE, DAILY, END, GUEST_MOST, LONG, LUCKY, MARRIED, partsOf, routeOf, shared, SIZES, SOON, STAGE, TIE, VEIL, WEDDING_MOST, type Album, type Live, type Mine } from '../shared/wedding.js';
import { blocked, buildWorld, idx, SPAWN, T } from '../shared/world.js';

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
const secret = (n: string) => `purse-${n}`.padEnd(24, 'x'), world = buildWorld(), MONDAY = Date.UTC(2027, 0, 4, 12);
function town(o: { purses?: Purses; at?: number } = {}) {
  let clock = o.at ?? MONDAY, seed = 11; const dice = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return ((seed >> 8) % 100_000) / 100_000; };
  const room = new Room('a', () => {}, () => [], () => clock, dice); room.purses = o.purses ?? new Purses(undefined, () => clock); room.firms.start(); room.goods.start(); room.weddings.start();
  const wait = (s: number) => { for (let i = 0; i < Math.round(s * 5); i++) { clock += 200; room.drive(); if (i % 5 === 0) room.tick(); } };
  const enter = (name: string, i = 0, coins = 2000, purse = name) => {
    const c = new Fake(); const u = room.purses.open(secret(purse)); u.coins = coins; u.xp = Math.max(u.xp, 60_000);
    const hello = () => room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(purse), name, look: [], x: SPAWN.x + i * 0.8, y: SPAWN.y - 3, dir: 0 })); hello();
    const say = (m: object) => { room.message(c, JSON.stringify(m)); wait(0.6); }, wed = (what: string, more: object = {}) => say({ t: 'wed', do: what, ...more }), id = (c.got.find((m) => m.t === 'welcome') as Extract<ServerMsg, { t: 'welcome' }>).id;
    const told = <K extends string>(k: K) => (c.got.filter((m) => m.t === 'wed' && k in m) as unknown as Record<K, unknown>[]).at(-1)?.[k];
    return { c, u, id, say, wed, hello, me: () => room.players().find((q) => q.id === id) as Player, mine: () => told('mine') as Mine | null | undefined, live: () => told('live') as Live | null, album: () => told('album') as Album | null, asks: () => told('ask') as { from: string } | null | undefined, told, go: (x: number, y: number) => { const p = room.players().find((q) => q.id === id)!; for (let k = 0; k < 400 && Math.hypot(p.x - x, p.y - y) > 0.1; k++) { const d = Math.hypot(x - p.x, y - p.y), m = Math.min(1, 1.2 / d); clock += 200; room.message(c, JSON.stringify({ t: 'move', x: p.x + (x - p.x) * m, y: p.y + (y - p.y) * m, d: 0, m: false })); } }, notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | '), leave: () => { room.message(c, JSON.stringify({ t: 'bye' })); room.closed(c); } };
  };
  return { room, wait, enter, now: () => clock, jump: (ms: number) => { clock += ms; } };
}
type W = ReturnType<typeof town>; type P = ReturnType<W['enter']>;
const engage = (w: W, a: P, b: P) => { a.wed('ask', { to: b.id }); expect(b.asks()?.from).toBe(a.id); b.wed('answer', { yes: true }); expect(a.mine()?.with).toBe(b.me().name); expect(b.mine()?.i).toBe(1); };
const agree = (a: P, b: P, size: 0 | 1 = 0, when = 0) => { a.wed('plan', { size, when }); const n = b.mine()!.plan!.n; b.wed('agree', { n }); expect(b.mine()?.set?.size).toBe(size); };
const until = (w: W, a: P, k: string, most = 400) => { for (let i = 0; i < most && a.live()?.k !== k; i++) w.wait(1); expect(a.live()?.k).toBe(k); };
const total = (...l: P[]) => l.reduce((s, p) => s + p.u.coins, 0);

test('the way of the convoy lies on streets and ends at Prolet, and the circle has room around the band', () => {
  for (const size of [0, 1] as const) { const r = routeOf(size), off = r.filter(([x, y]) => blocked(world, x, y) || world.tiles[idx(Math.floor(x), Math.floor(y))] !== T.Road).length; expect(off / r.length).toBeLessThan(0.03); expect(Math.hypot(r.at(-1)![0] - END[0], r.at(-1)![1] - END[1])).toBeLessThan(1); for (let i = 1; i < r.length; i++) expect(Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1])).toBeLessThan(1.5); }
  for (let i = 0; i < 26; i++) { const p = spotIn(CIRCLE, i, 26, i * BAR * 1.3); expect(blocked(world, p.x, p.y)).toBe(false); } expect(OROS[CIRCLE]).toBeDefined(); for (const [x, y] of [ALTAR, CATCHERS, STAGE]) expect(blocked(world, x, y)).toBe(false);
});
test('who pays what: half each, the richer one the rest, and never more than somebody has', () => {
  expect(partsOf(300, 1000, 1000)).toEqual([150, 150]); expect(partsOf(300, 40, 1000)).toEqual([40, 260]); expect(partsOf(300, 1000, 0)).toEqual([300, 0]); expect(partsOf(300, 100, 100)).toBeNull(); for (let a = 0; a < 400; a += 7) for (let b = 0; b < 400; b += 11) { const p = partsOf(300, a, b); if (!p) { expect(a + b).toBeLessThan(300); continue; } expect(p[0] + p[1]).toBe(300); expect(p[0]).toBeLessThanOrEqual(a); expect(p[1]).toBeLessThanOrEqual(b); expect(Math.min(...p)).toBeGreaterThanOrEqual(0); }
  for (const n of [20, 50, 100]) { const { each, band } = shared(n); expect(each * 2 + band).toBe(n); expect(band).toBeGreaterThan(0); }
});
test('Friday evening and midnight on New Year belong to others', () => {
  const f = dayOf(Date.UTC(2027, 0, 8, 12)), at = (h: number) => momentOf(f, h), M = 60_000; expect(mayStart('wedding', at(20.4), at(20.4) + 10 * M, null)).toMatch(/Петок/); expect(mayStart('wedding', at(20), at(20) + 20 * M, null)).toBeNull(); expect(mayStart('wedding', at(23), at(23.2), null)).toBeNull(); expect(mayStart('quiz', at(21), at(22), null)).toMatch(/Петок/);
  expect(mayStart('quiz', at(18), at(19), { kind: 'wedding', until: at(18.5) })).toMatch(/свадба до 18:30/); const eve = Date.UTC(2026, 11, 31, 22, 45); expect(mayStart('wedding', eve, eve + 14 * M, null)).toMatch(/полноќ/);
});
test('a no is friendly and cannot be asked away; a yes makes an engagement that either can end', () => {
  const w = town(), a = w.enter('Ana'), b = w.enter('Bojan', 1), c = w.enter('Cane', 2); a.wed('ask', { to: b.id }); b.wed('answer', { yes: false }); expect(a.notes()).toMatch(/пријатели/); a.wed('ask', { to: b.id }); expect(a.notes()).toMatch(/веќе ти одговори/); expect(b.asks()).toBeNull();
  w.wait(11 * 60); engage(w, a, b); c.wed('ask', { to: b.id }); expect(c.notes()).toMatch(/веќе се спрема/); b.wed('off'); expect(a.mine()).toBeNull(); expect(b.mine()).toBeNull();
  const twin = w.enter('Dita', 1, 500, 'Ana'); a.wed('ask', { to: twin.id }); expect(a.notes()).toMatch(/Со себе/);
  c.wed('ask', { to: a.id }); w.wait(60); expect(c.notes()).toMatch(/Одговор нема/);
}, 60_000);
test('nobody pays before both agreed, and calling it off gives everything back', () => {
  const w = town(), a = w.enter('Ana', 0, 100), b = w.enter('Bojan', 1, 900); engage(w, a, b); a.wed('plan', { size: 1, when: 0 }); expect(a.notes()).toMatch(/недостигаат 200/); a.wed('plan', { size: 0, when: 10 }); expect(total(a, b)).toBe(1000); a.wed('agree', { n: a.mine()!.plan!.n }); expect(a.mine()?.set).toBeUndefined();
  b.wed('agree', { n: 99 }); expect(b.mine()?.set).toBeUndefined(); b.wed('agree', { n: b.mine()!.plan!.n }); expect([a.u.coins, b.u.coins]).toEqual([0, 700]); w.wait(60); expect(a.live()).toBeNull(); a.wed('off'); expect([a.u.coins, b.u.coins].map((n) => Math.round(n / 100))).toEqual([1, 9]); expect(a.mine()?.set).toBeUndefined();
  // Also in the middle of it, as long as there are no two yeses
  agree(a, b); const paid = total(a, b); until(w, a, 'gather'); expect(a.me().wed! & (VEIL | TIE)).toBeTruthy(); b.wed('off'); expect(total(a, b) - paid - 300).toBeLessThanOrEqual(20); expect(total(a, b)).toBeGreaterThanOrEqual(paid + 300); expect(a.live()).toBeNull(); expect(a.me().wed).toBeUndefined(); a.wed('plan', { size: 0, when: 0 }); expect(a.notes()).toMatch(/одмор/);
}, 60_000);
test('two weddings do not fall on the same time', () => {
  const w = town(), [a, b, c, d] = ['Ana', 'Bojan', 'Cane', 'Dita'].map((n, i) => w.enter(n, i)); engage(w, a, b); engage(w, c, d); agree(a, b, 0, 15 * 60); c.wed('plan', { size: 0, when: 15 * 60 + 5 }); expect(c.notes()).toMatch(/веќе има свадба/); agree(c, d, 0, 17 * 60);
}, 60_000);
test('a wedding of only two, from the car to the dog who takes the bouquet', () => {
  const w = town(), a = w.enter('Ana'), b = w.enter('Bojan', 1); engage(w, a, b); agree(a, b); expect(a.live()?.k ?? 'waits').toBe('waits'); until(w, a, 'gather'); const car = a.live()!.line[0]; expect(car).toBeDefined();
  a.wed('come', { how: 'drive' }); b.wed('come', { how: 'ride' }); expect([a.me().car, a.me().carSeat, b.me().car, b.me().carSeat]).toEqual([car, 0, car, 1]); w.wait(3); a.wed('next'); until(w, a, 'drive', 5);
  // Along the way, a point a metre
  let k = 0; for (const [x, y] of routeOf(0)) { if (a.live()?.k !== 'drive') break; w.jump(100); w.room.message(a.c, JSON.stringify({ t: 'drive', c: car, x, y, a: 0, v: 8, k: ++k * 100 })); w.room.drive(); } w.wait(1); expect(a.live()?.k).toBe('rite'); expect(a.me().car ?? null).toBeNull(); expect(Math.hypot(a.me().x - ALTAR[0], a.me().y - ALTAR[1])).toBeLessThan(1);
  a.wed('yes'); expect(a.live()?.said).toEqual([true, false]); b.wed('yes'); until(w, a, 'rice', 3); expect(a.me().wed! & MARRIED).toBe(MARRIED); a.wed('off'); expect(a.notes()).toMatch(/Веќе рековте/); until(w, a, 'oro'); expect(a.me().oro?.[0]).toBe(CIRCLE); expect(b.me().oro?.[0]).toBe(CIRCLE);
  until(w, a, 'bouquet'); expect(a.me().oro).toBeUndefined(); w.wait(3); a.wed('throw'); expect(a.live()?.toss?.n).toBe(1); until(w, a, 'after', 20); expect(a.c.got.some((m) => m.t === 'wed' && 'dog' in m)).toBe(true); for (let i = 0; i < 60 && a.live(); i++) w.wait(1); expect(a.live()).toBeNull(); expect(a.me().wed).toBe(MARRIED); expect(a.mine()?.since).toBeDefined(); expect(a.u.coins).toBeLessThanOrEqual(1850 + 200);
}, 120_000);
/** Quickly to the dancing, with everybody in front of Prolet. */
function party(w: W, a: P, b: P, size: 0 | 1 = 0) { engage(w, a, b); agree(a, b, size); until(w, a, 'gather'); w.wait(3); a.wed('next'); w.wait(3); a.wed('next'); expect(a.live()?.k).toBe('rite'); }
const vows = (w: W, a: P, b: P) => { a.wed('yes'); b.wed('yes'); expect(a.live()?.k).toBe('rice'); };
test('guests drive along, throw rice, put money on the band up to a limit, and one catches the bouquet', () => {
  const w = town(), a = w.enter('Ana'), b = w.enter('Bojan', 1), c = w.enter('Cane', 2), d = w.enter('Dita', 3); engage(w, a, b); agree(a, b); until(w, a, 'gather'); a.wed('come', { how: 'drive' }); c.wed('come', { how: 'drive' }); expect(c.me().carSeat).toBe(0); expect(a.live()!.line).toContain(c.me().car); d.wed('come', { how: 'ride' }); expect(d.me().car).toBe(c.me().car); expect(d.me().carSeat).toBe(1);
  w.room.message(c.c, JSON.stringify({ t: 'horn' })); expect(d.c.got.some((m) => m.t === 'horn')).toBe(true); w.wait(3); a.wed('next'); w.wait(3); a.wed('next'); expect(c.me().car ?? null).toBeNull(); expect(Math.hypot(c.me().x - ALTAR[0], c.me().y - ALTAR[1])).toBeLessThan(7); c.wed('note', { den: 100, k: 0 }); expect(a.live()?.sum).toBe(0); vows(w, a, b); c.wed('rice'); expect(d.told('rice')).toBe(c.id);
  until(w, a, 'oro'); const was = total(a, b); c.go(STAGE[0], STAGE[1] - 4.5); d.go(STAGE[0] + 4, STAGE[1]); c.u.coins = 5000; c.wed('note', { den: 100, k: 2 }); expect(c.u.coins).toBe(4900); expect(a.live()?.sum).toBe(100); expect(total(a, b)).toBeGreaterThanOrEqual(was + 80); expect(a.live()!.hot).toBeGreaterThan(w.now()); expect(d.told('note')).toMatchObject({ name: 'Cane', den: 100, k: 2 });
  c.wed('note', { den: 70, k: 0 }); a.wed('note', { den: 20, k: 0 }); expect(a.live()?.sum).toBe(100); for (let i = 0; i < 8; i++) c.wed('note', { den: 100, k: 1 }); expect(a.live()?.sum).toBe(GUEST_MOST); d.u.coins = 10; d.wed('note', { den: 20, k: 0 }); expect(d.u.coins).toBeGreaterThanOrEqual(10); expect(a.live()?.sum).toBe(GUEST_MOST); expect(WEDDING_MOST).toBeGreaterThan(GUEST_MOST);
  until(w, a, 'bouquet'); c.wed('come', { how: 'walk' }); d.wed('come', { how: 'walk' }); expect(Math.hypot(c.me().x - CATCHERS[0], c.me().y - CATCHERS[1])).toBeLessThan(4); w.wait(2); b.wed('throw'); const at = a.live()!.toss!.at; while (w.now() < at + 100) w.wait(0.2); w.room.message(c.c, JSON.stringify({ t: 'wed', do: 'catch', off: 150 })); w.room.message(d.c, JSON.stringify({ t: 'wed', do: 'catch', off: -60 })); w.wait(3);
  expect(d.told('lucky')).toMatchObject({ name: 'Dita' }); expect(d.me().wed! & LUCKY).toBe(LUCKY); expect(d.me().hand).toBe(FLOWERS); until(w, a, 'after', 20); w.wait(LONG.after[0] + 2); a.wed('album'); expect(a.album()).toMatchObject({ sum: GUEST_MOST, came: 2, lucky: 'Dita' }); expect(JSON.stringify(a.album())).not.toContain('key'); w.wait(31 * 60); expect(d.me().wed).toBeUndefined();
}, 120_000);
test('nobody catches it: thrown again, and at the end the dog has it', () => {
  const w = town(), a = w.enter('Ana'), b = w.enter('Bojan', 1), c = w.enter('Cane', 2); party(w, a, b); vows(w, a, b); until(w, a, 'oro'); w.wait(4); a.wed('next'); expect(a.live()?.k).toBe('bouquet'); c.wed('come', { how: 'walk' }); for (let i = 0; i < 160 && a.live()?.k === 'bouquet'; i++) w.wait(1); expect(a.c.got.filter((m) => m.t === 'wed' && 'again' in m)).toHaveLength(2); expect(a.c.got.some((m) => m.t === 'wed' && 'dog' in m)).toBe(true); expect(a.live()?.k).toBe('after');
}, 120_000);
test('whoever is gone before the yes is waited for, and then the money goes back', () => {
  const w = town(), a = w.enter('Ana'), b = w.enter('Bojan', 1); party(w, a, b); const was = total(a, b); b.leave(); w.wait(100); expect(a.live()?.k).toBe('rite'); w.wait(200); expect(a.live()).toBeNull(); expect(total(a, b)).toBeGreaterThanOrEqual(was + SIZES[0].den); expect(a.me().wed).toBeUndefined();
  const v = town(), c = v.enter('Ana'), d = v.enter('Bojan', 1); party(v, c, d); d.leave(); v.wait(80); d.hello(); v.wait(1); d.wed('come', { how: 'walk' }); expect(c.live()?.k).toBe('rite'); vows(v, c, d);
}, 120_000);
test('no two yeses, no marriage', () => { const w = town(), a = w.enter('Ana'), b = w.enter('Bojan', 1); party(w, a, b); const was = total(a, b); a.wed('yes'); w.wait(95); expect(a.live()).toBeNull(); expect(total(a, b)).toBeGreaterThanOrEqual(was + 300); expect(a.mine()?.since).toBeUndefined(); }, 60_000);
test('a restart keeps marriages, plans and the money that lies there', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'wed-')), 'purses.json'); let t = MONDAY; const load = () => new Purses(file, () => t), w = town({ purses: load() }), [a, b, c, d] = ['Ana', 'Bojan', 'Cane', 'Dita'].map((n, i) => w.enter(n, i)); party(w, a, b); vows(w, a, b); for (let i = 0; i < 500 && a.live(); i++) w.wait(1); engage(w, c, d); agree(c, d, 0, 20 * 60); const coins = c.u.coins; t = w.now(); w.room.purses.save();
  expect(readFileSync(file, 'utf8')).toContain('town:weddings'); const v = town({ purses: load(), at: t + 60_000 }), a2 = v.room.purses.open(secret('Cane')); expect(a2.coins).toBe(coins); const again = v.enter('Ana', 0, a.u.coins); expect(again.me().wed).toBe(MARRIED); expect(again.mine()?.with).toBe('Bojan'); const c2 = v.enter('Cane', 2, coins); v.enter('Dita', 3); expect(c2.mine()?.set?.part).toBe(150); c2.wed('off'); expect(c2.u.coins).toBeGreaterThanOrEqual(coins + 150);
  // In the middle of a convoy: it begins again a little later. Much too late: the money goes back
  const q = town({ purses: load(), at: momentOf(dayOf(MONDAY), 20) + 5 * 60_000 }), c3 = q.enter('Cane', 0, coins); q.enter('Dita', 1); until(q, c3, 'gather'); expect(c3.u.coins).toBeLessThan(coins + 100);
  const z = town({ purses: load(), at: momentOf(dayOf(MONDAY), 23) }); expect(z.room.purses.open(secret('Cane')).coins).toBe(coins + 150);
}, 120_000);
test('together once a day; a divorce is free, brings nothing, and has to rest', () => {
  const w = town(), a = w.enter('Ana'), b = w.enter('Bojan', 1); party(w, a, b); vows(w, a, b); for (let i = 0; i < 500 && a.live(); i++) w.wait(1); const paid = () => a.c.got.filter((m) => m.t === 'purse' && (m as { got?: { what: string } }).got?.what === 'Заедно сте убави').length; w.wait(20); expect(paid()).toBe(0);
  w.jump(24 * 3_600_000); w.wait(20); expect(paid()).toBe(1); w.wait(60); expect(paid()).toBe(1); const was = total(a, b); a.wed('part'); expect(total(a, b)).toBeLessThanOrEqual(was + 20); expect(a.me().wed).toBeUndefined(); expect(b.mine()).toBeNull(); a.wed('ask', { to: b.id }); expect(a.notes()).toMatch(/чека еден ден/); void DAILY; void SOON;
}, 120_000);
