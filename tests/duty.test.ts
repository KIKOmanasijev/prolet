import { expect, test } from 'vitest';
import { cleanWork } from '../server/career.js';
import { PACE } from '../server/courier.js';
import { openAt, wayTo } from '../server/paths.js';
import type { Kept } from '../server/purse.js';
import { Room } from '../server/room.js';
import { CAREERS, RANKS, type CareerId } from '../shared/careers.js';
import { along, DUTY, FOLK, folkAt, isPlace, lengthOf, PLACE_IDS, PLACES, placeOf, runAt, type CrewTold, type On, type Run } from '../shared/crews.js';
import { FOOD_PRICES } from '../shared/food.js';
import { STOPS } from '../shared/jobs.js';
import { xpFor } from '../shared/levels.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { stuck } from '../shared/solid.js';
import { SHOPS } from '../shared/trade.js';
import { atBar, blocked, buildWorld, OX, OY } from '../shared/world.js';

const world = buildWorld(), secret = (n: string) => `purse-${n}`.padEnd(24, 'x');
const bar = (() => { for (let y = OY - 4; y < OY + 14; y++) for (let x = OX - 4; x < OX + 23; x++) if (atBar(x + 0.5, y + 0.5) && !blocked(world, x + 0.5, y + 0.5)) return { x: x + 0.5, y: y + 0.5 }; throw new Error('no bar'); })();
const lucky = (seed = 5) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
type Full = Extract<CrewTold, { full: unknown }>; type Spot = Extract<CrewTold, { spot: unknown }>; type Folks = Extract<CrewTold, { folk: unknown }>;
/** A Wednesday morning, so that no evening of the town asks for more hands. */
function town() {
  let clock = Date.UTC(2026, 10, 18, 9); const room = new Room('a', () => {}, () => [], () => clock, lucky()), inner = room as any;
  const wait = (s: number, step = 250) => { for (let ms = 0; ms < s * 1000; ms += step) { clock += step; room.drive(); if (Math.floor(clock / 1000) !== Math.floor((clock - step) / 1000)) room.tick(); } };
  const enter = (name: string, ranks: Partial<Record<CareerId, number>> = {}, level = 12, body = name, purse = name) => {
    const c = new Fake(), u: Kept = room.purses.open(secret(purse)); if (!u.xp) { u.xp = xpFor(level); u.coins = 5000; u.work = cleanWork({ on: Object.keys(ranks).map((k) => CAREERS.indexOf(k as CareerId)), r: CAREERS.map((q) => ranks[q] ?? 0), s: CAREERS.map((q) => (ranks[q] ? RANKS[ranks[q]! - 1] * 100 : 0)) }); }
    const hello = (more: object = {}) => room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: body.padEnd(20, 'x'), purse: secret(purse), name, look: [], ...more })); hello(); const id = (c.got.find((m) => m.t === 'welcome') as { id: string }).id;
    const say = (m: object, s = 0.25) => { wait(s); room.message(c, JSON.stringify(m)); }, crew = <T>(k: string) => c.got.filter((m) => m.t === 'crew' && k in m).at(-1) as T | undefined;
    return {
      c, u, id, say, hello, crew, put: (x: number, y: number) => { const p = room.players().find((q) => q.id === id)!; p.x = x; p.y = y; }, setek() { this.put(SHOPS.seller.x, SHOPS.seller.y); say({ t: 'trade', c: 'seller', do: 'take' }); }, waiter() { this.put(bar.x, bar.y); say({ t: 'work', k: 'waiter' }); }, does: () => inner.duty.on.get(u)?.p as string | undefined, works: () => inner.duty.h.job(id) as string | undefined,
      notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | '), quiet: () => { c.got.length = 0; }, gone: () => room.closed(c), alive: () => { inner.locals.get(id).didAt = clock; }, player: () => room.players().find((p) => p.id === id),
    };
  };
  return { room, inner, wait, enter, now: () => clock };
}
type One = ReturnType<ReturnType<typeof town>['enter']>;
/** Time goes by and these press something now and then. */
const busy = (w: ReturnType<typeof town>, min: number, l: One[]) => { for (let i = 0; i < min * 2; i++) { for (const p of l) { p.alive(); w.inner.duty.on.get(p.u) && (w.inner.duty.on.get(p.u).worked = w.now()); const d = w.inner.trades.seller.desks.get(p.id); if (d) d.at = d.from = w.now(); } w.wait(30, 1000); } };

test('the table: every place is a career, and residents never fill more than there are spots or people for them', () => {
  for (const p of PLACE_IDS) { expect(CAREERS).toContain(p); expect(placeOf(p).fill).toBeLessThanOrEqual(placeOf(p).most); expect(FOLK.filter((f) => f.p === p)).toHaveLength(placeOf(p).fill); } expect(PLACE_IDS.reduce((s, p) => s + placeOf(p).fill, 0)).toBeLessThanOrEqual(8); expect(isPlace('it')).toBe(false); expect(isPlace('__proto__')).toBe(false); expect(isPlace('toString')).toBe(false);
});

/* ---------- limits and the line ---------- */
test('Сетек takes five; the sixth hears who is there and what else is open, waits in line, and gets the next spot', () => {
  const w = town(), l = Array.from({ length: 5 }, (_, i) => w.enter(`P${i}`, { setek: 3 })), six = w.enter('Six', { setek: 3 }), seven = w.enter('Seven', { setek: 3 }); for (const p of l) { p.setek(); expect(p.works()).toBe('setek'); }
  six.setek(); expect(six.works()).toBeUndefined(); const full = six.crew<Full>('full')!.full; expect(full.on).toEqual(['P0', 'P1', 'P2', 'P3', 'P4']); expect(full.other.length).toBeGreaterThan(0); expect(full.other).not.toContain('setek'); expect(six.notes()).toContain('P3');
  six.say({ t: 'crew', do: 'line', p: 'setek' }); seven.say({ t: 'crew', do: 'line', p: 'setek' }); expect(w.room.duty.waiting('setek').map((q) => q.id)).toEqual([six.id, seven.id]); expect(seven.notes()).toContain('Пред тебе: 1');
  // Meanwhile they may do other work
  six.waiter(); expect(six.works()).toBe('prolet'); l[2].say({ t: 'trade', c: 'seller', do: 'leave' }); w.wait(3); expect(six.crew<Spot>('spot')!.spot).toMatchObject({ p: 'setek' }); expect(seven.crew('spot')).toBeUndefined();
  // Nobody else gets in before them, and it waits two minutes
  l[2].setek(); expect(l[2].works()).toBeUndefined(); six.say({ t: 'quit' }); six.setek(); expect(six.works()).toBe('setek'); expect(six.crew<Spot>('spot')!.spot).toBeNull(); expect(w.room.duty.left('setek')).toBe(0);
  l[0].say({ t: 'trade', c: 'seller', do: 'leave' }); w.wait(3); expect(seven.crew<Spot>('spot')!.spot).toBeTruthy(); busy(w, 2.5, [...l, six, seven]); expect(w.room.duty.waiting('setek')).toHaveLength(0); expect(seven.notes()).toContain('Може пак во ред'); expect(w.room.duty.left('setek')).toBe(1);
});
test('a beginner always gets in and takes no spot, however full it is', () => {
  const w = town(), l = Array.from({ length: 3 }, (_, i) => w.enter(`P${i}`, { prolet: 4 })); for (const p of l) p.waiter(); const old = w.enter('Old', { prolet: 2 }), low = w.enter('Low', { prolet: 3 }, 4), fresh = w.enter('Fresh', {}, 1), many = Array.from({ length: 6 }, (_, i) => w.enter(`N${i}`, {}, 1));
  old.waiter(); expect(old.works()).toBeUndefined(); for (const p of [low, fresh, ...many]) { p.waiter(); expect(p.works()).toBe('prolet'); } expect(w.room.duty.spots('prolet')).toHaveLength(3); fresh.say({ t: 'crew', do: 'line', p: 'prolet' }); expect(w.room.duty.waiting('prolet')).toHaveLength(0);
});
test('who waits gets a turn after half an hour, without a loss for the one who goes; while nobody waits, nobody has to', () => {
  const w = town(), l = Array.from({ length: 5 }, (_, i) => w.enter(`P${i}`, { setek: 3 })); for (const p of l) { p.setek(); w.wait(2); } busy(w, 45, l); for (const p of l) expect(p.works()).toBe('setek');
  const last = w.enter('Last', { setek: 3 }), work = JSON.stringify(l[0].u.work); last.setek(); last.say({ t: 'crew', do: 'line', p: 'setek' }); w.wait(1); expect(l[0].works()).toBeUndefined(); expect(l[0].notes()).toContain('Ништо не губиш'); expect(JSON.stringify(l[0].u.work)).toBe(work); expect(l.slice(1).every((p) => p.works() === 'setek')).toBe(true); last.setek(); expect(last.works()).toBe('setek');
  // Right back in: the next one is not sent away for that, because nobody has been here for long except those four
  l[0].setek(); expect(l[0].works()).toBeUndefined(); l[0].say({ t: 'crew', do: 'line', p: 'setek' }); w.wait(1); expect(l[1].works()).toBeUndefined(); expect(l[2].works()).toBe('setek');
});
test('in the middle of a piece, or of an exam, the turn waits until it is done', () => {
  const w = town(), l = Array.from({ length: 5 }, (_, i) => w.enter(`P${i}`, { setek: 3 })); for (const p of l) { p.setek(); w.wait(2); } busy(w, 31, l); const d = w.inner.trades.seller.desks; for (const p of l) { const q = d.get(p.id); q.until = undefined; q.begun = true; q.from = q.at = w.now(); }
  const last = w.enter('Last', { setek: 3 }); last.say({ t: 'crew', do: 'line', p: 'setek' }); w.wait(2); expect(l.every((p) => p.works() === 'setek')).toBe(true); expect(l[0].notes()).toContain('Last чека на ред'); d.get(l[0].id).begun = false; w.wait(1); expect(l[0].works()).toBeUndefined(); expect(last.crew<Spot>('spot')!.spot).toBeTruthy();
});
test('somebody who only stands there keeps nobody out: three minutes, or no work done for longer', () => {
  const w = town(), l = Array.from({ length: 3 }, (_, i) => w.enter(`P${i}`, { prolet: 4 })); for (const p of l) p.waiter(); const four = w.enter('Four', { prolet: 4 }), five = w.enter('Five', { prolet: 4 }); four.waiter(); expect(four.works()).toBeUndefined();
  busy(w, 3.5, [l[1], l[2], four, five]); expect(l[0].works()).toBe('prolet'); four.waiter(); expect(four.works()).toBe('prolet'); expect(l[0].works()).toBeUndefined(); expect(l[0].notes()).toContain('Ништо не губиш');
  // This one moves about, but never serves anybody
  five.say({ t: 'crew', do: 'line', p: 'prolet' }); for (let i = 0; i < 26; i++) { l[1].alive(); busy(w, 0.5, [l[2], four, five]); } expect(l[1].works()).toBeUndefined(); expect(l[2].works()).toBe('prolet'); expect(five.crew<Spot>('spot')!.spot).toBeTruthy();
});
test('a second window of the same person is no second person; a new line after a cut keeps the spot; whoever leaves town is out of the line', () => {
  const w = town(), a = w.enter('Ana', { setek: 3, prolet: 3 }), tab = w.enter('Ana2', {}, 12, 'other-tab', 'Ana'); expect(tab.u).toBe(a.u); a.setek(); tab.waiter(); expect(tab.works()).toBeUndefined(); expect(tab.notes()).toContain('друг прозорец'); tab.setek(); expect(w.room.duty.spots('setek')).toHaveLength(1); expect(w.inner.trades.seller.desks.size).toBe(1);
  a.gone(); w.wait(3); expect(a.does()).toBe('setek'); const l = Array.from({ length: 4 }, (_, i) => w.enter(`P${i}`, { setek: 3 })); for (const p of l) p.setek(); const late = w.enter('Late', { setek: 3 }); late.setek(); expect(late.works()).toBeUndefined(); a.hello({ again: true, x: SHOPS.seller.x, y: SHOPS.seller.y }); w.wait(1); expect(a.does()).toBe('setek'); expect(a.works()).toBe('setek');
  late.say({ t: 'crew', do: 'line', p: 'setek' }); late.gone(); w.wait(10); expect(w.room.duty.waiting('setek')).toHaveLength(0); a.gone(); w.wait(25); expect(w.room.duty.spots('setek')).toHaveLength(4);
});
test('one line at a time, never a spot by saying so, and nonsense does nothing', () => {
  const w = town(), l = Array.from({ length: 3 }, (_, i) => w.enter(`P${i}`, { prolet: 4 })); for (const p of l) p.waiter(); const a = w.enter('Ana', { setek: 3, prolet: 3 }); a.say({ t: 'crew', do: 'line', p: 'prolet' }); a.say({ t: 'crew', do: 'line', p: 'prolet' }); expect(w.room.duty.line).toHaveLength(1); a.say({ t: 'crew', do: 'come' }); expect(a.crew<Spot>('spot')!.spot).toBeNull(); a.waiter(); expect(a.works()).toBeUndefined();
  a.say({ t: 'crew', do: 'line', p: 'setek' }); expect(w.room.duty.line.map((q) => q.p)).toEqual(['setek']); a.say({ t: 'crew', do: 'out' }); expect(w.room.duty.line).toHaveLength(0);
  for (const p of [undefined, null, 5, {}, 'nowhere', '__proto__', 'constructor', 'f1', 'setek']) for (const d of ['see', 'line', 'out', 'come', 'hours', 'pool', 'praise', 'remind', 'propose', 'first', 'vote', 'resign', 'name', 'drop', 'allow', 'undo', 'answer', '__proto__', 7]) for (const v of [undefined, NaN, -1, 1e9, 'x', [], {}]) a.say({ t: 'crew', do: d, p, v, n: v }, 1); expect(a.u.coins).toBe(5000);
}, 60_000);
test('whoever is on the way gets a little longer once, and begins at once when they are there', () => {
  const w = town(), l = Array.from({ length: 3 }, (_, i) => w.enter(`P${i}`, { prolet: 4 })); for (const p of l) p.waiter(); const a = w.enter('Ana', { prolet: 4 }); a.say({ t: 'crew', do: 'line', p: 'prolet' }); l[0].say({ t: 'quit' }); w.wait(2); const ms = () => a.crew<Spot>('spot')!.spot?.ms ?? 0; expect(ms()).toBeLessThanOrEqual(DUTY.take); a.say({ t: 'crew', do: 'come' }); expect(ms()).toBeGreaterThan(DUTY.take); w.wait(20); a.say({ t: 'crew', do: 'come' }); expect(ms()).toBeLessThan(DUTY.coming - 15_000);
  a.put(bar.x, bar.y); a.say({ t: 'crew', do: 'come' }); expect(a.works()).toBe('prolet'); expect(w.room.duty.line).toHaveLength(0);
});
test('fifty minutes of people who come, go, idle and wait: never more than the limit, and nobody waits for ever', () => {
  const w = town(), rnd = lucky(11), l = Array.from({ length: 9 }, (_, i) => w.enter(`P${i}`, { setek: 3, prolet: 3 })), served = new Set<string>();
  for (let i = 0; i < 1500; i++) {
    const p = l[Math.floor(rnd() * l.length)], k = rnd(); if (k < 0.25) p.setek(); else if (k < 0.4) p.waiter(); else if (k < 0.6) p.say({ t: 'crew', do: 'line', p: rnd() < 0.5 ? 'setek' : 'prolet' }); else if (k < 0.7) { p.say({ t: 'trade', c: 'seller', do: 'leave' }); p.say({ t: 'quit' }); } else if (k < 0.75) p.say({ t: 'crew', do: 'out' }); else if (k < 0.8) p.say({ t: 'crew', do: 'come' }); w.wait(1.5, 500);
    for (const q of PLACE_IDS) { expect(w.room.duty.spots(q).length).toBeLessThanOrEqual(PLACES[q].most); expect(w.room.duty.left(q)).toBeGreaterThanOrEqual(0); } expect(new Set(w.room.duty.line.map((q) => q.u)).size).toBe(w.room.duty.line.length); for (const q of l) if (q.works()) served.add(q.id);
  } expect(served.size).toBe(9);
}, 60_000);

/* ---------- residents ---------- */
test('residents stand and walk only where one can, and are worked out from the clock', () => {
  FOLK.forEach((f, n) => { const on: On = [n, 1000]; for (let ms = 1000; ms < 90_000; ms += 150) { const s = folkAt(on, ms)!; expect(stuck(world, s.x, s.y, [], 0.05), `${f.name} ${ms}`).toBe(false); } expect(folkAt(on, 500)).toBeNull(); const end: On = [n, 1000, 60_000]; let last = folkAt(end, 60_000)!, ms = 60_000; expect(last.says).toContain('ред'); for (; folkAt(end, ms); ms += 100) { const s = folkAt(end, ms)!; expect(Math.hypot(s.x - last.x, s.y - last.y)).toBeLessThan(0.3); last = s; } expect(ms).toBeLessThan(110_000); });
  expect(new Set(FOLK.map((f) => f.name)).size).toBe(FOLK.length);
});
test('they work where nobody real does, step back for the first one, and return two minutes after the last', () => {
  const w = town(), a = w.enter('Ana', { setek: 3 }), folks = () => [...w.room.duty.folk.values()].filter(([, , to]) => to === undefined).map(([n]) => FOLK[n].p).sort(); w.wait(1); expect(folks()).toEqual(['barber', 'courier', 'kitchen', 'mechanic', 'setek', 'setek', 'town']); expect(a.crew<Folks>('folk')!.folk).toHaveLength(7);
  expect(w.room.players().map((p) => p.name)).toEqual(['Ana']); a.setek(); w.wait(1); expect(folks()).not.toContain('setek'); expect(folks()).toHaveLength(5); w.wait(60, 1000); expect(w.room.duty.folk.size).toBe(5); a.say({ t: 'trade', c: 'seller', do: 'leave' }); w.wait(110, 1000); expect(folks()).not.toContain('setek'); w.wait(15, 1000); expect(folks().filter((p) => p === 'setek')).toHaveLength(1); w.wait(25, 1000); expect(folks().filter((p) => p === 'setek')).toHaveLength(2);
  const n = a.c.got.filter((m) => m.t === 'crew').length; w.wait(120, 1000); expect(a.c.got.filter((m) => m.t === 'crew')).toHaveLength(n); // nothing is sent while nothing changes
});

/* ---------- the courier ---------- */
test('from Пролет there is a way on foot to every stop, and none of it goes through a wall', () => {
  const home = { x: OX + 10.6, y: OY - 5.6 }; for (const [name, [x, y]] of STOPS) { const l = wayTo(world, home, { x: x + OX, y: y + OY })!; expect(l, name).toBeTruthy(); expect(Math.hypot(l.at(-1)![0] - x - OX, l.at(-1)![1] - y - OY)).toBeLessThan(6.1); for (let m = 0; m < lengthOf(l); m += 0.25) { const p = along(l, m); expect(stuck(world, p.x, p.y, [], 0.06), `${name} ${m}`).toBe(false); } } expect(openAt(world, 1, 1)).toBeTruthy();
}, 60_000);
test('food by phone is carried by the resident, step by step, to the door; it is paid once and nobody earns from it', () => {
  const w = town(), a = w.enter('Ana'); a.put(OX - 47.5 + 6, OY - 58 + 2); const at = openAt(world, OX - 41, OY - 56)!; a.put(at[0] + 0.5, at[1] + 0.5); w.wait(1); const coins = a.u.coins, xp = a.u.xp; a.say({ t: 'food', do: 'order', food: 0 }); const run = () => w.room.duty.courier.run as Run | null; let i = 0; for (; i < 60 && !run(); i++) w.wait(1); expect(run()).toBeTruthy();
  let last = runAt(run()!, w.now()), far = 0, sent = a.c.got.filter((m) => m.t === 'crew').length; const start = last; for (i = 0; i < 2000 && run() && a.u.meal; i++) { w.wait(0.25); const r = run(); if (!r) break; const p = runAt(r, w.now()), d = Math.hypot(p.x - last.x, p.y - last.y); expect(d).toBeLessThan(1.6); expect(stuck(world, p.x, p.y, [], 0.06)).toBe(false); far += d; last = p; } expect(a.u.meal).toBeUndefined(); expect(far).toBeGreaterThan(40); expect(Math.hypot(start.x - OX, start.y - OY)).toBeLessThan(20);
  expect(Math.hypot(last.x - at[0], last.y - at[1])).toBeLessThan(9); expect(a.notes()).toContain('Пријатно'); expect(coins - a.u.coins).toBe(FOOD_PRICES[0] + 40); expect(a.u.xp).toBe(xp); expect(a.c.got.filter((m) => m.t === 'crew').length - sent).toBeLessThan(60); expect(a.c.got.some((m) => m.t === 'food' && 'on' in m && !!m.on?.who?.includes('од маалото'))).toBe(true);
  for (i = 0; i < 400 && run(); i++) w.wait(0.5); expect(run()).toBeNull(); expect([...w.room.duty.folk.values()].some(([n]) => FOLK[n].p === 'courier')).toBe(true);
}, 60_000);
test('nobody can hold him: he goes around, or past, and the food comes in any case', () => {
  const w = town(), a = w.enter('Ana'), b = w.enter('Bo'), at = openAt(world, OX - 41, OY - 56)!; a.put(at[0] + 0.5, at[1] + 0.5); w.wait(1); a.say({ t: 'food', do: 'order', food: 0 }); const run = () => w.room.duty.courier.run as Run | null; for (let i = 0; i < 60 && !run(); i++) w.wait(1); let waited = false;
  for (let i = 0; i < 1500 && a.u.meal; i++) { const r = run(); if (r) { const s = runAt(r, w.now()), p = runAt({ ...r, done: s.far + 1, v: 0 }, w.now()); if (!r.v) waited = true; b.put(p.x, p.y); } w.wait(0.25); } expect(waited).toBe(true); expect(a.u.meal).toBeUndefined(); expect(a.notes()).toContain('Пријатно');
}, 60_000);
test('he is only there when he is at work, takes one at a time, and is forgotten by a new start', () => {
  const w = town(), a = w.enter('Ana'); w.wait(1); const { duty } = w.room, to = { x: OX - 41, y: OY - 56 }; expect(duty.brings({ x: OX + 2000, y: OY }, 0, () => {})).toBeUndefined(); const one = duty.brings(to, 0, () => {}); expect(one!.ms).toBeLessThanOrEqual(PACE.most); expect(duty.brings(to, 0, () => {})).toBeUndefined(); void a; const v = town(); v.enter('Ana'); expect(v.room.duty.courier.run).toBeNull(); expect(v.room.duty.brings(to, 0, () => {})).toBeUndefined(); // nobody has begun yet
});
