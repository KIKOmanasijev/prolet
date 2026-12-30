import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { Careers, cleanWork } from '../server/career.js';
import { cleanFirm } from '../server/firms.js';
import { Purses, type Kept } from '../server/purse.js';
import { Room } from '../server/room.js';
import { cleanStanding } from '../server/standing.js';
import { CAREERS, RANKS } from '../shared/careers.js';
import { SHOWN } from '../shared/cars.js';
import { dayOf, weekOf } from '../shared/clock.js';
import { TIERS } from '../shared/economy.js';
import { tradeIn } from '../shared/garage.js';
import { NAMES } from '../shared/jobs.js';
import { xpFor } from '../shared/levels.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { belongings, changeCost, CODE, DIARY, entryText, freePoints, HAVE, HIST, markOf, namedAt, NAMES_OF, PARTS, PERK, PERKS, pointsAt, reached, standing, thinned, tipOf, worthOf, type Dot, type Person, type Place } from '../shared/standing.js';
import { dotsOf, lineOf, tipText } from '../src/standing.js';

const T0 = Date.UTC(2026, 11, 30, 9), D = 86_400_000, day = dayOf(T0), week = weekOf(day), ranks = (o: Record<string, number>) => CAREERS.map((c) => o[c] ?? 0);
const person = (o: Partial<Person> = {}): Person => ({ coins: 300, xp: 0, ...o }), kiosk: Place = { kind: 1, rep: 1.05, ups: 0, share: 1, till: 0, owe: 0 };

test('the example of the plan has 530, nine million alone 297, and somebody new a valid beginning', () => {
  const place = 45_000 * (0.6 + 0.3 * 1.05), u = person({ coins: 400_000 - place, xp: xpFor(30), work: { r: ranks({ prolet: 7, town: 4, taxi: 3 }), t: [] }, given: [[week, 3000]], served: Object.fromEntries(Array.from({ length: 22 }, (_, i) => [String(i), day])) });
  const s = standing(u, [kiosk], day, week); expect(s.parts).toEqual([195, 117, 70, 110, 38]); expect(Math.abs(s.all - 530)).toBeLessThanOrEqual(1);
  expect(standing(person({ coins: 9_000_000 }), [], day, week).all).toBe(297); expect(standing(person(), [], day, week)).toEqual({ parts: [0, 0, 0, 0, 0], all: 0, worth: 300 }); expect(standing(person({ coins: 0, bills: [{ den: 500 }] }), [], day, week)).toMatchObject({ all: 0, worth: -500 });
  const most = standing(person({ coins: 1e9, xp: 1e9, work: { r: CAREERS.map(() => 10), t: [] }, given: [[week, 1e6]], served: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`p${i}`, day])) }), [1.3, 1.3, 1.3].map((rep) => ({ ...kiosk, rep })), day, week); expect(most.all).toBe(1000); expect(PARTS.reduce((a, p) => a + p.most, 0)).toBe(1000);
  expect([0, 149, 150, 300, 450, 600, 750, 900, 1000].map(namedAt)).toEqual([0, 0, 1, 2, 3, 4, 5, 6, 6]);
});
test('what somebody has: everything once, what is owed below zero', () => {
  const u = person({ coins: 1000, car: SHOWN[0].color, bills: [{ den: 60 }], work: { r: [], t: [2, 0, 1] } }), l = belongings(u, [{ kind: 0, rep: 1, ups: 1, share: 0.5, till: 200, owe: 100 }]);
  expect(l).toEqual([1000, Math.round(0.5 * (12_000 * 0.9 + 480 + 200)), tradeIn(SHOWN[0].color), 1500 + 2000 + 1500, -110, 0, 0, 0]); expect(l).toHaveLength(HAVE.length); expect(worthOf(u, [])).toBe(1000 + tradeIn(SHOWN[0].color) + 5000 - 60); expect(belongings({ ...u, home: [60_000, 30_000] }, []).slice(5, 7)).toEqual([60_000, -30_000]);
});
test('people and gifts are forgotten after a while, a kind word makes that later', () => {
  const at = (o: Partial<Person>) => standing(person(o), [], day, week).parts; expect(at({ served: { 1: day - 29, 2: day - 30, pabc: day } })[3]).toBe(20); expect(at({ served: { 2: day - 30 }, perk: [0, 1, 0] })[3]).toBe(5);
  expect(at({ given: [[week - 13, 5000], [week - 12, 2550]] })[4]).toBe(50);
});
test('the advice is one thing that can be done, and changes with the person', () => {
  const tip = (o: Partial<Person>, places: Place[] = []) => tipOf(person(o), places, day, week), all = Object.fromEntries(NAMES.map((_, i) => [String(i), day])), full = { ...all, pa: day, pb: day, pc: day, pd: day, pe: day }, given: [number, number][] = [[week, 1e6]], work = (r: number, s: number) => ({ r: ranks({ prolet: r }), s: ranks({ prolet: s * 100 }), t: [], on: [0] });
  expect(tip({})).toEqual({ what: 'people', gain: 5 }); expect(tip({ served: all, given }).what).toBe('friends'); expect(tip({ served: full, coins: 5000 }).what).toBe('give'); expect(tip({ served: full, coins: 400 }).what).not.toBe('give');
  expect(tip({ served: full, given, coins: 1e7, work: work(1, 9) })).toMatchObject({ what: 'exam', c: 0, n: 2 }); expect(tip({ served: full, given, coins: 1e7, work: work(2, 9) })).toMatchObject({ what: 'rank', c: 0, n: 3 });
  expect(tip({ served: full, given, coins: 20_000, xp: xpFor(12) }).what).toBe('place'); expect(tip({ served: full, given, coins: 20_000, xp: xpFor(12) }, [kiosk]).what).not.toBe('place'); expect(tip({ served: full, given, coins: 1e9 }).what).toBe('top');
  for (const what of ['people', 'friends', 'give', 'exam', 'rank', 'place', 'name', 'money', 'top'] as const) expect(tipText({ what, gain: 1, c: 0, n: 2 })).toMatch(/^[\u0400-\u04ff\d„][^a-zA-Z]+[.]$/);
});
test('points come every fifth level, never all thirty, and the whole change costs at most ten thousand', () => {
  expect([1, 4, 5, 9, 10, 119, 120].map(pointsAt)).toEqual([0, 0, 1, 1, 2, 23, 24]); expect(freePoints({ xp: xpFor(20), perk: [1, 2, 0] })).toBe(1); expect(changeCost([1, 0, 0])).toBe(500); expect(changeCost([10, 10, 4])).toBe(PERK.most); expect(PERKS).toHaveLength(PERK.lines);
});
test('two months day by day, before that week by week, and never more than there is room for', () => {
  let l: Dot[] = []; for (let d = 1; d <= 1500; d++) l = thinned([...l, [d, d]], d); expect(l.length).toBeLessThanOrEqual(HIST.most); expect(l.slice(-60).map(([d]) => d)).toEqual(Array.from({ length: 60 }, (_, i) => 1441 + i)); for (let i = 1; i < l.length - 60; i++) expect(l[i][0] - l[i - 1][0]).toBe(7);
});
test('everything one can reach fits into the diary, has words, and is told apart', () => {
  const u = person({ coins: 1e9, xp: 1e9, car: SHOWN[0].color, laps: [1], given: [[week, 1e6]], work: { r: CAREERS.map(() => 10), t: [5] }, served: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`p${i}`, day])) }), places = [0, 1, 2].map((kind) => ({ ...kiosk, kind, rep: 1.3 })), l = reached(u, places, standing(u, places, day, week), day);
  expect(l.length + 2).toBeLessThanOrEqual(DIARY); expect(new Set(l.map(([c, n]) => markOf(c, n))).size).toBe(l.length); for (const [c, n] of [...l, [CODE.hello, 0], [CODE.begun, 0], [CODE.best, 900]]) expect(entryText(c, n)).toMatch(/^[^a-zA-Z]{4,}$/);
});
test('the line begins with one morning and now, and stays inside its picture', () => {
  const p = { l: 8, r: 10, t: 24, b: 22 }; for (const m of [{ hist: [[day, 300]], day, worth: 300 }, { hist: [[day - 9, -50], [day, 9000]], day, worth: 12 }] as const) { const dots = dotsOf(m as never), { at } = lineOf(dots, 520, 150, p); expect(at).toHaveLength(m.hist.length + 1); expect(at.at(-1)![0]).toBe(510); for (const [x, y] of at) { expect(x).toBeGreaterThanOrEqual(8); expect(y).toBeGreaterThanOrEqual(24); expect(y).toBeLessThanOrEqual(128); } }
});

/* ---------- in the file ---------- */
test('an old purse stays as it is, and nonsense in the new fields does no harm', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'standing-')), 'purses.json'), old = { coins: 12_345, xp: 5000, drinks: [5, 0, 0, 0, 0, 0, 0, 9], seen: 20_800, car: SHOWN[0].color, gave: 300, gifts: [20_800, 50], later: { a: 1 } }; writeFileSync(file, JSON.stringify({ a: old }));
  const p = new Purses(file); expect(p.get('a')).toEqual(old); expect(standing(p.get('a')!, [], day, week).all).toBeGreaterThan(0); p.touch(); p.save(); expect(JSON.parse(readFileSync(file, 'utf8')).a).toEqual(old);
  expect(cleanStanding({ perk: [99, 'x', -3], hist: [[1, 2], [1], 'x', [2, 1e12]], diary: [[1, 2, 3], [1, 2]], served: { 3: 5, '<b>': 5, p1: 'x' }, given: [[1, -5], [2, 5]], shown: 'yes', called: 'A\u0000 b' })).toEqual({ perk: [10, 0, 0], hist: [[1, 2]], diary: [[1, 2, 3]], served: { 3: 5 }, given: [[2, 5]], shown: 1, called: 'A b' });
  expect(cleanStanding({ perk: [10, 10, 10] }).perk).toBeUndefined(); const many = cleanStanding({ hist: Array.from({ length: 500 }, (_, i) => [i, i]), diary: Array.from({ length: 500 }, () => [1, 1, 1]), served: Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`p${i}`, i])) }); expect(many.hist).toHaveLength(HIST.most); expect(many.diary).toHaveLength(DIARY); expect(Object.keys(many.served!)).toHaveLength(60);
});

/* ---------- at work ---------- */
function desk(perk?: number[], xp = 5000) {
  let t = T0; const u: Kept = { coins: 0, xp, drinks: [], seen: 0, work: cleanWork({ on: [0], r: ranks({ prolet: 3 }), s: ranks({ prolet: RANKS[2] * 100 }) }), ...(perk && { perk }) }, seen: object[] = [];
  const c = new Careers({ now: () => t, players: () => [], purse: () => u, pay: (_, den, x) => { u.coins += den; u.xp += x; }, tell: () => {}, news: () => {}, touch: () => {}, middle: () => 1, wall: () => [], count: () => {}, served: (_, who) => seen.push(who) }); c.wait('a', 1); t += 180_000; return { c, u, seen };
}
test('skilled hands bring a hundredth a step inside the common limit; the other lines bring no money', () => {
  const den = (perk?: number[], bonus = 0, tools = 0) => { const d = desk(perk); d.u.work!.t[0] = tools; d.c.done('a', 'prolet', 1, 1, '', { bonus }); return d.u.coins; };
  expect(den()).toBe(125); expect(den([10, 0, 0])).toBe(138); expect(den([0, 10, 10])).toBe(125); expect(den([10, 0, 0], 0.45, 5)).toBe(200); expect(den(undefined, 0.45, 5)).toBe(200);
});
test('a kind word softens the boss, a clever head learns faster, and only that', () => {
  const after = (perk: number[] | undefined, g: 1 | 3) => { const d = desk(perk); d.c.done('a', 'prolet', 2, g, ''); return d.u.work!; };
  expect(after(undefined, 3).k[0]).toBe(200); expect(after([0, 10, 0], 3).k[0]).toBe(120); expect(after([0, 0, 10], 3).k[0]).toBe(200); expect(after(undefined, 1).s[0]).toBe(2020); expect(after([0, 0, 10], 1).s[0]).toBe(2024); expect(after([0, 0, 10], 3).s[0]).toBe(2000);
});
test('whoever got what they wanted was served; work left behind or failed was for nobody', () => {
  const d = desk(), who = { name: NAMES[0] }; d.c.done('a', 'prolet', 0.1, 0, '', { who }); d.c.done('a', 'prolet', 0.1, 3, '', { who }); d.c.done('a', 'prolet', 0.1, 2, '', { who, unpaid: true }); d.c.done('a', 'prolet', 0.1, 1, ''); expect(d.seen).toEqual([who]);
});

/* ---------- in town ---------- */
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }>; } }
let clock = T0; const secret = (n: string) => `purse-${n}`.padEnd(24, 'x');
function town() {
  clock = T0; const room = new Room('a', () => {}, () => [], () => clock); room.purses = new Purses(undefined, () => clock); room.firms.start(); room.firms.chance = false;
  const enter = (name: string, set?: (u: Kept) => void) => {
    const c = new Fake(), u = room.purses.open(secret(name)); set?.(u); const hello = (again = false) => { clock += 1000; room.closed(c); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [], ...(again && { again }) })); }; hello();
    const say = (m: object) => { clock += 1100; room.message(c, JSON.stringify(m)); }; return { c, u, hello, id: c.last('welcome').id, say, see: () => { say({ t: 'standing', do: 'see' }); return c.last('standing'); }, notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | ') };
  };
  return { room, enter, minutes: (n: number) => { for (let i = 0; i < n; i++) { clock += 60_000; room.tick(); } } };
}
const old = (xp: number, more: Partial<Kept> = {}) => (u: Kept) => { Object.assign(u, { xp, ...more }); };

test('a first day: one morning, now above it, and a diary with its first page', () => {
  const { enter, minutes } = town(), a = enter('Ana'); expect(a.see()).toMatchObject({ all: 0, worth: 300, hist: [[day, 300]], diary: [[day, CODE.hello, 0]], tip: { what: 'people' }, free: 0, of: 1 }); a.u.coins = 2400; a.u.work = cleanWork({ on: [0], r: ranks({ prolet: 2 }) }); minutes(1);
  const m = a.see(); expect(m.hist).toEqual([[day, 300]]); expect(m.worth).toBe(2400); expect(m.diary.slice(1)).toEqual([[day, CODE.rank, 2], [day, CODE.worth, 2000], [day, CODE.best, 2100]]); a.u.coins = 3400; minutes(1); expect(a.see().diary.filter(([, c]) => c === CODE.best)).toEqual([[day, CODE.best, 3100]]);
  clock += D; minutes(1); expect(a.see().hist).toEqual([[day, 300], [day + 1, 3400]]); minutes(3); expect(a.see().hist).toHaveLength(2);
});
test('whoever was here before begins today with everything they have, and nothing is told as if it happened now', () => {
  const { enter, minutes } = town(), a = enter('Ana', (u) => { Object.assign(u, { xp: xpFor(12), coins: 60_000, old: 1, work: cleanWork({ r: ranks({ prolet: 3 }) }) }); delete u.since; }), m = a.see();
  expect(m.hist).toEqual([[day, 60_000]]); expect(m.diary.filter(([d]) => d)).toEqual([[day, CODE.begun, 0]]); expect(m.diary).toContainEqual([0, CODE.level, 10]); expect(m.diary).toContainEqual([0, CODE.worth, 50_000]); expect(m.free).toBe(2); expect(a.notes()).toContain('Имаш 2 поени'); expect(a.notes()).not.toContain('Угледот');
  const n = m.diary.length; minutes(2); expect(a.see().diary).toHaveLength(n); a.hello(true); expect(a.notes().match(/Имаш 2 поени/g)).toHaveLength(1);
});
test('points: only as many as there are; back for a price, once a week, and money only goes', () => {
  const { enter } = town(), a = enter('Ana', old(xpFor(10), { coins: 1700 })), go = (m: object) => { a.say({ t: 'standing', ...m }); return a.c.last('standing'); };
  for (const v of [3, -1, 0.5, 'x', undefined]) expect(go({ do: 'perk', v }).perk).toEqual([0, 0, 0]); expect(go({ do: 'reset' })).toMatchObject({ perk: [0, 0, 0] }); expect(a.u.coins).toBe(1700);
  go({ do: 'perk', v: 0 }); go({ do: 'perk', v: 2 }); expect(go({ do: 'perk', v: 1 })).toMatchObject({ perk: [1, 0, 1], free: 0, cost: 1000, wait: 0 });
  expect(go({ do: 'reset' })).toMatchObject({ perk: [0, 0, 0], free: 2, wait: 7 }); expect(a.u.coins).toBe(700); go({ do: 'perk', v: 1 }); expect(go({ do: 'reset' }).perk).toEqual([0, 1, 0]); expect(a.u.coins).toBe(700); expect(a.notes()).toContain('за 7 дена');
  clock += 7 * D; a.u.coins = 499; expect(go({ do: 'reset' }).perk).toEqual([0, 1, 0]); expect(a.u.coins).toBe(499); a.u.coins = 500; expect(go({ do: 'reset' }).perk).toEqual([0, 0, 0]); expect(a.u.coins).toBe(0);
});
test('ten people around me; no money, key or parts of others, unless they show it', () => {
  const { room, enter } = town(); for (let i = 0; i < 30; i++) enter(`Igrach${i}`, old(100, { coins: 1000 * 1.3 ** i, ...(i === 14 && { shown: 1 as const }) }));
  const a = enter('Ana', old(100, { coins: Math.round(1000 * 1.3 ** 14) + 50 })), m = a.see(); expect(m.around).toHaveLength(10); expect(m.of).toBe(31); const at = m.around.findIndex((r) => r.me); expect(at).toBe(5); expect(m.around[0].n).toBe(m.around[at].n - 5); for (let i = 1; i < 10; i++) expect(m.around[i - 1].all).toBeGreaterThanOrEqual(m.around[i].all);
  for (const r of m.around) expect(Object.keys(r).filter((k) => !['n', 'name', 'all', 'me'].includes(k))).toEqual(r.name === 'Igrach14' ? ['den'] : []); const text = JSON.stringify(m); for (const [k] of room.purses.entries()) expect(text).not.toContain(k);
  a.say({ t: 'standing', do: 'show', v: 1 }); clock += 61_000; const b = enter('Bo', old(100, { coins: 40_000 })); expect(b.see().around.find((r) => r.name === 'Ana')?.den).toBe(a.see().worth); a.say({ t: 'standing', do: 'show', v: 0 }); expect(b.see().around.find((r) => r.name === 'Ana')?.den).toBeUndefined();
  expect(a.see().around.filter((r) => r.me)).toHaveLength(1);
});
test('sleepers leave the list after a month and come back; visitors are not in it; newcomers have their own', () => {
  const { enter } = town(), a = enter('Ana', old(5000, { coins: 9000 })); enter('Gostin'); delete a.u.since; const b = enter('Bo', old(100)); expect(b.see().around.map((r) => r.name)).toEqual(['Ana', 'Bo']); expect(b.see().fresh!.map((r) => r.name)).toEqual(['Bo']); expect(a.see().fresh).toBeUndefined();
  clock += 31 * D; b.hello(); expect(b.see().around.map((r) => r.name)).toEqual(['Bo']); expect(b.see().fresh).toBeUndefined(); a.hello(); clock += 61_000; expect(b.see().around.map((r) => r.name)).toEqual(['Ana', 'Bo']);
});
test('one person served fifty times counts once, a player three times as much, oneself never; gifts to the town count', () => {
  const { room, enter } = town(), a = enter('Ana', old(100, { coins: 1000 })), b = enter('Bo'); for (let i = 0; i < 50; i++) room.standing.served(a.id, { name: NAMES[2] }); expect(a.see()).toMatchObject({ people: { real: 0, others: 1 }, parts: [0, 0, 0, 5, 0] });
  room.standing.served(a.id, { id: b.id }); room.standing.served(a.id, { id: b.id }); room.standing.served(a.id, { id: a.id }); room.standing.served(a.id, { name: 'Nobody' }); room.standing.served(a.id, { id: 'nobody' }); expect(a.see()).toMatchObject({ people: { real: 1, others: 1 } }); expect(a.see().parts[3]).toBe(20); expect(JSON.stringify(a.u.served)).not.toContain(room.purses.keyOf(b.u)!);
  a.say({ t: 'give', to: 'town', den: 50 }); a.say({ t: 'give', to: 'town', den: 50 }); expect(a.see()).toMatchObject({ given: 100, parts: [0, 0, 0, 20, 2, ] }); expect(a.u.coins).toBe(900);
});
test('a place of one\'s own is in the sum, with its name in town', () => {
  const { room, enter } = town(), a = enter('Ana', old(xpFor(20))), key = room.purses.keyOf(a.u)!; room.firms.firms.push(cleanFirm({ id: 'f1', kind: 1, spot: 0, own: [[key, 10]], rep: 1.05, till: 100, visit: day, open: day })!);
  const m = a.see(); expect(m.have[1]).toBe(Math.round(TIERS[1].price * 0.915 + 100)); expect(m.parts[2]).toBe(70); expect(NAMES_OF[namedAt(m.all)]).toBeTruthy();
});
test('nonsense from a browser changes nothing', () => {
  const { enter } = town(), a = enter('Ana', old(xpFor(10))); a.see(); const had = JSON.stringify(a.u); for (const m of [{}, { do: 'x' }, { do: '__proto__' }, { do: 'perk', v: [0] }, { do: 'perk', v: 1e9 }, { do: 'reset', v: -5 }]) a.say({ t: 'standing', ...m }); expect(JSON.stringify(a.u)).toBe(had);
});
