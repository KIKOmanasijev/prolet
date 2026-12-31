import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { Purses, type Kept } from '../server/purse.js';
import { Room } from '../server/room.js';
import { cleanSeason, Seasons } from '../server/seasons.js';
import { CAREERS, MENTOR } from '../shared/careers.js';
import { momentOf } from '../shared/clock.js';
import { xpFor } from '../shared/levels.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { bestOf, COUNTED, EARNED, groupName, groupOf, GROUPS, honourText, isFresh, leftOf, listOf, LISTS, NEW, PUPIL, SEASON, seasonOf, startOf, TAUGHT } from '../shared/seasons.js';
import { chase, mineBest } from '../src/seasons.js';
import { entryText, reached } from '../shared/standing.js';

const clock = { t: 0 }, at = (day: number, h = 12) => { clock.t = momentOf(day, h); };
type Told = Extract<ServerMsg, { t: 'season' }>;
function town(file?: string) {
  const purses = new Purses(file, () => clock.t), all = new Map<string, { u: Kept; got: ServerMsg[]; here: boolean }>();
  const seasons = new Seasons({ now: () => clock.t, here: () => [...all].filter(([, o]) => o.here).map(([id]) => ({ id, name: id }) as never), purse: (id) => all.get(id)?.u, purses: () => purses, tell: (id, m) => { all.get(id)!.got.push(JSON.parse(JSON.stringify(m))); } });
  const enter = (id: string, level = 20, old = true) => { const u = purses.open(`${id}-secret-1234567890`); u.xp = xpFor(level); u.called = id; if (old) delete u.since; const o = { u, got: [] as ServerMsg[], here: true }; all.set(id, o); seasons.came(id); return { id, u, work: (c: (typeof CAREERS)[number], points: number, den = 0) => seasons.count(id, c, points, den), see: () => { seasons.message(id, { do: 'see' }); return o.got.filter((m) => m.t === 'season').at(-1) as Told; }, notes: () => o.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | ') }; };
  return { purses, seasons, enter };
}

test('ninety days, one after the other, with a day that belongs to one season only', () => {
  expect(new Date(SEASON.first * 86_400_000).toISOString().slice(0, 10)).toBe('2026-12-28'); expect(seasonOf(SEASON.first - 1)).toBe(0); for (const n of [1, 2, 9]) { expect(seasonOf(startOf(n))).toBe(n); expect(seasonOf(startOf(n + 1) - 1)).toBe(n); expect(leftOf(startOf(n))).toBe(90); expect(leftOf(startOf(n + 1) - 1)).toBe(1); }
  for (const c of CAREERS) expect([0, 1, 2]).toContain(listOf(c)); expect(LISTS).toHaveLength(COUNTED + 1); expect([1, 10, 11, 30, 31, 60, 61, 120].map(groupOf)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]); GROUPS.forEach((_, g) => expect(groupName(g)).toMatch(/^ниво \d/));
  for (const l of LISTS) expect(`${l.name} ${l.about}`).not.toMatch(/[a-zA-Z]/); expect(bestOf([[1, 0, 2], [2, 1, 1], [1, 3, 1]])).toEqual([2, 1, 1]);
});
test('everybody starts at zero; each list has its own order; only the like are compared by wages', () => {
  at(startOf(2)); const w = town(), a = w.enter('Ana', 20), b = w.enter('Bo', 25), c = w.enter('Ce', 90), d = w.enter('De', 2, false); a.work('prolet', 50, 6000); b.work('taxi', 80, 9000); c.work('kitchen', 90, 40_000); d.work('courier', 10, 900);
  const m = a.see(); expect(m).toMatchObject({ n: 2, left: 90, last: startOf(3) - 1, won: [], hall: [] }); expect(m.lists[0]).toMatchObject({ v: 50, place: 2, of: 2 }); expect(m.lists[1]).toMatchObject({ v: 0, place: 0, of: 2 }); expect(m.lists[EARNED]!.rows).toEqual([[1, 'Bo', 9000], [2, 'Ana', 6000, 1]]); expect(m.lists[NEW]).toBeNull();
  expect(c.see().lists[EARNED]).toMatchObject({ place: 1, of: 1 }); expect(d.see().lists[NEW]).toMatchObject({ v: 10, place: 1, of: 1 }); expect(mineBest(d.see().lists)!.s.place).toBe(1); expect(isFresh(undefined, 2)).toBe(false);
  // The group stays what it was at the first work, however fast somebody climbs
  a.u.xp = xpFor(70); a.work('prolet', 1, 1); expect(a.u.season!.g).toBe(1); for (const [i, s] of m.lists.entries()) if (s) expect(chase(i, s)).toMatch(/^[^a-zA-Z]+[.!](?:[^a-z]*)$|Bo|Ce/);
});
test('the end: honours for the first three who did enough, nothing owned changes, and everybody starts again', () => {
  at(startOf(1) + 80); const w = town(), l = ['Ana', 'Bo', 'Ce', 'De', 'Ed'].map((n) => w.enter(n)); [100, 80, 80, 61, 5].forEach((p, i) => l[i].work('kitchen', p, 100)); const was = l.map((p) => ({ coins: p.u.coins, xp: p.u.xp })); w.seasons.tick(); at(startOf(2), 0.1); w.seasons.tick();
  expect(l.map((p) => p.u.season!.won)).toEqual([[[1, 0, 1]], [[1, 0, 2]], [[1, 0, 2]], undefined, undefined]); expect(l.map((p) => ({ coins: p.u.coins, xp: p.u.xp }))).toEqual(was); expect(l[4].u.season).toMatchObject({ was: [1, [5, 0, 0, 0, 1, 0]] }); expect(l[0].notes()).toMatch(/Сезона 1 заврши! Твоја почест: прво место, „Гости“/); expect(l[4].notes()).toMatch(/најдобро место: 1/);
  const m = l[0].see(); expect(m.lists[0]).toMatchObject({ v: 0, of: 0 }); expect(m.hall.map((h) => h[3])).toEqual(['Ana', 'Bo', 'Ce']); l[3].work('kitchen', 3); w.seasons.tick(); w.seasons.tick(); expect(l[0].u.season!.won).toHaveLength(1); expect(l[3].see().lists[0]!.v).toBe(3); expect(honourText([1, 0, 1])).toBe('Сезона 1: прво место, „Гости“');
  const entry = reached(l[0].u, [], { parts: [], all: 0, worth: 0 }, 0).at(-1)!; expect(entryText(...entry)).toBe('Сезона 1: прво место, „Гости“');
});
test('a season that ends while the server sleeps, or while somebody is away for a year, is closed once', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'season-')), 'p.json'); at(startOf(1) + 5); const w = town(file), a = w.enter('Ana'); a.work('taxi', 200, 9000); w.purses.save(); at(startOf(5) + 3); const v = town(file), b = v.enter('Ana'); expect(b.u.season).toMatchObject({ won: [[1, 1, 1], [1, 4, 1]], was: [1, [0, 1, 0, 0, 1, 0]], hi: 5 }); expect(b.u.season!.v).toBeUndefined();
  v.purses.save(); const x = town(file), c = x.enter('Ana'); expect(c.u.season!.won).toHaveLength(2); expect(c.notes()).toBe(''); c.work('taxi', 1); expect(c.see()).toMatchObject({ n: 5 }); expect(c.see().lists[1]!.v).toBe(1);
});
test('help counts beside a real newcomer only, and with one of them only so long', () => {
  at(startOf(1)); const w = town(), a = w.enter('Ana', MENTOR.from), low = w.enter('Low', MENTOR.from - 1), b = w.enter('Bo', 3), c = w.enter('Ce', 4), old = w.enter('Old', MENTOR.below); for (let i = 0; i < 100; i++) { w.seasons.taught('Ana', 'Bo', 3); w.seasons.taught('Low', 'Bo', 3); w.seasons.taught('Ana', 'Old', 3); w.seasons.taught('Ana', 'Ana', 3); w.seasons.taught('Bo', 'Ana', 3); }
  expect(a.see().lists[TAUGHT]!.v).toBe(PUPIL.most); w.seasons.taught('Ana', 'Ce', 3); expect(a.see().lists[TAUGHT]!.v).toBe(PUPIL.most + 3); for (const p of [low, b, c, old]) expect(p.see().lists[TAUGHT]!.v).toBe(0); expect(JSON.stringify(a.u.season)).not.toContain(w.purses.keyOf(b.u)!);
});
test('an old purse has no season and gets one; nonsense goes, what is unknown stays, everything has an end', () => {
  expect(cleanSeason(undefined)).toBeUndefined(); for (const bad of [5, 'x', null, [], {}]) expect(cleanSeason(bad)).toBeUndefined(); expect(cleanSeason({ n: 1, v: ['x', -4, 1e99, 7.4], g: 77, p: { a: 1e9, 'b!': 3 }, won: [[1, 0, 1], [0, 0, 0], 'x'], was: [1, [1, 'x']], later: 3 })).toEqual({ n: 1, v: [0, 0, 1e9, 7, 0], p: { a: PUPIL.most }, won: [[1, 0, 1]], was: [1, [1, 0]], later: 3 });
  expect(cleanSeason({ won: Array.from({ length: 999 }, () => [1, 1, 1]) })!.won).toHaveLength(200); const file = join(mkdtempSync(join(tmpdir(), 'season-')), 'p.json'), old = { coins: 55, xp: 900, drinks: [], seen: 1, strange: { x: 1 } }; writeFileSync(file, JSON.stringify({ abc: old })); const p = new Purses(file); expect(p.get('abc')).toMatchObject({ coins: 55, xp: 900, strange: { x: 1 } }); expect(p.get('abc')).not.toHaveProperty('season'); p.touch(); p.save(); expect(JSON.parse(readFileSync(file, 'utf8')).abc).not.toHaveProperty('season');
});

/* ---------- in town ---------- */
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }>; } }
test('in the real town: nobody is faster than the clock, poor work and unpaid work bring little or nothing, and an account that goes takes its season along', () => {
  at(startOf(1) + 1); const room = new Room('a', () => {}, () => [], () => clock.t), enter = (name: string) => { const c = new Fake(), purse = name.padEnd(24, 'x'); room.purses.open(purse).xp = 900; room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse, name, look: [] })); return { c, id: c.last('welcome').id, u: room.purses.open(purse), see: () => { clock.t += 1000; room.message(c, JSON.stringify({ t: 'season', do: 'see' })); return c.last('season'); } }; }, a = enter('Ana'), b = enter('Bo'), careers = (room as any).careers;
  for (const p of [a, b]) careers.begin(p.id, 'prolet'); clock.t += 60_000; for (let i = 0; i < 200; i++) { careers.done(a.id, 'prolet', 0.4, 0, '', { who: { id: b.id } }); careers.done(b.id, 'prolet', 0.4, 0, '', { who: { id: a.id } }); } // two who serve each other as fast as they can
  expect(a.see().lists[0]!.v).toBeLessThanOrEqual(Math.ceil(1.5 * 1.4)); const had = a.u.season!.v![0]; clock.t += 60_000; careers.done(a.id, 'prolet', 1, 3, ''); careers.done(a.id, 'prolet', 1, 2, '', { unpaid: true }); expect(a.u.season!.v![0]).toBe(had);
  clock.t += 180_000; careers.done(a.id, 'taxi', 1, 1, '', { boss: { v: 0.3, most: 1000, paid: () => {} } }); const den = a.c.last('graded').den; expect(a.u.season!.v![EARNED]).toBeLessThan(a.u.coins); expect(den).toBeGreaterThan(a.u.season!.v![EARNED] - had); // what another player adds is no part of it
  room.purses.claim('Ana'.padEnd(24, 'x'), 'acc1'); expect(b.see().lists[0]!.of).toBe(2); room.purses.eraseAccount('acc1'); expect(b.see().lists[0]!.of).toBe(1); expect(JSON.stringify(b.see())).not.toContain('Ana'); for (const bad of [{ do: 'x' }, {}, { do: null }]) room.message(b.c, JSON.stringify({ t: 'season', ...bad }));
});
