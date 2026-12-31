import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { cleanNow } from '../server/career.js';
import { Purses, type Kept } from '../server/purse.js';
import { Room } from '../server/room.js';
import { Chest } from '../server/town.js';
import { SPARKLER } from '../shared/bag.js';
import { ARRIVE, calmAt, crowdAt, endsAt, eventAt, GROUP, HAPPENINGS, liftAt, nextAt, openAt, parOf, ROLES, roundGrade, sceneAt, STAY, togetherBonus, wayOf, type EventTold } from '../shared/calendar.js';
import { CAREERS, TRADES, type CareerTold } from '../shared/careers.js';
import type { Job } from '../shared/jobs.js';
import { DISHES, STOVE } from '../shared/kitchen.js';
import { LEVELS } from '../shared/levels.js';
import { greeted, onSquare, SQUARE } from '../shared/newyear.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { blocked, buildWorld, idx, OX, OY, SPAWN, T, TOWN, W } from '../shared/world.js';

const at = (iso: string) => Date.parse(`${iso}+01:00`), MIN = 60_000, nye = (clock: string) => at(`${clock < '12' ? '2027-01-01' : '2026-12-31'}T${clock}:00`), id = (name: string) => ROLES.find((r) => r.name === name)!.id;
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
const secret = (n: string) => `purse-${n}`.padEnd(24, 'x');
let clock = 0;
function town(chest?: Chest, purses?: Purses, dice: () => number = () => 0.5) {
  const room = new Room('a', () => {}, () => [], () => clock, dice); if (purses) room.purses = purses; if (chest) { room.chest = chest; room.keeps(); }
  const run = (ms: number) => { for (let i = 0; i < ms; i += 250) { clock += 250; room.drive(); if (i % 1000 === 0) room.tick(); } };
  const enter = (name: string, level = 1, extra = {}) => {
    const c = new Fake(), u: Kept = room.purses.open(secret(name)); if (level > 1) u.xp = Math.max(u.xp, LEVELS[level - 1]); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [], ...extra }));
    const say = (m: object, ms = 1100) => { clock += ms; room.message(c, JSON.stringify(m)); }, me = c.last('welcome')!.id, go = (x: number, y: number) => say({ t: 'move', x, y, d: 0, m: false });
    const a = { c, u, say, id: me, go, job: () => c.last('job')?.job as Job | null, p: () => room.players().find((p) => p.id === me)!, notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])), graded: () => c.got.filter((m) => m.t === 'graded') as Extract<CareerTold, { t: 'graded' }>[],
      state: () => c.got.filter((m) => m.t === 'event' && 'k' in m).at(-1) as Extract<EventTold, { k: number }>, help: (r: number) => say({ t: 'event', do: 'take', r }),
      /** One whole round, walking honestly. */ round: (ms = 4000) => { const n = a.graded().length; for (let i = 0; i < 12 && a.job() && a.graded().length === n; i++) { const j = a.job()!; run(ms); a.go(j.x, j.y); a.say({ t: 'work' }); } return a.graded().at(-1)!; } }; return a;
  };
  return { room, enter, run };
}

/* ---------- the calendar ---------- */
test('on the last evening of the year there is always something that somebody new can do alone', () => {
  for (let t = nye('17:00'); t < nye('23:57'); t += MIN) { const l = openAt(eventAt(t)!, t).filter((s) => s.role.need === 1 && s.role.how !== 'photo'); expect(l.length, new Date(t).toISOString()).toBeGreaterThan(0); }
  for (let t = nye('00:05'); t < nye('02:00'); t += MIN) expect(openAt(eventAt(t)!, t).some((s) => s.role.need === 1 && s.role.how === 'round')).toBe(true);
  for (const h of HAPPENINGS) expect(h.slots.some((s) => s.role.need === 1 && s.role.how !== 'photo')).toBe(true); expect(eventAt(nye('16:59'))).toBeNull(); expect(eventAt(nye('02:00'))).toBeNull(); expect(eventAt(nye('00:10'))!.at).toBe(nye('17:00'));
});
test('no role keeps anybody from midnight, and the last minutes belong to the square', () => {
  const e = eventAt(nye('20:00'))!; expect(e.midnight).toBe(nye('00:00')); for (const s of e.h.slots) if (s.role.how !== 'photo' && startsBefore(e.midnight!, s.from)) expect(endsAt(e, s)).toBeLessThanOrEqual(e.midnight! - 3 * MIN);
  expect([nye('23:56'), nye('23:57'), nye('00:03'), nye('00:04')].map(calmAt)).toEqual([false, true, true, false]); expect([nye('23:56'), nye('23:57'), nye('00:00'), nye('00:01')].map(liftAt)).toEqual([false, true, true, false]); expect(calmAt(at('2027-01-02T23:58:00'))).toBe(false);
  function startsBefore(m: number, from: number) { return e.at + from * MIN < m; }
});
test('every role is a career that exists, has its own bit, and says what it is', () => {
  ROLES.forEach((r, i) => { expect(r.id).toBe(i); expect(r.id).toBeLessThan(31); const t = TRADES.find((q) => CAREERS[q.c] === r.c)!; expect(t).toBeDefined(); if (r.how !== 'photo') expect(r.need).toBeGreaterThanOrEqual(t.from); for (const s of [r.name, r.about, r.where, r.news, ...(r.says ?? [])]) expect(s).toMatch(/^[\u0400-\u04ff\d ,.!?…:+%]*$/); });
  const days = [['2027-01-13T17:00:00', 'Стара Нова година'], ['2027-02-03T20:05:00', 'Вечер на плоштадот'], ['2027-07-03T20:05:00', null], ['2027-01-16T11:30:00', 'Пазарен ден']] as const; for (const [d, name] of days) expect(eventAt(at(d))?.h.name ?? null).toBe(name); expect(eventAt(Date.UTC(2027, 6, 3, 18, 5))!.h.name).toBe('Вечер на плоштадот'); // summer time
  expect(nextAt(eventAt(nye('18:00'))!, nye('18:00'))[0].role.name).toBe('Празнична вечера'); expect(sceneAt(nye('21:00') + 1000)!.role.id).toBe(9); expect(sceneAt(nye('21:01'))).toBeNull(); expect(sceneAt(at('2027-02-03T20:02:30'))!.role.id).toBe(12);
});
test('every place can be walked to, and nobody of the town stands in the way of the circle', () => {
  const w = buildWorld(), seen = new Uint8Array(w.tiles.length), q = [idx(Math.floor(SPAWN.x), Math.floor(SPAWN.y))]; seen[q[0]] = 1;
  for (let i = 0; i < q.length; i++) { const x = q[i] % W, y = (q[i] - x) / W; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = idx(x + a, y + b); if (seen[k] || x + a < TOWN.x + 100 || x + a > TOWN.x + 440 || y + b < TOWN.y + 60 || y + b > TOWN.y + 500 || blocked(w, x + a + 0.5, y + b + 0.5)) continue; seen[k] = 1; q.push(k); } }
  const ok = ([x, y]: [number, number], what: string) => { expect(blocked(w, x + OX, y + OY), what).toBe(false); expect(seen[idx(Math.floor(x + OX), Math.floor(y + OY))], what).toBe(1); expect(w.tiles[idx(Math.floor(x + OX), Math.floor(y + OY))], what).not.toBe(T.Road); };
  for (const r of ROLES) { r.at?.forEach((p, i) => ok(p, `${r.name} ${i}`)); if (r.take) ok(r.take.at, r.name); if (r.spot && r.how === 'photo') ok(r.spot, r.name); } for (const p of ARRIVE) { ok(p, 'arrive'); expect(onSquare(p[0] + OX, p[1] + OY, 14)).toBe(true); }
  const l = crowdAt(nye('20:00')); expect(l).toHaveLength(12); for (const r of l) { ok([r.x - OX, r.y - OY], r.id); expect(Math.hypot(r.x - OX - SQUARE[0], r.y - OY - SQUARE[1])).toBeGreaterThan(6.5); } expect(new Set(l.map((r) => r.name)).size).toBe(12);
  const row = crowdAt(nye('23:30')); expect(row.slice(0, STAY)).toEqual(l.slice(0, STAY)); expect(row.slice(STAY).every((r) => Math.abs(r.y - OY - GROUP[1]) < 0.01)).toBe(true); expect(crowdAt(nye('23:50'))).toEqual(l); expect(crowdAt(nye('16:00'))).toEqual([]);
});
test('a round is measured by its way, help together brings more, up to a limit', () => {
  expect(wayOf([0, 0], [[10, 0], [3, 0]])).toBe(10); const par = parOf(30, 4); expect([par, par * 2, par * 4].map((ms) => roundGrade(ms, par))).toEqual([0, 1, 2]); expect([0, 1, 9].map(togetherBonus)).toEqual([0, 0.1, 0.3]);
});

/* ---------- in town ---------- */
test('one player of level 1 checks the lamps alone: paid by the career rules, counted for everybody', () => {
  clock = nye('17:10'); const { enter } = town(), a = enter('Ana'), had = a.u.coins; expect(a.state()).toMatchObject({ k: 0, roles: [[0, 0, 0], [9, 0, 0]] }); a.help(id('Светилки')); expect(a.job()).toMatchObject({ k: 'event', act: 'Провери ја светилката', n: [0, 4] }); expect(a.p().job).toEqual({ k: 'event' });
  a.say({ t: 'work' }); expect(a.job()!.n).toEqual([0, 4]); // not from anywhere
  const g = a.round(); expect(CAREERS[g.c]).toBe('town'); expect(g.g).toBe(0); expect(g.den).toBe(Math.round(0.6 * 100 * 1.4)); expect(a.u.coins).toBe(had + g.den); expect(a.u.work!.r[CAREERS.indexOf('town')]).toBe(1); expect(a.u.now!.e).toBe(1); expect(a.job()!.n).toEqual([0, 4]); // and the next one
  a.say({ t: 'quit' }); expect(a.job()).toBeNull(); expect(a.p().job).toBeUndefined(); expect(a.graded()).toHaveLength(1); expect(cleanNow(a.u.now)).toEqual(a.u.now); expect(cleanNow({ d: 1 })).not.toHaveProperty('e');
});
test('nobody is faster than the clock, and leaving in the middle pays what is done', () => {
  clock = nye('17:10'); const { enter, run } = town(), a = enter('Ana'); a.help(0); for (let i = 0; i < 6; i++) a.round(250); const all = a.graded().reduce((s, g) => s + g.den, 0), minutes = (clock - nye('17:10')) / MIN; expect(all).toBeLessThanOrEqual((minutes + 0.5) * 100 * 1.4 + 6);
  run(3 * MIN); const j = a.job()!; a.go(j.x, j.y); a.say({ t: 'work' }); const n = a.graded().length; a.say({ t: 'quit' }); expect(a.graded()).toHaveLength(n + 1); expect(a.graded().at(-1)).toMatchObject({ g: 1, den: 15 });
});
test('warm drinks: from the stall to the people, a real guest nearby gets one, a friend brings more', () => {
  clock = nye('23:50'); const { enter, run } = town(), a = enter('Ana'), b = enter('Bojan'); a.help(8); expect(a.job()!.act).toBe('Земи топли пијалаци'); a.go(a.job()!.x, a.job()!.y); a.say({ t: 'work' }); expect(a.p().job).toEqual({ k: 'event', drink: 4 }); expect(a.job()!.act).toMatch(/^Почасти: \S+/);
  const j = a.job()!; b.u.needs = [50, 50, 50, 50]; b.go(j.x + 1, j.y); a.go(j.x, j.y); a.say({ t: 'work' }); expect(b.notes().at(-1)).toBe('Ana ти подаде топол чај. На здравје!'); expect(b.u.needs![1]).toBeGreaterThan(65); expect(b.u.needs![2]).toBeLessThanOrEqual(50); expect(b.u.needs![2]).toBeGreaterThan(48);
  b.help(8); run(1000); expect(a.round().why).toBe('Топли пијалаци, заедно со уште 1'); run(2000); expect(a.state().roles.find((r) => r[0] === 8)![1]).toBe(4);
});
test('the kitchen of that evening: what is cooked anyway counts for all and brings more', () => {
  const cook = (iso: number) => { clock = iso; const { enter, run } = town(undefined, undefined, () => 0.1), a = enter('Ana'); a.go(STOVE.x, STOVE.y); a.say({ t: 'cook', do: 'take' }); run(15_000); const s = a.c.last('cook') as { n: number; pans: { dish: number }[] }; a.say({ t: 'cook', do: 'on', n: s.n, i: 0, o: [0, 1, 2] }); const sec = DISHES[s.pans[0].dish].s; run(sec * 1000 - 1000); a.say({ t: 'cook', do: 'off', n: s.n, i: 0, s: sec }, 1000); a.say({ t: 'cook', do: 'pass', n: s.n, i: 0 }); run(2000); return a; };
  const usual = cook(at('2026-12-29T10:00:00')), then = cook(nye('19:30')); expect(usual.graded().at(-1)).toMatchObject({ g: 0 }); expect(then.graded().at(-1)!.den).toBe(Math.round(usual.graded().at(-1)!.den * 1.2)); expect(then.state().roles.find((r) => r[0] === 1)).toEqual([1, 1, 1]);
});
test('other work and helping never go on at the same time', () => {
  clock = nye('20:10'); const { enter } = town(), a = enter('Ana'); a.help(2); expect(a.job()!.k).toBe('event'); a.go(STOVE.x, STOVE.y); a.say({ t: 'cook', do: 'take' }); expect(a.notes().at(-1)).toMatch(/Прво заврши/); expect(a.p().cook).toBeUndefined();
  a.go(OX + 7.5, OY + 2.5); a.say({ t: 'work', k: 'waiter' }); expect(a.job()!.k).toBe('waiter'); expect(a.p().job!.k).toBe('waiter'); a.help(0); a.help(2); expect(a.job()!.k).toBe('waiter'); expect(a.notes().at(-1)).toMatch(/Прво заврши/); a.say({ t: 'quit' }); expect(a.job()).toBeNull(); a.help(7); expect(a.notes().at(-1)).toMatch(/заврши/);
  a.help(2); a.say({ t: 'event', do: 'take', r: 99 }); a.say({ t: 'event', do: 'take', r: 'x' }); a.say({ t: 'event' }); expect(a.job()!.k).toBe('event');
});
test('midnight: work ends in time and is paid, one tap brings everybody to the square, and the count pays as always', () => {
  clock = nye('23:55'); const { enter, run, room } = town(), a = enter('Ana'), b = enter('Bojan'), c = enter('Cane'); a.help(8); let j = a.job()!; a.go(j.x, j.y); a.say({ t: 'work' }); j = a.job()!; a.go(j.x, j.y); a.say({ t: 'work' }); a.say({ t: 'event', do: 'lift' }); expect(a.c.got.some((m) => m.t === 'event' && 'put' in m)).toBe(false); // too early
  b.go(OX + 7.5, OY + 2.5); b.say({ t: 'work', k: 'waiter' }); b.u.work!.k[0] = 850; b.u.work!.r[0] = 3; const k = b.u.work!.k[0];
  while (clock < nye('23:57') + 1000) run(1000); expect(a.job()).toBeNull(); expect(a.p().job).toBeUndefined(); expect(a.graded().at(-1)).toMatchObject({ g: 1, why: 'Времето истече, сработеното се плаќа' });
  for (const p of [a, b]) p.say({ t: 'event', do: 'lift' }); for (const p of [a, b]) { expect(onSquare(p.p().x, p.p().y)).toBe(true); expect(p.c.got.some((m) => m.t === 'event' && 'put' in m)).toBe(true); expect(p.p().job).toBeUndefined(); } expect(b.u.work!.k[0]).toBe(k); expect(Math.hypot(a.p().x - b.p().x, a.p().y - b.p().y)).toBeGreaterThan(1);
  while (clock < nye('23:59') + 40_000) run(1000); a.say({ t: 'sparkler' }); expect(a.p().hand).toBe(SPARKLER); const was = [a, b, c].map((p) => p.u.coins); while (clock < nye('00:00') + 1000) run(250); const s = { at: 0, long: 0, year: 2027 };
  expect([a, b, c].map((p, i) => p.u.coins - was[i])).toEqual([greeted(s, true).den, greeted(s, false).den, 0]); expect([greeted(s, false), greeted(s, true)]).toEqual([{ den: 100, xp: 25 }, { den: 200, xp: 50 }]);
  while (clock < nye('00:01') + 1000) run(1000); c.say({ t: 'event', do: 'lift' }); expect(c.c.got.some((m) => m.t === 'event' && 'put' in m)).toBe(false); expect(room.players()).toHaveLength(3);
});
test('nobody in a cell or prison is let out for it, and a driver leaves the car', () => {
  clock = nye('23:58'); const { enter, room } = town(), a = enter('Ana'), b = enter('Bojan'), c = (room as unknown as { cars: { id: number; x: number; y: number; v: number }[] }).cars[13]; (room as unknown as { jobs: { holds(id: string): string | undefined } }).jobs.holds = (id: string) => (id === b.id ? 'cell' : undefined); b.say({ t: 'event', do: 'lift' }); expect(b.c.got.some((m) => m.t === 'event' && 'put' in m)).toBe(false);
  a.go(c.x - 1.8, c.y); a.say({ t: 'board', c: c.id }); expect(a.p().car).toBe(c.id); a.say({ t: 'event', do: 'lift' }); expect(a.p().car).toBeNull(); expect(onSquare(a.p().x, a.p().y)).toBe(true); expect(onSquare(c.x, c.y)).toBe(false);
});
test('a restart in the middle: the count, the names and the round in my hands go on', () => {
  const dir = mkdtempSync(join(tmpdir(), 'events-')), file = join(dir, 'town.json'), money = join(dir, 'purses.json'); clock = nye('23:05'); const first = town(new Chest(file, () => clock), new Purses(money, () => clock)), a = first.enter('Ana'); a.help(5); let j = a.job()!; a.go(j.x, j.y); a.say({ t: 'work' }); j = a.job()!; first.run(3000); a.go(j.x, j.y); a.say({ t: 'work' }); const mid = a.job()!; expect(mid.n).toEqual([1, 3]); first.room.chest.save(); first.room.purses.save();
  clock += 8000; const second = town(new Chest(file, () => clock), new Purses(money, () => clock)), b = second.enter('Ana', 1, { again: true, x: a.p().x, y: a.p().y }); expect(b.job()).toEqual(mid); expect(b.p().job).toEqual({ k: 'event' }); expect(b.state().roles.find((r) => r[0] === 5)![1]).toBe(1); expect(b.state().mine).toBe(1 << 5); expect(b.round().den).toBeGreaterThan(0);
  second.room.chest.save(); clock = at('2027-01-13T23:05:00'); const third = town(new Chest(file, () => clock), new Purses(money, () => clock)), c = third.enter('Ana'); expect(c.state().roles.find((r) => r[0] === 5)![1]).toBe(0); expect(c.job()).toBeNull(); // another evening
  for (const bad of [undefined, null, 5, 'x', { at: 'x' }, { at: nye('17:00'), tasks: [[1], ['a', null], ['a', { r: 5, left: [99], n: 3, at: 1, far: 1 }]], done: { 5: 'x' } }]) { clock = nye('23:05'); const ch = new Chest(undefined, () => clock); ch.went = bad; expect(() => town(ch).enter('Ana')).not.toThrow(); }
});
test('across midnight from evening to two in the morning, with the clock of the town', () => {
  clock = nye('19:00') - 2000; const { enter, run, room } = town(), a = enter('Ana'), seen = new Set<number>(); while (clock < nye('02:00') + 2000) { clock += 20_000; run(1000); for (const [r] of (a.state().k < 0 ? [] : a.state().roles)) seen.add(r); } expect([...seen].sort((x, y) => x - y)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); expect(a.state().k).toBe(-1); expect(room.players()).toHaveLength(1);
});
test('the goal is told once, with who helped', () => {
  clock = nye('17:01'); const { enter } = town(), a = enter('Ana'), b = enter('Bojan'); a.help(0); b.help(0); for (let i = 0; i < 5; i++) { a.round(1000); b.round(1000); } const l = a.notes().filter((n) => /готово/.test(n)); expect(l).toEqual(['Светилки: готово, 24 светилки! Помогнаа: Ana, Bojan']);
});
