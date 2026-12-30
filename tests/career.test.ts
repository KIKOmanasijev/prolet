import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { Accounts } from '../server/accounts.js';
import { Careers, cleanWork, foundsNew, welcomeOld } from '../server/career.js';
import { Purses, type Kept } from '../server/purse.js';
import { Room } from '../server/room.js';
import { Chest } from '../server/town.js';
import { bonusOf, CAREERS, delivered, dents, driven, FOUNDER, FOUNDER_UNTIL, helpOf, pays, RANKS, served, tiredAt, TRADES, type CareerTold } from '../shared/careers.js';
import { SHOWN } from '../shared/cars.js';
import { dayOf } from '../shared/clock.js';
import { DRINKS } from '../shared/drinks.js';
import { WARM, type Job } from '../shared/jobs.js';
import { levelOf, xpFor } from '../shared/levels.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { atBar, blocked, buildWorld, OX, OY } from '../shared/world.js';

const world = buildWorld(), K = (c: string) => CAREERS.indexOf(c as never);
/** Careers alone, with one purse. */
function desk(xp = 0) {
  let t = Date.UTC(2026, 11, 30, 9), working = false; const got: ServerMsg[] = [], u: Kept = { coins: 0, xp, drinks: [], seen: 0 };
  const c = new Careers({ now: () => t, players: () => [], purse: () => u, pay: (_, den, xp) => { u.coins += den; u.xp += xp; }, tell: (_, m) => got.push(m), news: () => {}, touch: () => {}, middle: () => 1, wall: () => [], count: () => {}, working: () => working });
  const last = <K extends ServerMsg['t']>(k: K) => got.filter((m) => m.t === k).at(-1) as Extract<ServerMsg, { t: K }>;
  return { c, u, got, last, wait: (min: number) => { t += min * 60_000; }, now: () => t, works: (v: boolean) => { working = v; }, rank: (r: number, k = K('prolet')) => { c.begin('a', CAREERS[k]); u.work!.r[k] = r; u.work!.s[k] = RANKS[r - 1] * 100; } };
}
test('a guest at rank 1: 40 for a good one, 56 for a great one, 16 for a poor one, nothing for a failed one', () => {
  for (const [g, den] of [[1, 40], [0, 56], [2, 16], [3, 0]] as const) { const d = desk(); d.c.begin('a', 'prolet'); d.c.done('a', 'prolet', 0.4, g, ''); expect(d.u.coins).toBe(den); expect(d.last('graded')).toMatchObject({ g, den }); }
});
test('nobody is faster than the clock', () => {
  const d = desk(); d.c.begin('a', 'prolet'); d.wait(500); d.c.wait('a', 1); for (let i = 0; i < 20; i++) d.c.done('a', 'prolet', 0.4, 0, ''); expect(d.u.coins).toBeGreaterThan(400); expect(d.u.coins).toBeLessThanOrEqual(3 * 140);
  expect(d.c.wait('a', 0.4)).toBeCloseTo(24_000, -1); d.wait(0.4); expect(d.c.wait('a', 0.4)).toBeLessThan(1);
});
test('bonuses are added and end at 0.6, a long day pays less, and help ends at 60 % of the middle', () => {
  expect(bonusOf(5, 0.45)).toBe(0.6); expect(bonusOf(2)).toBeCloseTo(0.16); expect(tiredAt(59)).toBe(1); expect(tiredAt(60)).toBe(0.9); expect(tiredAt(120)).toBe(0.8);
  const p = { credit: 1, wage: 100, worked: 0, inTown: 0, bonus: 0.85, grade: 1 as const, rested: 0, help: 0 }; expect(pays(p).den).toBe(160); expect(pays({ ...p, bonus: 0, worked: 61 }).den).toBe(90); expect(pays({ ...p, bonus: 0, worked: 121 }).den).toBe(80);
  expect(pays(p).xp).toBe(15); expect(pays({ ...p, rested: 5 }).xp).toBe(30); expect(pays({ ...p, inTown: 120 }).xp).toBe(11);
  expect(helpOf(1, 100)).toBeCloseTo(0.5, 1); expect(helpOf(30, 50)).toBe(0); expect(helpOf(61, 119)).toBe(0); expect(helpOf(1, 1)).toBe(0);
});
test('the grades of the work itself', () => {
  expect([WARM, WARM / 2, 1, 0, -WARM + 1, -WARM].map((l) => served(l, WARM))).toEqual([0, 0, 1, 2, 2, 3]); expect([[0.7, 85], [0.7, 84], [1, 60], [1, 59], [1.5, 25], [1.51, 100], [0.1, 24]].map(([a, b]) => delivered(a, b))).toEqual([0, 1, 1, 2, 2, 3, 3]);
  expect([0, 1, 2, 3, 5, 6].map(driven)).toEqual([0, 1, 1, 2, 2, 3]); expect(dents(2, false)).toBe(1); expect(dents(10, false)).toBe(15); expect(dents(10, true)).toBe(30);
});
test('ten failed minutes send somebody home from rank 3, never from rank 2; never a level, at most one rank', () => {
  const fail = (d: ReturnType<typeof desk>) => { let n = 0; while (n < 60 && d.c.done('a', 'prolet', 0.4, 3, '')) { n++; d.wait(0.4); } return n; };
  const low = desk(300); low.rank(2); expect(fail(low)).toBe(60); expect(low.last('fired')).toBeUndefined(); expect(low.u.work!.k[0]).toBeLessThan(1000);
  const d = desk(251); d.rank(3); const n = fail(d); expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(30); expect(d.last('fired')).toMatchObject({ rank: 2, lost: 5 }); expect(levelOf(d.u.xp)).toBe(4); expect(d.u.xp).toBeGreaterThanOrEqual(250);
  const notes = d.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' '); for (const w of ['Внимавај', 'Последна опомена', 'Уште една грешка']) expect(notes).toContain(w);
  expect(d.c.begin('a', 'prolet')).toMatch(/Врати се/); expect(d.u.work!.o[0]).toBe(Date.UTC(2027, 0, 1, 4)); expect(d.c.begin('a', 'town')).toBeNull(); expect(d.last('career').mood[0]).toBe(3);
  // Elsewhere they do not begin at the bottom: 80 % of the wage of the rank below
  d.wait(3); const had = d.u.coins; d.c.done('a', 'town', 1, 1, ''); expect(d.u.coins - had).toBe(100); d.wait(60 * 24 * 2.5); expect(d.c.begin('a', 'prolet')).toBeNull();
  // The lost shifts come back at double speed
  d.c.message('a', { do: 'start', c: 0 }); const s = d.u.work!.s[0]; d.c.done('a', 'prolet', 1, 1, ''); expect(d.u.work!.s[0] - s).toBeCloseTo(20); d.rank(3); fail(d); expect(d.u.work!.o[0]).toBe(Date.UTC(2027, 0, 5, 4)); // on Friday, so from Saturday three days
});
test('a night forgives four strikes and brings rest; a new week begins from nothing', () => {
  const d = desk(); d.rank(3); d.u.work!.k[0] = 700; d.c.day(d.u); d.u.now!.r = 0; d.u.now!.w = 5000; d.wait(24 * 60); d.c.day(d.u); expect(d.u.work!.k[0]).toBe(300); expect(d.u.now).toMatchObject({ w: 0, r: 3000 });
  d.wait(24 * 60 * 9); d.c.day(d.u); expect(d.u.work!.k[0]).toBe(0); expect(d.u.now!.r).toBe(12_000);
  d.u.now!.wm = 23_990; d.wait(3); const had = d.u.coins; d.c.done('a', 'prolet', 0.4, 1, ''); expect(d.u.coins - had).toBeGreaterThanOrEqual(1500); d.wait(24 * 60 * 7); d.c.day(d.u); expect(d.u.now!.wm).toBe(0);
});
test('an exam: four warm drinks bring the next rank, a bad one costs a shift', () => {
  const d = desk(); d.c.begin('a', 'prolet'); d.c.message('a', { do: 'exam', c: 0 }); expect(d.c.busy('a')).toBe(false); d.u.work!.s[0] = 800; d.c.message('a', { do: 'exam', c: 0 }); expect(d.c.busy('a')).toBe(true);
  for (let i = 0; i < 3; i++) d.c.done('a', 'prolet', 0.4, 1, ''); expect(d.last('graded').exam).toBe(1); d.c.done('a', 'prolet', 0.4, 2, '', { neutral: true }); expect(d.last('graded').exam).toBeUndefined(); d.c.done('a', 'prolet', 0.4, 0, ''); expect(d.last('graded').up).toBe(2); expect(d.u.work!.r[0]).toBe(2); expect(d.c.rank('a', 'prolet')).toBe(2);
  const e = desk(); e.c.begin('a', 'prolet'); e.u.work!.s[0] = 900; e.c.message('a', { do: 'exam', c: 0 }); e.c.done('a', 'prolet', 0.4, 2, ''); expect(e.last('graded').exam).toBe('failed'); expect(e.u.work!.r[0]).toBe(1); expect(e.u.work!.s[0]).toBeLessThan(805);
});
test('one career grows below level 11, then two; the other work only helps out', () => {
  const d = desk(); d.c.begin('a', 'prolet'); d.c.begin('a', 'town'); expect(d.u.work!.on).toEqual([K('town')]); d.u.work!.s[K('town')] = 300; d.c.begin('a', 'courier'); expect(d.u.work!.on).toEqual([K('town')]);
  d.c.done('a', 'courier', 0.4, 1, ''); expect(d.u.coins).toBe(40); expect(d.u.work!.s[K('courier')]).toBe(0); d.c.message('a', { do: 'start', c: K('courier') }); expect(d.u.work).toMatchObject({ on: [K('courier')] }); expect(d.u.work!.s[K('town')]).toBe(300);
  d.u.xp = xpFor(11); d.c.message('a', { do: 'start', c: K('town') }); expect(d.u.work!.on).toEqual([K('courier'), K('town')]); d.c.message('a', { do: 'start', c: K('kitchen') }); expect(d.u.work!.on).toHaveLength(2);
});
test('three pieces a day may go wrong without a fault and pay half, the fourth pays nothing', () => {
  const d = desk(); d.rank(3); const den: number[] = []; for (let i = 0; i < 4; i++) { d.wait(1); const had = d.u.coins; d.c.done('a', 'prolet', 0.4, 3, '', { neutral: true }); den.push(d.u.coins - had); } expect(den).toEqual([25, 25, 25, 0]); expect(d.u.work!.k[0]).toBe(0);
});
test('hooks: shut from outside, what a version does not know stays', () => {
  const d = desk(1000); d.c.close('a', 'police', d.now() + 60_000); expect(d.c.begin('a', 'police')).toMatch(/Врати се/); d.works(true); expect(d.c.busy('a')).toBe(true);
  expect(cleanWork({ r: [3], zz: { a: 1 } })).toMatchObject({ zz: { a: 1 } }); expect(cleanWork({ r: [3] })!.r).toHaveLength(CAREERS.length); expect(cleanWork(7)).toBeUndefined();
});

/* ---------- carrying over ---------- */
const folder = () => { const dir = mkdtempSync(join(tmpdir(), 'career-')); return { dir, purses: join(dir, 'purses.json'), town: join(dir, 'town.json'), accounts: join(dir, 'accounts.json') }; };
const old = {
  first: { coins: 12_345, xp: 5000, drinks: [5, 0, 0, 0, 0, 0, 0, 9], seen: 20_800, car: SHOWN[0].color, laps: [61_000, 0, 70_500], fish: 4.2, bag: { rocket: 3, santa: 1 }, filled: 1_790_000_000_000, gave: 300, caught: 1, bills: [{ den: 60, what: 'Казна' }], day: { d: 20_800, n: [1, 0, 0] }, hp: 80, needs: [50, 50, 50, 50], later: { from: 'another version' } },
  new: { coins: 300, xp: 40, drinks: [], seen: 20_800 }, rich: { coins: 2_000_000, xp: 1_500_000, drinks: [], seen: 1 }, 'account:abc': { coins: 10, xp: 100, drinks: [], seen: 20_800 },
};
const account = (id: string, made: number) => ({ id, mail: `hash-${id}`, name: id, look: [], made, seen: made, sessions: [] });
function start(f: ReturnType<typeof folder>) { const purses = new Purses(f.purses), accounts = new Accounts(f.accounts), chest = new Chest(f.town); return { purses, chest, did: welcomeOld(purses, accounts, chest, f.purses) }; }
const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
test('an old file is copied and carried over once: nobody loses anything, the first ones get their parcel', () => {
  const f = folder(); writeFileSync(f.purses, JSON.stringify(old)); writeFileSync(f.town, JSON.stringify({ coins: 50, laps: [{ ms: 1, name: 'A' }] })); writeFileSync(f.accounts, JSON.stringify({ pepper: 'p', accounts: [account('abc', 1), account('none', 1), account('late', FOUNDER_UNTIL)] }));
  expect(start(f).did).toBe(true); const a = read(f.purses); expect(read(`${f.purses}.before-levels`)).toEqual(old); expect(read(f.town)).toMatchObject({ coins: 50, levels: 1, laps: [{ ms: 1, name: 'A' }] });
  const { coins, ...rest } = old.first; expect(a.first).toMatchObject({ ...rest, coins: coins + FOUNDER, founder: 1, old: 1, pick: 3 });
  expect(a.new).toMatchObject({ coins: 300, xp: 40, old: 1 }); expect(a.new.founder).toBeUndefined(); expect(a.new.pick).toBeUndefined(); expect(a.rich).toMatchObject({ coins: 2_003_000, xp: 1_500_000 }); expect(a['account:abc']).toMatchObject({ coins: 3010, founder: 1 }); expect(a['account:none'].coins).toBe(3300); expect(a['account:late']).toBeUndefined();
  expect(start(f).did).toBe(false); const again = start(f); again.purses.touch(); again.purses.save(); expect(read(f.purses)).toEqual(a);
  // Killed after the purses, before the town chest was written
  writeFileSync(f.town, '{}'); expect(start(f).did).toBe(true); expect(read(f.purses)).toEqual(a);
  // Killed before the purses were written: the copy is there, the old file as well
  copyFileSync(`${f.purses}.before-levels`, f.purses); writeFileSync(f.town, '{}'); start(f); expect(read(f.purses).first).toEqual(a.first);
});
test('without a copy nothing is touched, a broken file is not taken for an empty one, and a new town just begins', () => {
  const f = folder(); writeFileSync(f.purses, JSON.stringify(old)); mkdirSync(`${f.purses}.before-levels.part`); expect(start(f).did).toBe(false); expect(read(f.purses)).toEqual(old); expect(existsSync(f.town)).toBe(false);
  const g = folder(); writeFileSync(g.purses, '{"half'); expect(start(g).did).toBe(false); expect(existsSync(g.town)).toBe(false);
  const h = folder(), s = start(h); expect(s.did).toBe(true); const u = s.purses.open('somebody-new-123456'); expect(u.since).toBeDefined(); u.xp = 900; s.purses.save(); writeFileSync(h.town, '{}'); expect(start(h).purses.open('somebody-new-123456').founder).toBeUndefined();
});
test('the parcel goes with the purse into an account, and there is only one', () => {
  const p = new Purses(); const u = p.open('guest-secret-12345'); foundsNew(p, { id: 'x', made: FOUNDER_UNTIL }); expect(p.ofAccount('x').founder).toBeUndefined();
  u.founder = 1; u.coins = 3300; p.claim('guest-secret-12345', 'y'); foundsNew(p, { id: 'y', made: 1 }); expect(p.ofAccount('y').coins).toBe(3300); foundsNew(p, { id: 'z', made: 1 }); foundsNew(p, { id: 'z', made: 1 }); expect(p.ofAccount('z').coins).toBe(3300);
});

/* ---------- in town ---------- */
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
let clock = Date.UTC(2026, 11, 30, 9);
const secret = (n: string) => `purse-${n}`.padEnd(24, 'x'), bar = (() => { for (let y = OY - 4; y < OY + 14; y++) for (let x = OX - 4; x < OX + 23; x++) if (atBar(x + 0.5, y + 0.5) && !blocked(world, x + 0.5, y + 0.5)) return { x: x + 0.5, y: y + 0.5 }; throw new Error('no bar'); })();
function town(set: (u: Kept, name: string) => void = () => {}) {
  const room = new Room('a', () => {}, () => [], () => clock);
  const enter = (name: string, extra = {}) => {
    const c = new Fake(), hello = (more = {}) => room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [], ...extra, ...more })); set(room.purses.open(secret(name)), name); hello();
    const say = (m: object, ms = 1000) => { clock += ms; room.message(c, JSON.stringify(m)); };
    return { c, id: c.last('welcome')!.id, hello, say, go: (x: number, y: number, m = false, ms = 1000) => say({ t: 'move', x, y, d: 0, m }, ms), job: () => c.last('job')!.job as Job, graded: () => c.last('graded') as Extract<CareerTold, { t: 'graded' }>, u: () => room.purses.open(secret(name)), notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | ') };
  };
  return { room, enter, run: (s: number) => { for (let i = 0; i < s; i++) { clock += 1000; room.tick(); } } };
}
const known = (r: number, c = 'prolet') => (u: Kept) => { u.xp = 1000; u.work = cleanWork({ on: [K(c)], r: CAREERS.map((_, i) => (i === K(c) ? r : 0)), s: CAREERS.map((_, i) => (i === K(c) ? RANKS[r - 1] * 100 : 0)) }); };

test('between two guests one sees when the next one comes, and may wipe a table', () => {
  const { enter, run } = town(), a = enter('Ana'); a.go(bar.x, bar.y); a.say({ t: 'work', k: 'waiter' });
  a.go(a.job().x, a.job().y); a.say({ t: 'work' }); a.go(bar.x, bar.y); a.say({ t: 'work' }); a.go(a.job().x, a.job().y); a.say({ t: 'work' }); expect(a.graded()).toMatchObject({ g: 0, den: 56 });
  expect(a.job()).toMatchObject({ wait: true, act: 'Избриши маса' }); const { x, y, left } = a.job(), had = a.u().coins; expect(left).toBeLessThan(24_001); a.go(x, y); a.say({ t: 'work' }); expect(a.job().text).toContain('блеска'); expect(a.u().coins).toBe(had); run(25); expect(a.job().act).toBe('Земи нарачка'); expect(a.job().wait).toBeUndefined();
});
test('rank 2 carries two orders; quitting with an order in hand is poor work and pays nothing', () => {
  const { enter } = town(known(2)), a = enter('Ana'); a.go(bar.x, bar.y); a.say({ t: 'work', k: 'waiter' });
  a.go(a.job().x, a.job().y); a.say({ t: 'work' }); expect(a.job().act).toBe('Земи нарачка'); a.go(a.job().x, a.job().y); a.say({ t: 'work' }); expect(a.job().hands).toHaveLength(2);
  a.go(bar.x, bar.y); a.say({ t: 'work' }); const l = a.job().hands!; expect(l.every((h) => h.left! > 0 && h.drink !== undefined)).toBe(true);
  a.go(l[1].x, l[1].y); a.say({ t: 'work' }); expect(a.graded().g).toBe(0); expect(a.job()).toMatchObject({ x: l[0].x, y: l[0].y }); const had = a.u().coins; a.say({ t: 'quit' }); expect(a.job()).toBeNull(); expect(a.graded()).toMatchObject({ g: 2, den: 0 }); expect(a.u().coins).toBe(had);
});
test('rank 3 keeps the order in mind: it disappears, and the wrong drink fails', () => {
  const { enter, run } = town(known(3)), a = enter('Ana'); a.go(bar.x, bar.y); a.say({ t: 'work', k: 'waiter' }); a.go(a.job().x, a.job().y); a.say({ t: 'work' }); a.go(bar.x, bar.y); a.say({ t: 'work' });
  const j = a.job(); expect(j.picks).toHaveLength(4); expect(j.drink).toBeUndefined(); const right = j.hands![0].drink; if (right !== undefined) expect(j.picks).toContain(right); run(6);
  expect(JSON.stringify(a.job().hands)).not.toContain('drink'); expect(DRINKS.some((d) => a.job().text.toLowerCase().includes(d.toLowerCase()))).toBe(false); expect(a.c.last('guests')!.g.every((g) => !g.say)).toBe(true);
  const order = (a.c.got.filter((m) => m.t === 'guests') as Extract<ServerMsg, { t: 'guests' }>[]).flatMap((m) => m.g).find((g) => g.say?.includes('ве молам'))!, wrong = j.picks!.find((d) => !order.say!.startsWith(DRINKS[d]))!;
  a.say({ t: 'career', do: 'drink', c: 99 }); expect(a.job().picks).toBeDefined(); a.say({ t: 'career', do: 'drink', c: wrong }); expect(a.job().picks).toBeUndefined(); a.go(a.job().x, a.job().y); a.say({ t: 'work' }); expect(a.graded()).toMatchObject({ g: 3, den: 0 }); expect(a.graded().why).toMatch(/^Нарачано беше/);
});
test('a line that hangs before a cold coffee is nobody\'s fault, standing still is', () => {
  for (const hangs of [true, false]) {
    const { enter } = town(), a = enter('Ana'); a.go(bar.x, bar.y); a.say({ t: 'work', k: 'waiter' }); const s = a.job(); a.go(s.x, s.y); a.say({ t: 'work' }); a.go(bar.x, bar.y); a.say({ t: 'work' });
    clock += WARM; a.go(bar.x + 0.1, bar.y, hangs); a.go(s.x, s.y, false, 3000); a.say({ t: 'work' }); expect(a.graded()).toMatchObject({ g: 2 }); expect(!!a.graded().fair).toBe(hangs);
  }
});
test('two parcels in the order one likes; a crash dents them unless the other one was faster', () => {
  const { room, enter } = town(known(2, 'courier')), a = enter('Ana'); a.go(bar.x, bar.y); a.say({ t: 'work', k: 'deliver' }); const l = a.job().hands!; expect(l).toHaveLength(2); expect(l[0].cond).toBe(100);
  const jobs = (room as any).jobs, car = { id: 900, v: 5 }, p = room.players()[0]; p.car = 900; p.carSeat = 0; jobs.crashed(car, 10); expect(a.job().hands![0].cond).toBe(85); jobs.crashed(car, 10, { id: 901, v: 30 }); expect(a.job().hands![0].cond).toBe(70);
  const b = enter('Bo'); const q = room.players().find((o) => o.id === b.id)!; q.car = 901; q.carSeat = 0; jobs.crashed(car, 10, { id: 901, v: 30 }); expect(a.job().hands![0].cond).toBe(70); p.car = p.carSeat = q.car = q.carSeat = null;
  a.go(l[1].x, l[1].y); a.say({ t: 'work' }, 20_000); expect(a.graded().g).toBe(1); expect(a.graded().why).toContain('70 %'); expect(a.job().hands).toHaveLength(1);
});
test('the park has other rounds from rank 2 on: bins, then flowers', () => {
  const { room, enter } = town(known(3, 'town')), a = enter('Ana'), jobs = (room as any).jobs, near = (x: number, y: number) => { for (let r = 0.3; r < 2; r += 0.3) for (let k = 0; k < 12; k++) { const p = { x: x + Math.cos(k) * r, y: y + Math.sin(k) * r }; if (!blocked(world, p.x, p.y)) return p; } return { x, y }; };
  for (const [n, kind, places] of [[1, /Испразни/, 5], [2, /кофа/, 4]] as const) {
    const b = near(jobs.bins[0].x, jobs.bins[0].y); a.go(b.x, b.y); jobs.rounds.set(a.id, n); jobs.cleaned.clear(); a.say({ t: 'work', k: 'clean' }); expect(a.job().act).toMatch(kind); expect(a.job().n).toEqual([0, places]);
    for (let i = 0; i < places; i++) { const q = near(a.job().x, a.job().y); a.go(q.x, q.y, false, 9000); a.say({ t: 'work' }); } expect(a.job()).toBeNull(); expect(a.graded().c).toBe(K('town')); expect(a.graded().g).toBeLessThan(2);
  }
});
test('company brings 8 points a minute to people who are there, an hour a day at most, and never to one person alone in two windows', () => {
  const { enter, run } = town(), a = enter('Ana'), b = enter('Bo'); for (const p of [a, b]) p.say({ t: 'sit', table: 0, mic: false }); run(61); expect(a.u().xp).toBe(8); run(300); expect(a.u().xp).toBeLessThanOrEqual(24); // nobody touched anything
  for (let i = 0; i < 90; i++) { a.say({ t: 'mic', on: false }); b.say({ t: 'mic', on: false }); run(59); } expect(a.u().xp).toBeGreaterThan(400); expect(a.u().xp).toBeLessThanOrEqual(480);
});
test('a mentor from level 18 helps somebody new, once a day, and both earn more close together', () => {
  const { enter } = town((u, n) => { u.xp = n === 'Ana' ? xpFor(18) : 60; }), a = enter('Ana'), b = enter('Bo'); b.say({ t: 'career', do: 'mentor', id: a.id }); expect(a.c.last('mentor')).toBeUndefined();
  a.say({ t: 'career', do: 'mentor', id: b.id }); expect(b.c.last('mentor')).toMatchObject({ id: a.id, name: 'Ana' }); b.say({ t: 'career', do: 'yes', id: a.id }); expect(a.notes()).toContain('Денес работите заедно'); a.say({ t: 'career', do: 'mentor', id: b.id }, 70_000); expect(a.notes()).toContain('Денес веќе');
});
test('an early player chooses one career once; the wall holds the names of the first ones', () => {
  const { room, enter } = town((u) => { u.xp = 5000; u.old = 1; u.founder = 1; u.pick = 3; delete u.since; }), a = enter('Ana'); expect(a.c.last('career')).toMatchObject({ founder: true, old: true, pick: 3 }); expect(room.players()[0].founder).toBe(true);
  a.say({ t: 'career', do: 'pick', c: K('courier') }); expect(a.c.last('career')).toMatchObject({ on: [K('courier')] }); expect(a.u().work!.r[K('courier')]).toBe(3); expect(a.u().work!.s[K('courier')]).toBe(2000); a.say({ t: 'career', do: 'pick', c: 0 }); expect(a.u().work!.r[0]).toBe(0);
  a.say({ t: 'career', do: 'sign' }); expect(a.c.last('wall')).toEqual({ t: 'wall', names: ['Ana'] }); a.say({ t: 'career', do: 'sign' }); expect(a.c.last('wall')!.names).toEqual([]);
});
test('nonsense from a browser does nothing', () => {
  const { enter } = town(known(2)), a = enter('Ana'), had = JSON.stringify(a.u().work); for (const m of [{ do: 'pick', c: 0 }, { do: 'exam', c: 0 }, { do: 'exam', c: 'x' }, { do: 'start', c: 3 }, { do: 'start', c: -1 }, { do: 'yes', id: 'x' }, { do: 'mentor' }, { do: 'drink', c: 1 }, { do: 'sign' }, { do: '__proto__' }, {}]) a.say({ t: 'career', ...m }); expect(JSON.stringify(a.u().work)).toBe(had);
});
test('every trade has ten names, and the hash of a purse is as before', () => {
  for (const t of TRADES) { expect(t.ranks).toHaveLength(10); expect(CAREERS[t.c]).toBeDefined(); }
  const f = folder(), k = createHash('sha256').update('secret-of-ana-1234').digest('base64url').slice(0, 22); writeFileSync(f.purses, JSON.stringify({ [k]: { coins: 7, xp: 1_500_000 } })); const p = new Purses(f.purses); expect(p.open('secret-of-ana-1234')).toMatchObject({ coins: 7, xp: 1_500_000 }); expect(dayOf(0)).toBe(0);
});
