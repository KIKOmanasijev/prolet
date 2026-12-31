import { expect, test } from 'vitest';
import { rise } from '../shared/heights.js';
import { heightAt } from '../shared/heights.js';
import { STALLS } from '../shared/bag.js';
import { BASE, DEEP, FRONT, HIGH, inGym, inKitchen, into, LOW, machineAt, MACHINES, out, SIZE, spotOf } from '../shared/gym.js';
import { Room } from '../server/room.js';
import { stuck } from '../shared/solid.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { blocked, buildWorld, OX, OY, stallAt } from '../shared/world.js';

const world = buildWorld(), at = (u: number, v: number): [number, number] => { const [x, y] = out(u, v); return [x + OX, y + OY]; };
/** Everywhere one can walk to from the pavement in front of the gate, in steps of a quarter of a metre. */
const walked = (() => {
  const [x0, y0] = at(20.5, -2.5), seen = new Map<string, [number, number]>(), list: [number, number][] = [[0, 0]]; seen.set('0,0', [x0, y0]);
  while (list.length) { const [i, j] = list.pop()!; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${i + a},${j + b}`, x = x0 + (i + a) / 4, y = y0 + (j + b) / 4, [u, v] = into(x - OX, y - OY); if (seen.has(k) || u < -4 || u > FRONT + 3 || v < -4 || v > DEEP + 2 || stuck(world, x, y)) continue; seen.set(k, [x, y]); list.push([i + a, j + b]); } }
  return [...seen.values()];
})();
test('one can walk from the street up the stairs to every machine', () => {
  expect(blocked(world, ...at(20.5, -2.5))).toBe(false);
  for (let n = 0; n < MACHINES.length; n++) expect(walked.some(([x, y]) => machineAt(x, y) === n), `${n} ${MACHINES[n].k}`).toBe(true);
});
test('the only way in is the door: no step higher than a stair, no way through a wall', () => {
  const near = new Map(walked.map(([x, y]) => [`${Math.round(x * 4)},${Math.round(y * 4)}`, [x, y]]));
  for (const [x, y] of walked) for (const [a, b] of [[0.25, 0], [0, 0.25]]) { const q = near.get(`${Math.round((x + a) * 4)},${Math.round((y + b) * 4)}`); if (!q || (!inGym(x, y) && !inGym(q[0], q[1]))) continue; const f = (p: number[]) => heightAt(p[0], p[1]) + rise(p[0], p[1]); expect(Math.abs(f([x, y]) - f(q)), into(x - OX, y - OY).join()).toBeLessThan(0.4); }
  expect(heightAt(...at(5, 5)) + rise(...at(5, 5))).toBeCloseTo(BASE + HIGH); expect(heightAt(...at(4, 20)) + rise(...at(4, 20))).toBeCloseTo(BASE + LOW); expect(rise(...at(5, -3))).toBe(0);
  const shut = walked.filter(([x, y]) => { const [u, v] = into(x - OX, y - OY); return u < 13 && v < 3 && v > 0.1 && heightAt(x, y) + rise(x, y) < BASE + 1; }); expect(shut).toEqual([]); // no door in the front but the one of the kitchen
});
test('one can walk into the kitchen and is at its counter there, and nowhere upstairs', () => {
  const there = walked.filter(([x, y]) => stallAt(x, y)?.v === 4); expect(there.length).toBeGreaterThan(20);
  for (const [x, y] of there) { expect(inKitchen(x, y)).toBe(true); expect(heightAt(x, y) + rise(x, y)).toBeCloseTo(BASE, 0); expect(machineAt(x, y)).toBe(-1); }
});
test('no machine stands in another one or in a wall', () => {
  const box = (n: number) => { const { k, u, v, a } = MACHINES[n], [w, z0, z1] = SIZE[k], q = (a * Math.PI) / 180, s = Math.sin(q), c = Math.cos(q), xs = [-w, w].flatMap((x) => [z0, z1].map((z) => [u + c * x + s * z, v - s * x + c * z])); return [Math.min(...xs.map((p) => p[0])), Math.min(...xs.map((p) => p[1])), Math.max(...xs.map((p) => p[0])), Math.max(...xs.map((p) => p[1]))]; };
  for (let i = 0; i < MACHINES.length; i++) { const [a, b, c, d] = box(i); expect(a > 0.3 && b > 0.3 && c < FRONT - 0.29 && d < DEEP - 0.29, `${i} ${MACHINES[i].k} ${box(i)}`).toBe(true); const q = spotOf(i); expect(inGym(q.x, q.y)).toBe(true); for (let j = 0; j < i; j++) { const [e, f, g, h] = box(j); expect(a < g && e < c && b < h && f < d, `${i} ${MACHINES[i].k} in ${j} ${MACHINES[j].k}`).toBe(false); } }
});

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
test('one on every machine, whoever came first; walking off or leaving town frees it', () => {
  let clock = 9_000_000; const room = new Room('a', () => {}, () => [], () => clock, () => 0.5), n = 0, q = spotOf(n);
  const enter = (name: string) => {
    const c = new Fake(); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: `purse-${name}`.padEnd(24, 'x'), name, look: [] }));
    const id = (c.got.find((m) => m.t === 'welcome') as Extract<ServerMsg, { t: 'welcome' }>).id, say = (m: object) => { clock += 300; room.message(c, JSON.stringify(m)); };
    return { c, say, id, me: () => c.got.flatMap((m) => (m.t === 'player' && m.p.id === id ? [m.p] : [])).at(-1), go: () => { for (const d of [0.9, 1.1, 1.3]) { const x = q.x - Math.sin(q.angle) * d, y = q.y - Math.cos(q.angle) * d; if (!blocked(world, x, y) && machineAt(x, y, (i) => i === n) === n) return say({ t: 'move', x, y, d: 0, m: false }); } throw new Error('no room behind the machine'); } };
  };
  const a = enter('Ana'), b = enter('Bojan'); clock += 20_000;
  a.say({ t: 'train', n }); expect(a.me()?.train).toBeUndefined(); // not from far away
  a.go(); b.go(); for (const bad of [99, 0.5, 'x', null]) a.say({ t: 'train', n: bad }); expect(a.me()?.train).toBeUndefined();
  a.say({ t: 'train', n }); expect(a.me()!.train![0]).toBe(n);
  b.say({ t: 'train', n }); expect(b.me()?.train).toBeUndefined(); expect(b.c.got.some((m) => m.t === 'note' && m.text.includes('зафатена'))).toBe(true);
  a.say({ t: 'train', n: -1 }); expect(a.me()!.train).toBeUndefined();
  b.say({ t: 'train', n }); expect(b.me()!.train![0]).toBe(n); b.say({ t: 'move', x: OX, y: OY, d: 0, m: false }); room.drive(); expect(b.me()!.train).toBeUndefined();
  a.say({ t: 'train', n }); expect(a.me()!.train![0]).toBe(n); room.closed(a.c); b.go(); b.say({ t: 'train', n }); expect(b.me()!.train![0]).toBe(n);
});
test('lunch to go: bought at the counter of the kitchen only', () => {
  let clock = 9_000_000; const room = new Room('a', () => {}, () => [], () => clock, () => 0.5), c = new Fake(), say = (m: object) => { clock += 6000; room.message(c, JSON.stringify(m)); };
  say({ t: 'hello', map: MAP, v: 7, key: 'Ana'.padEnd(20, 'x'), purse: 'purse-Ana'.padEnd(24, 'x'), name: 'Ana', look: [] });
  const bought = () => c.got.flatMap((m) => (m.t === 'bought' ? [m.id] : [])), [x, y] = at(15.5, 2), [up, vp] = at(15.5, 5); clock += 60_000;
  for (const [a, b] of [at(20.5, -2.5), [up, vp]]) { say({ t: 'move', x: a, y: b, d: 0, m: false }); say({ t: 'buy', id: 'rice' }); expect(bought()).toEqual([]); }
  say({ t: 'move', x, y, d: 0, m: false }); for (const [id] of STALLS[4].sells.slice(0, 1)) say({ t: 'buy', id }); expect(bought()).toEqual(['stew']);
});
