import { expect, test } from 'vitest';
import { Room } from '../server/room.js';
import { RINGS } from '../shared/calls.js';
import { loudness, mayLink, townwide } from '../shared/hearing.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { SPAWN } from '../shared/world.js';

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
let clock = 5_000_000;
function town() {
  const room = new Room('a', () => {}, () => [], () => clock, () => 0.5);
  const enter = (name: string) => {
    const c = new Fake(); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 6, key: name.padEnd(20, 'x'), name, look: [] }));
    const id = (c.got.find((m) => m.t === 'welcome') as { id: string }).id;
    return { c, id, say: (m: object) => { clock += 1500; room.message(c, JSON.stringify(m)); }, phone: () => c.got.filter((m) => m.t === 'phone').at(-1), me: () => room.players().find((p) => p.id === id)! };
  };
  return { room, enter };
}

test('a call rings, is answered, connects the two however far apart, and ends for both', () => {
  const t = town(), a = t.enter('Ana'), b = t.enter('Bo'), c = t.enter('Cy');
  a.say({ t: 'phone', do: 'call', to: b.id });
  expect(a.phone()).toMatchObject({ is: 'calling', id: b.id, name: 'Bo' }); expect(b.phone()).toMatchObject({ is: 'ringing', id: a.id, name: 'Ana' }); expect(a.me().call).toBeUndefined();
  a.say({ t: 'phone', do: 'answer' }); expect(a.phone()).toMatchObject({ is: 'calling' }); // only the one who is called can answer
  b.say({ t: 'phone', do: 'answer' }); expect(a.phone()).toMatchObject({ is: 'on', id: b.id }); expect(a.me().call).toBe(b.id); expect(b.me().call).toBe(a.id);
  c.say({ t: 'phone', do: 'call', to: a.id }); expect(c.phone()).toMatchObject({ is: 'over', why: 'busy', name: 'Ana' });
  a.say({ t: 'phone', do: 'end' }); expect(b.phone()).toMatchObject({ is: 'over', why: 'ended' }); expect(a.me().call).toBeUndefined(); expect(b.me().call).toBeUndefined();
});

test('declined, given up, nobody picks up, gone from town, and a short break of the line', () => {
  const t = town(), a = t.enter('Ana'), b = t.enter('Bo'), ring = () => a.say({ t: 'phone', do: 'call', to: b.id });
  ring(); b.say({ t: 'phone', do: 'end' }); expect(a.phone()).toMatchObject({ why: 'declined' }); expect(b.phone()).toMatchObject({ why: 'ended' });
  ring(); a.say({ t: 'phone', do: 'end' }); expect(b.phone()).toMatchObject({ why: 'missed' });
  ring(); clock += RINGS; t.room.tick(); expect(a.phone()).toMatchObject({ why: 'missed' }); expect(b.phone()).toMatchObject({ why: 'missed' });
  a.say({ t: 'phone', do: 'call', to: 'nobody' }); expect(a.phone()).toMatchObject({ why: 'gone' }); a.say({ t: 'phone', do: 'call', to: a.id }); expect(a.phone()).toMatchObject({ id: 'nobody' });
  ring(); b.say({ t: 'phone', do: 'answer' }); const again = t.enter('Bo'); expect(again.id).toBe(b.id); expect(again.me().call).toBe(a.id); expect(again.phone()).toMatchObject({ is: 'on', id: a.id });
  t.room.closed(again.c); clock += 10_000; t.room.tick(); expect(a.phone()).toMatchObject({ is: 'over', why: 'gone' }); expect(a.me().call).toBeUndefined();
});

test('on the phone one hears the other clearly; besides them only people close by', () => {
  const at = (id: string, x: number, call?: string) => ({ id, x: SPAWN.x + x, y: SPAWN.y + 20, table: null, call }), a = at('a', 0, 'b'), b = at('b', 150, 'a'), by = at('c', 3), far = at('d', 40);
  expect(loudness(a, b)).toBe(1); expect(loudness(b, a)).toBe(1); expect(mayLink({ ...a, whisper: true }, b)).toBe(true);
  expect(loudness(by, a)).toBeGreaterThan(0.2); expect(loudness(far, a)).toBe(0); expect(townwide(far, a)).toBe(false); expect(townwide(far, by)).toBe(true);
});
