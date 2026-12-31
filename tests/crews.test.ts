import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { cleanWork } from '../server/career.js';
import { cleanCrew } from '../server/crews.js';
import { cleanFirm, type Firm } from '../server/firms.js';
import { Purses } from '../server/purse.js';
import { Room } from '../server/room.js';
import { BONUS_MOST, bonusOf, CAREERS, RANKS, type CareerId, type Grade } from '../shared/careers.js';
import { dayOf, momentOf, weekOf } from '../shared/clock.js';
import { CHIEF, chiefs, leftover, PAIR, PLACE_IDS, POOL, ranked, STRONG, strongNow, votesNeeded, type Candidate, type CrewPage, type CrewTold } from '../shared/crews.js';
import { poolTop } from '../shared/helpers.js';
import { xpFor } from '../shared/levels.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { CODE, entryText } from '../shared/standing.js';

const secret = (n: string) => `purse-${n}`.padEnd(24, 'x'), DAY = 86_400_000;
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
/** Begins on a Monday at noon. */
const MONDAY = (() => { let d = dayOf(Date.UTC(2026, 10, 16, 12)); while (weekOf(d) === weekOf(d - 1)) d++; return momentOf(d, 12); })();
function town(file?: string, at = MONDAY) {
  let clock = at; const room = new Room('a', () => {}, () => [], () => clock, () => 0.5), inner = room as any; room.purses = new Purses(file, () => clock); room.firms.start(file); room.firms.chance = false; room.crews.start(file); room.duty.folk.clear();
  const go = (ms: number) => { clock += ms; room.tick(); }, tick = () => go(1100);
  const enter = (name: string, ranks: Partial<Record<CareerId, number>> = {}, level = 30, account = '') => {
    const c = new Fake(), u = account ? room.purses.ofAccount(account) : room.purses.open(secret(name)); if (!u.xp) { u.xp = xpFor(level); u.coins = 5000; u.work = cleanWork({ on: Object.keys(ranks).map((k) => CAREERS.indexOf(k as CareerId)), r: CAREERS.map((q) => ranks[q] ?? 0), s: CAREERS.map((q) => (ranks[q] ? RANKS[ranks[q]! - 1] * 100 : 0)) }); }
    room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [] })); const id = (c.got.find((m) => m.t === 'welcome') as { id: string }).id; if (account) inner.locals.get(id).purse = u;
    const say = (m: object) => { tick(); room.message(c, JSON.stringify({ t: 'crew', ...m })); }, page = (p: string): CrewPage => { say({ do: 'see', p }); return (c.got.filter((m) => m.t === 'crew' && 'page' in m).at(-1) as Extract<CrewTold, { page: unknown }>).page; };
    return { c, u, id, name, say, page, key: room.purses.keyOf(u)!, works: (p: CareerId, min = 30, g: Grade = 1) => room.crews.piece(id, p, min, g, false), n: (p: string, who: string) => page(p).crew.find((m) => m.name === who)!.n, notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | '), leaves: () => { room.closed(c); go(7000); }, player: () => room.players().find((q) => q.id === id)!, at: (p: CareerId) => u.work!.s[CAREERS.indexOf(p)] };
  };
  const chief = (p: string) => { const k = room.crews.crews[p]?.chief; return k === undefined ? undefined : room.crews.crews[p].people[k]?.w; };
  /** To the next Monday, with these at work every day. */
  const week = (l: ReturnType<typeof enter>[], p: CareerId, min: (i: number) => number = () => 30) => { const w = room.crews.week; for (let d = 0; d < 9 && room.crews.week === w; d++) { l.forEach((q, i) => { if (min(i)) q.works(p, min(i)); }); go(DAY); } };
  return { room, inner, enter, go, tick, chief, week, now: () => clock };
}
const c = (key: string, more: Partial<Candidate> = {}): Candidate => ({ key, rank: 7, active: 5, minutes: 60, great: 0, row: 0, ...more });

/* ---------- the rules ---------- */
test('the open rule: minutes first, a little for grades; rank 4 only while no 7 is active; two weeks and then a rest, when anybody else can', () => {
  expect(ranked([c('a'), c('b', { minutes: 90 })]).map((x) => x.key)).toEqual(['b', 'a']); expect(ranked([c('a', { great: 1 }), c('b', { minutes: 65 })])[0].key).toBe('a'); expect(ranked([c('a', { rank: 4, minutes: 999 }), c('b')]).map((x) => x.key)).toEqual(['b']); expect(ranked([c('a', { rank: 4 }), c('b', { rank: 9, active: 2 })]).map((x) => x.key)).toEqual(['a']); expect(ranked([c('a', { rank: 3 })])).toEqual([]);
  expect(ranked([c('a', { row: 2, minutes: 900 }), c('b')])[0].key).toBe('b'); expect(ranked([c('a', { row: 2 })])[0].key).toBe('a'); expect(ranked([c('a', { off: true }), c('b', { minutes: 2 })])).toEqual([]);
  const all = chiefs([['x', [c('a', { minutes: 100 }), c('b')]], ['y', [c('a', { minutes: 200 })]], ['z', [c('a')]]]); expect([...all]).toEqual([['y', 'a'], ['x', 'b']]);
});
test('what is left of a pool: even, never above the limits, nothing for a minute of work', () => {
  const l = (n: number, minutes = 100) => Array.from({ length: n }, (_, i) => ({ key: `k${i}`, minutes, here: 0, all: 0 })); expect([...leftover(1500, l(1)).values()]).toEqual([600]); expect([...leftover(1500, l(5)).values()]).toEqual([300, 300, 300, 300, 300]); expect(leftover(1500, l(3, 5)).size).toBe(0); expect([...leftover(1500, l(1, 12)).values()]).toEqual([120]); expect(leftover(1500, [{ key: 'a', minutes: 99, here: 0, all: POOL.all }]).size).toBe(0);
  for (let n = 1; n < 30; n++) expect([...leftover(1500, l(n)).values()].reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(1500); expect(votesNeeded(3)).toBe(2); expect(votesNeeded(4)).toBe(3);
});
test('chief and strong shift stay inside the limit of every bonus', () => { expect(bonusOf(7, CHIEF.bonus + STRONG.bonus)).toBeLessThanOrEqual(BONUS_MOST); const noon = momentOf(20_800, 12); expect(strongNow(12, noon)).toBe(true); expect(strongNow(10, noon)).toBe(false); expect(strongNow(11, noon)).toBe(true); expect(strongNow(undefined, noon)).toBe(false); expect(poolTop(0)).toBeGreaterThanOrEqual(50); expect(poolTop(5)).toBeLessThanOrEqual(3000); });

/* ---------- a week in town ---------- */
test('Monday at five: the one who worked most is chief, with a sign, a line in the diary and 5 percent; alone in town a resident is', () => {
  const w = town(), a = w.enter('Ana', { setek: 7 }), b = w.enter('Bo', { setek: 8 }), z = w.enter('Ze', { setek: 3 }); expect(a.page('setek').chief).toMatchObject({ res: true }); w.week([a, b, z], 'setek', (i) => [40, 20, 90][i]); expect(w.chief('setek')).toBe('Ana'); expect(a.player().chief).toBe(true); expect(b.player().chief).toBeUndefined(); expect(a.u.diary!.some(([, k]) => k === CODE.chief)).toBe(true); expect(entryText(CODE.chief, CAREERS.indexOf('setek'))).toContain('Сетек');
  expect(w.room.crews.extra(a.id, 'setek')).toBe(CHIEF.bonus); expect(w.room.crews.extra(b.id, 'setek')).toBe(0); expect(w.room.crews.extra(a.id, 'barber')).toBe(0); const p = b.page('setek'); expect(p.chief).toMatchObject({ name: 'Ana', weeks: 1 }); expect(p.lead).toBeUndefined(); expect(JSON.stringify(p)).not.toContain(a.key); expect(p.book.some(([, k]) => k === 'left')).toBe(true); for (const q of PLACE_IDS) if (q !== 'setek') expect(w.chief(q)).toBeUndefined();
});
test('nobody of rank 7: rank 4 is enough; one alone gets a small share of the pool as a worker, and none as chief', () => {
  const w = town(), a = w.enter('Ana', { barber: 4 }), had = a.u.coins; w.week([a], 'barber'); expect(w.chief('barber')).toBe('Ana'); expect(a.u.coins - had).toBe(600); w.week([a], 'barber'); expect(a.u.coins - had).toBe(600); expect(w.chief('barber')).toBe('Ana'); w.week([a], 'barber'); expect(w.chief('barber')).toBe('Ana'); // nobody else could, so no rest either
});
test('a chief who comes back again and again: two weeks, then somebody else; resigning before does not help', () => {
  const w = town(), a = w.enter('Ana', { setek: 7 }), b = w.enter('Bo', { setek: 7 }), all = () => w.week([a, b], 'setek', (i) => [90, 30][i]), seen: (string | undefined)[] = []; for (let i = 0; i < 6; i++) { all(); seen.push(w.chief('setek')); } expect(seen).toEqual(['Ana', 'Ana', 'Bo', 'Ana', 'Ana', 'Bo']);
  all(); expect(w.chief('setek')).toBe('Ana'); a.say({ do: 'resign', p: 'setek' }); expect(w.chief('setek')).toBe('Bo'); all(); expect(w.chief('setek')).toBe('Ana'); a.say({ do: 'resign', p: 'setek' }); b.say({ do: 'resign', p: 'setek' }); expect(w.chief('setek')).toBeUndefined();
});
test('two friends feed each other: praise and pool have an end, whoever of them is chief, and wherever', () => {
  const w = town(), a = w.enter('Ana', { setek: 7, barber: 7 }), b = w.enter('Bo', { setek: 7, barber: 7 }), l = [a, b]; let praises = 0, den = 0; const gave: number[] = [];
  for (let i = 0; i < 12; i++) {
    for (let d = 0; d < 7; d++) { a.works('setek', 40); b.works('setek', 30); a.works('barber', 30); b.works('barber', 40); w.go(DAY); }
    for (const q of [a, b]) for (const p of ['setek', 'barber'] as const) q.works(p, 15);
    for (const [x, y] of [[a, b], [b, a]]) for (const p of ['setek', 'barber'] as const) { if (w.chief(p) !== x.name) continue; const was = y.at(p), coins = y.u.coins, n = x.n(p, y.name); for (let k = 0; k < 5; k++) { x.say({ do: 'praise', p, n }); x.say({ do: 'pool', p, n, v: 600 }); x.say({ do: 'pool', p, n, v: 50 }); } praises += (y.at(p) - was) / 100; den += y.u.coins - coins; } gave.push(den);
  } expect(gave.at(-1)).toBeGreaterThan(0); expect(praises).toBeGreaterThan(0); expect(praises).toBeLessThanOrEqual(2 * 4); expect(den).toBeLessThanOrEqual(PAIR.den * 4); void l;
});
test('the pool: at most two fifths for one, only for those who worked, never for oneself; the rest goes out evenly on Monday, once', () => {
  const w = town(), l = ['Ana', 'Bo', 'Ce', 'De'].map((n) => w.enter(n, { setek: 7 })), [a, b, ce, de] = l; w.week(l, 'setek', (i) => 40 - i); expect(w.chief('setek')).toBe('Ana'); for (const q of l.slice(0, 3)) q.works('setek', 20); de.works('setek', 2); const was = l.map((q) => q.u.coins), got = () => l.map((q, i) => q.u.coins - was[i]), say = (who: string, v: unknown) => a.say({ do: 'pool', p: 'setek', n: a.n('setek', who), v });
  for (const v of [601, 1500, -50, 0, 55, NaN, '600', 1e9]) say('Bo', v); say('Ana', 100); say('De', 100); expect(got()).toEqual([0, 0, 0, 0]); say('Bo', 600); say('Bo', 50); expect(got()).toEqual([0, 600, 0, 0]); b.say({ do: 'pool', p: 'setek', n: 1, v: 50 }); expect(got()[0]).toBe(0); w.week([a, b, ce], 'setek', () => 20); expect(got()[0]).toBe(0); expect(got()[1]).toBe(600); expect(got()[2]).toBeGreaterThan(0); expect(got().reduce((x, y) => x + y)).toBeLessThanOrEqual(POOL.den); const now = got(); w.tick(); w.go(60_000); expect(got()).toEqual(now); expect(ce.notes()).toContain('Бонус од');
});
test('praise is one shift, never a rank: three a week, one for a person, and not past the exam', () => {
  const w = town(), l = ['Ana', 'Bo', 'Ce', 'De', 'Ed'].map((n, i) => w.enter(n, { setek: i ? 4 : 7 })), a = l[0]; w.week(l, 'setek'); expect(w.chief('setek')).toBe('Ana'); const was = l.map((q) => q.at('setek')), praise = (who: string) => a.say({ do: 'praise', p: 'setek', n: a.n('setek', who) }); l[2].u.work!.s[CAREERS.indexOf('setek')] = RANKS[4] * 100 - 30; for (const n of ['Ana', 'Bo', 'Bo', 'Ce', 'De', 'Ed']) praise(n);
  expect(l.map((q) => q.at('setek'))).toEqual([was[0], was[1] + 100, RANKS[4] * 100, was[3] + 100, was[4]]); expect(l.map((q) => q.u.work!.r[CAREERS.indexOf('setek')])).toEqual([7, 4, 4, 4, 4]); expect(l[1].notes()).toContain('Ana те пофали'); expect(l[1].page('setek').book.filter(([, k]) => k === 'praise')).toHaveLength(3);
});
test('a chief cannot harm anybody: a reminder only after poor work and once a week, a proposal only after two, and rest only by the fixed rule', () => {
  const w = town(), a = w.enter('Ana', { setek: 7 }), b = w.enter('Bo', { setek: 5 }), k = CAREERS.indexOf('setek'); w.week([a, b], 'setek'); const say = (d: string, v?: number) => a.say({ do: d, p: 'setek', n: a.n('setek', 'Bo'), v }), work = () => JSON.stringify([b.u.work!.r, b.u.work!.s, b.u.work!.k, b.u.work!.o, b.u.coins]), had = work(); say('remind', 1); say('propose'); expect(b.notes()).not.toContain('совет'); b.works('setek', 3, 3); say('remind', 1); say('remind', 1); expect(b.notes().match(/совет/g)).toHaveLength(1); say('propose'); expect(work()).toBe(had);
  w.week([a, b], 'setek', (i) => [40, 20][i]); if (w.chief('setek') !== 'Ana') throw new Error('no chief'); b.works('setek', 3, 2); say('remind'); say('propose'); expect(JSON.parse(work())[3]).toEqual({}); expect(a.page('setek').book[0][1]).toBe('no'); // two poor ones of ten are nothing
  for (let i = 0; i < 10; i++) b.works('setek', 3, i % 2 ? 2 : 1);
  w.go(8 * DAY); expect(b.u.work!.r[k]).toBe(5);
});
test('after enough poor work the town gives a day of rest, no more, and never to somebody new', () => {
  const run = (rank: number) => { const w = town(), a = w.enter('Ana', { setek: 7 }), b = w.enter('Bo', { setek: rank }); w.week([a, b], 'setek'); const c = w.room.crews.crews.setek; for (let i = 0; i < 10; i++) b.works('setek', 3, i % 2 ? 2 : 1); c.minded = [[b.key, w.now()], [b.key, w.now() - 6 * DAY]]; a.say({ do: 'propose', p: 'setek', n: a.n('setek', 'Bo') }); return { w, b, until: b.u.work!.o[CAREERS.indexOf('setek')] }; };
  const x = run(5); expect(x.until).toBe(momentOf(dayOf(x.w.now()) + 1, 5)); expect(x.b.u.work!.r[CAREERS.indexOf('setek')]).toBe(5); expect(run(1).until).toBeUndefined();
});
test('the crew votes a chief out: secret, a majority, once; two weeks off, and strangers have no vote', () => {
  const w = town(), l = ['Ana', 'Bo', 'Ce', 'De'].map((n) => w.enter(n, { setek: 7 })), out = w.enter('Out', { setek: 7 }), [a, b, ce, de] = l; w.week(l, 'setek', (i) => 50 - i); expect(w.chief('setek')).toBe('Ana'); expect(b.page('setek').vote).toMatchObject({ crew: 4, need: 3, votes: 0, may: true }); const vote = (q: typeof a) => q.say({ do: 'vote', p: 'setek' });
  vote(out); vote(a); vote(b); vote(b); vote(b); expect(w.chief('setek')).toBe('Ana'); expect(b.page('setek').vote).toMatchObject({ votes: 1, done: true }); const kept = JSON.stringify(w.room.crews.crews.setek.votes); expect(kept).not.toContain(b.key); vote(ce); expect(w.chief('setek')).toBe('Ana'); vote(de); expect(w.chief('setek')).toBe('Bo'); expect(a.player().chief).toBeUndefined(); expect(a.notes()).toContain('друг шеф'); expect(a.u.work!.r[CAREERS.indexOf('setek')]).toBe(7);
  const seen: (string | undefined)[] = []; for (let i = 0; i < 4; i++) { w.week(l, 'setek', (j) => 50 - j); seen.push(w.chief('setek')); } expect(seen.slice(0, 2)).not.toContain('Ana'); expect(seen).toContain('Ana');
  const v = town(), two = ['Xa', 'Ya'].map((n) => v.enter(n, { barber: 7 })); v.week(two, 'barber', (i) => 50 - i); two[1].say({ do: 'vote', p: 'barber' }); expect(v.chief('barber')).toBe('Xa'); expect(two[1].page('barber').vote).toBeUndefined();
});
test('the strong shift is chosen once a week, and only by the chief', () => {
  const w = town(), a = w.enter('Ana', { setek: 7 }), b = w.enter('Bo', { setek: 7 }); w.week([a, b], 'setek', (i) => 50 - i); b.say({ do: 'hours', p: 'setek', v: 10 }); for (const v of [-1, 23, 1.5, 'x', null]) a.say({ do: 'hours', p: 'setek', v }); expect(a.page('setek').hours).toBeUndefined(); a.say({ do: 'hours', p: 'setek', v: 18 }); a.say({ do: 'hours', p: 'setek', v: 4 }); expect(b.page('setek').hours).toBe(18); w.go(momentOf(dayOf(w.now()), 18) + (new Date(w.now()).getHours() > 20 ? DAY : 0) - w.now() + 60_000); expect(w.room.crews.extra(b.id, 'setek')).toBe(STRONG.bonus); expect(w.room.crews.extra(a.id, 'setek')).toBe(STRONG.bonus + CHIEF.bonus);
});
test('the front of the line: one a day, not the same twice in a week, never the chief', () => {
  const w = town(), l = ['Ana', 'Bo', 'Ce', 'De'].map((n) => w.enter(n, { barber: 7 })), [a, b, ce, de] = l; w.week(l, 'barber', (i) => 50 - i); expect(w.chief('barber')).toBe('Ana'); const q = w.room.duty.line; void q; for (const x of [b, ce, de]) w.room.duty.line.push({ id: x.id, u: x.u, p: 'barber', at: 1 }); const order = () => w.room.duty.waiting('barber').map((x) => x.id);
  a.say({ do: 'first', p: 'barber', v: 2 }); expect(order()).toEqual([de.id, b.id, ce.id]); a.say({ do: 'first', p: 'barber', v: 2 }); expect(order()[0]).toBe(de.id); w.room.duty.line.reverse(); w.go(0); w.room.crews.crews.barber.first[0][1]--; a.say({ do: 'first', p: 'barber', v: order().indexOf(de.id) }); expect(order()[0]).toBe(ce.id); b.say({ do: 'first', p: 'barber', v: 1 }); expect(order()[0]).toBe(ce.id);
});

/* ---------- the owner ---------- */
const prolet = (own: [string, number][]) => cleanFirm({ id: 'f7', kind: 3, spot: 0, own, who: 'Gaz', visit: 0, open: 0 })!;
test('whoever holds most of Пролет stands above its three chiefs: allows, undoes, answers, sends away once a week; and is never chief there', () => {
  const w = town(), o = w.enter('Own', { kitchen: 9 }, 60), a = w.enter('Ana', { kitchen: 7 }), b = w.enter('Bo', { kitchen: 7 }); w.room.firms.firms.push(prolet([[o.key, 6], [a.key, 3]])); w.week([o, a, b], 'kitchen', (i) => 60 - i); expect(w.chief('kitchen')).toBe('Ana'); expect(a.page('kitchen')).toMatchObject({ owner: 'Own' }); expect(a.page('kitchen').own).toBeUndefined(); expect(o.page('kitchen').own).toMatchObject({ praise: true, hours: true, drop: true }); expect(o.page('setek').own).toBeUndefined();
  a.say({ do: 'hours', p: 'kitchen', v: 9 }); const was = b.at('kitchen'); a.say({ do: 'praise', p: 'kitchen', n: a.n('kitchen', 'Bo') }); expect(b.at('kitchen')).toBe(was + 100); b.say({ do: 'undo', p: 'kitchen' }); expect(b.at('kitchen')).toBe(was + 100); o.say({ do: 'undo', p: 'kitchen' }); o.say({ do: 'undo', p: 'kitchen' }); expect(b.at('kitchen')).toBe(was); o.say({ do: 'allow', p: 'kitchen', n: 1, v: 0 }); expect(o.page('kitchen').hours).toBeUndefined(); o.say({ do: 'allow', p: 'kitchen', n: 2, v: 500 }); expect(w.room.crews.crews.kitchen.pool).toBe(0);
  const k = w.room.crews.crews.kitchen; k.minded = [[b.key, w.now()], [b.key, w.now() - DAY]]; a.say({ do: 'propose', p: 'kitchen', n: a.n('kitchen', 'Bo') }); expect(o.page('kitchen').own!.asks).toEqual([{ n: a.n('kitchen', 'Bo'), name: 'Bo', rest: false }]); o.say({ do: 'answer', p: 'kitchen', n: a.n('kitchen', 'Bo'), v: 0 }); expect(b.u.work!.o).toEqual({}); expect(o.page('kitchen').book[0][1]).toBe('no'); // an owner cannot send anybody home for nothing either
  a.say({ do: 'drop', p: 'kitchen' }); expect(w.chief('kitchen')).toBe('Ana'); o.say({ do: 'drop', p: 'kitchen' }); expect(w.chief('kitchen')).toBe('Bo'); o.say({ do: 'drop', p: 'kitchen' }); expect(w.chief('kitchen')).toBe('Bo');
});
test('an own place: the owner names a chief from two people on; the pool leaves the till; naming in a circle brings nobody more', () => {
  const w = town(), o = w.enter('Own', {}, 60), a = w.enter('Ana', { shop: 3 }), b = w.enter('Bo', { shop: 3 }), x = w.enter('Xe'), day = w.room.firms.today(), f: Firm = cleanFirm({ id: 'f9', kind: 2, spot: 3, own: [[o.key, 10]], who: 'Own', visit: day, open: day, till: 5000, staff: [{ k: a.key, w: 'Ana', v: 10, s: 0, n: 0 }] })!; w.room.firms.firms.push(f); const till = () => f.till + f.now.r - f.got;
  expect(o.page('f9')).toMatchObject({ chief: null, own: { pool: 0, top: poolTop(2) } }); o.say({ do: 'name', p: 'f9', n: o.n('f9', 'Ana') }); expect(w.room.crews.crews.f9.chief).toBeUndefined(); f.staff!.push({ k: b.key, w: 'Bo', v: 0, s: 0, n: 0 }); x.say({ do: 'see', p: 'f9' }); expect(x.c.got.some((m) => m.t === 'crew' && 'page' in m)).toBe(false); o.say({ do: 'name', p: 'f9', n: o.n('f9', 'Ana') }); expect(w.chief('f9')).toBe('Ana'); expect(a.player().chief).toBe(true); expect(w.room.crews.adds(f, a.key)).toBe(CHIEF.bonus); expect(w.room.crews.adds(f, b.key)).toBe(0);
  a.say({ do: 'pool', p: 'f9', n: a.n('f9', 'Bo'), v: 50 }); expect(b.u.coins).toBe(5000); o.say({ do: 'allow', p: 'f9', n: 2, v: 1e6 }); o.say({ do: 'allow', p: 'f9', n: 2, v: poolTop(2) }); const had = till(), all = () => a.u.coins + b.u.coins + o.u.coins + till(), sum = all(); for (let i = 0; i < 6; i++) { a.say({ do: 'pool', p: 'f9', n: a.n('f9', 'Bo'), v: 100 }); b.say({ do: 'pool', p: 'f9', n: a.n('f9', 'Ana'), v: 100 }); o.say({ do: 'name', p: 'f9', n: o.n('f9', i % 2 ? 'Ana' : 'Bo') }); } expect(all()).toBeCloseTo(sum, 6); expect(had - till()).toBeGreaterThan(0); expect(had - till()).toBeLessThanOrEqual(poolTop(2)); expect(w.room.crews.crews.f9.gifts.filter(([, , , d]) => !d).length).toBeLessThanOrEqual(3);
  f.till = 0; f.now.r = f.got; const poor = b.u.coins; a.say({ do: 'pool', p: 'f9', n: a.n('f9', 'Bo'), v: 50 }); expect(b.u.coins).toBe(poor); f.staff = []; w.tick(); w.tick(); expect(w.room.crews.crews.f9.chief).toBeUndefined(); expect(a.player().chief).toBeUndefined(); w.room.firms.firms.pop(); w.tick(); w.tick(); expect(w.room.crews.crews.f9).toBeUndefined();
});

/* ---------- the file, and people who go ---------- */
test('a chief who deletes the account is nowhere any more: not in the book, not in a list, and somebody else is chief', () => {
  const w = town(), a = w.enter('Ana', { setek: 7 }, 30, 'acc1'), b = w.enter('Bo', { setek: 7 }), ce = w.enter('Ce', { setek: 7 }); w.week([a, b, ce], 'setek', (i) => 50 - i); expect(w.chief('setek')).toBe('Ana'); expect(a.key).toBe('account:acc1'); a.say({ do: 'praise', p: 'setek', n: a.n('setek', 'Bo') }); b.say({ do: 'vote', p: 'setek' }); w.inner.locals.get(a.id).purse = undefined; w.room.purses.eraseAccount('acc1'); const text = JSON.stringify(w.room.crews.save()); expect(text).not.toContain('acc1'); expect(text).not.toContain('Ana'); expect(text).toContain('Некој'); expect(w.chief('setek')).toBe('Bo'); expect(b.page('setek').crew.some((m) => m.name === 'Ana')).toBe(false);
});
test('a guest who makes an account stays chief, and their vote stays one', () => {
  const w = town(), l = ['Ana', 'Bo', 'Ce'].map((n) => w.enter(n, { setek: 7 })), [a, b] = l; w.week(l, 'setek', (i) => 50 - i); b.say({ do: 'vote', p: 'setek' }); w.room.purses.claim(secret('Ana'), 'one'); w.room.purses.claim(secret('Bo'), 'two'); const s = w.room.crews.crews.setek; expect(s.chief).toBe('account:one'); expect(Object.keys(s.people)).toContain('account:two'); expect(JSON.stringify(s)).not.toContain(a.key); b.say({ do: 'vote', p: 'setek' }); expect(s.votes).toHaveLength(1); expect(b.page('setek').vote).toMatchObject({ votes: 1, done: true });
});
test('the file: an old one loads unchanged with a copy first, everything comes back, what is not known stays, nonsense has an end', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'crews-')), 'purses.json'), old = { abc: { coins: 500, xp: 5000, drinks: [0, 0, 0, 0, 0, 0, 0, 0], seen: 1, later: { x: 1 } }, 'town:else': [1] }; writeFileSync(file, JSON.stringify(old)); const w = town(file); expect(existsSync(`${file}.before-crews`)).toBe(true); w.room.purses.touch(); w.room.purses.save(); expect(JSON.parse(readFileSync(file, 'utf8'))).toMatchObject(old);
  const a = w.enter('Ana', { setek: 7 }), b = w.enter('Bo', { setek: 7 }); w.week([a, b], 'setek', (i) => 50 - i); a.say({ do: 'hours', p: 'setek', v: 7 }); a.say({ do: 'praise', p: 'setek', n: a.n('setek', 'Bo') }); w.room.purses.touch(); w.room.purses.save(); const now = JSON.parse(readFileSync(file, 'utf8')); now['town:crews'].crews.setek.later = 5; now['town:crews'].crews.moon = { a: 1 }; now['town:crews'].new = 'x'; writeFileSync(file, JSON.stringify(now));
  const v = town(file, w.now()); expect(v.room.crews.crews.setek).toMatchObject({ chief: a.key, hours: 7 }); expect(JSON.parse(JSON.stringify(v.room.crews.save()))).toEqual(now['town:crews']);
  for (const x of [null, 5, 'x', []]) expect(cleanCrew(x)).toBeNull(); const bad = cleanCrew({ people: { a: { n: 1, w: 5, d: [[1, 1e9, 1], 'x'], g: [[1, 9]] }, b: 7, __proto__: {} }, hours: 99, gifts: [['a', 'b', 1, -5]], book: [{ at: 1, k: 'nonsense', a: ['', ''] }, 5], votes: ['short'], pool: -5, chief: {}, undo: { at: 'x' } })!; expect(bad).toMatchObject({ people: { a: { n: 1, w: '', d: [], g: [] } }, gifts: [], book: [], votes: [], pool: 0 }); expect(bad.hours).toBeUndefined(); expect(bad.chief).toBeUndefined();
});
test('a town that was off for weeks pays the last pool once and goes on', () => {
  const w = town(), a = w.enter('Ana', { setek: 5 }), b = w.enter('Bo', { setek: 5 }); a.works('setek', 60); b.works('setek', 60); const had = a.u.coins; w.go(30 * DAY); const got = a.u.coins - had; expect(got).toBeGreaterThan(0); expect(got).toBeLessThanOrEqual(600); w.go(DAY); w.go(DAY); expect(a.u.coins - had).toBe(got); expect(w.chief('setek')).toBeUndefined();
});
