import { expect, test } from 'vitest';
import { Room } from '../server/room.js';
import { SPARKLER } from '../shared/bag.js';
import { BURN, festive, greeted, LONG, newYear, nextShow, onSquare, shells, SHOW, showNow, SQUARE } from '../shared/newyear.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { OX, OY } from '../shared/world.js';
import { wait } from '../src/newyear.js';

const at = (iso: string) => Date.parse(`${iso}+01:00`), MIN = 60_000;
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
let clock = 0;
function town() {
  const room = new Room('a', () => {}, () => [], () => clock, () => 0.5);
  return { room, enter: (name: string) => {
    const c = new Fake(); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: `purse-${name}`.padEnd(24, 'x'), name, look: [] }));
    const id = (c.got.find((m) => m.t === 'welcome') as Extract<ServerMsg, { t: 'welcome' }>).id, say = (m: object, ms = 300) => { clock += ms; room.message(c, JSON.stringify(m)); };
    return { c, say, go: (off: number) => say({ t: 'move', x: SQUARE[0] + OX + off, y: SQUARE[1] + OY, d: 0, m: false }), hand: () => c.got.flatMap((m) => (m.t === 'player' && m.p.id === id ? [m.p.hand ?? 0] : [])).at(-1) ?? 0, coins: () => (c.got.filter((m) => m.t === 'purse').at(-1) as Extract<ServerMsg, { t: 'purse' }>).coins };
  } };
}

test('a show every half hour after dark, the long ones at both New Years, and none in summer', () => {
  expect(nextShow(at('2026-12-30T20:41:00'))).toEqual({ at: at('2026-12-30T21:00:00'), long: SHOW }); expect(nextShow(at('2026-12-31T01:01:00'))!.at).toBe(at('2026-12-31T17:00:00'));
  expect(nextShow(at('2026-12-31T23:31:00'))).toEqual({ at: at('2027-01-01T00:00:00'), long: LONG, year: 2027 }); expect(nextShow(at('2027-01-13T23:59:00'))).toMatchObject({ old: true, long: LONG });
  expect(nextShow(at('2027-01-15T18:00:00'))).toBeNull(); expect(festive(at('2026-07-01T00:00:00'))).toBe(false); expect(festive(at('2026-12-25T00:00:00'))).toBe(true); expect(festive(at('2027-01-14T23:59:00'))).toBe(true);
  expect(showNow(at('2027-01-01T00:02:00'))!.year).toBe(2027); expect(showNow(at('2026-12-30T21:00:44'))).not.toBeNull(); expect(showNow(at('2026-12-30T21:00:46'))).toBeNull();
  expect(newYear(at('2026-12-31T23:59:50'))).toEqual({ at: at('2027-01-01T00:00:00'), year: 2027 }); expect(newYear(at('2027-01-02T00:00:00'))).toBeNull(); expect(wait(3_725_000)).toBe('1:02:05'); expect(wait(9500)).toBe('0:10');
});
test('all browsers send up the same rockets, however the time is cut, and never too many at once', () => {
  for (const s of [nextShow(at('2026-12-30T20:41:00'))!, nextShow(at('2026-12-31T23:59:00'))!]) {
    const whole = shells(s, 0, Infinity), cut: typeof whole = []; for (let t = s.at - 100; t < s.at + s.long + 1000; t += 170) cut.push(...shells(s, t, t + 170)); expect(cut).toEqual(whole);
    expect(whole.length).toBeGreaterThan(50); expect(whole.at(-1)!.at).toBeLessThan(s.at + s.long);
    for (const q of whole) { expect(onSquare(q.tx, q.ty, 145)).toBe(true); expect(whole.filter((o) => o.at <= q.at && o.at > q.at - 4200).length).toBeLessThanOrEqual(24); }
  }
});
test('a sparkler burns down by itself, and zero pays whoever is there, more with a sparkler', () => {
  clock = at('2026-12-31T23:58:50'); const { room, enter } = town(), a = enter('Ana'), b = enter('Bojan'), c = enter('Cane'); clock += 10_000; a.say({ t: 'sparkler' }); expect(a.hand()).toBe(0); // not from anywhere
  a.go(5); b.go(-8); clock += 3000; a.say({ t: 'sparkler' }); expect(a.hand()).toBe(SPARKLER); b.say({ t: 'hand', hand: SPARKLER }); expect(b.hand()).toBe(0);
  clock += BURN; room.drive(); expect(a.hand()).toBe(0);
  clock = at('2026-12-31T23:59:40'); a.say({ t: 'sparkler' }); const was = [a, b, c].map((p) => p.coins()); clock = at('2027-01-01T00:00:00') - 50; room.drive(); expect([a, b, c].map((p) => p.coins())).toEqual(was);
  clock += 200; room.drive(); const s = showNow(clock)!; expect([a, b, c].map((p, i) => p.coins() - was[i])).toEqual([greeted(s, true).den, greeted(s, false).den, 0]);
  clock += 200; room.drive(); clock += MIN; room.drive(); expect(b.coins() - was[1]).toBe(greeted(s, false).den);
});
