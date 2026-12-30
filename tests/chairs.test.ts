import { expect, test } from 'vitest';
import { AWAY, Chairs } from '../shared/chairs.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { blocked, buildWorld } from '../shared/world.js';
import { FORGOTTEN } from '../server/chairs.js';
import { Room } from '../server/room.js';

const world = buildWorld(), low = 11, full = 10; // two tables of the back room
class Conn { got: ServerMsg[] = []; send(s: string) { this.got.push(...([] as ServerMsg[]).concat(JSON.parse(s))); } close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }>; } }
function town() {
  let clock = 1e6; const room = new Room('a', () => {}, () => [], () => clock, () => 0.5, () => {});
  const enter = (name: string, extra = {}) => { const c = new Conn(); room.message(c as never, JSON.stringify({ t: 'hello', map: MAP, key: name.padEnd(20, 'x'), name, look: [], ...extra })); const id = c.last('welcome').id; return { c, id, me: () => room.players().find((p) => p.id === id)!, say: (m: object) => { clock += 100; room.message(c as never, JSON.stringify(m)); }, at(x: number, y: number) { Object.assign(this.me(), { x, y }); } }; };
  return { room, enter, wait: (ms: number) => { clock += ms; room.tick(); } };
}
const chair = (c: Chairs, table: number) => c.homes.find((h) => h.table === table)!, spot = (h: { table: number; seat: number }) => world.tables[h.table].seats[h.seat];

test('most tables have room for one more chair, and none stands in another or in a wall', () => {
  let some = 0;
  for (const t of world.tables.filter((t) => !t.bench && t.look !== 'ledge')) {
    const c = new Chairs(world); let n = 0;
    for (const h of c.homes) { if (h.table === t.id || !c.fits(h.id, t.id)) continue; const at = c.room(h.id, t.id, { x: t.x + 0.5, y: t.y + 0.5 }); if (!at) break; for (const u of world.tables) for (const [, s] of c.at(u.id)) expect(Math.hypot(s.x - at.x, s.y - at.y)).toBeGreaterThan(0.6); expect(blocked(world, at.x - Math.sin(at.a) * 0.45, at.y - Math.cos(at.a) * 0.45)).toBe(false); c.moved.set(h.id, { table: t.id, ...at }); n++; }
    expect(n, `${t.id} ${t.name} ${t.look}`).toBeLessThan(9); if (n) some++;
  }
  expect(some).toBeGreaterThan(10);
});
test('a chair is taken, carried, put down, sat on, and goes home by itself', () => {
  const { room, enter, wait } = town(), c = new Chairs(world), h = chair(c, low), s = spot(h), a = enter('Ana'), b = enter('Bojan'), t = world.tables[full];
  a.say({ t: 'chair', take: h.id }); expect(a.c.last('chairs')).toBeUndefined(); // too far away
  a.at(s.x + 1, s.y); a.say({ t: 'chair', take: h.id }); expect(b.c.last('chairs').c).toEqual([[h.id, a.id]]);
  b.at(s.x, s.y); b.say({ t: 'sit', table: low, mic: false }); expect(b.me().seat).not.toBe(h.seat); b.say({ t: 'stand' }); // nobody sits where it stood
  a.at(t.x + 0.5, t.y + t.h + 1); a.say({ t: 'chair', put: full }); expect(b.c.last('chairs').c[0].slice(0, 2)).toEqual([h.id, full]);
  const people = Array.from({ length: t.seats.length + 1 }, (_, i) => { const p = enter(`P${i}`); p.at(t.x + 0.5, t.y + 3); p.say({ t: 'sit', table: full, mic: false }); return p; });
  expect(people.map((p) => p.me().table)).toEqual(people.map(() => full)); const on = people.find((p) => p.me().seat === AWAY + h.id)!; expect(on).toBeTruthy();
  b.at(on.me().x, on.me().y); b.say({ t: 'chair', take: h.id }); expect(b.c.last('note').text).toBe('Тука седи некој.');
  wait(FORGOTTEN * 2); expect(b.c.last('chairs').c).toHaveLength(1); on.say({ t: 'stand' }); expect(blocked(world, on.me().x, on.me().y)).toBe(false);
  wait(FORGOTTEN / 2); expect(b.c.last('chairs').c).toHaveLength(1); wait(FORGOTTEN); expect(b.c.last('chairs').c).toEqual([]); void room;
});
test('who drives away, sits down or leaves lets go of it, and bar stools do not go to low tables', () => {
  const { enter, wait } = town(), c = new Chairs(world), h = chair(c, low), high = chair(c, 2), a = enter('Ana'), b = enter('Bojan'), t = world.tables[full];
  a.at(spot(h).x, spot(h).y); a.say({ t: 'chair', take: h.id }); a.say({ t: 'sit', table: low, mic: false }); wait(1000); expect(b.c.last('chairs').c).toEqual([]); a.say({ t: 'stand' });
  a.at(spot(high).x, spot(high).y); a.say({ t: 'chair', take: high.id }); a.at(t.x, t.y + t.h + 1); a.say({ t: 'chair', put: full }); expect(a.c.last('note').text).toBe('Овој стол не оди на таа маса.');
  a.say({ t: 'chair' }); expect(b.c.last('chairs').c).toEqual([]); for (const m of [{ take: 'x' }, { take: -1 }, { take: 1e9 }, { put: 1e9 }, { put: null }]) a.say({ t: 'chair', ...m });
});
test('after a restart people sit on the same chair again', () => {
  const { enter } = town(), c = new Chairs(world), h = chair(c, low), at = c.room(h.id, full, { x: world.tables[full].x, y: world.tables[full].y + 3 })!;
  const a = enter('Ana', { x: at.x, y: at.y, table: full, seat: AWAY + h.id }); expect(a.me()).toMatchObject({ table: full, seat: AWAY + h.id }); expect(a.c.last('welcome').chairs).toHaveLength(1);
  const b = enter('Bojan', { x: 5, y: 5, table: full, seat: AWAY + 99999 }); expect(b.me().seat).toBeLessThan(AWAY);
});
