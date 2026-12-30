import { MAP } from '../shared/protocol.js';
import { expect, test } from 'vitest';
import { Room, type BusMsg } from '../server/room.js';
import { STATIONS } from '../shared/radio.js';
import { atBar, blocked, buildWorld, OX, OY } from '../shared/world.js';
import type { ServerMsg } from '../shared/protocol.js';
import { Waiter } from '../src/waiter.js';

let clock = 1_000_000;
class Fake { got: any[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} all(t: ServerMsg['t']) { return this.got.filter((m) => m.t === t); } }
function town(n: number, dice: () => number) {
  const rooms: Room[] = [];
  for (let i = 0; i < n; i++) rooms.push(new Room(`i${i}`, (m: BusMsg) => { for (const r of rooms) r.onBus(JSON.parse(JSON.stringify(m))); }, () => [], () => clock, dice));
  for (const r of rooms) r.announce();
  return rooms;
}
function enter(room: Room, name: string, extra = {}) {
  const c = new Fake();
  room.message(c, JSON.stringify({ t: 'hello', map: MAP, key: name.padEnd(20, 'x'), name, look: [], ...extra }));
  return { c, say: (m: object) => room.message(c, JSON.stringify(m)) };
}
const BAR = { t: 'move', x: OX + 7.6, y: OY + 5, d: 3, m: false };

for (const n of [1, 2]) test(`${n} instance(s): whoever stands at the bar changes the station for everyone`, () => {
  const rooms = town(n, () => 0.5), a = enter(rooms[0], 'Ana'), b = enter(rooms[n - 1], 'Bojan');
  a.say({ t: 'radio', s: 2 });
  expect(b.c.all('radio')).toHaveLength(0); // too far away
  a.say(BAR);
  for (const s of [-1, 1.5, STATIONS.length, 'x', 0]) a.say({ t: 'radio', s });
  expect(b.c.all('radio')).toHaveLength(0); // nonsense, or already on
  a.say({ t: 'radio', s: 2 });
  for (const p of [a, b]) expect(p.c.all('radio')).toMatchObject([{ s: 2, by: 'Ana', mad: null }]);
  expect(enter(rooms[n - 1], 'Ivan').c.all('welcome')[0].radio.s).toBe(2);
  a.say({ t: 'sit', table: 0, mic: false }); a.say({ t: 'radio', s: 3 });
  expect(b.c.all('radio')).toHaveLength(1); // not from a chair
});
test('a new server learns the station from the people who come back, and ignores old news', () => {
  const [r] = town(1, () => 0.5), a = enter(r, 'Ana', { radio: { s: 4, at: clock - 5000 } });
  expect(a.c.all('welcome')[0].radio).toEqual({ s: 4, at: clock - 5000 });
  enter(r, 'Bojan', { radio: { s: 1, at: clock - 9000 } }); enter(r, 'Ivan', { radio: { s: 1, at: clock + 1e9 } }); enter(r, 'Eva', { radio: { s: 99, at: clock } });
  expect(enter(r, 'Mia').c.all('welcome')[0].radio.s).toBe(4);
});
test('one change in ten makes the bartender or the waiter angry', () => {
  let seed = 1;
  const [r] = town(1, () => (seed = (seed * 48271) % 2147483647) / 2147483647), a = enter(r, 'Ana');
  a.say(BAR);
  for (let i = 1; i <= 4000; i++) { clock += 2000; a.say({ t: 'radio', s: i % 2 ? 1 : 0 }); }
  const news = a.c.all('radio'), mad = news.filter((m) => m.mad);
  expect(news).toHaveLength(4000);
  expect(mad.length / 4000).toBeGreaterThan(0.08); expect(mad.length / 4000).toBeLessThan(0.12);
  expect(new Set(mad.map((m) => m.mad.who))).toEqual(new Set(['bartender', 'waiter']));
});
test('the argument is three sentences with your name in it, then it is over', () => {
  for (const who of ['bartender', 'waiter'] as const) for (let pick = 0; pick < 3; pick++) {
    const w = new Waiter(buildWorld()), heard = new Set<string>();
    w.argue(who, 'Kiko', pick, 1000);
    for (let t = 1000; t < 13_000; t += 100) { w.update(0.1, t, [], 'me'); const b = who === 'waiter' ? w.bubble : w.bartender.bubble; if (b) heard.add(b); }
    expect(heard.size).toBe(3); expect([...heard].join(' ')).toContain('Kiko'); expect([...heard].join(' ')).not.toContain('{');
    expect(w.bubble ?? w.bartender.bubble).toBeUndefined();
  }
});
test('there is room to stand at the bar', () => {
  const w = buildWorld(); let free = 0;
  for (const x of [OX + 7.4, OX + 7.9, OX + 5.5]) for (let y = OY + 1.2; y < OY + 10; y += 0.5) if (atBar(x, y) && !blocked(w, x, y)) free++;
  expect(free).toBeGreaterThan(20);
  expect(atBar(OX + 12, OY + 5)).toBe(false);
});
