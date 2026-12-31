import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, expect, test } from 'vitest';
import { cleanLaw } from '../server/law.js';
import { Heat, Patrol } from '../server/patrol.js';
import { Purses, type Kept } from '../server/purse.js';
import { Room } from '../server/room.js';
import { cleanStreet } from '../server/streetrace.js';
import { COUPE, crashes, engineOf, parkedCars, PATROL, type Car } from '../shared/cars.js';
import { DAY } from '../shared/clock.js';
import { nextOpens, xpFor } from '../shared/levels.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { steerOn, still } from '../shared/slide.js';
import { inPrison } from '../shared/station.js';
import { CHASE, CLASSES, classFor, GHOST, HIDES, isNight, nightOf, noticed, ODDS, paceOf, prizeOf, ROUTES, spotOn, venue, type StreetTold } from '../shared/streetrace.js';
import { buildWorld, OX, OY, SPAWN } from '../shared/world.js';

const world = buildWorld(), parked = parkedCars(), HOUR = 3_600_000, MIN = 60_000, NIGHT = Date.UTC(2027, 0, 12, 22, 2), FAST = [parked.find((c) => c.color === COUPE)!.id, 0, 2, 4]; // half past eleven in Kočani
/* ---------- the rules ---------- */
test('every street of a race is free for a car, from the line to the finish, and so are the hiding places', () => {
  for (const r of ROUTES) {
    expect(r.metres).toBeGreaterThan(1100); expect(r.metres).toBeLessThan(2500); for (const side of [-r.wide, 0, r.wide]) { let bad = 0; for (let m = 0; m < r.metres; m++) { const s = spotOn(r.line, m, side); if (crashes(world, parked, -1, s.x, s.y, s.a)) bad++; } expect(bad, `${r.place} ${side}`).toBeLessThan(side ? r.metres * 0.03 : 1); }
    expect(Math.hypot(r.gates[0][0] - PATROL.x, r.gates[0][1] - PATROL.y)).toBeGreaterThan(200); for (let i = 1; i < r.gates.length; i++) expect(Math.hypot(r.gates[i][0] - r.gates[i - 1][0], r.gates[i][1] - r.gates[i - 1][1])).toBeGreaterThan(20);
  }
  for (const [x, y] of HIDES) expect(Array.from({ length: 16 }, (_, k) => (k * Math.PI) / 8).some((a) => !crashes(world, parked, -1, x + OX, y + OY, a)), `${x},${y}`).toBe(true);
});
test('nights, places and classes', () => {
  expect([19, 20, 23, 27, 28].map((h) => isNight(Date.UTC(2027, 0, 12, h - 1, 30)))).toEqual([false, true, true, true, false]); expect(nightOf(Date.UTC(2027, 0, 12, 20))).toBe(nightOf(Date.UTC(2027, 0, 13, 2))); expect(new Set([0, 1, 2, 3].map((i) => venue(NIGHT + i * 30 * MIN))).size).toBe(4);
  expect([9, 10, 34, 35, 120].map(classFor)).toEqual([-1, 0, 1, 2, 4]); expect(prizeOf(0, 1, 3, 0)).toBe(4500); expect(prizeOf(0, 2, 2, 0)).toBe(3000); expect(prizeOf(0, 4, 0, 0)).toBe(0); expect(prizeOf(0, 1, 3, 3)).toBe(1125);
});
test('how likely one is noticed', () => {
  const o = { street: 1, crashes: 0, lately: 0, early: false, officer: false, gear: 0 }; expect(noticed(o)).toBeCloseTo(0.2); expect(noticed({ ...o, lately: 9 })).toBeCloseTo(0.254); expect(noticed({ ...o, officer: true })).toBeCloseTo(0.25); expect(noticed({ ...o, street: 2, crashes: 30, lately: 99, early: true, officer: true })).toBe(0.9); expect(noticed({ ...o, gear: 3 })).toBeCloseTo(0.19);
  for (const [n, wins] of [[0, 0], [20, 11]]) expect(0.55 * ODDS(wins, n)).toBeLessThan(1); // a good driver is no money machine
});
test('the invented drivers get faster by class, and take a bend like a car does', () => {
  for (const r of ROUTES) { const t = GHOST.map(([top, lat]) => paceOf(r.line, top, lat).slice(1).reduce((s, v) => s + 1 / v, 0)); for (let i = 1; i < t.length; i++) expect(t[i]).toBeLessThan(t[i - 1]); const avg = t.map((s) => r.metres / s); expect(avg[0]).toBeGreaterThan(10); expect(avg[0]).toBeLessThan(13.5); expect(avg[4]).toBeLessThan(19.5); }
});
test('better tyres and brakes help a little, and nobody gets faster', () => {
  const run = (fit: object) => { const c: Car = { ...parked[FAST[0]], v: 25 }, s = still(); for (let i = 0; i < 60; i++) steerOn(c, s, 1 / 60, -1, 0, false, 0, true, { pull: 1, top: Infinity, drift: 0, ...fit }); return c.v; }; expect(run({ brake: 1.06 })).toBeLessThan(run({})); expect(run({ grip: 1.04 })).toBeCloseTo(run({}), 5);
});
test('what is in the file is believed only as far as it can be, and what another version wrote stays', () => {
  const k = { ran: [NIGHT - DAY], last: [1, 0], name: 12, day: 7, gear: 2, night: [3, 1] as [number, number], stake: { den: 600, at: NIGHT }, wall: 'x' }; expect(cleanStreet(k, NIGHT)).toEqual(k); expect(cleanLaw({ street: k, step: 2, cool: NIGHT }, NIGHT)!.street).toEqual(k);
  expect(cleanStreet({ ran: 'x', gear: 99, name: -4, stake: { den: 'x' }, night: [1] }, NIGHT)).toEqual({ gear: 3 }); expect(cleanStreet([], NIGHT)).toBeUndefined(); expect(cleanLaw({}, NIGHT)).toEqual({});
});
/** Drives along a line at this speed with the town's car behind. */
function chase(v: number) {
  let now = 0; const l = ROUTES[1].line, c: Car = { ...parked[0], v }, cop: Car = { ...parked[1] }, P = new Patrol(cop, new Heat(() => now), { now: () => now, dice: () => 0.5, car: () => c, busy: () => true, note: () => {}, fine: () => { throw new Error('no ticket here'); } }); let least = Infinity, on = false;
  for (let m = 0; m < l.n - 2; m += v / 8) { now += 125; Object.assign(c, spotOn(l, m)); P.drove('a', c); if (!on && m > 150) { expect(P.send('a', CHASE.start, CHASE.top, CHASE.lat)).toBe(true); on = true; } if (on) { P.step(0.125); least = Math.min(least, P.gap('a')!); } } return { least, end: P.gap('a')!, P };
}
test('the police comes closer to whoever is slow, and falls behind somebody fast', () => { expect(chase(9).least).toBeLessThan(CHASE.near); const f = chase(23); expect(f.end).toBeGreaterThan(CHASE.away); f.P.off('a', 0); expect(f.P.gap('a')).toBeUndefined(); });

/* ---------- in town ---------- */
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
let clock = NIGHT; beforeEach(() => { clock = NIGHT; });
const secret = (n: string) => `purse-${n}`.padEnd(24, 'x');
function town(dice: () => number = () => 0.99, file?: string) {
  const room = new Room('a', () => {}, () => [], () => clock, () => dice()); room.purses = new Purses(file, () => clock); const cars = (room as any).cars as Car[], route = ROUTES[venue(clock)], i = venue(clock);
  /** Everything between two moments, eight times a second. */
  let beat = 0; const pass = (ms: number) => { for (let t = 0; t < ms; t += 125) { clock += 125; room.drive(); if (++beat % 8 === 0) room.tick(); } };
  const enter = (name: string, set: Partial<Kept> = {}, extra = {}) => {
    const c = new Fake(), u = () => room.purses.open(secret(name)); Object.assign(u(), { xp: u().xp || xpFor(12), ...set }); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [], x: SPAWN.x, y: SPAWN.y, ...extra })); const id = c.last('welcome')!.id;
    const say = (m: object, ms = 1100) => { clock += ms; room.message(c, JSON.stringify(m)); }, me = () => room.players().find((p) => p.id === id)!;
    return { c, id, u, say, me, race: <K extends StreetTold['is']>(is: K) => c.got.filter((m) => m.t === 'race2' && m.is === is).at(-1) as Extract<StreetTold, { is: K }> | undefined, notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | '), law: () => c.last('law')!, bye: () => room.message(c, JSON.stringify({ t: 'bye' })), drop: () => room.closed(c),
      sits(n: number, x: number, y: number, seat0 = true) { if (seat0) Object.assign(cars[n], { x, y, v: 0 }); say({ t: 'move', x: x + 1.6, y, d: 0, m: false }); say({ t: 'board', c: n }); },
      drive(x: number, y: number, a: number, v: number) { room.message(c, JSON.stringify({ t: 'drive', c: me().car, x, y, a, v })); } };
  };
  const clear = () => { for (const c of cars) if (!FAST.includes(c.id) && c.id !== PATROL.id && Math.hypot(c.x - route.gates[0][0], c.y - route.gates[0][1]) < 60) Object.assign(c, { x: 5, y: 5 }); };
  return { room, cars, route, i, pass, enter, clear };
}
type T = ReturnType<typeof town>; type Who = ReturnType<T['enter']>;
/** Somebody in a fast car on the line. */
function ready(t: T, name: string, n = 0, set: Partial<Kept> = {}) { t.clear(); const w = t.enter(name, { coins: 20_000, ...set }), s = spotOn(t.route.line, 3 + n * 6); w.sits(FAST[n], s.x, s.y); return w; }
const enters = (t: T, w: Who, c = 0) => { w.say({ t: 'race2', do: 'see' }); w.say({ t: 'race2', do: 'in', c, i: t.i, v: w.race('page')!.hours }); };
/** All of these along the line together, each at their own speed; stops when `until` says so. */
function run(t: T, l: [Who, number][], until: () => boolean = () => false, metres = t.route.metres) {
  const at = l.map(() => 0); for (let k = 0; k < 3000 && !until() && at.some((m) => m < metres - 0.5); k++) { l.forEach(([w, v], j) => { if (w.me()?.car == null) { at[j] = metres; return; } at[j] = Math.min(metres, at[j] + v / 8); const s = spotOn(t.route.line, at[j], [0, 2.4, -2.4, 4.4][j]); w.drive(s.x, s.y, s.a, at[j] < metres ? v : 0); }); t.pass(125); } return at;
}
const sum = (t: T) => [...t.room.purses.each()].reduce((s, u) => s + u.coins + (u.law?.street?.stake?.den ?? 0), 0), chest = (t: T) => Object.values(t.room.chest.read().from).reduce((a, b) => a + b, 0);

test('nobody drives for money without the level, the page, the money or a fast car', () => {
  const t = town(), kid = ready(t, 'Kid', 0, { xp: xpFor(9) }); enters(t, kid); expect(kid.race('page')!.no).toContain('ниво 10'); expect(kid.race('wait')).toBeUndefined();
  const a = ready(t, 'Ana', 1); a.say({ t: 'race2', do: 'in', c: 0, i: t.i, v: 0.5 }); expect(a.race('wait')).toBeUndefined(); expect(a.race('page')).toMatchObject({ hours: 0.5, best: 0, chance: expect.any(Number) }); a.say({ t: 'race2', do: 'in', c: 0, i: t.i, v: 2 }); expect(a.race('wait')).toBeUndefined(); // not the sentence I was told
  a.u().coins = 1799; enters(t, a); expect(a.race('wait')).toBeUndefined(); expect(a.notes()).toContain('1800'); a.u().coins = 1800; enters(t, a, 1); expect(a.notes()).toContain('ниво 20'); enters(t, a, 0); expect(a.race('wait')).toMatchObject({ mine: true, names: ['Ana'] }); expect(a.u().coins).toBe(1800); a.say({ t: 'race2', do: 'out' }); expect(a.race('off')).toBeDefined();
  a.u().law = { s: 3, most: 5, from: clock, full: clock + HOUR * 12, until: clock + HOUR * 10, out: clock + HOUR, step: 3, cool: clock + DAY }; const had = a.c.got.filter((m) => m.t === 'race2' && m.is === 'wait').length; enters(t, a); expect(a.c.got.filter((m) => m.t === 'race2' && m.is === 'wait')).toHaveLength(had);
  const slow = t.enter('Slow', { coins: 9000 }), s = spotOn(t.route.line, 12), car = t.cars.find((c) => c.id > 5 && engineOf(c.color).class === 'slow')!; slow.sits(car.id, s.x, s.y); enters(t, slow); expect(slow.race('page')!.no).toContain('брза'); clock = Date.UTC(2027, 0, 12, 11); slow.say({ t: 'race2', do: 'see' }); expect(slow.race('page')!.no).toContain('од 20 до 4');
});
test('alone against three: the stake goes in, the first place brings it back with the prize, the second only itself', () => {
  const t = town(), a = ready(t, 'Ana'); enters(t, a); t.pass(15_500); const g = a.race('grid')!; expect(g.ghosts).toHaveLength(3); expect(a.u().coins).toBe(19_400); expect(a.u().law!.street!.stake).toMatchObject({ den: 600 });
  const was = { x: t.cars[FAST[0]].x, y: t.cars[FAST[0]].y }; a.drive(was.x + 3, was.y, 0, 10); expect(t.cars[FAST[0]]).toMatchObject(was); t.pass(5000); expect(a.race('cars')!.g).toHaveLength(3); // nobody jumps the start
  run(t, [[a, 17]]); expect(a.race('over')).toMatchObject({ place: 1, of: 4, den: 5100, repairs: 80 }); expect(a.u().coins).toBe(20_000 + 4500 - 80); expect(a.u().law!.street).toMatchObject({ last: [1], name: 3 }); expect(a.u().law!.street!.stake).toBeUndefined(); expect(a.race('chase')).toBeUndefined();
  const b = town(), s = ready(b, 'Slow'); enters(b, s); b.pass(20_500); run(b, [[s, 7]]); expect(s.race('over')!.place).toBe(4); expect(s.u().coins).toBe(20_000 - 600 - 80); expect(s.race('gate')!.n).toBe(b.route.gates.length - 1);
});
test('no gate can be left out, and nobody is faster than a car', () => {
  const t = town(), a = ready(t, 'Ana'); enters(t, a); t.pass(20_500); const end = spotOn(t.route.line, t.route.metres); Object.assign(t.cars[FAST[0]], { x: end.x, y: end.y }); a.drive(end.x, end.y, 0, 0); t.pass(1000); expect(a.race('over')).toBeUndefined(); expect(a.race('gate')).toBeUndefined();
  const b = town(), c = ready(b, 'Bo'); enters(b, c); b.pass(20_500); for (let m = 0; m < b.route.metres; m += 9) { const s = spotOn(b.route.line, m); c.drive(s.x, s.y, s.a, 30); clock += 5; } expect(c.race('over')).toBeUndefined();
});
test('four real ones: no denar appears or is lost but the share of the town and the repairs; the fourth race pays a quarter', () => {
  const t = town(), l = ['Ana', 'Bo', 'Cane', 'Dora'].map((n, i) => ready(t, n, i)); for (const w of l) enters(t, w); const before = sum(t) + chest(t); for (const w of l) w.say({ t: 'race2', do: 'go' }, 0); t.pass(5500); expect(l[0].race('grid')).toMatchObject({ ghosts: [], names: ['Bo', 'Cane', 'Dora'] }); expect(sum(t) + chest(t)).toBe(before);
  run(t, l.map((w, i): [Who, number] => [w, 18 - i * 2])); expect(l.map((w) => w.race('over')!.place)).toEqual([1, 2, 3, 4]); expect(sum(t) + chest(t)).toBe(before); expect(l[0].u().coins).toBe(20_000 + 1200 - 60 - 80); expect(l[1].u().coins).toBe(20_000 - 80); expect(l[3].u().coins).toBe(20_000 - 680);
  const q = town(), a = ready(q, 'Ana', 0, { law: { street: { night: [nightOf(clock), 3] } } }); enters(q, a); q.pass(20_500); run(q, [[a, 17]]); expect(a.race('over')!.den).toBe(600 + 1125);
});
test('noticed and slow: caught, the fine, half an hour, and the next time two hours; a passenger goes free', () => {
  const t = town(() => 0.05), a = ready(t, 'Ana'), p = t.enter('Petra'), s = spotOn(t.route.line, 3); p.sits(FAST[0], s.x, s.y, false); expect(p.me()).toMatchObject({ car: FAST[0], carSeat: 1 }); enters(t, a); t.pass(20_500); run(t, [[a, 9]], () => !!a.law()?.in);
  expect(a.race('chase')).toBeDefined(); expect(a.law().in).toMatchObject({ s: 1, why: 'Нелегална трка' }); expect(a.law().began).toBe(true); expect(inPrison(a.me().x, a.me().y)).toBe(true); expect(a.u().coins).toBe(20_000 - 600 - 1200); expect(a.u().law!.street!.stake).toBeUndefined(); expect(p.law()?.in).toBeUndefined(); expect(inPrison(p.me().x, p.me().y)).toBe(false); expect(p.me().vest).toBeUndefined();
  a.u().law!.until = clock; t.pass(2000); a.say({ t: 'race2', do: 'see' }); expect(a.race('page')!.hours).toBe(2);
});
test('noticed and fast: the police falls behind, and only then the prize is paid', () => {
  const t = town(() => 0.05), a = ready(t, 'Ana'); enters(t, a); t.pass(20_500); run(t, [[a, 22]]); const l = a.c.got.filter((m) => m.t === 'race2').map((m) => m.is); expect(l).toContain('chase'); if (!l.includes('away')) { const s = spotOn(t.route.line, t.route.metres); for (let i = 0; i < 700 && !a.race('away'); i++) { a.drive(s.x, s.y - ((i % 40) * 22) / 8, 0, 22); t.pass(125); } }
  expect(a.law()?.in).toBeUndefined(); expect(a.u().coins === 20_000 + 4500 - 80 || !!a.u().law!.until).toBe(true);
});
/** In the middle of a race with the police behind. */
function chased() { const t = town(() => 0.05), a = ready(t, 'Ana'); enters(t, a); t.pass(20_500); run(t, [[a, 14]], () => !!a.race('chase')); expect(a.race('chase')).toBeDefined(); const f = (t.room as any).street.find(a.id); return { t, a, k: f.d.chase as { hold: number; free: number } }; }
test('pushed by somebody else just before the end: from the beginning, and ten seconds without the police', () => {
  const { t, a, k } = chased(); k.hold = 2900; (t.room as any).street.crashed(a.id, 'other'); expect(k.hold).toBe(0); const v = t.cars[FAST[0]]; for (let i = 0; i < 72; i++) { a.drive(v.x, v.y, v.a, 0); t.pass(125); } expect(a.law()?.in).toBeUndefined(); for (let i = 0; i < 160 && !a.law()?.in; i++) { a.drive(v.x, v.y, v.a, 0); t.pass(125); } expect(a.law().in).toBeDefined();
});
test('a line that breaks: back in time it goes on, not back it never was, and never prison; whoever closes the page is caught', () => {
  const q = chased(), c = q.t.cars[FAST[0]], at = { x: c.x, y: c.y, car: c.id, carSeat: 0, again: true }; q.a.drop(); q.t.enter('Watch'); q.t.pass(30_000); expect(q.a.u().law!.until).toBeUndefined(); const again = q.t.enter('Ana', {}, at); expect(again.race('grid')).toMatchObject({ left: 0 }); q.t.pass(500); expect((q.t.room as any).street.racing(again.id)).toBe(true); expect(again.law()?.in).toBeUndefined();
  const w = chased(); w.a.drop(); w.t.enter('Watch'); w.t.pass(70_000); expect(w.a.u().coins).toBe(20_000); expect(w.a.u().law!.until).toBeUndefined(); expect(w.a.u().law!.street!.void).toBeDefined();
  const v = chased(); v.a.u().law!.street!.void = clock - DAY; v.a.drop(); v.t.enter('Watch'); v.t.pass(70_000); expect(v.a.u().law!.until).toBeUndefined(); expect(v.a.u().coins).toBe(19_400);
  const x = chased(); x.a.bye(); x.t.enter('Watch'); x.t.pass(70_000); expect(x.a.u().law).toMatchObject({ s: 1, unread: 1 }); expect(x.a.u().coins).toBe(18_200); const home = x.t.enter('Ana'); expect(home.law()).toMatchObject({ began: true, in: { s: 1 } }); expect(home.u().law!.unread).toBeUndefined(); expect(inPrison(home.me().x, home.me().y)).toBe(true);
});
test('the only one in town closes the page and comes back much later: the sentence waits, with its page', () => { const { a, t } = chased(); a.bye(); clock += 10 * MIN; const b = t.enter('Ana'); expect(b.law()).toMatchObject({ began: true, in: { s: 1 } }); expect((t.room as any).street.racing(b.id)).toBe(false); });
test('the town starts again in the middle: the stake is back, once', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'street-')), 'purses.json'), t = town(undefined, file), a = ready(t, 'Ana'); enters(t, a); t.pass(18_000); expect(a.u().coins).toBe(19_400); t.room.purses.touch(); t.room.purses.save(); const later = clock; const n = town(undefined, file); clock = later + MIN; const b = n.enter('Ana'); expect(b.u().coins).toBe(20_000); expect(b.notes()).toContain('е назад'); n.enter('Ana'); expect(b.u().coins).toBe(20_000);
});
test('a race just to try costs nothing, brings nothing, and nobody calls the police', () => {
  const t = town(() => 0.01), a = ready(t, 'Ana', 0, { coins: 0 }); a.say({ t: 'race2', do: 'try', c: 0, i: t.i }); t.pass(7000); expect(a.race('grid')).toMatchObject({ trial: true }); run(t, [[a, 17]]); expect(a.race('over')).toMatchObject({ trial: true, den: 0, repairs: 0 }); expect(a.race('chase')).toBeUndefined(); expect(a.u().law?.street?.ran ?? []).toEqual([]);
});
test('whoever watches may bet once, on somebody real, and gets it back when there is no race', () => {
  const t = town(), a = ready(t, 'Ana'), s = spotOn(t.route.line, 8, 4), w = t.enter('Vera', { coins: 1000 }); w.say({ t: 'move', x: s.x, y: s.y, d: 0, m: false }); enters(t, a); expect(w.race('wait')).toMatchObject({ mine: false, offers: [{ name: 'Ana', odds: 1.42 }] });
  a.say({ t: 'race2', do: 'bet', id: a.id, den: 50 }); expect(a.u().coins).toBe(20_000); w.say({ t: 'race2', do: 'bet', id: a.id, den: 70 }); expect(w.u().coins).toBe(1000); w.say({ t: 'race2', do: 'bet', id: a.id, den: 100 }); w.say({ t: 'race2', do: 'bet', id: a.id, den: 100 }); expect(w.u().coins).toBe(900); t.pass(17_000); run(t, [[a, 17]]); expect(w.u().coins).toBe(1042); expect(w.u().law!.street!.stake).toBeUndefined();
  const q = town(), b = ready(q, 'Bo'), v = q.enter('Vera', { coins: 1000 }); v.say({ t: 'move', x: s.x, y: s.y, d: 0, m: false }); enters(q, b); v.say({ t: 'race2', do: 'bet', id: b.id, den: 100 }); expect(v.u().coins).toBe(900); b.say({ t: 'race2', do: 'out' }); q.pass(500); expect(v.u().coins).toBe(1000);
});
test('in the app one only watches: no offers, and no bet is taken', () => {
  const t = town(), a = ready(t, 'Ana'), s = spotOn(t.route.line, 8, 4), w = t.enter('Vera', { coins: 1000 }, { app: true }); w.say({ t: 'move', x: s.x, y: s.y, d: 0, m: false }); enters(t, a); const m = w.race('wait')!; expect(m).toMatchObject({ mine: false, names: ['Ana'] }); expect(m.offers).toBeUndefined();
  w.say({ t: 'race2', do: 'bet', id: a.id, den: 100 }); expect(w.u().coins).toBe(1000); expect(w.u().law?.street?.stake).toBeUndefined();
});
test('an officer hears of it, takes the call and catches: a sentence for the driver, a part of the fine for the officer', () => {
  const t = town(() => 0.05), a = ready(t, 'Ana'), cop = t.enter('Cop', { coins: 100 }); cop.sits(PATROL.id, PATROL.x, PATROL.y); expect(cop.c.last('job')!.job!.k).toBe('police'); enters(t, a); t.pass(20_500); const mid = spotOn(t.route.line, t.route.metres * 0.4); Object.assign(t.cars[PATROL.id], { x: mid.x + 6, y: mid.y }); cop.me().x = mid.x + 6; cop.me().y = mid.y; run(t, [[a, 15]], () => !!cop.race('alarm')); expect(cop.race('alarm')).toBeDefined(); expect(cop.notes()).not.toContain('Ana');
  cop.say({ t: 'race2', do: 'accept' }, 0); expect(a.race('chase')).toMatchObject({ by: 'Cop', began: true }); const c = t.cars[FAST[0]]; for (let i = 0; i < 60 && !a.law()?.in; i++) { a.drive(c.x, c.y, c.a, 0); Object.assign(t.cars[PATROL.id], { x: c.x + 5, y: c.y }); cop.drive(c.x + 5, c.y, 0, 0); t.pass(125); }
  expect(a.law().in).toMatchObject({ s: 1 }); expect(cop.c.last('graded')).toBeDefined(); expect(cop.u().coins).toBeGreaterThanOrEqual(220); expect(cop.c.last('job')!.job!.text).not.toContain('Ana');
});
test('hidden with the engine off while they are far away: gone', () => {
  const { t, a } = chased(), st = (t.room as any).street, [x, y] = HIDES[0]; st.h.gap = () => 60; const c = t.cars[FAST[0]]; Object.assign(c, { x: x + OX, y: y + OY, v: 0 }); for (let i = 0; i < 80 && !a.race('away'); i++) { a.drive(x + OX, y + OY, 0, 0); t.pass(125); } expect(a.race('away')).toMatchObject({ hid: true });
});
test('the call comes once a night, five minutes after coming, and only to those who may', () => {
  const t = town(), a = t.enter('Ana'), k = t.enter('Kid', { xp: 0 }), n = () => a.c.got.filter((m) => m.t === 'race2' && m.is === 'call').length; t.pass(4 * MIN); expect(n()).toBe(0); t.pass(2 * MIN); expect(n()).toBe(1); t.pass(6 * MIN); expect(n()).toBe(1); expect(k.race('call')).toBeUndefined();
});
test('steps for the car cost money once, in order', () => { const t = town(), a = t.enter('Ana', { coins: 5000 }); a.say({ t: 'race2', do: 'gear', v: 2 }); expect(a.u().coins).toBe(5000); a.say({ t: 'race2', do: 'gear', v: 1 }); a.say({ t: 'race2', do: 'gear', v: 1 }); expect(a.u().coins).toBe(1000); expect(a.u().law!.street!.gear).toBe(1); expect(CLASSES[0][1]).toBe(600); expect(nextOpens(9, 1)[0].level).toBeGreaterThan(9); });
