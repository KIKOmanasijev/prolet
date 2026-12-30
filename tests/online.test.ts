import { expect, test } from 'vitest';
import { cleanNow, cleanWork } from '../server/career.js';
import { LOAN_DESK } from '../server/online.js';
import { faults, letters, pages, wishes } from '../server/online-tasks.js';
import { Room } from '../server/room.js';
import type { Kept } from '../server/purse.js';
import { bonusOf, CAREERS, TRADES, type CareerTold } from '../shared/careers.js';
import { momentOf, dayOf } from '../shared/clock.js';
import { inHub } from '../shared/greenhub.js';
import { xpFor } from '../shared/levels.js';
import { COUNTER_AT, CREW, HUB, INNO, isAt, MONTH, placeBonus, SHOP, TEAM, TIME, TOOLS, type OnlineTold } from '../shared/online.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { stuck } from '../shared/solid.js';
import { buildWorld } from '../shared/world.js';

const world = buildWorld(), IT = CAREERS.indexOf('it'), CAFE_TABLE = world.tables.findIndex((t) => !t.cafe && !t.bench && t.seats.length > 2), HUB_TABLES = world.tables.filter((t) => t.cafe === 'Green Hub' && !t.bench && t.id !== LOAN_DESK);
type State = Extract<OnlineTold, { t: 'it' }>; type Graded = Extract<CareerTold, { t: 'graded' }>;
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
function town(start = Date.UTC(2026, 11, 30, 9)) {
  let clock = start, seed = 11; const dice = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return ((seed >> 8) % 100_000) / 100_000; }, room = new Room('a', () => {}, () => [], () => clock, dice), wait = (ms: number) => { for (let t = 0; t < ms; t += 250) { clock += Math.min(250, ms - t); room.drive(); } };
  const enter = (name: string, at: { table: number; seat?: number } | { x: number; y: number }, set: Partial<Kept> = {}, purse = name) => {
    const c = new Fake(), s = 'table' in at ? world.tables[at.table].seats[at.seat ?? 0] : at;
    const hi = () => room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: `purse-${purse}`.padEnd(24, 'x'), name, look: [], table: 'table' in at ? at.table : null, seat: 'table' in at ? at.seat ?? 0 : null, x: s.x, y: s.y, laptop: 'table' in at })); hi();
    const id = (c.got.find((m) => m.t === 'welcome') as { id: string }).id, l = (room as any).locals.get(id), u = l.purse as Kept; Object.assign(u, { xp: xpFor(3) }, set);
    const say = (m: object) => { wait(1000); room.message(c, JSON.stringify(m)); }, all = <T extends ServerMsg['t']>(t: T) => c.got.filter((m) => m.t === t) as Extract<ServerMsg, { t: T }>[];
    return { id, c, u, l, say, hi, all, it: () => all('it').at(-1) as State, graded: () => all('graded') as Graded[], notes: () => all('note').map((m) => m.text).join(' | '), close: () => room.closed(c) };
  };
  return { room, wait, enter, now: () => clock, to: (t: number) => { clock = t; } };
}
type Man = ReturnType<ReturnType<typeof town>['enter']>;
const job = (room: Room, id: string) => (room as any).online.desks.get(id)?.job;
const own = () => ({ work: cleanWork({ t: CAREERS.map((c) => (c === 'it' ? 1 : 0)) }) });
const ranked = (r: number, tools = 1) => ({ work: cleanWork({ r: CAREERS.map((c) => (c === 'it' ? r : 0)), t: CAREERS.map((c) => (c === 'it' ? tools : 0)), on: [IT] }) });
/** Answers everything on the screen; the solutions are taken out of the server. */
function solve(room: Room, p: Man) { const j = job(room, p.id); j.w.forEach((w: any, c: number) => p.say({ t: 'it', do: 'answer', n: j.n, c, v: w.k === 0 ? w.right : w.k === 1 ? w.right : [w.right.indexOf(0)] })); }
const next = (t: ReturnType<typeof town>, p: Man) => { for (let i = 0; i < 400 && !p.it().task; i++) t.wait(250); expect(p.it().task).toBeDefined(); };

test('the hub adds 10, 13, 19, 20 and 20 % with 0, 1, 3, 4 and 9 others; everything together ends at 60 %', () => {
  expect([0, 1, 3, 4, 9].map((n) => Math.round(placeBonus('hub', n) * 100))).toEqual([10, 13, 19, 20, 20]); expect(placeBonus('cafe')).toBe(-0.1); expect(bonusOf(5, placeBonus('hub', 9) + TEAM)).toBe(0.6);
});
test('forty and more tasks of each kind, all complete and different', () => {
  for (const l of [pages, faults, letters]) { expect(l.length).toBeGreaterThanOrEqual(40); expect(new Set(l.map((e) => JSON.stringify(e))).size).toBe(l.length); }
  for (const e of pages) { expect(e.parts, e.who).toHaveLength(4); expect(e.parts.every(Boolean)).toBe(true); }
  for (const e of faults) { expect(e.good, e.who).toHaveLength(5); expect(new Set([...e.good, e.bad]).size, e.who).toBe(6); expect(e.why, e.who).toBeTruthy(); }
  for (const e of letters) { expect(e.says, e.who).toHaveLength(3); expect(new Set(e.says).size).toBe(3); expect(e.mood).toBeTruthy(); }
  for (const [, o] of wishes) expect([...o].sort()).toEqual([0, 1, 2, 3]);
});
test('the shop, the counter and InnoVerse can be reached, and every trade but running a place has five tools', () => {
  for (const s of [SHOP, COUNTER_AT, INNO]) expect(stuck(world, s.x, s.y)).toBe(false); expect(inHub(COUNTER_AT.x, COUNTER_AT.y)).toBe(true); expect(isAt(SHOP, SHOP)).toBe(true);
  for (const t of TRADES) if (CAREERS[t.c] !== 'shop') for (const s of TOOLS) expect(s.names[CAREERS[t.c]], t.name).toBeTruthy(); expect(TOOLS.map((t) => [t.level, t.price])).toEqual([[3, 3000], [6, 4000], [14, 8000], [26, 15_000], [40, 30_000]]);
});
test('without a laptop there is no work in a café; with one there is, 10 % less', () => {
  const t = town(), a = t.enter('Ana', { table: CAFE_TABLE }); a.say({ t: 'it', do: 'begin' }); expect(a.it().on).toBe(false); expect(a.it().can).toBeNull(); expect(a.notes()).toContain('Сетек');
  const b = t.enter('Bojan', { table: CAFE_TABLE, seat: 1 }, own()); b.say({ t: 'it', do: 'begin' }); expect(b.it()).toMatchObject({ on: true, can: 'own', where: 'cafe', bonus: { tools: 8, place: -10, all: -2 }, pay: 98 });
  t.wait(30_000); const had = b.u.coins; solve(t.room, b); expect(b.graded()).toHaveLength(1); expect(b.graded()[0]).toMatchObject({ c: IT, g: 0 }); expect(b.u.coins - had).toBe(Math.round(0.5 * 100 * 0.98 * 1.4));
});
test('the old laptop still works and adds nothing', () => {
  const t = town(), a = t.enter('Ana', { table: CAFE_TABLE }, { old: 1 }); a.say({ t: 'it', do: 'begin' }); expect(a.it()).toMatchObject({ on: true, can: 'old', bonus: { tools: 0, place: -10, all: -10 } });
});
test('the hub: a desk has to be paid, a day ends at midnight, a month does not; the first desk lends a laptop', () => {
  const t = town(momentOf(dayOf(Date.UTC(2026, 11, 30, 9)), 23.9)), a = t.enter('Ana', { table: HUB_TABLES[0].id }, { ...own(), coins: 5000 }); a.say({ t: 'it', do: 'begin' }); expect(a.it().on).toBe(false);
  a.say({ t: 'it', do: 'pass' }); expect(a.u.coins).toBe(5000 - HUB.pass); a.say({ t: 'it', do: 'pass' }); expect(a.u.coins).toBe(5000 - HUB.pass); a.say({ t: 'it', do: 'begin' }); expect(a.it()).toMatchObject({ on: true, paid: 1, bonus: { tools: 8, place: 10, all: 18 } }); a.say({ t: 'it', do: 'stop' });
  t.to(momentOf(dayOf(t.now()) + 1, 0.05)); a.say({ t: 'it', do: 'see' }); expect(a.it().paid).toBeUndefined(); a.say({ t: 'it', do: 'begin' }); expect(a.it().on).toBe(false);
  a.say({ t: 'it', do: 'month' }); expect(a.u.work!.hub).toBeCloseTo(t.now() + MONTH, -4); expect(a.u.coins).toBe(5000 - HUB.pass - HUB.month); expect(cleanWork(JSON.parse(JSON.stringify(a.u.work)))!.hub).toBe(a.u.work!.hub);
  const b = t.enter('Bojan', { table: LOAN_DESK }); b.say({ t: 'it', do: 'begin' }); expect(b.it()).toMatchObject({ on: true, can: 'loan', bonus: { tools: 0, place: 0, loan: -20, all: -20 }, pay: 80 });
  const c = t.enter('Cane', { table: CAFE_TABLE }, { coins: 5000 }); c.say({ t: 'it', do: 'pass' }); expect(c.u.coins).toBe(5000);
});
test('others count once they finished something in the last two minutes, a purse in two windows only once and never for itself', () => {
  const t = town(), mk = (n: string, i: number, purse?: string) => t.enter(n, { table: HUB_TABLES[4].id, seat: i }, { ...own(), coins: 9000, work: { ...own().work!, hub: 9e12 } }, purse), a = mk('Ana', 0), b = mk('Bojan', 1), b2 = mk('Bojan2', 2, 'Bojan'); expect(b2.u).toBe(b.u);
  for (const p of [a, b, b2]) p.say({ t: 'it', do: 'begin' }); expect(a.it().others).toBe(0); solve(t.room, b); solve(t.room, b2); t.wait(600); expect(a.it()).toMatchObject({ others: 1, bonus: { place: 13, all: 21 } }); expect(b.it().others).toBe(0);
  for (const p of [b, b2]) p.say({ t: 'it', do: 'stop' }); a.say({ t: 'it', do: 'stop' }); t.wait(125_000); expect(a.it().others).toBe(0);
});
test('a tool needs its level, the money, the shop and the step before, and pressing twice buys one', () => {
  const t = town(), a = t.enter('Ana', SHOP, { coins: 20_000, xp: xpFor(3) - 1 }), buy = (step: number, c = IT) => a.say({ t: 'it', do: 'tool', c, v: [step] }); buy(1); expect(a.u.coins).toBe(20_000); expect(a.notes()).toContain('ниво 3');
  a.u.xp = xpFor(3); buy(2); expect(a.u.coins).toBe(20_000); buy(1); expect(a.u.coins).toBe(17_000); expect(a.u.work!.t[IT]).toBe(1); buy(1); expect(a.u.coins).toBe(17_000); buy(2); expect(a.u.coins).toBe(17_000); a.u.xp = xpFor(14); buy(2); expect(a.u.coins).toBe(13_000); a.u.coins = 7999; buy(3); expect(a.u.coins).toBe(7999); expect(a.it().tools[IT]).toBe(2);
  buy(1, 0); expect(a.u.work!.t[0]).toBe(1); for (const c of [99, -1, null, 'x']) buy(1, c as number); expect(a.u.coins).toBe(4999); const b = t.enter('Bojan', { x: SHOP.x + 30, y: SHOP.y - 60 }, { coins: 9000 }); b.say({ t: 'it', do: 'tool', c: IT, v: [1] }); expect(b.u.coins).toBe(9000);
});
test('mistakes cost: once is good, twice poor, three times failed; a page keeps what is right', () => {
  const t = town(), a = t.enter('Ana', { table: CAFE_TABLE }, ranked(2)), wrong = () => { const j = job(t.room, a.id), w = j.w[0]; const v = w.k === 0 ? [...w.right].reverse() : [w.show.findIndex((_: string, i: number) => i !== w.right[0] && !w.off.includes(i))]; a.say({ t: 'it', do: 'answer', n: j.n, c: 0, v }); };
  a.say({ t: 'it', do: 'begin' }); for (const [slips, g] of [[1, 1], [2, 2], [3, 3]]) { next(t, a); while (job(t.room, a.id).w[0].k > 1) { solve(t.room, a); next(t, a); } const n = a.graded().length; for (let i = 0; i < slips; i++) wrong(); if (slips < 3) solve(t.room, a); expect(a.graded().length).toBe(n + 1); expect(a.graded().at(-1)!.g).toBe(g); expect(a.it().last!.why).toBeTruthy(); }
});
test('too late is one grade worse, and a client who hears nothing leaves', () => {
  const t = town(), a = t.enter('Ana', { table: CAFE_TABLE }, own()); a.say({ t: 'it', do: 'begin' }); t.wait(TIME + 1000); solve(t.room, a); expect(a.graded().at(-1)!.g).toBe(1); next(t, a); t.wait(TIME * 2 + 1500); expect(a.graded().at(-1)!.g).toBe(3); expect(a.it().on).toBe(false);
});
test('an answer for an old task, a strange one or a second one does nothing', () => {
  const t = town(), a = t.enter('Ana', { table: CAFE_TABLE }, own()); a.say({ t: 'it', do: 'begin' }); const j = job(t.room, a.id);
  for (const m of [{ n: j.n - 1, c: 0, v: j.w[0].right }, { n: j.n, c: 5, v: [0] }, { n: j.n, c: '__proto__', v: [0] }, { n: j.n, c: 0, v: [0, 0, 1, 2] }, { n: j.n, c: 0, v: [9, 1, 2, 3] }, { n: j.n, c: 0, v: 'x' }, { n: j.n, c: 0 }]) a.say({ t: 'it', do: 'answer', ...m }); expect(a.graded()).toHaveLength(0); expect(j.w[0].wrong).toBe(0);
  solve(t.room, a); const had = a.u.coins; a.say({ t: 'it', do: 'answer', n: j.n, c: 0, v: j.w[0].right }); expect(a.u.coins).toBe(had); expect(a.graded()).toHaveLength(1);
});
test('no message to the browser carries a solution, whatever the kind', () => {
  const t = town(), a = t.enter('Ana', { table: CAFE_TABLE }, ranked(4)), kinds = new Set<number>(); a.say({ t: 'it', do: 'begin' });
  for (let i = 0; i < 40; i++) {
    next(t, a); const m = a.it(), j = job(t.room, a.id); kinds.add(m.task!.k); for (const k of Object.keys(m.task!)) expect(['n', 'k', 'left', 'w']).toContain(k);
    m.task!.w.forEach((w, c) => { for (const k of Object.keys(w)) expect(['k', 'who', 'ask', 'mood', 'show', 'look', 'off', 'kept', 'wrong']).toContain(k); if (w.k > 0) expect(JSON.stringify(m)).not.toContain(JSON.stringify(j.w[c].why).slice(1, -1)); }); solve(t.room, a);
  }
  expect([...kinds].sort()).toEqual([0, 1, 2, 3]);
});
test('rank 1 builds pages and now and then tries what comes next; work pays by the clock, not by speed', () => {
  const t = town(), a = t.enter('Ana', { table: CAFE_TABLE }, { ...own(), coins: 0 }), got: [number, boolean][] = []; a.say({ t: 'it', do: 'begin' }); const from = t.now();
  for (let i = 0; i < 24; i++) { next(t, a); got.push([a.it().task!.k, !!a.it().task!.taste]); solve(t.room, a); } expect(got.slice(0, 6)).toEqual([[0, false], [0, false], [1, true], [0, false], [0, false], [1, true]]);
  const min = (t.now() - from) / 60_000; expect(a.u.coins).toBeLessThanOrEqual((min + 0.5) * 98 * 1.4 + 24); expect(a.u.coins).toBeGreaterThan(min * 98 * 0.9);
});
test('getting up in the middle is poor work without pay; a lost connection is not', () => {
  const t = town(), a = t.enter('Ana', { table: CAFE_TABLE }, own()); a.say({ t: 'it', do: 'begin' }); t.wait(5000); const had = a.u.coins; a.say({ t: 'stand' }); t.wait(500); expect(a.graded().at(-1)).toMatchObject({ g: 2, den: 0 }); expect(a.u.coins).toBe(had); expect((t.room as any).online.desks.size).toBe(0);
  const b = t.enter('Bojan', { table: CAFE_TABLE, seat: 1 }, own()); b.say({ t: 'it', do: 'begin' }); t.wait(3500); b.close(); t.wait(4000); b.hi(); t.wait(500); expect(b.it().task!.left).toBeGreaterThan(TIME - 8000); b.close(); t.wait(20_000); expect((t.room as any).online.desks.size).toBe(0); expect(b.graded()).toHaveLength(0);
});
test('a team: four pieces in three minutes, one from each, bring the rhythm; one alone gets nothing', () => {
  const t = town(), hub = { coins: 5000, work: { ...own().work!, hub: 9e12 } }, a = t.enter('Ana', INNO, { ...structuredClone(hub), xp: xpFor(21) }), b = t.enter('Bojan', INNO, structuredClone(hub)), crews = (p: Man) => p.all('crews').at(-1)!;
  b.say({ t: 'it', do: 'team', c: 0 }); expect(b.notes()).toContain(`ниво ${CREW.from}`); a.say({ t: 'it', do: 'team', c: 0 }); expect(a.u.coins).toBe(4900); b.say({ t: 'it', do: 'team' }); b.say({ t: 'it', do: 'team', c: crews(b).list[0].id }); expect(crews(b).list[0].names).toEqual(['Ana', 'Bojan']); expect(b.u.coins).toBe(4900);
  b.say({ t: 'it', do: 'team', c: crews(b).list[0].id }); expect(b.u.coins).toBe(4900);
  const desk = HUB_TABLES[4]; [a, b].forEach((p, i) => { Object.assign(p.l.p, { table: desk.id, seat: i, x: desk.seats[i].x, y: desk.seats[i].y, laptop: true }); }); a.say({ t: 'it', do: 'begin' }); for (let i = 0; i < 4; i++) { next(t, a); solve(t.room, a); } expect(a.it().crew).toMatchObject({ n: 0, rhythm: false });
  b.say({ t: 'it', do: 'begin' }); for (let i = 0; i < 2; i++) for (const p of [a, b]) { next(t, p); solve(t.room, p); } t.wait(600); expect(a.it()).toMatchObject({ crew: { rhythm: true }, bonus: { team: 10 } }); t.wait(CREW.time + 1000); expect(a.it().bonus.team).toBe(0);
  a.say({ t: 'it', do: 'team', c: -1 }); expect(a.it().crew).toBeUndefined();
});
test('what is kept: old files as before, new fields survive, nonsense does not', () => {
  expect(cleanWork({ r: [1] })).not.toHaveProperty('hub'); expect(cleanWork({ hub: 'x' })).not.toHaveProperty('hub'); expect(cleanWork({ hub: 1e12 })!.hub).toBe(1e12); expect(cleanNow({ d: 5 })).toEqual({ d: 5, w: 0, a: 0, n: 0, r: 0, wk: 0, wm: 0 }); expect(cleanNow({ d: 5, p: 5, i: 5 })).toMatchObject({ p: 5, i: 5 }); expect(cleanNow({ d: 5, p: -1 })).not.toHaveProperty('p');
});
test('nonsense from a browser does nothing', () => {
  const t = town(), a = t.enter('Ana', { table: CAFE_TABLE }); for (const m of [{}, { do: 'x' }, { do: 'answer' }, { do: 'tool' }, { do: 'tool', c: {}, v: {} }, { do: 'team', c: 'x' }, { do: 'stop' }, { do: 'month' }]) a.say({ t: 'it', ...m }); expect(a.u.coins).toBe(300);
});
