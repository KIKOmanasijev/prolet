import { beforeEach, expect, test } from 'vitest';
import { Room } from '../server/room.js';
import { parkedCars, PATROL } from '../shared/cars.js';
import { LAW, LEVELS, OFFICER, type Job } from '../shared/jobs.js';
import { bumps, inJail, JAIL, jailSpot, shut } from '../shared/station.js';
import { blocked, buildWorld } from '../shared/world.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';

const world = buildWorld(), OTHER = parkedCars().reduce((a, b) => (b.id !== PATROL.id && Math.hypot(b.x - PATROL.x, b.y - PATROL.y) < Math.hypot(a.x - PATROL.x, a.y - PATROL.y) ? b : a), { ...parkedCars()[0] });
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
let clock = 9_000_000; beforeEach(() => { clock += 1_000_000; });
function town(xp = LEVELS[OFFICER - 1]) {
  const room = new Room('a', () => {}, () => [], () => clock), secret = (n: string) => `purse-${n}`.padEnd(24, 'x');
  const enter = (name: string, at: { x: number; y: number }, extra = {}) => {
    const c = new Fake(); room.purses.open(secret(name)).xp ||= xp;
    room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 6, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [], ...at, ...extra }));
    const id = c.last('welcome')!.id, say = (m: object, ms = 1000) => { clock += ms; room.message(c, JSON.stringify(m)); };
    /** On to this spot, in steps the server believes, and there it stops. */
    const drive = (car: number, x: number, y: number, v = 8, stop = true) => {
      const from = (room as any).cars[car], [a, b] = [from.x, from.y], n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) / 9));
      for (let i = 1; i <= n; i++) say({ t: 'drive', c: car, x: a + ((x - a) * i) / n, y: b + ((y - b) * i) / n, a: 0, v: i === n && stop ? 0 : v });
    };
    return { c, id, say, drive, job: () => c.last('job')!.job as Job | null, purse: () => c.last('purse')!, me: () => room.players().find((p) => p.id === id)!, notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' ') };
  };
  return { room, enter };
}
const by = (c: { x: number; y: number }) => ({ x: c.x + 1.6, y: c.y });
/** An officer on patrol, and somebody at the wheel of the next car, who was caught so many times before. */
function chase(before = 1) {
  const t = town(); t.room.purses.open('purse-Fast'.padEnd(24, 'x')).caught = before; const cop = t.enter('Cop', by(PATROL)), fast = t.enter('Fast', by(OTHER));
  cop.say({ t: 'board', c: PATROL.id }); fast.say({ t: 'board', c: OTHER.id });
  for (let i = 0; i < 4; i++) fast.say({ t: 'drive', c: OTHER.id, x: OTHER.x, y: OTHER.y + i * 0.1, a: 0, v: 18 });
  return { ...t, cop, fast };
}
const hold = (q: ReturnType<typeof chase>) => { for (let i = 0; i < 5 && q.cop.job()?.text.includes('блиску'); i++) q.cop.say({ t: 'drive', c: PATROL.id, x: PATROL.x, y: PATROL.y, a: 0, v: 0 }); };

test('the cell is a place to stand in, and its door shuts', () => {
  for (let n = 0; n < 12; n++) { const s = jailSpot(n); expect(inJail(s.x, s.y), `${n}`).toBe(true); expect(blocked(world, s.x, s.y), `${n}`).toBe(false); expect(bumps(s.x, s.y), `${n}`).toBe(false); }
  expect(inJail(PATROL.x, PATROL.y)).toBe(false); shut.add(JAIL); shut.delete(JAIL);
});

test('an officer fetches somebody, brings them in and is paid; beginners are not taken', () => {
  const low = town(0), kid = low.enter('Kid', by(PATROL)); kid.say({ t: 'board', c: PATROL.id }); expect(kid.job()).toBeNull(); expect(kid.notes()).toContain(`ниво ${OFFICER}`);
  const { room, enter } = town(), cop = enter('Cop', by(PATROL)); cop.say({ t: 'board', c: PATROL.id });
  const call = cop.job()!; expect(call).toMatchObject({ k: 'police', r: LAW.near }); expect(cop.c.last('guests')!.g).toHaveLength(1);
  cop.drive(PATROL.id, call.x, call.y); expect(cop.job()!.text).toMatch(/ во полициска станица$/); expect(cop.c.last('guests')!.g).toHaveLength(0);
  const had = cop.purse(); cop.drive(PATROL.id, PATROL.x, PATROL.y);
  const paid = cop.c.last('graded')!; expect(paid.g).toBe(0); expect(paid.den).toBeGreaterThan(20); expect(paid.den).toBeLessThanOrEqual(LAW.most * 1.4); expect(cop.purse().coins - had.coins).toBe(paid.den);
  const g = cop.c.last('guests')!.g; expect(g.some((q) => inJail(q.x, q.y))).toBe(true); for (let i = 0; i < 20; i++) { clock += 1000; low.room.tick(); room.tick(); } expect(cop.job()!.r).toBe(LAW.near); // the next one
  cop.say({ t: 'alight' }); expect(cop.job()).toBeNull();
});

test('nobody is paid for a jump across town', () => {
  const { enter } = town(), cop = enter('Cop', by(PATROL)); cop.say({ t: 'board', c: PATROL.id }); const call = cop.job()!;
  cop.say({ t: 'drive', c: PATROL.id, x: PATROL.x, y: PATROL.y, a: 0, v: 0 }); cop.say({ t: 'drive', c: PATROL.id, x: call.x, y: call.y, a: 0, v: 0 }); expect(cop.job()!.text).toBe(call.text);
});

test('who speeds is chased, caught, driven to the station and locked up for half a minute', () => {
  const q = chase(), { cop, fast, room } = q; expect(cop.job()!.text).toMatch(/^Fast вози пребрзо/); expect(cop.me().siren).toBe(true); expect(fast.notes()).toContain('пребрзо');
  hold(q); expect(fast.me()).toMatchObject({ car: PATROL.id, carSeat: 1 }); expect(fast.purse().coins).toBe(300 - LAW.fine);
  fast.say({ t: 'alight' }); expect(fast.me().car).toBe(PATROL.id); expect(fast.notes()).toContain('заклучени');
  const had = cop.purse().coins; clock += 5000; cop.say({ t: 'drive', c: PATROL.id, x: PATROL.x, y: PATROL.y, a: 0, v: 0 });
  expect(cop.purse().coins - had).toBe(cop.c.last('graded')!.den); expect(cop.c.last('graded')!.g).toBe(0); expect(cop.me().siren).toBeFalsy();
  const jail = fast.c.last('jail')!; expect(jail.left).toBe(LAW.jail); expect(fast.me().car).toBeNull(); expect(inJail(fast.me().x, fast.me().y)).toBe(true);
  fast.say({ t: 'move', x: PATROL.x, y: PATROL.y, d: 0, m: false }); fast.say({ t: 'board', c: PATROL.id }); fast.say({ t: 'sit', table: 0, mic: false }); expect(inJail(fast.me().x, fast.me().y)).toBe(true); expect(fast.me()).toMatchObject({ car: null, table: null });
  // A new page does not open the door
  const again = q.enter('Fast', { x: PATROL.x, y: PATROL.y }); expect(inJail(again.me().x, again.me().y)).toBe(true); expect(again.c.last('jail')!.left).toBeGreaterThan(0);
  clock += LAW.jail; room.tick(); expect(again.c.last('jail')!.left).toBe(0); again.say({ t: 'move', x: OTHER.x + 1.6, y: OTHER.y, d: 0, m: false }); expect(inJail(again.me().x, again.me().y)).toBe(false);
  // Then they have peace for a while
  again.say({ t: 'board', c: OTHER.id }); for (let i = 0; i < 6; i++) again.say({ t: 'drive', c: OTHER.id, x: OTHER.x, y: OTHER.y, a: 0, v: 18 }); expect(cop.job()!.text).not.toContain('пребрзо');
});

test('the first time it is a fine, the second time the cell, the third time a fine again', () => {
  const q = chase(0); hold(q); expect(q.fast.me().car).toBe(OTHER.id); expect(q.fast.purse().coins).toBe(300 - LAW.fine); expect(q.fast.notes()).toContain('Следниот пат, в затвор'); expect(q.cop.job()!.text).not.toContain('Fast');
  const w = chase(1); hold(w); expect(w.fast.me().car).toBe(PATROL.id); const z = chase(2); hold(z); expect(z.fast.me().car).toBe(OTHER.id);
});

test('whoever sits in the car goes to jail with the driver, but pays nothing', () => {
  const q = chase(1), al = q.enter('Al', by(OTHER)); al.say({ t: 'board', c: OTHER.id }); expect(al.me()).toMatchObject({ car: OTHER.id, carSeat: 1 });
  hold(q); expect(al.me().car).toBe(PATROL.id); expect(al.notes()).toContain('и ти одиш'); clock += 5000; q.cop.say({ t: 'drive', c: PATROL.id, x: PATROL.x, y: PATROL.y, a: 0, v: 0 });
  for (const p of [q.fast, al]) { expect(inJail(p.me().x, p.me().y)).toBe(true); expect(p.c.last('jail')!.left).toBe(LAW.jail); } expect(al.purse().coins).toBe(300);
  clock += LAW.jail + 1; q.room.tick(); expect(al.c.last('jail')!.left).toBe(0);
  const w = chase(0), bo = w.enter('Bo', by(OTHER)); bo.say({ t: 'board', c: OTHER.id }); hold(w); expect(bo.me().car).toBe(OTHER.id);
});

test('slow drivers are left alone, and one can get away', () => {
  const t = town(), cop = t.enter('Cop', by(PATROL)), slow = t.enter('Slow', by(OTHER)); cop.say({ t: 'board', c: PATROL.id }); slow.say({ t: 'board', c: OTHER.id });
  for (let i = 0; i < 8; i++) slow.say({ t: 'drive', c: OTHER.id, x: OTHER.x, y: OTHER.y, a: 0, v: LAW.limit }); expect(cop.job()!.text).not.toContain('пребрзо');
  const q = chase(); q.fast.drive(OTHER.id, OTHER.x - 60, OTHER.y - 60, 18, false); clock += LAW.chase; q.room.tick(); expect(q.fast.notes()).toContain('избега'); expect(q.fast.me().car).toBe(OTHER.id); expect(q.cop.job()!.text).not.toContain('пребрзо');
});

test('getting out next to the patrol car is giving up; an officer who quits lets everybody go', () => {
  const q = chase(); q.fast.say({ t: 'alight' }); expect(q.fast.me().car).toBe(PATROL.id);
  q.cop.say({ t: 'quit' }); expect(q.cop.job()).toBeNull(); expect(q.fast.notes()).toContain('те пушти'); q.fast.say({ t: 'alight' }); expect(q.fast.me().car).toBeNull();
});

test('nobody is held for longer than the ride may take, and leaving town ends a chase', () => {
  const q = chase(); hold(q); clock += LAW.ride + 1; q.room.tick(); q.fast.say({ t: 'alight' }); expect(q.fast.me().car).toBeNull(); expect(q.cop.job()!.r).toBe(LAW.near);
  const w = chase(); w.fast.say({ t: 'bye' }); clock += 60_000; w.room.tick(); expect(w.cop.job()!.text).not.toContain('пребрзо');
});

test('only whoever drives the patrol car has a siren', () => {
  const { enter } = town(0), a = enter('Ana', by(PATROL)), b = enter('Bo', by(OTHER)); a.say({ t: 'siren', on: true }); expect(a.me().siren).toBeFalsy();
  b.say({ t: 'board', c: OTHER.id }); b.say({ t: 'siren', on: true }); expect(b.me().siren).toBeFalsy();
  a.say({ t: 'board', c: PATROL.id }); a.say({ t: 'siren', on: true }); expect(a.me().siren).toBe(true); expect(b.c.last('player')!.p.siren).toBe(true); a.say({ t: 'alight' }); expect(a.me().siren).toBeFalsy();
});
