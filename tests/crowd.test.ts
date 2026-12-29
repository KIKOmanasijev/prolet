import { MAP } from '../shared/protocol.js';
import { expect, test } from 'vitest';
import { Room, type BusMsg } from '../server/room.js';
import { ID_LEN, pack, packAll } from '../shared/audio.js';
import { parkedCars } from '../shared/cars.js';
import { loudness, RANGE } from '../shared/hearing.js';
import { OX, OY } from '../shared/world.js';

let clock = 1_000_000;
class Fake { got: any[] = []; heard: Uint8Array[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound(d: Uint8Array) { this.heard.push(d); } close() {} }
function town(n: number) {
  const rooms: Room[] = [], due: (() => void)[] = [], bus: BusMsg[] = [];
  for (let i = 0; i < n; i++) rooms.push(new Room(`i${i}`, (m: BusMsg) => { bus.push(m); for (const r of rooms) r.onBus(JSON.parse(JSON.stringify(m))); }, () => [], () => clock, () => 0.5, (fn) => due.push(fn)));
  for (const r of rooms) r.announce();
  return { rooms, bus, later: () => { clock += 100; for (const f of due.splice(0)) f(); } };
}
const enter = (room: Room, name: string, x: number, y: number, extra = {}) => {
  const c = new Fake(); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 2, key: name.padEnd(20, 'x'), name, look: [], x, y, ...extra }));
  return { c, id: c.got.find((m) => m.t === 'welcome').id as string, say: (m: object) => room.message(c, JSON.stringify(m)) };
};

test('a hundred people walking cost one message each per tick, also between servers', () => {
  const { rooms, bus, later } = town(2), all = Array.from({ length: 100 }, (_, i) => enter(rooms[i % 2], `p${i}`, 60, 70));
  const step = (x: number) => all.forEach((p) => p.say({ t: 'move', x, y: 70, d: 2, m: true }));
  step(61); later(); later(); later();
  for (const p of all) p.c.got.length = 0;
  bus.length = 0; clock += 100;
  step(62); later(); later(); later();
  for (const p of all) {
    expect(p.c.got.length).toBeLessThanOrEqual(5); // 10 000 single messages before
    const last = new Map(p.c.got.flatMap((m) => m.m.map((s: any) => [s[0], s[1]])));
    for (const q of all) if (q !== p) expect(last.get(q.id)).toBe(62);
  }
  expect(bus.length).toBeLessThanOrEqual(6);
});
test('sitting down is never overtaken by an older step; old pages still get single steps', () => {
  const { rooms: [r], later } = town(1), a = enter(r, 'Ana', 60, 70), b = enter(r, 'Bojan', 60, 70), old = enter(r, 'Old', 60, 70, { v: 1 });
  a.say({ t: 'move', x: 61, y: 70, d: 2, m: true }); a.say({ t: 'move', x: 62, y: 70, d: 2, m: true });
  a.say({ t: 'sit', table: 0, mic: false });
  b.c.got.length = 0; later();
  expect(b.c.got.filter((m) => m.t === 'moves')).toHaveLength(0);
  expect(old.c.got.find((m) => m.t === 'move')).toMatchObject({ id: a.id, x: 61 });
  expect(old.c.got.some((m) => m.t === 'moves')).toBe(false);
});
test('voices are clear nearby, a murmur two tables away, and gone across the room', () => {
  const at = (d: number, table: number | null = null) => ({ x: 10 + d, y: 10, table, near: true }), me = at(0, 7);
  expect(loudness(me, at(1.8))).toBe(1); expect(loudness(at(0), at(1.8, 3))).toBe(1);
  expect(loudness(me, at(4))).toBeGreaterThan(0.3); expect(loudness(me, at(8))).toBeLessThan(0.15); expect(loudness(me, at(8))).toBeGreaterThan(0.05);
  expect(loudness(me, at(RANGE))).toBe(0);
  expect(loudness(me, at(90, 7))).toBe(1); // my own table
  const door = { x: OX + 18, y: OY - 3.5, table: null, near: true }, street = { x: OX + 18, y: OY - 5.5, table: null, near: true };
  expect(loudness(door, street)).toBeCloseTo(0.2);
});
for (const n of [1, 2]) test(`${n} instance(s): the server carries voices only to people who would hear them`, () => {
  const { rooms } = town(n), z = rooms[n - 1], walk = enter(rooms[0], 'Walk', OX + 19, OY + 2), near = enter(z, 'Near', OX + 20.5, OY + 2), far = enter(z, 'Far', 20, 20), sat = enter(z, 'Sat', OX + 19.5, OY + 2);
  for (const p of [walk, near, far, sat]) p.say({ t: 'reach', near: true });
  sat.say({ t: 'sit', table: 0, mic: true });
  const voice = (from: typeof walk, room: Room) => room.sound(from.c, pack([walk, near, far, sat].filter((p) => p !== from).map((p) => p.id), new Uint8Array(960)));
  voice(walk, rooms[0]);
  expect(near.c.heard).toHaveLength(0); // microphone is off
  walk.say({ t: 'mic', on: true }); voice(walk, rooms[0]);
  expect([near, far, sat].map((p) => p.c.heard.length)).toEqual([1, 0, 1]); // at a table you still hear who walks by
  expect(near.c.heard[0].length).toBe(ID_LEN + 960);
  voice(sat, z);
  expect([walk, near, far].map((p) => p.c.heard.length)).toEqual([1, 2, 0]);
});

test('people in one car hear each other however fast it goes, also through the server', () => {
  const { rooms, later } = town(2), c = parkedCars()[0], by = { x: c.x + 1.6, y: c.y };
  const a = enter(rooms[0], 'Ana', by.x, by.y), b = enter(rooms[1], 'Bojan', by.x, by.y), walker = enter(rooms[1], 'Vesna', by.x, by.y, { near: true });
  a.say({ t: 'board', c: 0 }); b.say({ t: 'board', c: 0 }); a.say({ t: 'mic', on: true });
  for (let i = 1; i <= 12; i++) { clock += 700; a.say({ t: 'drive', c: 0, x: c.x, y: c.y + i * 9, a: Math.PI, v: 14 }); later(); }
  rooms[0].sound(a.c, pack([b.id, walker.id], new Uint8Array([1, 2, 3])));
  expect(b.c.heard).toHaveLength(1);
  expect(walker.c.heard).toHaveLength(0); // left behind long ago
  expect(loudness({ x: 0, y: 0, table: null, car: 3 }, { x: 40, y: 0, table: null, car: 3 })).toBe(1);
  expect(loudness({ x: 0, y: 0, table: null, car: null, near: true }, { x: 40, y: 0, table: null, car: null })).toBe(0);
});

for (const n of [1, 2]) test(`${n} instance(s): everyone in town hears everyone, except those who keep to the people around them`, () => {
  const { rooms } = town(n), z = rooms[n - 1], ana = enter(rooms[0], 'Ana', 20, 20, { mic: true }), far = enter(z, 'Far', 200, 250), own = enter(z, 'Own', 200, 200, { near: true });
  const crowd = Array.from({ length: 12 }, (_, i) => enter(z, `c${i}`, 100 + i, 200)), sound = new Uint8Array([9, 9]), count = () => [far, own, ...crowd].map((p) => p.c.heard.length);
  rooms[0].sound(ana.c, packAll([crowd[0].id], sound)); // the first of the crowd has a direct connection
  expect(count()).toEqual([1, 0, 0, ...Array(11).fill(1)]);
  rooms[0].sound(ana.c, packAll([], sound));
  expect(count()).toEqual([2, 0, 1, ...Array(11).fill(2)]);
  expect(ana.c.heard).toHaveLength(0);
  ana.c.got.length = far.c.got.length = own.c.got.length = 0;
  const offer = { t: 'sig', to: far.id, data: { k: 'retry' } };
  ana.say(offer); ana.say({ ...offer, to: own.id });
  expect(far.c.got.some((m) => m.t === 'sig')).toBe(true); expect(own.c.got.some((m) => m.t === 'sig')).toBe(false);
  ana.say({ t: 'reach', near: true });
  expect(far.c.got.find((m) => m.t === 'player' && m.p.id === ana.id).p.near).toBe(true);
  rooms[0].sound(ana.c, packAll([], sound)); rooms[0].sound(ana.c, pack([far.id], sound));
  expect(far.c.heard).toHaveLength(2);
});
test('when too many talk at once, a listener gets the own table and the nearest voices; a quiet microphone gives way', () => {
  const r = new Room('i', () => {}, () => [], () => clock, () => 0.5, () => {}, { players: 40, voices: 1 }); // the least there is: 3 voices each
  const loud = new Uint8Array(960).map((_, i) => (i % 2 ? 200 : 56)), hum = new Uint8Array(960).fill(128);
  const ear = enter(r, 'Ear', 60, 70), talk = [30, 25, 20, 4, 2].map((d, i) => { const p = enter(r, `Talk${i}`, 60 + d, 70); p.say({ t: 'mic', on: true }); return p; });
  const round = (sounds: Uint8Array[]) => talk.forEach((p, i) => { clock += 12; r.sound(p.c, pack([ear.id], sounds[i])); });
  const heard = () => talk.map((p) => ear.c.heard.filter((d) => new TextDecoder().decode(d.subarray(0, ID_LEN)) === p.id).length);
  for (let i = 0; i < 5; i++) round(talk.map(() => loud));
  ear.c.heard.length = 0;
  for (let i = 0; i < 10; i++) round(talk.map(() => loud));
  expect(heard()).toEqual([10, 0, 0, 10, 10]); // both nearby, and the first of the others
  for (let i = 0; i < 20; i++) round([hum, loud, loud, loud, loud]);
  ear.c.heard.length = 0;
  for (let i = 0; i < 10; i++) round([hum, loud, loud, loud, loud]);
  expect(heard()[1]).toBeGreaterThan(6);
  expect(heard()[0]).toBeLessThan(4);
});
test('the town takes as many people as this server allows', () => {
  const r = new Room('i', () => {}, () => [], () => clock, () => 0.5, () => {}, { players: 2 });
  enter(r, 'A', 60, 70); enter(r, 'B', 60, 70);
  const c = new Fake(); r.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 2, key: 'third'.padEnd(20, 'x'), name: 'C', look: [], x: 60, y: 70 }));
  expect(c.got).toEqual([{ t: 'full', what: 'town' }]);
});
