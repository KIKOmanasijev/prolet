import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { Purses } from '../server/purse.js';
import { Room } from '../server/room.js';
import { parkedCars, TAXI, TAXIS } from '../shared/cars.js';
import { damage, PARKING, zoneAt } from '../shared/streets.js';
import { CHASER, FIRST } from '../shared/traffic.js';
import { FARE, levelOf, LEVELS, PRICES, STOPS, TIDY, WALK, type Job } from '../shared/jobs.js';
import { atBar, blocked, buildWorld, OX, OY, parkBins, stallAt, T, TOWN, idx } from '../shared/world.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';

const world = buildWorld();
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
let clock = 7 * 86_400_000 + 5_000_000; // a day whose three tasks have nothing to do with what is counted here, see tasks.ts
function town(xp = 0) {
  const room = new Room('a', () => {}, () => [], () => clock), secret = (n: string) => `purse-${n}`.padEnd(24, 'x');
  const enter = (name: string, extra = {}) => {
    const c = new Fake(); if (xp) room.purses.open(secret(name)).xp = xp;
    room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 6, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [], ...extra }));
    const say = (m: object) => { clock += 1000; room.message(c, JSON.stringify(m)); };
    return { c, id: c.last('welcome')!.id, say, go: (x: number, y: number) => say({ t: 'move', x, y, d: 0, m: false }), job: () => c.last('job')!.job as Job, purse: () => c.last('purse')! };
  };
  return { room, enter };
}
const floor: { x: number; y: number }[] = [];
for (let y = OY - 12; y < OY + 14; y++) for (let x = OX - 6; x < OX + 24; x++) if (!blocked(world, x + 0.5, y + 0.5)) floor.push({ x: x + 0.5, y: y + 0.5 });
const bar = floor.find((p) => atBar(p.x, p.y))!;
/** The closest spot one can stand on. */
const beside = (x: number, y: number) => [...floor].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];

test('every chair in Prolet can be served from somewhere', () => {
  for (const t of world.tables.filter((t) => !t.cafe)) for (const s of t.seats) { const p = beside(s.x, s.y); expect(Math.hypot(p.x - s.x, p.y - s.y), `${t.name} ${s.x - OX},${s.y - OY}`).toBeLessThan(2.4); }
});

test('a waiter takes an order, fetches it, serves it and is paid; the next guest comes', () => {
  const { room, enter } = town(), a = enter('Ana'), b = enter('Bo');
  expect(a.purse()).toMatchObject({ coins: 300, xp: 0 });
  a.say({ t: 'work', k: 'waiter' }); expect(a.job()).toBeNull(); // not at the bar
  a.go(bar.x, bar.y); a.say({ t: 'work', k: 'waiter' });
  const first = a.job(); expect(first).toMatchObject({ k: 'waiter', act: 'Земи нарачка' });
  expect(b.c.last('guests')!.g).toHaveLength(1);
  a.go(OX + 14.5, OY - 8); a.say({ t: 'work' }); expect(a.job().act).toBe('Земи нарачка'); // too far away
  const s = beside(first.x, first.y); a.go(s.x, s.y); a.say({ t: 'work' }); expect(a.job().act).toMatch(/^Земи/);
  a.go(a.job().x, a.job().y); a.say({ t: 'work' }); expect(a.job()).toMatchObject({ of: 45_000 }); expect(b.c.last('player')!.p.job).toMatchObject({ k: 'waiter', drink: a.job().drink });
  a.go(s.x, s.y); a.say({ t: 'work' });
  expect(a.purse()).toMatchObject({ coins: 356, xp: 14 }); expect(a.c.last('graded')).toMatchObject({ g: 0, den: 56, xp: 14 }); // rested, so twice the points
  expect(a.job().wait).toBe(true); for (let i = 0; i < 30; i++) { clock += 1000; room.tick(); } expect(a.job().act).toBe('Земи нарачка'); expect(b.c.last('guests')!.g).toHaveLength(2);
  a.say({ t: 'quit' }); expect(a.job()).toBeNull(); expect(b.c.last('guests')!.g).toHaveLength(1);
});

test('a cold drink is poor work', () => {
  const { enter } = town(), a = enter('Ana'); a.go(bar.x, bar.y); a.say({ t: 'work', k: 'waiter' });
  const s = beside(a.job().x, a.job().y); a.go(s.x, s.y); a.say({ t: 'work' }); a.go(a.job().x, a.job().y); a.say({ t: 'work' }); clock += 60_000; a.go(s.x, s.y); a.say({ t: 'work' });
  expect(a.purse()).toMatchObject({ coins: 316 }); expect(a.c.last('graded')).toMatchObject({ g: 2, den: 16 });
});

test('drinks cost money, changing your mind does not, and nobody stays thirsty', () => {
  const { enter } = town(), a = enter('Ana'); a.say({ t: 'sit', table: 0, mic: false });
  a.say({ t: 'order', drink: 0 }); expect(a.purse().coins).toBe(300 - PRICES[0]);
  a.say({ t: 'order', drink: 7 }); expect(a.purse().coins).toBe(300 - PRICES[7]);
  for (let i = 0; i < 6; i++) { clock += 30_000; a.say({ t: 'order', drink: 7 }); }
  expect(a.purse().coins).toBe(20); expect(a.purse().got!.what).toBe('Куќата части'); expect(a.c.last('player')!.p.drink).toBe(7);
});

test('from level 3 the usual costs half', () => {
  const { enter } = town(LEVELS[2]), a = enter('Ana'); a.say({ t: 'sit', table: 0, mic: false });
  for (let i = 0; i < 3; i++) { clock += 30_000; a.say({ t: 'order', drink: 0 }); }
  expect(a.purse()).toMatchObject({ coins: 180, usual: 0 }); clock += 30_000; a.say({ t: 'order', drink: 0 }); expect(a.purse().coins).toBe(160);
});

test('a round for the table', () => {
  const { enter } = town(), a = enter('Ana'), b = enter('Bo'); a.say({ t: 'round' }); expect(a.purse().coins).toBe(300);
  a.say({ t: 'sit', table: 0, mic: false }); b.say({ t: 'sit', table: 0, mic: false }); b.say({ t: 'order', drink: 7 });
  a.say({ t: 'round' }); expect(a.purse()).toMatchObject({ coins: 300 - PRICES[7] - PRICES[0], xp: 5 }); expect(b.c.last('note')!.text).toMatch(/Ana ја плаќа/);
  a.say({ t: 'round' }); expect(a.purse().coins).toBe(300 - PRICES[7] - PRICES[0]);
});

test('the market is paid on the server, and only at its stall', () => {
  const { enter } = town(), a = enter('Ana'); a.say({ t: 'buy', id: 'santa' }); expect(a.c.last('bought')).toBeUndefined();
  let at: { x: number; y: number } | null = null; for (let y = TOWN.y; y < TOWN.y + 480 && !at; y++) for (let x = TOWN.x; x < TOWN.x + 380; x++) if (stallAt(x + 0.5, y + 0.5)?.v === 2) { at = { x: x + 0.5, y: y + 0.5 }; break; }
  a.go(at!.x, at!.y); a.say({ t: 'buy', id: 'santa' }); expect(a.c.last('bought')!.id).toBe('santa'); expect(a.purse().coins).toBe(100);
  a.say({ t: 'buy', id: 'shades' }); expect(a.purse().coins).toBe(100); expect(a.c.last('note')!.text).toMatch(/180/);
});

test('a walk with Serdzho pays once, not for jumping around, and then he rests', () => {
  const { enter } = town(), a = enter('Ana'); a.say({ t: 'leash', on: true });
  const first = a.job(); expect(first).toMatchObject({ k: 'dog', n: [0, WALK.stops] }); a.go(first.x, first.y); expect(a.job().n![0]).toBe(0); // far too fast
  for (let i = 0; i < WALK.stops; i++) { const j = a.job(); expect(blocked(world, j.x, j.y)).toBe(false); clock += 60_000; a.go(j.x, j.y); }
  expect(a.job()).toBeNull(); expect(a.purse()).toMatchObject({ coins: 328 }); expect(a.c.last('graded')).toMatchObject({ g: 2, den: 28 }); // five minutes is slow
  a.say({ t: 'leash', on: false }); a.say({ t: 'leash', on: true }); expect(a.job()).toBeNull(); expect(a.c.last('note')!.text).toMatch(/платена прошетка/);
});

test('a taxi driver needs level 5, is paid by the ride and loses money with every bump', () => {
  const taxi = parkedCars()[TAXIS[0]], low = town().enter('Ana', { x: taxi.x, y: taxi.y }); low.say({ t: 'board', c: taxi.id }); expect(low.job()).toBeNull();
  const { enter } = town(LEVELS[4]), a = enter('Ana', { x: taxi.x, y: taxi.y }), drive = (x: number, y: number, v = 0) => a.say({ t: 'drive', c: taxi.id, x, y, a: 0, v });
  const to = (x: number, y: number) => { let c = { x: px, y: py }; while (Math.hypot(x - c.x, y - c.y) > 9) { const l = Math.hypot(x - c.x, y - c.y); c = { x: c.x + ((x - c.x) / l) * 9, y: c.y + ((y - c.y) / l) * 9 }; drive(c.x, c.y, 9); } px = x; py = y; drive(x, y); };
  let px = taxi.x, py = taxi.y;
  a.say({ t: 'board', c: taxi.id }); expect(a.job()).toMatchObject({ k: 'taxi' }); expect(a.job().text).toMatch(/^Земи/); expect(a.c.last('guests')!.g).toHaveLength(1);
  to(a.job().x, a.job().y); expect(a.job().text).toMatch(/^Вози/); expect(a.c.last('guests')!.g).toHaveLength(0);
  drive(px, py, 10); clock -= 900; drive(px, py, 0); expect(a.c.last('note')!.text).toMatch(/Леле/);
  const goal = a.job(); clock += 180_000; to(goal.x, goal.y); const got = a.c.last('graded')!;
  expect(got.g).toBe(1); expect(got.den).toBeGreaterThanOrEqual(FARE.least); expect(got.den).toBeLessThanOrEqual(FARE.most); expect(got.why).toMatch(/Удари: 1/);
  a.say({ t: 'alight' }); expect(a.job()).toBeNull();
});

test('a real person calls a taxi, rides along and pays', () => {
  const taxi = parkedCars()[TAXIS[0]], { enter } = town(LEVELS[4]), a = enter('Ana', { x: taxi.x, y: taxi.y }), b = enter('Bo', { x: taxi.x + 2.5, y: taxi.y });
  b.say({ t: 'taxi', to: 1 }); expect(b.c.last('note')!.text).toMatch(/нема таксист/);
  a.say({ t: 'board', c: taxi.id }); b.say({ t: 'taxi', to: 1 }); expect(a.job().text).toMatch(/^Bo чека/);
  b.say({ t: 'board', c: taxi.id }); expect(a.job().text).toMatch(/Стоковна/);
  let x = taxi.x, y = taxi.y; const g = a.job(); for (let i = 0; i < 200 && Math.hypot(g.x - x, g.y - y) > 5; i++) { const l = Math.hypot(g.x - x, g.y - y); x += ((g.x - x) / l) * 5; y += ((g.y - y) / l) * 5; a.say({ t: 'drive', c: taxi.id, x, y, a: 0, v: 5 }); } a.say({ t: 'drive', c: taxi.id, x, y, a: 0, v: 0 });
  const paid = 300 - b.purse().coins; expect(paid).toBeGreaterThanOrEqual(FARE.least); expect(a.c.last('graded')!.g).toBe(0); expect(a.purse().coins).toBe(300 + a.c.last('graded')!.den);
});

test('taxi stops lie on roads, and there are three taxis', () => {
  expect(new Set(TAXIS).size).toBe(3);
  for (const [name, [x, y]] of STOPS) { expect(world.tiles[idx(Math.floor(x + OX), Math.floor(y + OY))], name).toBe(T.Road); expect(blocked(world, x + OX, y + OY), name).toBe(false); }
});

test('no real guest gets the chair of a waiting one', () => {
  const { enter } = town(), a = enter('Ana'); a.go(bar.x, bar.y); a.say({ t: 'work', k: 'waiter' });
  const g = a.c.last('guests')!.g[0]; world.tables[g.table!].seats.forEach((_, i) => { const p = enter(`P${i}`); p.say({ t: 'sit', table: g.table, mic: false }); const q = p.c.last('player')!.p; expect(q.table === g.table && q.seat === g.seat).toBe(false); });
});

test('money survives a restart, old money counts once and up to a limit, and a broken file is kept', () => {
  const dir = mkdtempSync(join(tmpdir(), 'purse-')), f = join(dir, 'purses.json'), a = new Purses(f), p = a.open('secret-of-ana-1234', 5000); expect(p.coins).toBe(1000);
  p.coins = 77; p.xp = 260; a.touch(); a.save(); expect(readFileSync(f, 'utf8')).not.toContain('secret-of-ana');
  expect(new Purses(f).open('secret-of-ana-1234', 5000)).toMatchObject({ coins: 77, xp: 260 }); expect(levelOf(260)).toBe(4);
  writeFileSync(f, '{"half'); expect(new Purses(f).open('secret-of-ana-1234').coins).toBe(300); expect(readdirSync(dir).some((n) => n.includes('broken'))).toBe(true);
});

test('the town chest gets paid for crashes, parking and gifts; bills wait, and too many of them stop you from driving', () => {
  const { room, enter } = town(), a = enter('Ana'), cars = parkedCars(), c = cars.find((q) => zoneAt(q.x, q.y) && q.color !== TAXI)!, chest = () => a.c.last('town')!.town;
  const drive = () => { a.say({ t: 'board', c: c.id }); for (let i = 1; i <= 3; i++) a.say({ t: 'drive', c: c.id, x: c.x + 5 * (i % 2), y: c.y, a: 0, v: 3 }); a.say({ t: 'drive', c: c.id, x: c.x, y: c.y, a: 0, v: 0 }); };
  a.go(c.x + 1.5, c.y); drive(); expect(a.c.last('player')!.p.car).toBe(c.id);
  a.say({ t: 'crash', v: 5 }); expect(a.purse().coins).toBe(300); a.say({ t: 'crash', v: 20 }); expect(a.purse().coins).toBe(300 - damage(20)); expect(chest()).toMatchObject({ coins: damage(20), from: { repairs: damage(20) } });
  a.say({ t: 'crash', v: 20 }); expect(a.purse().coins).toBe(300 - damage(20)); // one repair, not one for every blow
  a.say({ t: 'alight' }); expect(a.c.last('parked')).toBeTruthy(); a.say({ t: 'pay', what: 'parking' }); a.say({ t: 'pay', what: 'parking' }); const left = 300 - damage(20) - PARKING.price; expect(a.purse().coins).toBe(left);
  clock += 500_000; room.tick(); expect(a.purse().bills).toBeUndefined(); clock += 200_000; room.tick(); expect(a.purse().bills).toHaveLength(1);
  for (let i = 0; i < 2; i++) { a.go(c.x + 1.5, c.y); drive(); a.say({ t: 'alight' }); clock += 200_000; room.tick(); } expect(a.purse().bills).toHaveLength(3);
  a.say({ t: 'board', c: c.id }); expect(a.c.last('player')!.p.car).toBeNull(); expect(a.c.last('note')!.text).toMatch(/3 неплатени/);
  a.say({ t: 'pay', what: 'bills' }); expect(a.purse().bills).toBeUndefined(); expect(a.purse().coins).toBe(left - 162); expect(chest().from.tickets).toBe(162);
  a.say({ t: 'give', to: 'town', den: 10 }); expect(chest().from.gifts).toBe(10); a.say({ t: 'give', to: 'town', den: -50 }); a.say({ t: 'give', to: 0, den: 10 }); expect(a.purse().coins).toBe(left - 172);
  a.say({ t: 'board', c: FIRST }); expect(a.c.last('player')!.p.car ?? null).toBeNull();
  for (let i = 0; i < 40; i++) { clock += 125; room.drive(); } expect(a.c.got.filter((m) => m.t === 'cars').flatMap((m) => (m as Extract<ServerMsg, { t: 'cars' }>).c).some((s) => s[0] >= FIRST)).toBe(true);
});

test('cleaning the park: all the litter, then the bin, then pay, and it stays clean for a while', () => {
  const { enter } = town(), a = enter('Ana'), bins = parkBins(world); expect(bins.length).toBeGreaterThan(4);
  const near = (x: number, y: number) => { for (let r = 0.3; r < 2; r += 0.3) for (let k = 0; k < 12; k++) { const p = { x: x + Math.cos(k) * r, y: y + Math.sin(k) * r }; if (!blocked(world, p.x, p.y)) return p; } throw new Error('shut in'); };
  const to = (x: number, y: number) => { const p = near(x, y); a.go(p.x, p.y); };
  a.say({ t: 'work', k: 'clean' }); expect(a.job()).toBeNull(); // not at a bin
  to(bins[0].x, bins[0].y); a.say({ t: 'work', k: 'clean' }); expect(a.job()).toMatchObject({ k: 'clean', n: [0, TIDY.things] }); expect(a.job().litter).toHaveLength(TIDY.things);
  a.say({ t: 'work' }); expect(a.job().litter).toHaveLength(TIDY.things); // too far away
  for (let i = TIDY.things; i > 0; i--) { expect(a.job().litter).toHaveLength(i); for (const q of a.job().litter!) near(q.x, q.y); to(a.job().x, a.job().y); a.say({ t: 'work' }); }
  expect(a.job().act).toMatch(/кантата/); expect(a.purse().xp).toBe(0); to(a.job().x, a.job().y); a.say({ t: 'work' }); expect(a.job()).toBeNull(); expect(a.purse()).toMatchObject({ coins: 300 + a.c.last('graded')!.den }); expect(a.c.last('graded')).toMatchObject({ g: 0 });
  a.say({ t: 'work', k: 'clean' }); expect(a.job()).toBeNull(); expect(a.c.last('note')!.text).toContain('уште чист'); clock += TIDY.rest; a.say({ t: 'work', k: 'clean' }); expect(a.job().k).toBe('clean');
});

test('a car in traffic can be taken over; left alone for long, it goes back into traffic', () => {
  const { room, enter } = town(), a = enter('Ana'), c = (room as any).cars[FIRST], run = (s: number) => { for (let i = 0; i < s * 8; i++) { clock += 125; room.drive(); } }, me = () => room.players()[0];
  a.go(c.x + 2, c.y); c.v = 9; a.say({ t: 'board', c: FIRST }); expect(me().car ?? null).toBeNull(); c.v = 1; a.say({ t: 'board', c: FIRST }); expect(me()).toMatchObject({ car: FIRST, carSeat: 0 }); expect(a.c.last('guests')!.g).toHaveLength(1);
  const { x, y } = c; run(5); expect([c.x, c.y]).toEqual([x, y]); a.say({ t: 'drive', c: FIRST, x: x + 1, y, a: c.a, v: 3 }); run(1); expect(c.x).toBeCloseTo(x + 1, 1);
  a.say({ t: 'alight' }); run(20); const left = [c.x, c.y]; run(40); expect([c.x, c.y]).toEqual(left); a.go(OX + 14.5, OY - 8); run(200); expect(Math.hypot(c.x - left[0], c.y - left[1])).toBeGreaterThan(10);
  a.go((room as any).cars[CHASER].x + 2, (room as any).cars[CHASER].y); a.say({ t: 'board', c: CHASER }); expect(me().car).toBeNull();
});
