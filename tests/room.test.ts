import { PRESS_LOOK } from '../shared/look.js';
import { SHOT } from '../shared/photo.js';
import { expect, test } from 'vitest';
import { joiner, split } from '../server/bus.js';
import { Room, type BusMsg } from '../server/room.js';
import { decode, encode, FRAME, pack } from '../shared/audio.js';
import { parkedCars } from '../shared/cars.js';
import { atBar, buildWorld, OX, OY, STATION, W } from '../shared/world.js';
import { MAP, REPLACED, type ServerMsg } from '../shared/protocol.js';

class Fake {
  got: ServerMsg[] = []; code = 0;
  send(t: string) { this.got.push(JSON.parse(t)); }
  heard: Uint8Array[] = [];
  sound(d: Uint8Array) { this.heard.push(d); }
  close(c: number) { this.code = c; }
  last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; }
}
let clock = 1_000_000;
function town(n = 1) {
  const rooms: Room[] = [];
  for (let i = 0; i < n; i++) rooms.push(new Room(`i${i}`, (m: BusMsg) => { for (const r of rooms) r.onBus(JSON.parse(JSON.stringify(m))); }, () => [], () => clock));
  for (const r of rooms) r.announce();
  return rooms;
}
const key = (n: string) => n.padEnd(20, 'x');
function enter(room: Room, name: string, extra = {}) {
  const c = new Fake();
  room.message(c, JSON.stringify({ t: 'hello', map: MAP, key: key(name), name, look: [], ...extra }));
  return { c, id: c.last('welcome')!.id, say: (m: object) => room.message(c, JSON.stringify(m)) };
}

test('Martin Dimitrov is a pig, whatever look is sent', () => {
  const [r] = town(), a = enter(r, 'Ana');
  for (const look of [[], [1, 1, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 1, 0, 0], [0, 0, 0, 0, 0, 0, 0, 3]]) { enter(r, 'Martin Dimitrov', { look, key: key('Martin') }); expect(a.c.last('player')!.p.look[7]).toBe(4); }
  enter(r, 'Kiko', { look: [0, 0, 0, 0, 0, 0, 0, 4] }); expect(a.c.last('player')!.p.look[7]).toBe(0); // nobody else, even when asked for
  enter(r, 'Emil', { look: [0, 0, 0, 0, 0, 1, 0, 0] }); expect(a.c.last('player')!.p.look).toEqual([0, 0, 0, 0, 0, 1, 0, 0]);
});

for (const n of [1, 2]) {
  test(`${n} instance(s): people see each other, sit together and talk privately`, () => {
    const rooms = town(n), a = enter(rooms[0], 'Ana'), b = enter(rooms[n - 1], 'Bojan'), out = enter(rooms[0], 'Ivan', { near: true });
    expect(a.c.last('player')!.p.name).toBe('Ivan');
    a.say({ t: 'move', x: 60, y: 70, d: 2, m: true });
    expect(b.c.last('move')).toMatchObject({ id: a.id, x: 60, y: 70 });

    a.say({ t: 'sit', table: 0, mic: true });
    b.say({ t: 'sit', table: 0, mic: false });
    const pa = b.c.got.filter((m) => m.t === 'player' && m.p.id === a.id).at(-1) as any;
    const pb = a.c.got.filter((m) => m.t === 'player' && m.p.id === b.id).at(-1) as any;
    expect([pa.p.table, pb.p.table, pa.p.mic, pb.p.mic]).toEqual([0, 0, true, false]);
    expect(pa.p.seat).not.toBe(pb.p.seat);

    a.say({ t: 'chat', scope: 'table', text: 'тајна' });
    expect(b.c.last('chat')).toMatchObject({ text: 'тајна', scope: 'table' });
    expect(out.c.last('chat')).toBeUndefined();
    b.say({ t: 'chat', scope: 'all', text: 'здраво' });
    expect(out.c.last('chat')).toMatchObject({ text: 'здраво', scope: 'all' });

    a.say({ t: 'sig', to: b.id, data: { k: 'retry' } });
    expect(b.c.last('sig')).toMatchObject({ from: a.id });
    out.say({ t: 'move', x: 20, y: 20, d: 0, m: false }); // out of earshot
    out.say({ t: 'sig', to: b.id, data: { k: 'offer', s: 'x', sdp: 'evil' } });
    expect(b.c.got.filter((m) => m.t === 'sig')).toHaveLength(1);
  });
}

test('a short disconnect is invisible, a long one removes the player', () => {
  const [r] = town(), a = enter(r, 'Ana'), b = enter(r, 'Bojan');
  b.say({ t: 'sit', table: 2, mic: true });
  const seat = (a.c.last('player') as any).p.seat;
  r.closed(b.c); clock += 3000; r.tick();
  expect(a.c.last('left')).toBeUndefined();
  const b2 = enter(r, 'Bojan', { table: 2, seat, mic: true });
  expect(b2.id).toBe(b.id);
  expect((a.c.last('player') as any).p).toMatchObject({ table: 2, seat, mic: true });
  r.closed(b2.c); clock += 7000; r.tick();
  expect(a.c.last('left')).toMatchObject({ id: b.id });
});

test('moving to another instance keeps the seat and closes the old socket', () => {
  const [r0, r1] = town(2), a = enter(r0, 'Ana'), b = enter(r0, 'Bojan');
  b.say({ t: 'sit', table: 1, mic: true });
  const seat = (a.c.last('player') as any).p.seat;
  clock += 1000;
  enter(r1, 'Bojan', { table: 1, seat, mic: true });
  expect(b.c.code).toBe(REPLACED);
  r0.closed(b.c); clock += 10_000; r0.tick(); r1.tick();
  expect(a.c.last('left')).toBeUndefined();
  for (const r of [r0, r1]) expect(r.players().filter((p) => p.id === b.id)).toMatchObject([{ table: 1, seat, mic: true }]);
});

test('people on an instance that died disappear', () => {
  const [r0, r1] = town(2), a = enter(r0, 'Ana'); enter(r1, 'Bojan');
  expect(r0.players()).toHaveLength(2);
  clock += 60_000; r0.tick();
  expect(r0.players()).toHaveLength(1);
  expect(a.c.last('left')).toBeDefined();
});

test('two instances giving away one chair end up agreeing', () => {
  const queue: BusMsg[] = [], rooms: Room[] = [];
  for (const i of [0, 1]) rooms.push(new Room(`i${i}`, (m) => queue.push(structuredClone(m)), () => [], () => clock));
  const flush = () => { while (queue.length) { const m = queue.shift()!; for (const r of rooms) r.onBus(structuredClone(m)); } };
  rooms.forEach((r) => r.announce()); flush();
  const a = enter(rooms[0], 'Ana'), b = enter(rooms[1], 'Bojan'); flush();
  a.say({ t: 'sit', table: 3, mic: false }); b.say({ t: 'sit', table: 3, mic: false }); flush();
  const view = rooms.map((r) => Object.fromEntries(r.players().map((p) => [p.id, p.seat])));
  expect(view[0]).toEqual(view[1]);
  expect(new Set(Object.values(view[0])).size).toBe(2);
});

test('a full table says so, and bad input is ignored', () => {
  const [r] = town(), people = Array.from({ length: buildWorld().tables[4].seats.length + 1 }, (_, i) => enter(r, `p${i}`));
  for (const p of people) p.say({ t: 'sit', table: 4, mic: false });
  expect(people.filter((p) => p.c.last('full'))).toHaveLength(1);
  const x = people[0];
  for (const bad of ['nope', '[]', 'null', '{"t":"sit","table":99}', '{"t":"move","x":"a","y":null}', '{"t":"sig","to":{},"data":null}', '{"t":"chat","scope":"all","text":{}}']) r.message(x.c, bad);
  const y = enter(r, 'mover'); y.say({ t: 'move', x: W + 300, y: -5, d: 9, m: 1 }); y.say({ t: 'move', x: 1e9, y: 5, d: 9, m: 1 }); // nobody walks up the mountain
  expect(r.players().find((p) => p.id === y.id)).toMatchObject({ x: W, y: 0, dir: 0, moving: false });
  for (let i = 0; i < 30; i++) y.say({ t: 'chat', scope: 'all', text: `${i}` });
  expect(x.c.got.filter((m) => m.t === 'chat').length).toBeLessThanOrEqual(5);
  expect(JSON.stringify(x.c.got)).not.toContain(key('mover'));
});

test('long messages with Cyrillic and emoji survive the Postgres size limit', () => {
  const m: BusMsg = { from: 'a', k: 'chat', id: 'x', name: 'Ѓорѓи', table: null, text: 'Ќе одиме на кафе ☕🎉'.repeat(400) };
  const parts = split(m, 'a-1'), join = joiner();
  expect(parts.length).toBeGreaterThan(1);
  for (const p of parts) expect(Buffer.byteLength(p)).toBeLessThan(8000);
  expect(parts.map(join).filter(Boolean)).toEqual([m]);
});

test('a drink order reaches everyone, survives a reconnect and is cleared on leaving', () => {
  const [r0, r1] = town(2), a = enter(r0, 'Ana'), b = enter(r1, 'Bojan');
  const seen = () => (b.c.last('player') as any).p;
  a.say({ t: 'order', drink: 2 });
  expect(seen().drink).toBeNull(); // not at a table
  a.say({ t: 'sit', table: 0, mic: false });
  a.say({ t: 'order', drink: 2 });
  expect(seen()).toMatchObject({ id: a.id, drink: 2 });
  a.say({ t: 'order', drink: 99 }); a.say({ t: 'order', drink: 'beer' });
  expect(seen().drink).toBe(2);
  clock += 1000;
  const again = enter(r1, 'Ana', { table: 0, seat: seen().seat, drink: 2 });
  expect(seen().drink).toBe(2);
  again.say({ t: 'stand' });
  expect(seen().drink).toBeNull();
});

test('mu-law keeps speech recognisable, from whisper to shout', () => {
  for (const amp of [0.01, 0.1, 1]) {
    const x = Float32Array.from({ length: FRAME }, (_, i) => Math.sin(i / 7) * amp), y = decode(encode(x));
    const err = Math.sqrt(x.reduce((s, v, i) => s + (v - y[i]) ** 2, 0) / x.reduce((s, v) => s + v * v, 0));
    expect(err).toBeLessThan(0.05);
  }
  expect(decode(encode(new Float32Array(4)))).toEqual(new Float32Array(4));
});

for (const n of [1, 2]) {
  test(`${n} instance(s): relayed voice reaches only the table, only with the mic on`, () => {
    const rooms = town(n), a = enter(rooms[0], 'Ana'), b = enter(rooms[n - 1], 'Bojan'), out = enter(rooms[n - 1], 'Ivan', { x: 20, y: 20, near: true });
    const bytes = encode(Float32Array.from({ length: FRAME }, (_, i) => Math.sin(i / 9) / 2)), talk = (to: string[]) => rooms[0].sound(a.c, pack(to, bytes));
    talk([b.id]);
    a.say({ t: 'sit', table: 0, mic: false }); b.say({ t: 'sit', table: 0, mic: false });
    talk([b.id]);
    expect(b.c.heard).toHaveLength(0);
    a.say({ t: 'mic', on: true });
    talk([b.id, b.id, out.id, a.id]);
    expect([a, b, out].map((p) => p.c.heard.length)).toEqual([0, 1, 0]);
    expect(Buffer.from(b.c.heard[0].subarray(0, 12)).toString()).toBe(a.id);
    expect(new Uint8Array(b.c.heard[0].subarray(12))).toEqual(bytes);
    for (const bad of [new Uint8Array(0), new Uint8Array([9]), new Uint8Array(5000).fill(1), new Uint8Array([1, 2, 3])]) rooms[0].sound(a.c, bad);
    for (let i = 0; i < 200; i++) talk([b.id]);
    expect(b.c.heard.length).toBeLessThanOrEqual(40);
  });
}

for (const n of [1, 2]) test(`${n} instance(s): laptops, yelling at the dog and the microphone after getting up`, () => {
  const rooms = town(n), a = enter(rooms[0], 'Ana', { v: 3 }), b = enter(rooms[n - 1], 'Bojan', { v: 3 }), old = enter(rooms[0], 'Stara');
  const seen = (id: string) => b.c.got.filter((m) => m.t === 'player' && m.p.id === id).at(-1) as any;
  a.say({ t: 'laptop', on: true });
  expect(seen(a.id)?.p.laptop).toBeFalsy(); // only at a table
  a.say({ t: 'sit', table: 0, mic: true }); a.say({ t: 'laptop', on: true });
  expect(seen(a.id).p.laptop).toBe(true);
  expect(enter(rooms[n - 1], 'Ivan').c.last('welcome')!.players.find((p) => p.id === a.id)!.laptop).toBe(true);
  a.say({ t: 'stand' });
  expect(seen(a.id).p).toMatchObject({ laptop: false, table: null, mic: true });
  old.say({ t: 'sit', table: 1, mic: true }); old.say({ t: 'stand' });
  expect(seen(old.id).p.mic).toBe(false);

  const yells = () => b.c.got.filter((m) => m.t === 'yell');
  a.say({ t: 'yell' }); b.say({ t: 'yell' });
  expect(yells()).toHaveLength(1); expect(yells()[0]).toMatchObject({ id: a.id });
  clock += 7000; b.say({ t: 'yell' });
  expect(yells()).toHaveLength(2); expect(a.c.last('yell')).toMatchObject({ id: b.id });
});

for (const n of [1, 2]) test(`${n} instance(s): everyone can borrow the power bank from Emil, one at a time, and he can charge his laptop`, () => {
  const rooms = town(n), far = { x: 20, y: 20 }, near = { x: 60, y: 70 };
  const emil = enter(rooms[0], 'Emil', near), ana = enter(rooms[n - 1], 'Ana', far), ivan = enter(rooms[0], 'Ivan', near);
  const holders = () => { const all = rooms.map((r) => r.players().filter((p) => p.bank).map((p) => p.name)); for (const h of all) expect(h).toEqual(all[0]); return all[0]; };
  ana.say({ t: 'bank', on: true }); expect(holders()).toEqual([]); // too far from him
  ana.say({ t: 'move', ...near, d: 0, m: false }); clock += 100;
  ana.say({ t: 'bank', on: true }); expect(holders()).toEqual(['Ana']);
  ivan.say({ t: 'bank', on: true }); expect(holders()).toEqual(['Ana']);
  ana.say({ t: 'move', ...far, d: 0, m: false }); clock += 100;
  ana.say({ t: 'sit', table: 1, mic: false }); ana.say({ t: 'stand' }); expect(holders()).toEqual(['Ana']); // she may walk off with it
  clock += 1000; const again = enter(rooms[0], 'Ana', { ...far, bank: true }); expect(holders()).toEqual(['Ana']); // reconnected
  again.say({ t: 'bank', on: false }); expect(holders()).toEqual([]);
  ivan.say({ t: 'bank', on: true }); expect(holders()).toEqual(['Ivan']);

  emil.say({ t: 'bank', on: true }); expect(holders()).toEqual(['Ivan']); // no laptop open
  emil.say({ t: 'sit', table: 0, mic: false }); emil.say({ t: 'laptop', on: true });
  emil.say({ t: 'bank', on: true }); expect(holders()).toEqual(['Emil']);
  ivan.say({ t: 'sit', table: 0, mic: false }); ivan.say({ t: 'bank', on: true }); expect(holders()).toEqual(['Emil']);
  emil.say({ t: 'laptop', on: false }); expect(holders()).toEqual([]);
  clock += 5000; ivan.say({ t: 'bank', on: true }); expect(holders()).toEqual(['Ivan']); // at his table
  emil.say({ t: 'bye' }); expect(holders()).toEqual([]); // it goes home with him
  ivan.say({ t: 'bank', on: true }); expect(holders()).toEqual([]);
});

test('two instances lending the power bank at once end up agreeing, and Emil can take it from another instance', () => {
  const queue: BusMsg[] = [], rooms: Room[] = [];
  for (const i of [0, 1]) rooms.push(new Room(`i${i}`, (m) => queue.push(structuredClone(m)), () => [], () => clock));
  const flush = () => { while (queue.length) { const m = queue.shift()!; for (const r of rooms) r.onBus(structuredClone(m)); } };
  const holders = () => rooms.map((r) => r.players().filter((p) => p.bank).map((p) => p.name));
  rooms.forEach((r) => r.announce()); flush();
  const emil = enter(rooms[0], 'emil'), a = enter(rooms[0], 'Ana'), b = enter(rooms[1], 'Bojan'); flush();
  a.say({ t: 'bank', on: true }); b.say({ t: 'bank', on: true }); flush();
  const winner = a.id < b.id ? 'Ana' : 'Bojan';
  expect(holders()).toEqual([[winner], [winner]]);
  (winner === 'Ana' ? a : b).say({ t: 'bank', on: false }); flush(); b.say({ t: 'bank', on: true }); flush();
  emil.say({ t: 'sit', table: 0, mic: false }); emil.say({ t: 'laptop', on: true }); emil.say({ t: 'bank', on: true }); flush();
  expect(holders()).toEqual([['emil'], ['emil']]);
  expect((b.c.got.filter((m) => m.t === 'player' && m.p.id === b.id).at(-1) as any).p.bank).toBe(false);
});

test('pages with the old map are sent away, each in words they know', () => {
  const [r] = town(1);
  for (const [v, want] of [[3, ['chat', 'full']], [4, ['reload']]] as const) {
    const c = new Fake(); r.message(c, JSON.stringify({ t: 'hello', v, map: v === 4 ? MAP - 1 : undefined, key: key('Old'), name: 'Old', look: [] }));
    expect(c.got.map((m: ServerMsg) => m.t)).toEqual(want);
    expect(c.code).toBe(1008);
  }
  expect(r.players()).toHaveLength(0);
});

for (const n of [1, 2]) {
  test(`${n} instance(s): five people fit in a car, one drives, and the rest come along`, () => {
    const rooms = town(n), c0 = parkedCars()[0], beside = { x: c0.x + 1.6, y: c0.y };
    const p = ['Ana', 'Bojan', 'Vesna', 'Goran', 'Dana', 'Elena'].map((name, i) => enter(rooms[i % n], name, beside));
    for (const q of p) q.say({ t: 'board', c: 0 });
    const seats = () => rooms.map((r) => p.map((q) => r.players().find((x) => x.id === q.id)!.carSeat ?? null));
    for (const s of seats()) expect(s).toEqual([0, 1, 2, 3, 4, null]);
    expect(p[5].c.last('full')).toMatchObject({ what: 'car' });

    p[1].say({ t: 'drive', c: 0, x: c0.x, y: c0.y - 5, a: 0, v: 3 }); // a passenger has no wheel
    clock += 1000; p[0].say({ t: 'drive', c: 0, x: c0.x, y: c0.y + 4, a: Math.PI, v: 5 });
    for (const r of rooms) expect(r.players().find((x) => x.id === p[1].id)!.y).toBeCloseTo(c0.y + 4, 1);
    clock += 1000; p[0].say({ t: 'drive', c: 0, x: c0.x + 90, y: c0.y, a: 0, v: 5 }); // no jumping across town
    for (const r of rooms) expect(r.players().find((x) => x.id === p[0].id)!.x).toBeCloseTo(c0.x, 1);

    p[0].say({ t: 'alight' });
    for (const s of seats()) expect(s[0]).toBeNull();
    p[0].say({ t: 'drive', c: 0, x: c0.x, y: c0.y, a: 0, v: 5 });
    for (const r of rooms) expect(r.players().find((x) => x.id === p[1].id)!.y).toBeCloseTo(c0.y + 4, 1);
  });

  test(`${n} instance(s): Serdzho has one leash, and coffee to go only comes from the station`, () => {
    const rooms = town(n), a = enter(rooms[0], 'Ana'), b = enter(rooms[n - 1], 'Bojan', { x: STATION.x, y: STATION.y + 1 });
    const get = (id: string) => rooms.map((r) => r.players().find((x) => x.id === id)!);
    a.say({ t: 'leash', on: true }); b.say({ t: 'leash', on: true });
    for (const x of get(a.id)) expect(!!x.leash).toBe(true);
    for (const x of get(b.id)) expect(!!x.leash).toBe(false);
    a.say({ t: 'sit', table: 0, mic: false });
    for (const x of get(a.id)) expect(!!x.leash).toBe(false);
    b.say({ t: 'leash', on: true });
    for (const x of get(b.id)) expect(!!x.leash).toBe(true);

    a.say({ t: 'stand' }); a.say({ t: 'takeaway', drink: 0 });
    for (const x of get(a.id)) expect(x.drink).toBeNull();
    b.say({ t: 'takeaway', drink: 0 });
    for (const x of get(b.id)) expect(x.drink).toBe(0);
  });
}

for (const n of [1, 2]) {
  test(`${n} instance(s): clothes, things in the hand and what people do with them reach everybody`, () => {
    clock += 60_000;
    const rooms = town(n), a = enter(rooms[0], 'Ana', { x: OX + 12, y: OY - 6, wear: 1, hand: 2 }), b = enter(rooms[n - 1], 'Bojan'), seen = () => b.c.got.filter((m) => m.t === 'player' && m.p.id === a.id).at(-1) as any, wait = () => { clock += 6000; };
    a.say({ t: 'wear', wear: 3 }); expect(seen().p).toMatchObject({ wear: 3, hand: 2 });
    wait(); a.say({ t: 'wear', wear: 'x' }); expect(seen().p.wear).toBe(0);
    a.say({ t: 'hand', hand: 77 }); expect(seen().p.hand).toBe(0);
    wait(); a.say({ t: 'deed', what: 'eat' }); expect(b.c.last('deed')).toBeUndefined(); // nothing to eat
    a.say({ t: 'hand', hand: 5 }); a.say({ t: 'deed', what: 'eat' });
    expect(b.c.last('deed')).toMatchObject({ id: a.id, what: 'eat' }); expect(seen().p.hand).toBe(0);
    wait(); a.say({ t: 'deed', what: 'firework', dx: 9999, dy: 0 });
    const f = b.c.last('deed')!; expect(f.what).toBe('firework'); expect(Math.hypot(f.tx - f.x, f.ty - f.y)).toBeLessThan(28.1);
    const count = b.c.got.length; a.say({ t: 'deed', what: 'firework' }); a.say({ t: 'deed', what: 'bomb' }); a.say({ t: 'deed' }); expect(b.c.got.length).toBe(count);
    wait(); a.say({ t: 'hand', hand: 1 }); a.say({ t: 'sit', table: 0, mic: false }); expect(seen().p.hand).toBe(0); // no umbrella at the table
  });
  test(`${n} instance(s): a high five takes two, close together and in time`, () => {
    clock += 60_000;
    const rooms = town(n), at = { x: OX + 12, y: OY - 6 }, a = enter(rooms[0], 'Ana', at), b = enter(rooms[n - 1], 'Bojan', { x: at.x + 1.5, y: at.y }), out = enter(rooms[0], 'Ivan', { x: at.x + 20, y: at.y });
    a.say({ t: 'five', to: b.id });
    for (const q of [a, b, out]) expect(q.c.last('five')).toEqual({ t: 'five', from: a.id, to: b.id, hit: false });
    b.say({ t: 'five', to: a.id });
    for (const q of [a, b, out]) expect(q.c.last('five')).toEqual({ t: 'five', from: b.id, to: a.id, hit: true });
    clock += 5000; a.say({ t: 'five', to: b.id }); clock += 9000; b.say({ t: 'five', to: a.id });
    expect(a.c.last('five')!.hit).toBe(false); // too late, so this is a new one
    const before = a.c.got.length; out.say({ t: 'five', to: a.id }); a.say({ t: 'five', to: a.id }); a.say({ t: 'five', to: {} }); expect(a.c.got.length).toBe(before);
  });
  test(`${n} instance(s): The bartender hears only who stands at the bar, and makes coffee to go`, () => {
    clock += 60_000;
    const rooms = town(n), spot = (() => { for (let y = OY; y < OY + 12; y += 0.5) for (let x = OX + 4; x < OX + 12; x += 0.5) if (atBar(x, y)) return { x, y }; throw new Error('no bar'); })(), a = enter(rooms[0], 'Ana', spot), b = enter(rooms[n - 1], 'Bojan', { x: OX + 12, y: OY - 6 });
    a.say({ t: 'say', what: 'table' }); expect(b.c.last('say')).toMatchObject({ id: a.id, what: 'table' });
    a.say({ t: 'takeaway', drink: 1 }); expect((b.c.last('player') as any).p).toMatchObject({ id: a.id, drink: 1 });
    b.say({ t: 'say', what: 'hi' }); a.say({ t: 'say', what: 'evil' }); expect(b.c.got.filter((m) => m.t === 'say')).toHaveLength(1);
  });
}

test('whispering: only the own table hears and reads it, everybody else is still heard, and it ends with getting up', () => {
  const [r] = town(), a = enter(r, 'Ana'), b = enter(r, 'Bojan'), out = enter(r, 'Ivan'), sound = pack([b.id, out.id], encode(new Float32Array(FRAME).fill(0.3)));
  const me = () => out.c.got.filter((m) => m.t === 'player' && m.p.id === a.id).at(-1) as any;
  a.say({ t: 'whisper', on: true }); expect(me()).toBeUndefined(); // not on the street
  a.say({ t: 'sit', table: 0, mic: true }); b.say({ t: 'sit', table: 0, mic: true }); out.say({ t: 'mic', on: true });
  r.sound(a.c, sound); expect([b.c.heard.length, out.c.heard.length]).toEqual([1, 1]);
  a.say({ t: 'whisper', on: true }); expect(me().p.whisper).toBe(true);
  r.sound(a.c, sound); expect([b.c.heard.length, out.c.heard.length]).toEqual([2, 1]);
  r.sound(out.c, pack([a.id], encode(new Float32Array(FRAME).fill(0.3)))); expect(a.c.heard.length).toBe(1);
  // No direct line to anybody outside, in either direction
  out.say({ t: 'sig', to: a.id, data: { k: 'retry' } }); a.say({ t: 'sig', to: out.id, data: { k: 'retry' } }); expect([a.c.last('sig'), out.c.last('sig')]).toEqual([undefined, undefined]);
  b.say({ t: 'sig', to: a.id, data: { k: 'retry' } }); expect(a.c.last('sig')).toMatchObject({ from: b.id });
  a.say({ t: 'chat', scope: 'table', text: 'тивко' }); expect(b.c.last('chat')?.text).toBe('тивко'); expect(out.c.last('chat')).toBeUndefined();
  clock += 5000; a.say({ t: 'stand' }); expect(me().p.whisper).toBe(false); a.say({ t: 'mic', on: true });
  r.sound(a.c, sound); expect(out.c.heard.length).toBe(2);
});
test('whispering works in a car and comes back after a lost connection', () => {
  const [r] = town(), car = parkedCars()[0], a = enter(r, 'Ana', { x: car.x + 1.6, y: car.y }), b = enter(r, 'Bojan', { x: car.x + 1.6, y: car.y }), out = enter(r, 'Ivan');
  a.say({ t: 'board', c: car.id }); b.say({ t: 'board', c: car.id }); a.say({ t: 'whisper', on: true }); a.say({ t: 'chat', scope: 'table', text: 'psst' });
  expect(b.c.last('chat')?.text).toBe('psst'); expect(out.c.last('chat')).toBeUndefined();
  a.say({ t: 'alight' }); expect((b.c.last('player') as any).p.whisper).toBe(false);
  expect((enter(r, 'Emil', { table: 1, seat: 0, whisper: true }).c.last('welcome') as any).players.find((p: any) => p.name === 'Emil').whisper).toBe(true);
  expect((enter(r, 'Goran', { whisper: true }).c.last('welcome') as any).players.find((p: any) => p.name === 'Goran').whisper).toBe(false);
});
test('visits, ways and drinks are counted once', () => {
  const [r] = town(), n: Record<string, number> = {}, drinks: number[] = []; r.counted = (k, v) => { n[k] = (n[k] ?? 0) + v; }; r.drank = (i) => drinks.push(i);
  const a = enter(r, 'Ana', { x: 60, y: 70 }); enter(r, 'Ana', { x: 60, y: 70 }); enter(r, 'Bojan', { again: true }); expect(n.visits).toBe(1); // a new connection, or a new version, is no new visit
  const c = enter(r, 'Ivan', { x: 60, y: 70 }); c.say({ t: 'move', x: 61, y: 70, d: 2, m: true }); c.say({ t: 'move', x: 160, y: 70, d: 2, m: true }); expect(n.walked).toBeCloseTo(1);
  c.say({ t: 'sit', table: 0, mic: false }); c.say({ t: 'order', drink: 1 }); c.say({ t: 'order', drink: 2 }); c.say({ t: 'order', drink: -1 }); expect(drinks).toEqual([1]);
  clock += 30_000; c.say({ t: 'order', drink: 2 }); expect(drinks).toEqual([1, 2]); void a;
});

test('after a restart the driver brings the car back to where it was', () => {
  const [r] = town(), c = parkedCars()[3], x = Math.round(c.x) + 40, a = enter(r, "Ana", { x, y: c.y, car: 3, carSeat: 0, carAt: [x, c.y, 1] });
  expect(a.c.last('welcome')!.cars![3].slice(1, 4)).toEqual([x, c.y, 1]);
  expect(a.c.last('player')!.p).toMatchObject({ car: 3, carSeat: 0, x });
  const b = enter(r, 'Bojan', { car: 3, carSeat: 1, carAt: [5, 5, 0] }); expect(b.c.last('welcome')!.cars![3][1]).toBe(x); // only the driver, and only once
});
for (const n of [1, 2]) test(`${n} instance(s): people close by see a jump, not twice at once, and not from a chair`, () => {
  const rooms = town(n), a = enter(rooms[0], 'Ana', { x: 60, y: 70 }), b = enter(rooms[n - 1], 'Bojan', { x: 62, y: 70 }), far = enter(rooms[0], 'Ivan', { x: 200, y: 250 });
  const jumps = (c: Fake) => c.got.filter((m) => m.t === 'jump').length;
  a.say({ t: 'jump' }); a.say({ t: 'jump' });
  expect([jumps(b.c), jumps(far.c), jumps(a.c)]).toEqual([1, 0, 0]); expect(b.c.last('jump')!.id).toBe(a.id);
  clock += 900; a.say({ t: 'jump' }); expect(jumps(b.c)).toBe(2);
  clock += 900; a.say({ t: 'sit', table: 0, mic: false }); a.say({ t: 'jump' }); expect(jumps(b.c)).toBe(2);
});

test('the photographer: one look, their shirt always seen, and paid once for everybody in front of the camera', () => {
  clock += 60_000; const [r] = town(), at = (y: number) => ({ x: OX + 12, y: OY - 6 + y }), purse = (n: string) => `purse-${n}`.padEnd(24, 'z');
  const a = enter(r, 'vkr', { ...at(0), wear: 5, look: [3, 1, 2, 3, 4, 0, 1, 2], purse: purse('v') }), b = enter(r, 'Bojan', { ...at(-3), purse: purse('b') }), c = enter(r, 'Ceca', { ...at(3), purse: purse('c') });
  const me = b.c.last('player') && r.players().find((p) => p.id === a.id)!; expect(me).toMatchObject({ look: PRESS_LOOK, wear: 4 });
  const coins = () => a.c.last('purse')!.coins, had = coins();
  a.say({ t: 'deed', what: 'timer', dx: 0, dy: -1 }); expect(b.c.last('deed')).toMatchObject({ what: 'timer', who: [b.id] }); expect(coins()).toBe(had);
  a.say({ t: 'deed', what: 'photo', dx: 0, dy: -1 }); expect(b.c.last('deed')).toMatchObject({ what: 'photo', who: [b.id] }); expect(coins()).toBe(had + SHOT.den);
  clock += 6000; a.say({ t: 'deed', what: 'photo', dx: 0, dy: -1 }); expect(coins()).toBe(had + SHOT.den); // the same person again
  clock += 6000; a.say({ t: 'deed', what: 'photo', dx: 0, dy: 1 }); expect(c.c.last('deed')!.who).toEqual([c.id]); expect(coins()).toBe(had + 2 * SHOT.den);
  clock += 6000; a.say({ t: 'deed', what: 'photo' }); expect(b.c.last('deed')!.who).toBeUndefined();
  const n = a.c.got.length; b.say({ t: 'deed', what: 'timer', dx: 0, dy: 1 }); expect(a.c.got.length).toBe(n); // nobody else
  clock += 6000; b.say({ t: 'deed', what: 'photo', dx: 0, dy: 1 }); expect(a.c.last('deed')!.who).toBeUndefined();
});

test('running into somebody pushes them, but only from close by and not all the time', () => {
  const [r] = town(), a = enter(r, 'Ana'), b = enter(r, 'Bojan');
  a.say({ t: 'move', x: 60, y: 70, d: 2, m: true }); b.say({ t: 'move', x: 60.5, y: 70, d: 2, m: false });
  a.say({ t: 'bump', to: b.id, v: 6 }); expect(b.c.last('bump')).toMatchObject({ id: a.id, to: b.id, vx: 6, vy: 0 });
  const n = b.c.got.filter((m) => m.t === 'bump').length; a.say({ t: 'bump', to: b.id, v: 1 }); a.say({ t: 'bump', to: 'nobody', v: 6 }); expect(b.c.got.filter((m) => m.t === 'bump').length).toBe(n);
  b.say({ t: 'move', x: 66, y: 70, d: 2, m: false }); a.say({ t: 'bump', to: b.id, v: 900 }); expect(b.c.got.filter((m) => m.t === 'bump').length).toBe(n);
});
