import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { cleanLaw } from '../server/law.js';
import { Purses, type Kept } from '../server/purse.js';
import { Room } from '../server/room.js';
import { parkedCars, PATROL } from '../shared/cars.js';
import { DAY } from '../shared/clock.js';
import { age, away, bailNow, bailOf, cleanBills, comes, costs, hunted, left, parted, paper, saw, sentenced, tidy, toneOf, untilOf, urgent, when, written, type LawTold } from '../shared/law.js';
import { xpFor } from '../shared/levels.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { freeSpot, GATE, inPrison, out, PRISON, prisonSpot, shut } from '../shared/station.js';
import type { Bill } from '../shared/streets.js';
import { blocked, buildWorld, OX, OY, SPAWN } from '../shared/world.js';

const world = buildWorld(), T0 = Date.UTC(2027, 0, 12, 9), HOUR = 3_600_000, MIN = 60_000, table = world.tables.find((t) => t.cafe === PRISON)!;
/* ---------- papers ---------- */
const parking = () => written(60, 'Казна за паркинг, Маршал Тито');
/** What it costs after so many days in town, looked at every hour. */
const after = (days: number, level: number, b: Bill = saw(parking(), T0, level)) => { for (let h = 0; h <= days * 24; h++) b = age(b, T0 + h * HOUR, level); return b; };

test('a fine grows from the day it was seen: 54, 60, 75, 90, 120 and never more', () => {
  expect([0, 2, 4, 6, 8, 400].map((d) => after(d, 12).den)).toEqual([54, 60, 75, 90, 120, 120]); expect(hunted(after(6.9, 12), T0 + 6.9 * DAY)).toBe(false); expect(hunted(after(7, 12), T0 + 7 * DAY)).toBe(true);
  expect([0, 1.9, 2, 6, 10, 14].map((d) => after(d, 9).den)).toEqual([54, 54, 60, 75, 90, 120]); // twice the time below level 10
  expect(after(400, 4)).toMatchObject({ den: 90, step: 3 }); expect(after(400, 4).due).toBeUndefined(); const grown = age(after(400, 4), T0, 5); expect(grown.due).toBe(T0 + 4 * DAY);
  expect(after(6, 12, saw(written(80, 'Пајакот ти ја однесе колата'), T0, 12))).toMatchObject({ den: 80, k: 1 }); expect(after(400, 12, saw(written(80, 'Пајакот ти ја однесе колата'), T0, 12)).den).toBe(88);
});
test('nobody who has not seen it owes more, and an absence is no trap', () => {
  expect(after(100, 12, parking())).toMatchObject({ den: 54, step: 0 });
  const b = after(6, 12), back = T0 + 66 * DAY, c = away(b, back, 60 * DAY); expect(c.due! - back).toBeGreaterThanOrEqual(24 * HOUR); expect(age(c, back, 12).den).toBe(90);
  const w = after(8, 12), late = away(w, back, 58 * DAY); expect(hunted(late, back)).toBe(false); expect(hunted(late, back + DAY)).toBe(true);
  // A night counts; whoever comes every other day only gets the extra time once for each step
  expect(away(b, T0 + 6.5 * DAY, 12 * HOUR)).toBe(b); let q = saw(parking(), T0, 12), t = T0; for (let i = 0; i < 40; i++) { t += 47 * HOUR; q = away(q, t, 47 * HOUR); for (let m = 0; m <= 4; m++) q = age(q, t + m * 0.5 * HOUR, 12); t += 2 * HOUR; } expect(q.step).toBe(4);
});
test('a part of at least a tenth; from a quarter on it brings three days, three times', () => {
  const b = after(2, 12); expect(parted(b, 5, T0)).toBeNull(); expect(parted(b, 60, T0)).toBeNull(); expect(parted(b, 6.5, T0)).toBeNull(); expect(parted(b, 6, T0)).toMatchObject({ den: 54, due: b.due });
  let q: Bill = { ...b, den: 1000, first: 1000 }; for (let i = 1; i <= 3; i++) { const n = parted(q, Math.ceil(q.den / 4), T0)!; expect(n.due! - q.due!).toBe(3 * DAY); q = n; } expect(parted(q, Math.ceil(q.den / 4), T0)!.due).toBe(q.due);
  const w = parted(after(8, 12), 30, T0 + 8 * DAY)!; expect(w.den).toBe(90); expect(hunted(w, T0 + 10.9 * DAY)).toBe(false); expect(hunted(w, T0 + 11.1 * DAY)).toBe(true); expect(costs(0, parted(b, 30, T0)!.first!, 4)).toBe(60);
});
test('papers from before begin fresh at the old amount, and no denar gets lost', () => {
  const [b] = cleanBills([{ den: 60, what: 'Казна за паркинг' }]); expect(b).toEqual({ den: 60, what: 'Казна за паркинг', k: 0, first: 60, step: 1 }); expect(saw(b, T0, 12).due).toBe(T0 + 3 * DAY); expect(after(100, 12, b).den).toBe(60);
  const many = cleanBills(Array.from({ length: 25 }, (_, i) => ({ den: 10 + i, what: i % 2 ? 'Казна за паркинг' : 'Доктор' }))); expect(many).toHaveLength(20); expect(many.reduce((s, q) => s + q.den, 0)).toBe(25 * 10 + 300); expect(many.filter((q) => q.k === 1)).toHaveLength(13);
  const mixed = tidy([after(8, 12), ...Array.from({ length: 20 }, parking)]); expect(mixed[0]).toMatchObject({ den: 174, step: 0 }); expect(mixed[0].at).toBeUndefined(); // the kinder one of both
  const seen = saw(parking(), T0, 12); expect(cleanBills(JSON.parse(JSON.stringify([seen])))).toEqual([seen]); expect(cleanBills([null, { den: -5 }, { den: 'x' }, 7])).toEqual([]); expect(cleanBills('x')).toEqual([]);
});
test('the words: what, how long, what comes next; a word for every colour', () => {
  expect([45_000, 12 * MIN, 200 * MIN, 62 * HOUR, 48 * HOUR].map(left)).toEqual(['45 с', '12 мин', '3 ч 20 мин', '2 д 14 ч', '2 д']); expect(when(T0 + 2 * HOUR, T0)).toBe('денес во 12:00'); expect(when(T0 + DAY, T0)).toBe('утре во 10:00'); expect(when(T0 + 3 * DAY, T0)).toBe('петок во 10:00'); expect(when(T0 + 20 * DAY, T0)).toBe('1 февруари');
  const say = (d: number, lv = 12) => comes(paper(after(d, lv)), T0 + d * DAY, 0.5); expect(say(0)).toBe('Поевтино е до утре во 10:00. Потоа е 60 ден.'); expect(say(2)).toContain('станува 75 ден'); expect(say(6)).toMatch(/120 ден и полицијата/); expect(say(8)).toContain('30 минути затвор'); expect(say(300, 4)).not.toMatch(/полиц|затвор/i);
  expect([2, 4, 6, 8].map((d) => toneOf(paper(after(d, 12)))[1])).toEqual(['', 'Порасна', 'Последна опомена', 'Потерница']); const l = [paper(after(2, 12)), paper(after(8, 12)), paper(saw(written(80, 'Доктор'), T0, 12)), paper(parking())]; expect(urgent(l, T0 + 8 * DAY).map((x) => x.i)).toEqual([3, 1, 0, 2]);
});

/* ---------- the ladder ---------- */
test('caught again before the cooldown ends: 30 minutes, 2 hours, 12 hours, a day, a week; after it from the beginning', () => {
  let r: { step?: number; cool?: number } = {}, t = T0; const hours: number[] = []; for (let i = 0; i < 6; i++) { const n = sentenced(r, t); hours.push((n.full - n.from) / HOUR); expect(n.cool - n.full).toBe([3, 5, 7, 10, 14, 14][i] * DAY); r = n; t = n.cool - MIN; }
  expect(hours).toEqual([0.5, 2, 12, 24, 168, 168]); expect(sentenced(r, r.cool! + MIN).s).toBe(1);
  // Unpaid fines never bring more than twelve hours, and never wipe a worse record
  const debt = sentenced({ step: 5, cool: T0 + 14 * DAY }, T0, 3); expect(debt).toMatchObject({ s: 3, step: 5, cool: T0 + 14 * DAY }); expect(sentenced({ step: 3, cool: T0 + DAY }, T0, 3)).toMatchObject({ s: 3, step: 3 }); expect(sentenced({}, T0, 3).s).toBe(1);
});
test('the ways to a shorter one, and what bail costs', () => {
  const week = { s: 5, from: 0, full: 168 * HOUR }; expect(untilOf({ ...week, jobs: 50, lawyer: 1 }) / HOUR).toBeCloseTo(67.2); expect(untilOf(week) / HOUR).toBeCloseTo(151.2); expect(untilOf({ ...week, fought: 1 })).toBe(week.full);
  expect(bailOf(1, 20_000)).toBe(5000); expect(bailOf(1, 9_000_000)).toBe(180_000); expect(bailNow({ s: 1, from: 0, full: HOUR / 2, fought: 1 }, 0, HOUR / 4)).toBe(2500);
});
test('what is in the file is believed only as far as it can be', () => {
  const term = { s: 2, most: 5, from: T0, full: T0 + 2 * HOUR, until: T0 + 1.8 * HOUR, why: 'x', step: 2, cool: T0 + 5 * DAY }; expect(cleanLaw(term, T0)).toEqual(term); expect(cleanLaw({ ...term, races: [1], name: 4 }, T0)).toMatchObject({ races: [1], name: 4 });
  expect(cleanLaw({ ...term, full: T0 + 900 * DAY, until: T0 + 900 * DAY }, T0)!.until).toBe(T0 + 8 * DAY); expect(cleanLaw({ s: 9, from: 1, full: 2, until: 2 }, T0)).toEqual({}); expect(cleanLaw({ s: 1, until: T0 * 2 }, T0)).toEqual({}); expect(cleanLaw([], T0)).toBeUndefined(); expect(cleanLaw('x', T0)).toBeUndefined();
});

/* ---------- the room ---------- */
test('the room holds whoever is inside, has a table to play at, and visitors walk in', () => {
  for (let n = 0; n < 12; n++) { const s = prisonSpot(n); expect(inPrison(s.x, s.y)).toBe(true); expect(blocked(world, s.x, s.y), `${n}`).toBe(false); } expect(blocked(world, freeSpot().x, freeSpot().y)).toBe(false); expect(inPrison(freeSpot().x, freeSpot().y)).toBe(false);
  const step = 0.25, walk = () => { const s = prisonSpot(0), key = (x: number, y: number) => `${Math.round(x / step)},${Math.round(y / step)}`, seen = new Set([key(s.x, s.y)]), todo: [number, number][] = [[s.x, s.y]]; while (todo.length && seen.size < 9000) { const [x, y] = todo.pop()!; for (const [a, b] of [[step, 0], [-step, 0], [0, step], [0, -step]]) { const k = key(x + a, y + b); if (seen.has(k) || blocked(world, x + a, y + b)) continue; seen.add(k); todo.push([x + a, y + b]); } } return [...seen].map((k) => k.split(',').map((v) => Number(v) * step)); };
  expect(walk().some(([x, y]) => !inPrison(x, y))).toBe(true); shut.add(GATE); const inside = walk(); shut.delete(GATE); expect(inside.every(([x, y]) => inPrison(x, y) || Math.hypot(x - out(11.2, 2.4)[0] - OX, y - out(11.2, 2.4)[1] - OY) < 1.2)).toBe(true); expect(inside.length).toBeGreaterThan(400);
  expect(table.seats.every((s) => inPrison(s.x, s.y))).toBe(true); expect(world.tables[table.id]).toBe(table);
});

/* ---------- in town ---------- */
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
let clock = T0;
const secret = (n: string) => `purse-${n}`.padEnd(24, 'x');
function town(file?: string, dice = () => 0.3) {
  clock += 30 * DAY; const room = new Room('a', () => {}, () => [], () => clock, dice); room.purses = new Purses(file, () => clock);
  const enter = (name: string, set: Partial<Kept> = {}, extra = {}) => {
    const c = new Fake(), hello = (more = {}) => room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [], x: SPAWN.x, y: SPAWN.y, ...extra, ...more })), u = () => room.purses.open(secret(name)); Object.assign(u(), { xp: u().xp || xpFor(12), ...set }); hello();
    const say = (m: object, ms = 1000) => { clock += ms; room.message(c, JSON.stringify(m)); };
    return { c, id: c.last('welcome')!.id, say, u, law: () => c.last('law')! as LawTold, me: () => room.players().find((p) => p.id === c.last('welcome')!.id)!, notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | '), see: () => { const l = c.last('law')!; l.bills.forEach((b, i) => { if (b.fresh) say({ t: 'law', do: 'seen', i, v: b.den }); }); }, bye: () => room.message(c, JSON.stringify({ t: 'bye' })) };
  };
  /** Everybody here is awake all the time. */
  const run = (ms: number, l: { say(m: object, ms?: number): void }[] = [], step = 30_000) => { for (let i = 0; i < ms; i += step) { clock += step; for (const a of l) a.say({ t: 'reach', near: false }, 0); room.tick(); } };
  const jail = (a: { id: string }, why = 'Неплатена казна', opt = {}) => (room as any).law.sentence(a.id, why, opt);
  return { room, enter, run, jail };
}
type Who = ReturnType<ReturnType<typeof town>['enter']>;
/** Somebody whose fine has a warrant, after ten minutes of play. */
const warrant = (): Bill[] => [{ den: 120, what: 'Казна за паркинг', k: 0, first: 60, step: 4, at: clock - 8 * DAY }];

test('a fine is a paper with a date only once it was on the screen; paying asks for the amount that was shown', () => {
  const { room, enter, run } = town(), a = enter('Ana', { coins: 300 }); (room as any).bill((room as any).locals.get(a.id), 60, 'Казна за паркинг'); expect(a.law().bills).toEqual([{ den: 54, what: 'Казна за паркинг', k: 0, step: 0, fresh: true }]);
  run(3 * DAY, [a], HOUR); expect(a.law().bills[0]).toMatchObject({ den: 54, fresh: true }); a.see(); expect(a.law().bills[0]).toMatchObject({ den: 54, due: clock + DAY, next: 60 }); run(DAY, [a], HOUR); expect(a.law().bills[0]).toMatchObject({ den: 60, step: 1, next: 75 });
  a.say({ t: 'law', do: 'pay', i: 0, v: 54 }); expect(a.u().coins).toBe(300); a.say({ t: 'law', do: 'part', i: 0, v: 60, den: 5 }); expect(a.u().coins).toBe(300); a.say({ t: 'law', do: 'part', i: 0, v: 60, den: 15 }); expect(a.u().coins).toBe(285); expect(a.law().bills[0].den).toBe(45);
  a.say({ t: 'law', do: 'pay', i: 0, v: 45 }); expect(a.u().coins).toBe(240); expect(a.law().bills).toEqual([]); expect(room.chest.read().from.tickets).toBe(60);
  a.u().bills = cleanBills([{ den: 60, what: 'Казна за паркинг' }]); a.say({ t: 'pay', what: 'bills' }); expect(a.u().coins).toBe(180); expect(a.law().bills).toEqual([]); for (const m of [{ do: 'pay' }, { do: 'part', i: 0 }, { do: 'tap', v: 'x' }, { do: 'vouch' }, { do: 'answer', v: 2 }, { do: 'bail' }, {}]) a.say({ t: 'law', ...m }); expect(a.law().in).toBeUndefined();
});
test('the officer comes after ten minutes, never at the door; paying or working ends it', () => {
  const { enter, run } = town(), a = enter('Ana', { coins: 300, bills: warrant() }); run(9 * MIN, [a]); expect(a.law().ask).toBeUndefined(); run(1.5 * MIN, [a]); expect(a.law().ask).toMatchObject({ by: 'Полицаец Трајче', den: 120, work: true }); expect(a.c.last('guests')!.g.some((g) => g.name === 'Полицаец Трајче')).toBe(true);
  a.say({ t: 'law', do: 'answer', v: 1 }); expect(a.law().ask).toBeUndefined(); expect(a.law().bills[0]).toMatchObject({ work: true }); run(5 * HOUR, [a]); expect(a.law().ask).toBeUndefined(); expect(a.law().in).toBeUndefined(); for (let i = 0; i < 20 * 120 && !a.law().ask; i++) run(MIN / 2, [a]); expect(a.law().ask).toBeDefined();
  a.say({ t: 'law', do: 'answer', v: 0 }); expect(a.u().coins).toBe(180); expect(a.law()).toMatchObject({ bills: [] }); expect(a.law().in).toBeUndefined();
  // Whoever is busy, away from the screen or below level 5 is left alone
  const s = town(), b = s.enter('Boro', { bills: warrant() }), k = s.enter('Kid', { xp: xpFor(4), bills: [{ ...warrant()[0], step: 3, den: 90 }] }); s.run(HOUR); expect(b.law().ask).toBeUndefined(); s.run(HOUR, [k]); expect(k.law().ask).toBeUndefined();
});
test('only a no brings somebody in: 30 minutes, and the fine never brings the police again', () => {
  const { enter, run, room } = town(), a = enter('Ana', { coins: 50, bills: warrant() }); run(10.5 * MIN, [a]); a.say({ t: 'law', do: 'answer', v: 0 }); expect(a.notes()).toContain('Ти требаат 120'); a.say({ t: 'law', do: 'answer', v: 2 });
  const l = a.law(); expect(l.in).toMatchObject({ s: 1, full: clock + 30 * MIN, until: clock + 27 * MIN }); expect(l.began).toBe(true); expect(inPrison(a.me().x, a.me().y)).toBe(true); expect(l.at).toBeDefined(); expect(a.me().vest).toBe(true); expect(l.bills).toMatchObject([{ den: 120, k: 2 }]); expect(a.u().work!.o[9]).toBe(clock + 7 * DAY);
  run(28 * MIN, [a]); expect(a.law().in).toBeUndefined(); expect(a.law().over).toBe(true); expect(a.me().vest).toBeUndefined(); expect(a.law().cool).toBe(l.in!.full + 3 * DAY); expect(a.law().worse).toBe(2); run(20 * DAY, [a], HOUR); expect(a.law().ask).toBeUndefined(); expect(a.law().bills[0].den).toBe(120);
  // A fifth of every wage goes to it, until nothing is left
  const law = (room as any).law; expect(law.earned(a.id, 100, 'prolet')).toBe(80); expect(a.law().bills[0].den).toBe(100); expect(law.earned(a.id, 1000, 'prolet')).toBe(900); expect(a.law().bills).toEqual([]); expect(law.earned(a.id, 100, 'prolet')).toBe(100);
});
test('silence counts only for whoever had the page in front of them', () => {
  const { enter, run } = town(), a = enter('Ana', { bills: warrant() }), ask = () => a.c.got.filter((m) => m.t === 'law' && m.ask).length; run(12 * MIN, [a]); expect(ask()).toBeGreaterThan(0); run(12 * HOUR, [a]); expect(a.law().in).toBeUndefined(); // never shown
  for (let i = 0; i < 400 && !a.law().in; i++) { run(MIN, [a]); if (a.law().ask) a.say({ t: 'law', do: 'seen' }); } expect(a.law().in).toMatchObject({ s: 1 });
  const t = town(), b = t.enter('Boro', { bills: warrant() }); t.run(10.5 * MIN, [b]); expect(b.law().ask).toBeDefined(); t.room.closed(b.c); clock += 3000; const again = t.enter('Boro'); t.run(5 * MIN, [again]); expect(again.law().in).toBeUndefined(); expect(again.law().ask).toBeUndefined();
});
test('working for the town takes half as much again off the fine, and the clock stands still that day', () => {
  const { room, enter } = town(), a = enter('Ana', { bills: [{ ...saw(written(200, 'Бегство од полиција'), clock, 12) }] }); const due = a.law().bills[0].due!; a.say({ t: 'law', do: 'work', i: 0, v: 180 }); expect(a.law().bills[0].work).toBe(true); const earned = (den: number, c = 'town') => (room as any).law.earned(a.id, den, c);
  expect(earned(80, 'prolet')).toBe(80); expect(earned(80)).toBe(0); expect(a.law().bills[0]).toMatchObject({ den: 60, due: due + DAY }); expect(earned(20)).toBe(0); expect(a.law().bills[0].due).toBe(due + DAY); expect(earned(80)).toBe(60); expect(a.law().bills).toEqual([]);
});
test('inside one talks, plays without a stake and is visited; nothing else, and everything comes back afterwards', () => {
  const { enter, run, jail } = town(), a = enter('Ana', { coins: 500 }), v = enter('Vera', { coins: 500 }); a.say({ t: 'sit', table: 0, mic: false }); jail(a, 'Проба'); expect(a.me()).toMatchObject({ table: null }); const spot = { x: a.me().x, y: a.me().y };
  a.say({ t: 'move', x: SPAWN.x, y: SPAWN.y, d: 0, m: false }); expect(a.me()).toMatchObject(spot); for (const m of [{ t: 'sit', table: 0 }, { t: 'board', c: PATROL.id }, { t: 'work', k: 'waiter' }, { t: 'race', n: 0 }, { t: 'act', what: 'money', to: v.id, den: 100 }, { t: 'give', to: 'town', den: 20 }, { t: 'something new' }]) a.say(m, 3000);
  expect([a.me().table, a.me().car ?? null]).toEqual([null, null]); expect(a.u().coins).toBe(500); expect(a.notes()).toMatch(/Во затвор си\. Слободно: денес во/); a.say({ t: 'chat', scope: 'all', text: 'здраво од овде' }); expect(v.c.last('chat')!.text).toBe('здраво од овде'); a.say({ t: 'phone', do: 'call', to: v.id }); expect(v.c.last('phone')).toBeDefined(); a.say({ t: 'phone', do: 'end' });
  a.say({ t: 'sit', table: table.id, mic: false }); expect(a.me().table).toBe(table.id); a.say({ t: 'tabla', do: 'open', stake: 50 }, 3000); expect(a.me().tabla).toBeUndefined(); a.say({ t: 'tabla', do: 'open', stake: 0 }); expect(a.me().tabla).toBe(1);
  const s = prisonSpot(3); v.say({ t: 'move', ...s, d: 0, m: false }); v.say({ t: 'sit', table: table.id, mic: false }); v.say({ t: 'tabla', do: 'open', stake: 0 }); expect(v.me().table).toBe(table.id); v.say({ t: 'stand' }); v.say({ t: 'move', x: SPAWN.x, y: SPAWN.y, d: 0, m: false }); expect(inPrison(v.me().x, v.me().y)).toBe(false);
  run(30 * MIN, [a]); a.say({ t: 'stand' }); a.say({ t: 'move', x: SPAWN.x, y: SPAWN.y, d: 0, m: false }); expect(inPrison(a.me().x, a.me().y)).toBe(false);
});
test('a sentence survives a restart of the server and a new page, and ends by itself while they are away', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'law-')), 'purses.json'); const one = town(file), a = one.enter('Ana'); one.jail(a, 'Проба'); one.run(5 * MIN, [a]); const { until, full } = a.law().in!; one.room.purses.save(); const now = clock;
  const two = town(file); clock = now + MIN; const b = two.enter('Ana', {}, { x: SPAWN.x, y: SPAWN.y, again: true }); expect(b.law().in).toMatchObject({ until, full }); expect(inPrison(b.me().x, b.me().y)).toBe(true); expect(b.law().at).toBeDefined(); two.room.message(b.c, JSON.stringify({ t: 'bye' })); two.room.purses.save();
  clock = now + 30 * DAY; const c = two.enter('Ana', {}, prisonSpot(0)); expect(c.law().in).toBeUndefined(); expect(c.law()).toMatchObject({ over: true, back: true }); expect(c.law().cool).toBeUndefined(); expect(inPrison(c.me().x, c.me().y)).toBe(false);
  // Written by a version that knows nothing of it: the old file loads as it was
  writeFileSync(file, JSON.stringify({ x: { coins: 5, xp: 9, drinks: [], seen: 1, bills: [{ den: 60, what: 'Казна за паркинг' }] } })); const p = new Purses(file, () => clock); expect([...p.each()][0]).toMatchObject({ coins: 5, xp: 9, bills: [{ den: 60 }] }); p.touch(); p.save(); expect(JSON.parse(readFileSync(file, 'utf8')).x.law).toBeUndefined();
});
test('work inside: one job in five minutes, five percent each, four a day; half of the pay goes to what is owed', () => {
  const { enter, jail } = town(), a = enter('Ana', { coins: 0, bills: warrant() }); jail(a, 'Проба', { most: 3 }); const before = a.law().in!.until;
  const work = (kind: number) => { a.say({ t: 'law', do: 'job', v: kind }); for (let i = 0; i < 40 && a.law().in?.task; i++) { const { show } = a.law().in!.task!, least = Math.min(...show.filter((x) => x >= 0)), v = kind === 1 ? show.indexOf(1) : kind === 0 ? show.findIndex((x) => x >= 0) : show.indexOf(least); a.say({ t: 'law', do: 'tap', v }, 300); } };
  a.say({ t: 'law', do: 'job', v: 1 }); const wrong = a.law().in!.task!.show.indexOf(0); a.say({ t: 'law', do: 'tap', v: wrong }); expect(a.law().in!.task!.n).toBe(0); for (let i = 0; i < 12; i++) a.say({ t: 'law', do: 'tap', v: a.law().in!.task!.show.indexOf(1) }, 300);
  expect(a.law().in).toMatchObject({ jobs: 1, more: 3, until: before - 1.5 * MIN }); expect(a.u().coins).toBe(100); expect(a.law().bills[0].den).toBe(20); work(0); expect(a.law().in!.jobs).toBe(1); clock += 5 * MIN; work(0); expect(a.law().in!.jobs).toBe(2); expect(a.law().bills).toEqual([]); expect(a.u().coins).toBe(280); clock += 5 * MIN; work(2); expect(a.law().in!.jobs).toBe(3);
});
test('bail after a quarter, a lawyer once, and an envelope that can go wrong', () => {
  const { enter, jail } = town(), a = enter('Ana', { coins: 20_000 }); jail(a, 'Проба'); const { bail, lawyer, until } = a.law().in!; expect(lawyer).toBe(1500); a.say({ t: 'law', do: 'bail', v: bail }); expect(a.law().in).toBeDefined(); a.say({ t: 'law', do: 'lawyer', v: 1000 }); expect(a.u().coins).toBe(20_000);
  a.say({ t: 'law', do: 'lawyer', v: lawyer }); expect(a.law().in!.until).toBe(until - 6 * MIN); expect(a.law().in!.lawyer).toBeUndefined(); clock += 8 * MIN; a.say({ t: 'law', do: 'see' }); const cool = a.u().law!.cool; a.say({ t: 'law', do: 'bail', v: a.law().in!.bail }); expect(a.law()).toMatchObject({ over: true, cool }); expect(a.law().in).toBeUndefined();
  const g = town(undefined, () => 0.99), b = g.enter('Boro', { coins: 20_000 }); g.jail(b, 'Проба'); b.say({ t: 'law', do: 'guard', v: b.law().in!.guard }); expect(b.law().in).toMatchObject({ s: 2, worse: 12 }); const h = town(undefined, () => 0.6), c = h.enter('Cane', { coins: 20_000 }); h.jail(c, 'Проба'); c.say({ t: 'law', do: 'guard', v: c.law().in!.guard }); expect(c.u().coins).toBe(20_000); expect(c.law().in).toMatchObject({ s: 1 }); expect(c.law().in!.guard).toBeUndefined();
});
test('from twelve hours on a friend can get somebody out for 45 minutes: everything but work and the wheel', () => {
  const { enter, run, jail } = town(), rec = { law: { step: 2, cool: clock + 40 * DAY } }, a = enter('Ana', rec), v = enter('Vera'); jail(a, 'Проба', { most: 3 }); expect(a.law().in).toMatchObject({ s: 3, leaveAt: 0 }); const until = a.law().in!.until;
  a.say({ t: 'law', do: 'leave', id: v.id }); expect(v.law().vouch).toMatchObject({ id: a.id, name: 'Ana' }); v.say({ t: 'law', do: 'vouch', id: a.id, v: 1 }); expect(a.law().in!.out).toBe(clock + 45 * MIN); expect(a.me().vest).toBeUndefined();
  a.say({ t: 'move', x: SPAWN.x, y: SPAWN.y, d: 0, m: false }); expect(inPrison(a.me().x, a.me().y)).toBe(false); a.say({ t: 'sit', table: 0, mic: false }); expect(a.me().table).toBe(0); a.say({ t: 'stand' }); a.say({ t: 'race', n: 0 }, 3000); expect(a.notes()).toContain('без волан');
  const c = parkedCars()[3]; a.say({ t: 'move', x: c.x + 1.6, y: c.y, d: 0, m: false }); a.say({ t: 'board', c: c.id }); expect(a.me().car ?? null).toBeNull(); const again = enter('Ana', {}, { x: SPAWN.x, y: SPAWN.y, again: true }); expect(inPrison(again.me().x, again.me().y)).toBe(false);
  run(41 * MIN, [again]); expect(again.notes()).toContain('пет минути'); run(5 * MIN, [again]); expect(inPrison(again.me().x, again.me().y)).toBe(true); expect(again.law().in!.until).toBe(until); again.say({ t: 'law', do: 'leave', id: v.id }); expect(again.notes()).toContain('Пак можеш'); expect(v.law().vouch).toBeUndefined();
});
test('an officer on duty sees how many, asks only who stands right here, and is paid once a day for the same one', () => {
  const { enter, run } = town(), cop = enter('Cop', {}, { x: PATROL.x + 1.6, y: PATROL.y }), a = enter('Ana', { coins: 500, bills: warrant() }); cop.say({ t: 'board', c: PATROL.id }); run(11 * MIN, [cop, a]); expect(cop.law().duty).toEqual({ n: 1 }); expect(a.law().ask).toBeUndefined(); // too far away, and nobody else comes while a player is on duty
  cop.say({ t: 'law', do: 'check', id: a.id }); expect(a.law().ask).toBeUndefined(); a.say({ t: 'move', x: PATROL.x + 5, y: PATROL.y, d: 0, m: false }); run(MIN, [cop, a]); expect(cop.law().duty).toMatchObject({ near: { id: a.id, name: 'Ana' } }); cop.say({ t: 'law', do: 'check', id: a.id }); expect(a.law().ask).toMatchObject({ by: 'Cop', den: 120 });
  const had = cop.c.got.filter((m) => m.t === 'graded').length; a.say({ t: 'law', do: 'answer', v: 0 }); expect(cop.c.got.filter((m) => m.t === 'graded')).toHaveLength(had + 1); expect(cop.notes()).toContain('Ana ја плати казната'); run(MIN, [cop, a]); expect(cop.law().duty).toBeUndefined();
});
test('what is left does not take the wheel away, three unpaid papers do', () => {
  const c = parkedCars()[3], at = { x: c.x + 1.6, y: c.y }, { enter } = town(), l = (k: 0 | 2): Bill[] => Array.from({ length: 3 }, () => ({ den: 50, what: 'Казна', k, first: 50, step: 0 })), a = enter('Ana', { bills: l(0) }, at) as Who; a.say({ t: 'board', c: c.id }); expect(a.me().car ?? null).toBeNull(); expect(a.notes()).toMatch(/3 неплатени/); a.u().bills = l(2); a.say({ t: 'board', c: c.id }); expect(a.me().car).toBe(c.id);
});
