import { expect, test } from 'vitest';
import { Room } from '../server/room.js';
import type { CarStep } from '../shared/cars.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { packSteps, readSteps, STEPS, type NumStep } from '../shared/wire.js';
import { H, SPAWN, W } from '../shared/world.js';

test('steps come out as they went in, to the last corner of the map', () => {
  const people: NumStep[] = [[0, 0, 0, 0, 0], [65535, W, H, 3, 1], [7, 1310.73, 655.36, 2, 0], [300, 262.15, 893.99, 1, 1]], cars: CarStep[] = [[194, 299.6, 228.62, 5.809, 10.59, 1798651458076], [3, W, 655.35, 0, -4.2, 1798651458000]];
  const b = packSteps(people, cars), r = readSteps(b); expect(b[0]).toBe(STEPS); expect(r.people).toEqual(people); expect(r.cars.map((c) => c.slice(0, 5))).toEqual(cars.map((c) => c.slice(0, 5))); expect(r.cars[0][5]).toBe(1798651458076);
  expect(b.length).toBe(3 + 4 * 8 + 8 + 2 * 12); expect(readSteps(packSteps([], []))).toEqual({ people: [], cars: [] });
  expect(readSteps(new Uint8Array(Buffer.concat([Buffer.from([9]), b]).subarray(1)))).toEqual(r); // anywhere in a bigger piece of memory
});

class Fake {
  got: ServerMsg[] = []; names = new Map<number, string>(); heard = new Map<string, number[][]>(); size = 0;
  send(t: string) { const m = JSON.parse(t) as ServerMsg; this.got.push(m); if (m.t === 'who') for (const [n, id] of m.n) this.names.set(n, id); }
  bytes(b: Uint8Array) { this.size += b.length; for (const [n, ...s] of readSteps(b).people) { const id = this.names.get(n)!; expect(id).toBeTruthy(); (this.heard.get(id) ?? this.heard.set(id, []).get(id)!).push(s); } }
  sound() {} close() {}
}
test('who is near hears every step, who is far one a second, and the last one always', () => {
  let clock = 5_000_000; const later: (() => void)[] = [], room = new Room('a', () => {}, () => [], () => clock, () => 0.5, (fn) => { later.push(fn); });
  const enter = (name: string, x: number, v = 8) => { const c = new Fake(); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v, key: name.padEnd(20, 'x'), name, look: [] })); const go = (to: number) => room.message(c, JSON.stringify({ t: 'move', x: SPAWN.x + to, y: SPAWN.y, d: 1, m: true })); go(x); return { c, go, id: (c.got.find((m) => m.t === 'welcome') as Extract<ServerMsg, { t: 'welcome' }>).id }; };
  const pass = (ms: number) => { clock += ms; for (const f of later.splice(0)) f(); };
  const a = enter('Ana', 0), b = enter('Bo', 5), far = enter('Cveta', -150), old = enter('Dule', 3, 7); pass(100); room.tick(); clock += 1100;
  for (const q of [a, b, far, old]) q.c.heard.clear(); old.c.got.length = 0;
  for (let i = 1; i <= 40; i++) { a.go(i / 100); pass(100); if (i % 10 === 0) room.tick(); }
  expect(b.c.heard.get(a.id)!.length).toBeGreaterThanOrEqual(39); expect(b.c.heard.get(a.id)!.at(-1)![0]).toBeCloseTo(SPAWN.x + 0.4, 1);
  const few = far.c.heard.get(a.id)!; expect(few.length).toBeGreaterThan(2); expect(few.length).toBeLessThan(8);
  clock += 1100; room.tick(); expect(far.c.heard.get(a.id)!.at(-1)![0]).toBeCloseTo(SPAWN.x + 0.4, 1);
  expect(a.c.heard.get(a.id)).toBeUndefined(); // nobody hears of themselves
  expect(old.c.got.filter((m) => m.t === 'moves').length).toBeGreaterThan(30); expect(old.c.size).toBe(0); // pages from before the update
});
