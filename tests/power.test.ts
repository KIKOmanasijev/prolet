import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { cleanFirm, Firms, type Firm } from '../server/firms.js';
import { RIGHT, WHO, WRONG } from '../server/inspectors.js';
import { cleanPower, type PowerKept } from '../server/power.js';
import { Purses, type Kept } from '../server/purse.js';
import { Room } from '../server/room.js';
import { momentOf } from '../shared/clock.js';
import { forecast, REP } from '../shared/economy.js';
import { nameOf, WORDS } from '../shared/firms.js';
import { LIVE, OPENS, xpFor } from '../shared/levels.js';
import { SQUARE } from '../shared/newyear.js';
import { BIDS, BOOKS, booksCost, CASE, chanceOf, envelope, envelopeCost, fineOf, fixed, foundCost, foundEver, foundNow, INFLUENCE, JOBS, meanEnvelope, meanHonest, NEWS, newsOf, OPENS_AT, sizeOf, sum, TENDER, TOPICS, type PowerTold } from '../shared/power.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { inPrison } from '../shared/station.js';
import { OX, OY, SPAWN } from '../shared/world.js';

/** The same throws every time. */
const throws = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const near = (v: number, to: number, part = 0.01) => { expect(v).toBeGreaterThan(to - Math.abs(to) * part); expect(v).toBeLessThan(to + Math.abs(to) * part); };
const N = 200_000, MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;

/* ---------- the arithmetic, against the simulation ---------- */
test('one inspection costs 4,320, 3,240, 2,376 and 1,560 the honest way', () => {
  for (const [trust, den] of [[0, 4320], [30, 3240], [60, 2376], [100, 1560]]) { const r = throws(7 + trust); let all = 0; for (let i = 0; i < N; i++) all += fixed(trust, r()) ? CASE.fix : fineOf(trust); near(all / N, den); expect(meanHonest(trust)).toBeCloseTo(den, 6); }
});
test('and an envelope 3,954, with a player at work as police 4,789, without the time in prison', () => {
  for (const [police, den] of [[false, 3954], [true, 4789]] as const) { const r = throws(3); let all = 0; for (let i = 0; i < N; i++) { const how = envelope(r()); all += envelopeCost(how); if (how === 'taken') for (let d = 0; d < CASE.trace; d++) if (r() < foundNow(1, police)) { all += foundCost([CASE.ask]); break; } } near(all / N, den); near(meanEnvelope(police), den, 0.001); }
  near(CASE.takes * (1 - foundEver()), 0.57, 0.01);
});
test('over 90 days the honest way loses 44,952 and the envelope 62,655', () => {
  const r = throws(99), run = (crooked: boolean) => { let all = 0; const rolls = 20_000; for (let i = 0; i < rolls; i++) { let trust = 0, traces: number[] = []; for (let day = 0; day < 90; day++) {
    if (day % CASE.every === CASE.every - 1) { if (crooked) { const how = envelope(r()); all += envelopeCost(how); if (how === 'taken') traces.push(day); } else { all += fixed(trust, r()) ? CASE.fix : fineOf(trust); trust = Math.min(100, trust + CASE.trust); } }
    traces = traces.filter((t) => day - t < CASE.trace); if (crooked && r() < foundNow(traces.length, false)) { all += foundCost(traces.map(() => CASE.ask)); traces = []; } if (!crooked && day % 14 === 13) all -= TENDER(trust);
  } } return all / rolls; }; near(run(false), 44_952); near(run(true), 62_655);
});
test('small jobs of the town never bring more than the plan says, however one asks', () => {
  for (const trust of [0, 10, 35, 66, 80, 100]) for (const b of BIDS) { const p = chanceOf(trust, b.den), r = throws(trust + b.den); let all = 0; for (let i = 0; i < N; i++) if (r() < p) all += b.den; expect(p * b.den).toBeLessThanOrEqual(TENDER(trust) + 1e-9); if (p) near(all / N, p * b.den, 0.02); } expect(chanceOf(0, 600)).toBe(0); expect(chanceOf(100, 900) * 900).toBe(900);
});
test('a hidden denar costs more than one on average, and stopping does not save it', () => {
  const r = throws(5); let hid = 0, paid = 0, saved: number[] = []; for (let d = 0; d < N; d++) { if (d % 40 < 20) { saved.push(BOOKS.days); hid++; } if (saved.length && r() < BOOKS.found) { paid += BOOKS.back * saved.length; saved = []; } saved = saved.map((n) => n - 1).filter((n) => n > 0); } near(paid / hid, booksCost, 0.05); expect(booksCost).toBeGreaterThan(1.7);
});
test('the sums follow the price of the place and the part of whoever runs it', () => { expect(sizeOf(2, 10)).toBe(1); expect(sum(CASE.fine, sizeOf(2, 6))).toBe(3600); expect(sum(CASE.fix, sizeOf(3, 3))).toBe(926); });
test('levels promise only what is there', () => {
  expect(LIVE.has(12)).toBe(true); expect(OPENS.filter((o) => o.release === 12).map((o) => o.level)).toEqual([33, 41, 42, 61, 63]); expect([OPENS_AT.trust, OPENS_AT.plik, OPENS_AT.tender, OPENS_AT.influence, OPENS_AT.meet]).toEqual([33, 41, 42, 61, 63]); expect(OPENS_AT.talk).toBe(41);
});
test('every inspector is invented, every case can be told from its facts, and all words are Macedonian', () => {
  const words = [...WHO, ...JOBS, ...TOPICS.flat(), ...[...WRONG, ...RIGHT].flatMap((v) => [v.say, ...v.facts.flat().filter((s) => /\p{L}/u.test(s))]), ...Object.values(NEWS).flatMap((c) => [0, 1, 2, 3, 4].flatMap((d) => { const n = newsOf(c, 6000, d); return [n.title, n.text]; }))];
  for (const w of words) expect(w.replace(/\bcm\b/g, '')).toMatch(/^[^a-zA-Z]+$/); for (const v of WRONG) expect(v.facts[v.right!]).toBeDefined(); for (const v of RIGHT) expect(v.right).toBeUndefined();
});

/* ---------- in town ---------- */
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
const T0 = momentOf(20_817, 10); let clock = T0;
const secret = (n: string) => `purse-${n}`.padEnd(24, 'x');
function town(file?: string) {
  clock = T0; let dice = () => 0.5; const room = new Room('a', () => {}, () => [], () => clock, () => dice()); room.purses = new Purses(file, () => clock); room.firms.start(file); room.firms.chance = false; const { firms } = room;
  const enter = (name: string, level = 45, coins = 100_000, again = false) => {
    const c = new Fake(), u = () => room.purses.open(secret(name)) as Kept; if (!again) Object.assign(u(), { xp: xpFor(level), coins }); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [], x: SPAWN.x, y: SPAWN.y }));
    const id = c.last('welcome')!.id, say = (m: object, ms = 1000) => { clock += ms; room.message(c, JSON.stringify(m)); }, me = () => room.players().find((p) => p.id === id)!;
    return { c, id, name, say, u, me, key: room.purses.keyOf(u())!, k: () => u().power as PowerKept, told: () => c.last('power') as PowerTold, power: (m: object) => { say({ t: 'power', ...m }); return c.last('power') as PowerTold; }, notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | '), law: () => c.last('law')!, bye: () => room.message(c, JSON.stringify({ t: 'bye' })), all: () => JSON.stringify(c.got) };
  };
  type One = ReturnType<typeof enter>;
  const shop = (own: [One, number][], spot = 0, kind = 2, more = {}) => { const day = firms.today(), f = cleanFirm({ id: `f${900 + spot + kind * 20}`, kind, spot, name: 4 * WORDS.length + spot, col: 1, who: own[0][0].name, own: own.map(([o, n]) => [o.key, n]), p: 1, seen: 1, q: 1, rep: 1, open: day - 30, visit: day, ...more }) as Firm; firms.firms.push(f); return f; };
  const run = (ms: number, l: One[], step = 30_000) => { for (let i = 0; i < ms; i += step) { clock += step; for (const a of l) a.say({ t: 'reach', near: false }, 0); room.tick(); } };
  /** The next day in town, long enough to count. */
  const day = (...l: One[]) => { clock += 23.7 * HOUR; run(11 * MIN, l); };
  return { room, firms, enter, shop, run, day, dice: (f: () => number) => { dice = f; }, file };
}
type Town = ReturnType<typeof town>; type Who = ReturnType<Town['enter']>;
/** Until somebody comes to look. */
function visited(w: Town, a: Who, r = 0.5) { w.dice(() => r); for (let i = 0; i < 9 && !a.told().case; i++) w.day(a); expect(a.told().case).toBeDefined(); return a.told().case!; }

test('nobody comes to a beginner, to a new place, to a kiosk, to the two real ones, or to somebody who is away', () => {
  const w = town(), kid = w.enter('Kid', 32), a = w.enter('Ana'), b = w.enter('Bo'), c = w.enter('Ce', 70), d = w.enter('De'); w.shop([[kid, 10]], 1); const fresh = w.shop([[a, 10]], 2, 2, { open: w.firms.today() + 5 }), kiosk = w.shop([[b, 10]], 3, 1); w.shop([[c, 5]], 0, 3); w.shop([[c, 5]], 0, 4); const far = w.shop([[d, 10]], 4); w.day(d); const was = far.insp![0]; d.bye();
  for (let i = 0; i < 10; i++) w.day(kid, a, b, c); expect(kid.told()).toBeUndefined(); expect(kid.u().power).toBeUndefined(); expect(a.told().case).toBeUndefined(); expect(fresh.insp).toBeUndefined(); expect(kiosk.insp).toBeUndefined(); expect(c.told().places).toEqual([]); expect(c.told().case).toBeUndefined(); expect(far.insp![0]).toBe(was); expect(w.firms.firms).toHaveLength(6);
  kid.power({ do: 'fix', id: 'x' }); expect(kid.notes()).toContain('од ниво 33');
});
test('an inspection comes after five to seven days, and the honest way costs what the page said', () => {
  const w = town(), a = w.enter('Ana'); w.shop([[a, 10]]); let n = 0; w.dice(() => 0.9); w.day(a); while (!a.told().case) { w.day(a); n++; } expect(n).toBe(7); const c = a.told().case!; expect(c).toMatchObject({ x: 1, talk: true, plik: true }); expect(WHO).toContain(c.who); expect(a.notes()).toContain('на контрола'); expect(JSON.stringify(a.told())).not.toContain('right');
  const coins = a.u().coins; w.dice(() => 0.34); a.power({ do: 'fix', id: c.id }); expect(a.u().coins).toBe(coins - 1200); expect(a.told()).toMatchObject({ trust: 5, last: [NEWS.fixed, 1200, 0, w.firms.today()] }); expect(a.told().case).toBeUndefined(); a.power({ do: 'fix', id: c.id }); expect(a.u().coins).toBe(coins - 1200);
  const d = visited(w, a), had = a.u().coins; w.dice(() => 0.38); a.power({ do: 'fix', id: d.id }); expect(a.u().coins).toBe(had - 5880); expect(a.told().trust).toBe(10);
});
test('whoever does not choose cleans up, but never while they are away', () => {
  const w = town(), a = w.enter('Ana'); w.shop([[a, 10]]); visited(w, a); const coins = a.u().coins; a.bye(); w.dice(() => 0.1); clock += 9 * DAY; w.run(MIN, []); const b = w.enter('Ana', 45, 0, true); expect(b.notes()).toContain('Контролата сè уште чека'); expect(b.told().case).toBeDefined(); w.run(5 * MIN, [b]); expect(b.told().case).toBeDefined(); expect(b.k().trust).toBe(0); w.run(6 * MIN, [b]); expect(b.told().last![0]).toBe(NEWS.fixed); expect(b.u().coins).toBeGreaterThanOrEqual(coins - 1200); expect(b.notes()).toContain('Сѐ е средено');
});
test('a complaint is about facts: the right one costs nothing, any other a fine', () => {
  const w = town(), a = w.enter('Ana'); w.shop([[a, 10]]); let c = visited(w, a, 0.2); const x = WRONG.find((v) => v.say === c.say)!; expect(x).toBeDefined(); const coins = a.u().coins; a.power({ do: 'talk', id: c.id, v: 7 }); expect(a.told().case).toBeDefined(); a.power({ do: 'talk', id: c.id, v: x.right }); expect(a.u().coins).toBe(coins); expect(a.told()).toMatchObject({ trust: 5, last: [NEWS.won, 0, 0, w.firms.today()] });
  c = visited(w, a, 0.6); expect(RIGHT.some((v) => v.say === c.say)).toBe(true); const had = a.u().coins; a.power({ do: 'talk', id: c.id, v: 0 }); expect(a.u().coins).toBe(had - Math.round(fineOf(5))); expect(a.told().trust).toBe(5);
});
test('the envelope: only for my own open case, only from level 41, and only for the sentence I saw', () => {
  const w = town(), a = w.enter('Ana'), b = w.enter('Bo'), low = w.enter('Low', 40); w.shop([[a, 10]], 1); w.shop([[b, 10]], 2); w.shop([[low, 10]], 3); w.dice(() => 0.5); for (let i = 0; i < 8; i++) w.day(a, b, low); const c = a.told().case!, coins = [a.u().coins, b.u().coins], hours = a.told().hours; expect(b.told().case!.id).not.toBe(c.id);
  for (const what of ['fix', 'talk', 'plik']) b.power({ do: what, id: c.id, v: hours }); expect([a.u().coins, b.u().coins]).toEqual(coins); expect(a.k().case).toBeDefined(); expect(b.k().case).toBeDefined(); expect(low.told().case!.plik).toBe(false); low.power({ do: 'plik', id: low.told().case!.id, v: hours }); expect(low.k().case).toBeDefined(); expect(low.notes()).toContain('од ниво 41');
  a.power({ do: 'plik', id: c.id, v: 2 }); a.power({ do: 'plik', id: c.id }); expect(a.k().case).toBeDefined(); a.power({ do: 'plik', id: c.id, v: hours }); expect(a.u().coins).toBe(coins[0] - 1200); expect(a.told().traces).toEqual([[14, 1200]]); expect(a.told().trust).toBe(0); expect(b.k().plik).toBeUndefined();
  w.dice(() => 0.8); b.power({ do: 'plik', id: b.told().case!.id, v: hours }); expect(b.u().coins).toBe(coins[1] - 6000); expect(b.told().traces).toEqual([]); const d = visited(w, b), had = b.u().coins; w.dice(() => 0.97); b.power({ do: 'plik', id: d.id, v: hours }); expect(b.u().coins).toBe(had - 9000); expect(b.law().in).toBeUndefined();
});
test('found: three times and 4,000, trust gone, the ladder goes on; place, level and ranks stay, and at least 300 den', () => {
  const w = town(), a = w.enter('Ana', 45, 9000), f = w.shop([[a, 10]]); let c = visited(w, a); a.k().trust = 40; a.power({ do: 'plik', id: c.id, v: 0.5 }); f.till = f.now.r = f.got = 0; a.u().coins = 2000; const xp = a.u().xp; w.dice(() => 0.019); w.day(a);
  expect(a.law().in).toMatchObject({ s: 1, why: 'Плик' }); expect(a.law().began).toBeDefined(); expect(inPrison(a.me().x, a.me().y)).toBe(true); expect(a.u().coins).toBe(300); expect(a.law().bills).toMatchObject([{ den: 7600 - 1700, k: 2 }]); expect(a.k().trust).toBe(0); expect(a.k().plik).toBeUndefined(); expect(a.u().xp).toBe(xp); expect(w.firms.firms).toContain(f); expect(f.own).toEqual([[a.key, 10]]);
  w.run(31 * MIN, [a]); expect(a.law().in).toBeUndefined(); a.power({ do: 'see' }); expect(a.told()).toMatchObject({ hours: 2 }); expect(a.told().cool).toBeGreaterThan(clock); w.dice(() => 0.5);
});
test('a trace is gone after fourteen days in town, a day away does not count, and police at work makes it hotter', () => {
  const w = town(), a = w.enter('Ana'), cop = w.enter('Cop', 45); w.shop([[a, 10]]); const c = visited(w, a); a.power({ do: 'plik', id: c.id, v: 0.5 }); clock += 5 * DAY; w.day(a); expect(a.told().traces).toEqual([[13, 1200]]); w.dice(() => 0.03); w.day(a); expect(a.told().traces).toEqual([[12, 1200]]); expect(a.law().in).toBeUndefined();
  cop.u().power = { ...cop.u().power, cop: w.firms.today() + 1 }; a.k().cop = w.firms.today() + 9; w.day(a); expect(a.law().in).toMatchObject({ why: 'Плик' }); const b = w.enter('Bo'); w.shop([[b, 10]], 5); w.dice(() => 0.5); const d = visited(w, b); b.power({ do: 'plik', id: d.id, v: 0.5 }); for (let i = 0; i < 14; i++) { expect(b.told().traces.length).toBe(1); w.day(b); if (b.told().case) b.power({ do: 'fix', id: b.told().case!.id }); } expect(b.told().traces).toEqual([]);
});
test('partners who only hold a part pay nothing, hear nothing, and nobody else in town learns of it', () => {
  const w = town(), a = w.enter('Ana'), p = w.enter('Partner'), x = w.enter('Stranger'), f = w.shop([[a, 6], [p, 4]]); const c = visited(w, a); expect(c.x).toBeCloseTo(0.6); const coins = p.u().coins; p.power({ do: 'fix', id: c.id }); p.power({ do: 'plik', id: c.id, v: 0.5 }); p.power({ do: 'books', id: f.id, v: 0.5 }); expect(p.u().coins).toBe(coins); expect(p.told().places).toEqual([]); expect(a.k().case).toBeDefined();
  a.power({ do: 'plik', id: c.id, v: 0.5 }); w.dice(() => 0.01); w.day(a, p, x); expect(a.law().in).toBeDefined(); w.run(MIN, [a, p, x]); expect(p.u().coins).toBeGreaterThanOrEqual(coins); expect(p.law().in).toBeUndefined();
  for (const o of [p, x]) { o.say({ t: 'firm', do: 'see' }); o.say({ t: 'firm', do: 'see', id: f.id }); o.say({ t: 'standing', do: 'see' }); expect(o.all()).not.toMatch(/плик|контрол|инспектор|двојни/i); expect(o.told().last).toBeUndefined(); expect(o.all()).not.toContain('"insp"'); }
});
test('not enough money: 300 den stay, the rest is a bill that never brings the police', () => {
  const w = town(), a = w.enter('Ana', 45, 800), f = w.shop([[a, 10]]), c = visited(w, a); f.till = 0; a.u().coins = 800; a.power({ do: 'plik', id: c.id, v: 0.5 }); expect(a.k().case).toBeDefined(); w.dice(() => 0.99); a.power({ do: 'fix', id: c.id }); expect(a.u().coins).toBe(300); expect(a.u().bills).toMatchObject([{ den: 5500, k: 1 }]);
});
test('two sets of books: saves a twentieth of my part, is found with 3 of 100, pays five times and stops', () => {
  const w = town(), a = w.enter('Ana'), p = w.enter('Partner'), f = w.shop([[a, 6], [p, 4]]); w.dice(() => 0.5); w.day(a, p); const low = w.enter('Low', 44), g = w.shop([[low, 10]], 3); low.power({ do: 'books', id: g.id, v: 0.5 }); expect(low.k().two).toBeUndefined(); a.power({ do: 'books', id: f.id }); a.power({ do: 'books', id: g.id, v: 0.5 }); expect(a.k().two).toBeUndefined(); a.power({ do: 'books', id: f.id, v: 0.5 }); expect(a.told().places[0].two).toBe(true); f.insp = [20, w.firms.today()];
  w.day(a, p); const day = Math.floor(f.was!.r * 0.05 * 0.6); expect(day).toBeGreaterThan(10); expect(a.told().hidden).toBe(day); expect(a.c.got.some((m) => m.t === 'purse' && m.got?.what === 'Од втората тетратка' && m.got.den === day)).toBe(true); clock += 3 * DAY; w.day(a, p); expect(a.told().hidden).toBe(day); // away: nothing hidden, nothing found
  w.day(a, p); const all = a.told().hidden; expect(all).toBeGreaterThan(day); a.power({ do: 'books', id: f.id, v: 0 }); expect(a.told().places[0].two).toBe(false); const had = a.u().coins, theirs = p.u().coins; w.dice(() => 0.029); w.day(a, p); expect(a.law().in).toMatchObject({ why: 'Двојни книги' }); expect(a.u().coins).toBe(had - 5 * all); expect(p.u().coins).toBeGreaterThanOrEqual(theirs); expect(a.k().saved).toBeUndefined(); expect(p.law().in).toBeUndefined();
});
test('a job for the town: once in fourteen days, only with trust, and nobody else takes part', () => {
  const w = town(), a = w.enter('Ana'); w.day(a); a.power({ do: 'tender', v: 1 }); expect(a.k().bid).toBeUndefined(); expect(a.notes()).toContain('доверба'); a.k().trust = 60; const had = a.u().coins; a.power({ do: 'tender', v: 1 }); expect(a.told().tender).toMatchObject({ bid: 900, p: 0.6 }); a.power({ do: 'tender', v: 0 }); expect(a.k().bid![0]).toBe(900); w.dice(() => 0.59); w.day(a); expect(a.u().coins).toBe(had + 900); expect(a.told().last![0]).toBe(NEWS.tender);
  for (let i = 0; i < 12; i++) { a.power({ do: 'tender', v: 0 }); expect(a.k().bid).toBeUndefined(); w.day(a); } w.day(a); a.power({ do: 'tender', v: 2 }); expect(a.k().bid).toEqual([1800, 0.3]); w.day(a); expect(a.u().coins).toBe(had + 900); expect(a.told().last![0]).toBe(NEWS.untender);
});
test('influence grows by giving, fades, buys a poster that brings guests, and only from level 61', () => {
  const w = town(), a = w.enter('Ana', 63), low = w.enter('Low', 60), f = w.shop([[a, 10]]); w.day(a); for (const o of [a, low]) w.room.power.gave(o.id, 10_000); expect(low.k().inf).toBeUndefined(); expect(a.k().inf).toBeGreaterThanOrEqual(20); const was = a.k().inf!; a.power({ do: 'poster', id: 'f1' }); expect(a.k().inf).toBe(was); const like = w.firms.side.gains(f, w.firms.today()).like;
  a.power({ do: 'poster', id: f.id }); a.power({ do: 'poster', id: f.id }); expect(a.k().inf).toBeCloseTo(was - INFLUENCE.poster); expect(w.firms.side.gains(f, w.firms.today()).like).toBeCloseTo(like * 1.1); expect(w.firms.side.gains(f, w.firms.today() + 3).like).toBeCloseTo(like); expect(low.notes()).toContain(nameOf(f.name)); w.room.power.gave(a.id, 1e9); expect(a.k().inf).toBe(500); w.day(a); expect(a.k().inf).toBeLessThan(500);
});
test('a meeting on the square counts different people of level 10, once a week', () => {
  const w = town(), a = w.enter('Ana', 63), b = w.enter('Bo', 12), c = w.enter('Ce', 12), kid = w.enter('Kid', 3), go = (o: Who, far: number) => Object.assign(o.me(), { x: SQUARE[0] + OX + far, y: SQUARE[1] + OY }); w.day(a); a.power({ do: 'meet', v: 0 }); expect(a.k().meet).toBeUndefined(); go(a, 0); go(b, 3); go(c, 12); go(kid, 1); const had = a.k().inf ?? 0; a.power({ do: 'meet', v: 0 }); expect(b.notes()).toContain('вика на собир');
  w.run(5.5 * MIN, [a, b, c, kid]); expect(kid.notes()).toContain('За клупи: 1, за дрвја: 1'); expect(a.k().inf).toBeCloseTo(had + 9); w.run(21 * MIN, [a]); a.power({ do: 'meet', v: 1 }); expect(a.notes()).toContain('Пак можеш за 7 дена');
});
test('trust: a kept contract once a day, prison takes ten, and an old record does not count', () => {
  const w = town(), a = w.enter('Ana'); w.room.power.kept(a.key, a.key); w.room.power.kept(a.key); expect(a.k().trust).toBe(1); a.k().trust = 50; (w.room as any).law.sentence(a.id, 'Проба'); w.run(MIN, [a]); expect(a.k().trust).toBe(40); w.run(5 * MIN, [a]); expect(a.k().trust).toBe(40);
  const b = w.enter('Bo', 20); (w.room as any).law.sentence(b.id, 'Проба'); w.run(MIN, [b]); expect(b.u().power).toBeUndefined(); b.u().xp = xpFor(40); w.run(MIN, [b]); expect(b.k().trust).toBe(0); b.k().trust = 30; w.run(MIN, [b]); expect(b.k().trust).toBe(30);
});

/* ---------- in the file ---------- */
test('an old file loads as it was; nonsense goes, what is unknown stays, and everything is there after a restart', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'power-')), 'purses.json'), w = town(file), a = w.enter('Ana'), f = w.shop([[a, 10]]); const c = visited(w, a); a.power({ do: 'plik', id: c.id, v: 0.5 }); a.power({ do: 'books', id: f.id, v: 0.5 }); a.k().trust = 35; f.flyer = 99_999; (a.k() as Record<string, unknown>).later = { x: 1 }; w.firms.dirty = true; w.room.purses.touch(); w.room.purses.save();
  const raw = JSON.parse(readFileSync(file, 'utf8')), back = new Purses(file, () => clock), firms = new Firms({ now: () => clock, dice: () => 0.5, purses: () => back, here: () => [], purse: () => undefined, pay: () => {}, tell: () => {}, work: () => {} }); firms.start(file); expect(back.get(a.key)!.power).toEqual(a.k()); expect(firms.firms[0]).toMatchObject({ insp: f.insp, flyer: 99_999 }); expect(raw[a.key].power.later).toEqual({ x: 1 });
  const { power: _, ...plain } = raw[a.key]; writeFileSync(file, JSON.stringify({ old: plain })); expect(new Purses(file, () => clock).get('old')!.power).toBeUndefined();
  expect(cleanPower({ trust: 1e9, inf: -4, plik: [[15, 1, 1], [3, 1200, 5], 'x'], two: [1, 'f1'], saved: 7, bid: [1e9, 1], tend: 99, case: { id: 'x', kind: 2 }, last: [1], more: 1 })).toEqual({ plik: [[3, 1200, 5]], two: ['f1'], more: 1 }); expect(cleanPower('x')).toBeUndefined(); const bad = cleanFirm({ ...JSON.parse(JSON.stringify(f)), insp: 'x', flyer: -1 })!; expect(bad.insp).toBeUndefined(); expect(bad.flyer).toBeUndefined();
});
test('nonsense from a browser changes nothing', () => {
  const w = town(), a = w.enter('Ana', 70), f = w.shop([[a, 10]]); visited(w, a); const was = JSON.stringify([a.u().coins, a.k()]); for (const m of [{}, { do: 'x' }, { do: 'fix' }, { do: 'fix', id: 7 }, { do: 'talk', id: a.told().case!.id, v: '0' }, { do: 'plik', id: a.told().case!.id, v: null }, { do: 'books', id: f.id, v: 'a' }, { do: 'tender', v: 9 }, { do: 'poster', id: null }, { do: 'meet', v: -1 }]) a.power(m); expect(JSON.stringify([a.u().coins, a.k()])).toBe(was);
});
test('a poster in the forecast is the same the server counts with', () => { const s = { p: 1, seen: 1, q: 1, rep: REP.least + 0.5 }, st = { kind: 2, others: 12, places: 14, near: 1, more: 1 }, plan = { p: 1, att: 1, rank: 1, ups: 0, goods: 1, poster: false, man: false }; expect(forecast({ ...s }, st, { ...plan, like: 1.1 }, 1)[0].guests).toBeGreaterThan(forecast({ ...s }, st, plan, 1)[0].guests); });
