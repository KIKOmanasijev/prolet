import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { KEYS, PAIRS, sheet, STEPS } from '../server/act-tasks.js';
import { cleanWork } from '../server/career.js';
import { Purses, type Kept } from '../server/purse.js';
import { Room } from '../server/room.js';
import { ACTS, CLOTHES, DEALS, JOINT, JUDGE, LINE, MIXED, missed, special, stopped, together, TIME, type ActTold } from '../shared/acts.js';
import { PATROL, TAXIS } from '../shared/cars.js';
import { CAREERS, examOf, RANKS, TRADES, WORTH, type CareerId, type CareerTold } from '../shared/careers.js';
import { warmFor, type Job } from '../shared/jobs.js';
import { STOVE } from '../shared/kitchen.js';
import { LEVELS, LIVE, OPENS } from '../shared/levels.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { atBar, blocked, buildWorld, OX, OY, parkBins } from '../shared/world.js';

const world = buildWorld(), K = (c: CareerId) => CAREERS.indexOf(c), secret = (n: string) => `purse-${n}`.padEnd(24, 'x');
const bar = (() => { for (let y = OY - 4; y < OY + 14; y++) for (let x = OX - 4; x < OX + 23; x++) if (atBar(x + 0.5, y + 0.5) && !blocked(world, x + 0.5, y + 0.5)) return { x: x + 0.5, y: y + 0.5 }; throw new Error('no bar'); })();
const lucky = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/* ---------- the table ---------- */
test('every career has ten acts and exams, and says what each rank brings', () => {
  for (const [c, l] of Object.entries(ACTS)) {
    expect(l, c).toHaveLength(10); const t = TRADES.find((q) => CAREERS[q.c] === c)!; expect(new Set(l!.map((a) => a.news)).size).toBe(10);
    l!.forEach((a, i) => {
      if (i) { expect(t.news[i + 1]).toBe(a.news); const e = examOf(t.c, i + 1); expect(e.text.length).toBeGreaterThan(10); expect(e.text, `${c} ${i + 1}`).not.toBe('Пет работи по ред, без ниту една слаба.'); if (e.mode === 'act') expect(special(a), `${c} ${i + 1}`).toBe(true); }
      if (a.name) { expect(a.about).toBeTruthy(); if (a.game === 'stop') expect([a.rounds, a.go, a.halt, a.tint].every(Boolean)).toBe(true); else if (a.game === 'remember') expect(a.len! > 2 && a.each! > 0 && new Set(a.signs).size === a.signs!.length).toBe(true); else if (a.game === 'sort') expect(KEYS, `${c} ${i + 1}`).toContain(`${c} ${i + 1}`); }
    });
  }
  expect(Object.keys(ACTS)).toHaveLength(6); for (const x of MIXED) if (x.act) expect(KEYS).toContain(`${x.a} ${x.b}`);
});
test('no answer fits twice, every sheet can be solved, and an answer that is used up is not asked again', () => {
  for (const [k, l] of Object.entries(PAIRS)) { expect(l.length, k).toBeGreaterThanOrEqual(8); expect(new Set(l.map((p) => p[0])).size).toBe(l.length); expect(new Set(l.map((p) => p[1])).size).toBe(l.length); } for (const l of Object.values(STEPS)) for (const s of l) expect(new Set(s).size).toBe(s.length);
  const dice = lucky(); for (const k of KEYS) for (let i = 0; i < 200; i++) { const s = sheet(k, dice)!; expect(s.asks.length, k).toBeGreaterThanOrEqual(4); for (const q of s.asks) { expect(q.right, k).toBeGreaterThanOrEqual(0); expect(q.right).toBeLessThan(q.opts.length); expect(new Set(q.opts).size, `${k}: ${q.ask} ${q.opts}`).toBe(q.opts.length); expect(q.opts.join()).not.toMatch(/NaN|undefined|-\d/); } if (s.asks[0].opts === s.asks[1].opts) expect(new Set(s.asks.map((q) => q.right)).size).toBe(s.asks.length); }
  expect(sheet('__proto__', dice)).toBeNull(); expect(sheet('constructor', dice)).toBeNull();
});
test('grades of the small games', () => {
  expect([0, 1, 2, 3, 9].map(missed)).toEqual([0, 1, 2, 3, 3]); expect([0, LINE[0], -LINE[1], LINE[2], 2].map(stopped)).toEqual([0, 0, 1, 2, 3]);
  expect(together([0, 0, 0])).toBe(0); expect(together([0, 0, 3])).toBe(1); expect(together([3, 3, 3])).toBe(3); expect(together([0, 1, 0])).toBe(0); expect(together([2, 2, 1])).toBe(2);
});
test('what the levels promise for this release is there', () => { expect(LIVE.has(10)).toBe(true); expect(OPENS.filter((o) => o.release === 10).map((o) => [o.level, o.text])).toEqual([[JOINT.from, 'Заедничка смена'], [CLOTHES.from, 'Работна облека во твои бои']]); });

/* ---------- in town ---------- */
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
type Ranks = Partial<Record<CareerId, number>>;
function town(dice: () => number = () => 0.5) {
  let clock = Date.UTC(2026, 10, 18, 9); const room = new Room('a', () => {}, () => [], () => clock, dice), inner = room as any;
  const wait = (s: number) => { for (let i = 0; i < Math.round(s * 4); i++) { clock += 250; room.drive(); if (i % 4 === 3) room.tick(); } };
  const enter = (name: string, ranks: Ranks = {}, xp = 1000) => {
    const c = new Fake(), u: Kept = room.purses.open(secret(name)); u.xp = xp; u.coins = 1000; const k = Object.keys(ranks) as CareerId[]; u.work = cleanWork({ on: k.map(K).slice(0, 2), r: CAREERS.map((q) => ranks[q] ?? 0), s: CAREERS.map((q) => (ranks[q] ? RANKS[ranks[q]! - 1] * 100 : 0)) });
    const hello = (more = {}) => room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [], ...more })); hello(); const say = (m: object, s = 0.5) => { wait(s); room.message(c, JSON.stringify(m)); };
    const id = c.last('welcome')!.id, a = {
      c, u, id, say, hello, go: (x: number, y: number) => say({ t: 'move', x, y, d: 0, m: false }), job: () => c.last('job')?.job as Job | null, graded: () => c.last('graded') as Extract<CareerTold, { t: 'graded' }>, view: () => (c.last('shift') as Extract<ActTold, { t: 'shift' }> | undefined)?.on ?? null, tap: (v: number, more = {}) => say({ t: 'shift', do: 'tap', n: a.view()!.n, v, ...more }, 0.25),
      run: () => inner.shifts.runs.get(id), notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | '), player: () => room.players().find((p) => p.id === id)!, ready: (k: CareerId) => { u.work!.s[K(k)] = RANKS[u.work!.r[K(k)]] * 100; },
      /** Plays the panel that is open, with so many mistakes. */
      solve: (wrong = 0) => { for (let i = 0; i < 40 && a.view(); i++) {
        const v = a.view()!, r = a.run(); if (v.is === 'pick') return a.tap(0); if ((v.is === 'ask' && v.show) || (v.is === 'signs' && v.seq)) { wait(1); continue; }
        if (v.is === 'cup') { a.tap(0); const s = v.s + (wrong ? 5 : 0); wait(Math.ceil(s * 4) / 4 - 0.25); if (a.view()) a.tap(1, { s }); continue; }
        const right = v.is === 'signs' ? r.seq[r.got.length] : r.sheet.asks[r.k].right; if (wrong > 0) { wrong--; a.tap([0, 1, 2, 3].find((q) => q !== right && !r.off.includes(q))!); } else a.tap(right);
      } },
      until: (what: () => unknown, s = 60) => { for (let i = 0; i < s && !what(); i++) wait(1); expect(what()).toBeTruthy(); },
      /** Between two pieces of the work, as after the last one. */ rest: () => { const { doing } = inner.jobs, d = doing.get(id); inner.jobs.dismiss(d); inner.jobs.pause(id, { ...d, stage: 'wait', hands: undefined, who: undefined }, 1000); },
      /** Now the next piece is a special one. */ due: (k: CareerId) => { const m = inner.shifts.memory(u); m.n[k] = 9; m.next = {}; },
      drive: (x: number, y: number, v = 0, car = a.player().car!) => { Object.assign(inner.cars[car], { x, y }); Object.assign(inner.locals.get(id), { fresh: true }); say({ t: 'drive', c: car, x, y, a: 0, v }); },
    }; return a;
  };
  return { room, inner, enter, wait, now: () => clock };
}
type Ana = ReturnType<ReturnType<typeof town>['enter']>;
const waiter = (a: Ana) => { a.go(bar.x, bar.y); a.say({ t: 'work', k: 'waiter' }); };

test('a waiter of rank 4 gets the milk between two guests, and serves on after it', () => {
  const { enter } = town(), a = enter('Ana', { prolet: 4 }); waiter(a); expect(a.job()!.act).toBe('Земи нарачка'); a.rest(); expect(a.view()).toBeNull(); a.until(() => a.job()?.act === 'Земи нарачка');
  a.rest(); a.due('prolet'); a.until(() => a.view()); expect(a.view()).toMatchObject({ is: 'cup', name: 'Млеко за макијато', k: [0, 3] }); a.solve(); expect(a.graded()).toMatchObject({ c: K('prolet'), g: 0 }); expect(a.graded().den).toBeGreaterThan(50); expect(a.view()).toBeNull(); a.until(() => a.job()?.act === 'Земи нарачка');
});
test('the exam is played with the act of the next rank, and only good ones pass', () => {
  for (const wrong of [0, 2]) {
    const { enter, inner } = town(lucky()), a = enter('Ana', { prolet: 6 }); a.ready('prolet'); a.say({ t: 'career', do: 'exam', c: K('prolet') }); waiter(a); expect(inner.jobs.doing.get(a.id).mode).toBeUndefined(); // an ordinary guest does not count
    for (let i = 0; i < 3 && a.graded()?.exam !== 'failed'; i++) { a.rest(); a.until(() => a.view(), 90); expect(a.view()).toMatchObject({ is: 'ask', exam: true, name: 'Кој каде седи?' }); a.solve(wrong); }
    expect(a.u.work!.r[0]).toBe(wrong ? 6 : 7); if (wrong) expect(a.graded().exam).toBe('failed'); else expect(a.graded().up).toBe(7);
  }
});
test('every panel of every career can be played to a great end, and pays no more than the clock', () => {
  for (const [c, l] of Object.entries(ACTS) as [CareerId, (typeof ACTS)['prolet'] & object][]) l.forEach((act, i) => {
    if (!act.name || act.game === 'choose') return; const { enter, inner, wait } = town(lucky(i + 3)), a = enter('Ana', { [c]: i + 1 }); inner.shifts.h.rests = () => c; wait(180); a.u.work!.k = a.u.work!.k.map(() => 0); inner.shifts.begin(a.id, c, { act, rank: i + 1, key: `${c} ${i + 1}` });
    expect(a.view()!.name).toBe(act.name); const v = JSON.stringify(a.view()); expect(v).not.toContain('right'); a.solve(); expect(a.graded(), `${c} ${i + 1}`).toMatchObject({ c: K(c), g: 0 }); expect(a.graded().den).toBeLessThanOrEqual(Math.round(act.min! * 240 * 1.4 * 1.6) + 1);
  });
});
test('mistakes cost: one is good, two are poor, three and it is over; too late is failed; nonsense does nothing', () => {
  const { enter, inner, wait } = town(lucky()), a = enter('Ana', { town: 8 }); inner.shifts.h.rests = () => 'town'; const begin = (r: number) => inner.shifts.begin(a.id, 'town', { act: ACTS.town![r - 1], rank: r, key: `town ${r}` });
  for (const g of [1, 2, 3]) { begin(8); a.solve(g); expect(a.graded().g).toBe(g); expect(a.view()).toBeNull(); }
  begin(6); a.tap(0); expect(a.run().got).toEqual([]); expect(a.run().wrong).toBe(0); wait(6); const n = a.view()!.n; for (const m of [{ n, v: 99 }, { n, v: -1 }, { n, v: 'x' }, { n: n + 1, v: 0 }, { v: 0 }, { n, v: 1.5 }]) a.say({ t: 'shift', do: 'tap', ...m }); expect(a.run().got).toEqual([]); a.tap(a.run().seq[0]); wait(TIME / 1000 + 3); expect(a.graded()).toMatchObject({ g: 3 }); expect(a.graded().why).toContain('времето');
  begin(5); a.tap(0); a.tap(1, { s: a.view()!.is === 'cup' ? 99 : 0 }); expect(a.run().marks[0]).toBe(3); a.say({ t: 'shift', do: 'quit' }); expect(a.graded()).toMatchObject({ g: 2, den: 0 }); // the clock here counts, and giving up pays nothing
});
test('whoever is locked up or gone has no panel any more, and a line that drops waits a little', () => {
  const { room, enter, inner, wait } = town(lucky()), a = enter('Ana', { prolet: 7 }); waiter(a); a.rest(); a.due('prolet'); a.until(() => a.view()); expect(inner.law.h.busy(a.id)).toBe(true); room.closed(a.c); wait(3); a.hello({ again: true, x: bar.x, y: bar.y }); expect(a.view()).not.toBeNull(); inner.jobs.jail(a.id); wait(1); expect(a.view()).toBeNull(); expect(a.graded()).toBeUndefined();
});

/* ---------- the usual work with a twist ---------- */
test('courier: express has less time and is worth more, a round has four stops, a load breaks easily', () => {
  for (const [r, mode] of [[4, 'express'], [6, 'route'], [7, 'load']] as const) {
    const { enter, inner } = town(lucky(r)), a = enter('Ana', { courier: r }); inner.shifts.twist = () => mode; a.go(bar.x, bar.y); a.say({ t: 'work', k: 'deliver' }); const d = inner.jobs.doing.get(a.id), h = a.job()!.hands!; expect(d.twist).toBe(mode); expect(h).toHaveLength(mode === 'route' ? 4 : 1);
    if (mode === 'load') { expect(h[0].load).toBe(true); a.player().car = 900; inner.jobs.crashed({ id: 900, v: 5 }, 10); expect(a.job()!.hands![0].cond).toBe(70); a.player().car = null; }
    if (mode !== 'express') continue; const o = d.hands[0]; expect(o.span).toBeGreaterThan(0.6 * warmFor(o.metres) * 0.95); expect(o.span).toBeLessThan(warmFor(o.metres * 2.5) * 0.6); const w = WORTH.parcel(o.metres); inner.jobs.doing.get(a.id).hands[0].from = 0; a.say({}, 20); a.go(h[0].x, h[0].y); a.say({ t: 'work' }); expect(a.graded().g).toBeLessThan(2); expect(a.graded().den).toBeLessThanOrEqual(Math.round(w * 1.4 * 140 * 1.4) + 1);
  }
});
test('taxi: a bump wakes the sleeper twice, three places are one ride, and the bus does not wait', () => {
  const ride = (twist: string) => {
    const t = town(lucky(11)), a = t.enter('Ana', { taxi: 7 }), { inner } = t; inner.shifts.twist = () => twist; const c = inner.cars[TAXIS[0]]; Object.assign(a.player(), { x: c.x, y: c.y }); a.say({ t: 'board', c: c.id }); expect(a.job()!.k).toBe('taxi'); t.wait(2); a.drive(a.job()!.x, a.job()!.y); expect(inner.jobs.doing.get(a.id).stage).toBe('drive'); return { ...t, a, doing: () => inner.jobs.doing.get(a.id) };
  };
  { const { a, inner, doing, now } = ride('sleeper'); inner.jobs.bumped(doing(), { v: 0 }, 10, 100); expect(doing().bumps).toBe(2); expect(now()).toBeGreaterThan(0); expect(a.job()!.text).toContain('до:'); }
  { const { a, wait, doing } = ride('legs'); for (const left of [2, 1]) { expect(doing().legs).toBe(left); wait(30); a.drive(a.job()!.x, a.job()!.y); expect(a.graded()).toBeUndefined(); } wait(30); a.drive(a.job()!.x, a.job()!.y); expect(a.graded().g).toBe(0); expect(a.graded().den).toBeGreaterThan(250); }
  { const { a, wait } = ride('hurry'); expect(a.job()!.left).toBeGreaterThan(15_000); wait(a.job()!.left! / 1000 + 4); a.drive(a.job()!.x, a.job()!.y); expect(a.graded()).toMatchObject({ g: 2 }); expect(a.graded().why).toContain('Автобусот'); }
});
test('a panel never opens at the wheel of a car that moves', () => {
  const { enter, inner, wait } = town(lucky(11)), a = enter('Ana', { taxi: 8 }), c = inner.cars[TAXIS[0]]; Object.assign(a.player(), { x: c.x, y: c.y }); a.say({ t: 'board', c: c.id }); wait(120); a.due('taxi'); c.v = 9; expect(inner.shifts.act(a.id, 'taxi')).toBe(false); c.v = 0; expect(inner.shifts.act(a.id, 'taxi')).toBe(true); expect(a.view()).not.toBeNull();
});
test('police: a quiet round past three places; town: leaves all over the park', () => {
  const { enter, inner, wait } = town(lucky(5)), a = enter('Ana', { police: 5 }); inner.shifts.twist = (_: string, c: string) => (c === 'police' ? 'beat' : 'leaves'); const c = inner.cars[PATROL.id]; Object.assign(a.player(), { x: c.x, y: c.y }); a.say({ t: 'board', c: c.id });
  for (let i = 0; i < 3; i++) { expect(a.job()!.n).toEqual([i, 3]); wait(20); a.drive(a.job()!.x, a.job()!.y, 8); } expect(a.graded()).toMatchObject({ c: K('police'), g: 0 });
  const b = enter('Bo', { town: 4 }), bin = parkBins(world)[0], near = (q: { x: number; y: number }) => { for (let r = 0; r < 2; r += 0.3) for (let k = 0; k < 12; k++) { const p = { x: q.x + Math.cos(k) * r, y: q.y + Math.sin(k) * r }; if (!blocked(world, p.x, p.y)) return p; } return q; };
  { const p = near(bin); b.go(p.x, p.y); } b.say({ t: 'work', k: 'clean' }); const n = b.job()!.n![1]; expect(b.job()!.act).toBe('Собери ги лисјата'); expect(n).toBeGreaterThan(3); for (let i = 0; i < n; i++) { const p = near(b.job()!); b.go(p.x, p.y); wait(6); b.say({ t: 'work' }); } expect(b.job()).toBeNull(); expect(b.graded().c).toBe(K('town'));
});

/* ---------- decisions, company, judges ---------- */
test('a contract pays more while everything goes well, and one poor piece ends it; the cap stays', () => {
  const { enter, inner, wait } = town(), a = enter('Ana', { courier: 9 }), done = (g: number) => { wait(120); inner.careers.done(a.id, 'courier', 1, g, ''); return a.graded().den; }; wait(60); a.u.now!.r = 0; const plain = done(1);
  inner.shifts.h.rests = () => 'courier'; inner.shifts.begin(a.id, 'courier', { act: ACTS.courier![8], rank: 9, key: 'courier 9' }); a.tap(1); expect(a.view()).toBeNull(); expect(inner.shifts.memory(a.u).deal).toMatchObject({ left: DEALS[1].n, bonus: 0.1 }); expect(done(1)).toBe(Math.round(plain * 1.1)); a.u.work!.t[K('courier')] = 5; inner.shifts.memory(a.u).deal.bonus = 9; expect(done(1)).toBe(Math.round(plain * 1.6));
  done(2); expect(inner.shifts.memory(a.u).deal).toBeUndefined(); expect(a.notes()).toContain('Договорот падна');
});
test('the dish of the day is chosen once a day and brings a little more', () => {
  const { enter, inner } = town(), a = enter('Ana', { kitchen: 6 }); inner.shifts.h.rests = () => 'kitchen'; inner.shifts.begin(a.id, 'kitchen', { act: ACTS.kitchen![5], rank: 6, key: 'kitchen 6' }); expect(a.view()).toMatchObject({ is: 'pick' }); a.tap(3); expect(inner.shifts.dish(a.id)).toBe(6); expect(inner.shifts.cooks(a.id, 6, false)).toBeCloseTo(0.05); expect(inner.shifts.cooks(a.id, 5, true)).toBe(0); a.due('kitchen'); expect(inner.shifts.coming(a.id, 'kitchen')).toBeUndefined();
});
test('a shift together: with a resident when alone, more with real people, never with oneself', () => {
  const { enter, inner, wait } = town(), a = enter('Ana', { prolet: 1 }, LEVELS[JOINT.from - 1]), b = enter('Bo', { town: 1 }), x = (q: Ana) => inner.shifts.extra(q.id, 'prolet', 1, false); b.say({ t: 'shift', do: 'open' }); expect(b.notes()).toContain(`ниво ${JOINT.from}`);
  a.say({ t: 'shift', do: 'open' }); expect(x(a)).toBe(0); wait(21); expect(x(a)).toBe(0.03); expect(a.c.last('joint')).toHaveProperty('alone'); b.say({ t: 'shift', do: 'join', id: a.id }); expect(x(b)).toBe(0.05); expect(x(a)).toBe(0.05); expect(inner.shifts.extra(a.id, 'prolet', 2, false)).toBe(0); wait(200); expect(x(a)).toBe(0); b.say({ t: 'shift', do: 'leave' }); expect(a.c.last('joint')!.l).toHaveLength(1); expect(b.c.last('joint')!.l[0].mine).toBeUndefined();
});
test('a judge alone cannot pass or block anybody, is paid once a day for the same person, and a resident steps in', () => {
  const { enter, inner, wait } = town(), a = enter('Ana', { prolet: 8 }), j = enter('Jana', { prolet: 9 }), low = enter('Lena', { prolet: 8 }), exam = () => { a.ready('prolet'); a.say({ t: 'career', do: 'exam', c: 0 }); }, piece = (g: number, mode = 'act') => { wait(60); inner.careers.done(a.id, 'prolet', 0.5, g, '', { mode }); };
  exam(); expect(j.c.last('judge')).toMatchObject({ name: 'Ana', what: 'Менаџер' }); expect(low.c.last('judge')).toBeUndefined(); j.say({ t: 'shift', do: 'judge', v: 1 }); for (const m of [{ do: 'say', v: 0 }, { do: 'judge', v: 1 }, { do: 'say', v: 1 }]) j.say({ t: 'shift', ...m }); expect(a.u.work!.r[0]).toBe(8); expect(j.u.coins).toBe(1000);
  piece(3); expect(a.graded().exam).toBe('failed'); expect(j.u.coins).toBe(1000); exam(); wait(31); expect(a.notes()).toContain('од соседството'); exam(); for (let i = 0; i < 4; i++) piece(1); expect(a.u.work!.r[0]).toBe(9); expect(j.u.coins).toBe(1000); // the judge said nothing in time: passed all the same
  a.u.work!.r[0] = 8; exam(); j.say({ t: 'shift', do: 'judge', v: 1 }); for (let i = 0; i < 4; i++) piece(1); expect(a.u.work!.r[0]).toBe(9); expect(j.u.coins).toBe(1000 + JUDGE.den); expect(j.c.last('judge')).toMatchObject({ over: true }); j.say({ t: 'shift', do: 'say', v: 2 }); expect(a.notes()).toContain(JUDGE.says[2]); j.c.got.length = 0; a.u.work!.r[0] = 8; exam(); expect(j.c.last('judge')).toBeUndefined();
});
test('the police that also takes pictures is paid for both, inside the clock', () => {
  const { enter, inner, wait } = town(lucky()), a = enter('Ana', { police: 5, photo: 5 }); inner.shifts.h.rests = () => 'police'; wait(180); inner.shifts.begin(a.id, 'police', { act: MIXED[1].act, rank: 5, key: 'police photo', mix: 'photo' }); a.solve(); const l = a.c.got.filter((m) => m.t === 'graded') as any[]; expect(l.map((m) => m.c)).toEqual([K('police'), K('photo')]); expect(l[0].den).toBe(Math.round(0.6 * 155 * 1.4 * 1.05));
});
test('work clothes from level 39, kept over a restart; an old file loads as it was, and nonsense in it does no harm', () => {
  const { enter } = town(), a = enter('Ana', { prolet: 2 }), b = enter('Bo', { prolet: 2 }, LEVELS[CLOTHES.from - 1]); a.say({ t: 'shift', do: 'wear', v: 1 }); expect(a.u.apron).toBeUndefined(); for (const v of [99, 'x', 1.5, 3]) b.say({ t: 'shift', do: 'wear', v }, 1.5); expect(b.u.apron).toBe(3); expect(b.player().apron).toBe(3); b.say({ t: 'shift', do: 'wear', v: -1 }, 1.5); expect(b.player().apron).toBeUndefined();
  const f = join(mkdtempSync(join(tmpdir(), 'acts-')), 'p.json'), old = { coins: 5, xp: 9000, drinks: [], seen: 1, work: cleanWork({ on: [0], r: [9], s: [31_000] }) }; writeFileSync(f, JSON.stringify({ a: old, b: { ...old, apron: 99, meal: 'x' }, c: { ...old, apron: 2, meal: 1e9 } })); const p = new Purses(f); expect(p.get('a')).toMatchObject({ coins: 5, xp: 9000 }); expect(p.get('a')!.work!.r[0]).toBe(9); expect(p.get('b')).not.toHaveProperty('apron'); expect(p.get('b')).not.toHaveProperty('meal'); expect(p.get('c')).toMatchObject({ apron: 2, meal: 1000 }); p.touch(); p.save(); expect(JSON.parse(readFileSync(f, 'utf8')).c.apron).toBe(2);
});
test('in the kitchen the panel comes between two rounds', () => {
  const { enter } = town(lucky()), a = enter('Ana', { kitchen: 7 }); a.go(STOVE.x, STOVE.y); a.say({ t: 'cook', do: 'take' }); a.due('kitchen'); a.until(() => a.view()); a.solve(); a.until(() => { const m = a.c.last('cook') as any; return m.pans && m.wait === undefined; });
});
