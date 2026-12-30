import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { Purses } from '../server/purse.js';
import { Room } from '../server/room.js';
import { ROD } from '../shared/bag.js';
import { engineOf, parkedCars, SHOWN } from '../shared/cars.js';
import { BITES_AFTER, caught, FISH, FISHING, PULL } from '../shared/fish.js';
import { costOf, forSaleAt, tradeIn } from '../shared/garage.js';
import { type Job } from '../shared/jobs.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { clockOf, medalOf, RACES } from '../shared/race.js';
import { ALL, dayOf, TASKS, todays } from '../shared/tasks.js';
import { atBar, blocked, buildWorld, idx, OX, OY, T } from '../shared/world.js';

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
const world = buildWorld(), secret = (n: string) => `purse-${n}`.padEnd(24, 'x');
let clock = 9_000_000;
function town(dice: () => number = () => 0.5) {
  const room = new Room('a', () => {}, () => [], () => clock, dice);
  const enter = (name: string, extra = {}, coins?: number) => {
    const c = new Fake(); if (coins !== undefined) room.purses.open(secret(name)).coins = coins;
    room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [], ...extra }));
    const say = (m: object, ms = 500) => { clock += ms; room.message(c, JSON.stringify(m)); };
    return { c, id: c.last('welcome')!.id, say, go: (x: number, y: number) => say({ t: 'move', x, y, d: 0, m: false }), job: () => c.last('job')?.job as Job | null, coins: () => c.last('purse')!.coins, me: () => c.got.flatMap((m) => (m.t === 'player' && m.p.name === name ? [m.p] : [])).at(-1)!, notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])) };
  };
  return { room, enter };
}
const bar = (() => { for (let y = OY - 4; y < OY + 14; y++) for (let x = OX - 4; x < OX + 23; x++) if (atBar(x + 0.5, y + 0.5) && !blocked(world, x + 0.5, y + 0.5)) return { x: x + 0.5, y: y + 0.5 }; throw new Error('no bar'); })();

test('food goes from the bar to somebody in town, warm pays more than cold, and then the next one waits', () => {
  const { room, enter } = town(), a = enter('Ana'); a.say({ t: 'work', k: 'deliver' }); expect(a.job()).toBeFalsy();
  a.go(bar.x, bar.y); a.say({ t: 'work', k: 'deliver' }); const j = a.job()!; expect(j).toMatchObject({ k: 'deliver', act: 'Предај ја храната' }); expect(blocked(world, j.x, j.y)).toBe(false);
  const had = a.coins(); a.say({ t: 'work' }); expect(a.coins()).toBe(had); a.go(j.x, j.y); a.say({ t: 'work' }); expect(a.coins()).toBe(had); // nobody is that fast
  a.say({ t: 'work' }, 15_000); const warm = a.coins() - had; expect(warm).toBeGreaterThan(40); expect(a.c.last('graded')!.g).toBe(0); expect(a.job()!.act).toMatch(/следната/); a.say({ t: 'work' }); expect(a.job()!.act).toMatch(/следната/);
  a.go(bar.x, bar.y); a.say({ t: 'work' }); expect(a.job()!.wait).toBe(true); for (let i = 0; i < 16; i++) { clock += 1000; room.tick(); } const k = a.job()!; expect(k.act).toBe('Предај ја храната'); a.go(k.x, k.y); a.say({ t: 'work' }, 400_000); expect(a.coins() - had - warm).toBeLessThan(warm); a.say({ t: 'quit' }); expect(a.job()).toBeNull();
});

test('one can stand at every fishing spot, with the river in front', () => {
  for (const { at: [x, y], dir } of FISHING) {
    expect(blocked(world, x + OX, y + OY), `${x},${y}`).toBe(false);
    const s = dir === 1 ? -1 : 1; expect(Array.from({ length: 12 }, (_, i) => world.tiles[idx(Math.floor(x + OX + s * i), Math.floor(y + OY))]).includes(T.Water), `${x},${y}`).toBe(true);
  }
});
test('a fish is caught by pulling in time, not before and not after, and by standing still', () => {
  const { room, enter } = town(), a = enter('Bo'), [x, y] = FISHING[0].at, wait = (ms: number) => { for (let i = 0; i < ms / 125; i++) { clock += 125; room.drive(); } }, bites = (BITES_AFTER[0] + BITES_AFTER[1]) / 2;
  a.say({ t: 'fish', do: 'cast' }); expect(a.c.last('fish')).toBeUndefined(); a.go(x + OX, y + OY); const had = a.coins();
  a.say({ t: 'fish', do: 'cast' }); expect(a.me().hand).toBe(ROD); a.say({ t: 'fish', do: 'pull' }); expect(a.c.last('fish')!.is).toBe('early'); expect(a.me().hand).toBe(0);
  a.say({ t: 'fish', do: 'cast' }); wait(bites + PULL + 1000); expect(a.c.last('fish')!.is).toBe('late');
  a.say({ t: 'fish', do: 'cast' }); a.go(x + OX + 1, y + OY); wait(250); expect(a.c.last('fish')!.is).toBe('off'); a.go(x + OX, y + OY); expect(a.coins()).toBe(had);
  a.say({ t: 'fish', do: 'cast' }); wait(bites + 200); expect(a.c.last('fish')!.is).toBe('bite'); a.say({ t: 'fish', do: 'pull' }); const f = a.c.last('fish') as Extract<ServerMsg, { is: 'got' }>; expect(f).toMatchObject({ is: 'got', best: true }); expect(a.coins()).toBe(had + f.den); expect(a.c.last('purse')!.fish).toBe(f.kg);
});
test('fishing pays, but not better than work', () => {
  let sum = 0; const n = 200; for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const f = caught((i + 0.5) / n, (k + 0.5) / n); sum += f.den; expect(FISH[f.what]).toBeDefined(); expect(f.den).toBeLessThanOrEqual(270); }
  expect(sum / n / n).toBeGreaterThan(8); expect(sum / n / n).toBeLessThan(30);
});

test('every day has three things to do, others than the day before, and they count', () => {
  for (let d = 20_000; d < 20_100; d++) { const l = [...todays(d)], before = [...todays(d - 1)]; expect(new Set(l.map((k) => k.id)).size).toBe(3); expect(l.some((k) => before.includes(k))).toBe(false); }
  // A day with the bar in it
  let day = dayOf(clock); while (!todays(day).some((k) => k.id === 'drink')) day++; clock = day * 86_400_000 + 1000;
  const { room, enter } = town(), a = enter('Cy'), i = todays(day).findIndex((k) => k.id === 'drink'), k = TASKS.find((q) => q.id === 'drink')!; expect(a.c.last('tasks')).toEqual({ t: 'tasks', d: day, n: [0, 0, 0] });
  const t = world.tables.findIndex((q) => !q.cafe && !q.tall && q.seats.length > 2); a.say({ t: 'sit', table: t, mic: false }); a.say({ t: 'order', drink: 1 }); expect(a.c.last('tasks')!.n[i]).toBe(1); a.say({ t: 'order', drink: 1 }, 25_000); expect(a.c.last('tasks')!.n[i]).toBe(2);
  const gains = () => a.c.got.flatMap((m) => (m.t === 'purse' && m.got ? [m.got] : [])); expect(gains().some((g) => g.den === k.den && /Задача/.test(g.what))).toBe(true); expect(gains().some((g) => g.den === ALL.den)).toBe(false);
  const u = room.purses.open(secret('Cy')); u.day!.n = todays(day).map((q) => q.n); u.day!.n[i] = 1; a.say({ t: 'order', drink: 1 }, 25_000); expect(gains().some((g) => g.den === ALL.den)).toBe(true);
  clock += 86_400_000; expect(enter('Cy').c.last('tasks')).toMatchObject({ d: day + 1, n: [0, 0, 0] });
});

test('the gates of every race stand on the street, not too far apart', () => {
  for (const r of RACES) {
    expect(r.gates.length).toBeGreaterThan(6); expect(r.limits[0]).toBeLessThan(r.limits[2]);
    r.gates.forEach(([x, y], i) => { let near = 9; for (let j = -8; j <= 8; j++) for (let k = -8; k <= 8; k++) if (world.tiles[idx(Math.floor(x) + k, Math.floor(y) + j)] === T.Road) near = Math.min(near, Math.hypot(k, j)); expect(near, `${r.name} ${i}: ${x - OX},${y - OY}`).toBeLessThan(5); if (i) expect(Math.hypot(x - r.gates[i - 1][0], y - r.gates[i - 1][1])).toBeLessThan(95); });
  }
  expect(clockOf(61_250)).toBe('1:01.3');
});
test('a race runs from the start through every gate, pays by the clock and keeps the best time', () => {
  const { room, enter } = town(), a = enter('Di'), r = RACES[1], car = parkedCars()[13]; a.say({ t: 'race', n: 1 }); expect(a.job()).toBeFalsy(); expect(a.notes().at(-1)).toMatch(/волан/);
  a.go(car.x - 1.8, car.y); a.say({ t: 'board', c: car.id }); a.say({ t: 'race', n: 1 }); expect(a.job()).toMatchObject({ k: 'race', x: r.gates[0][0] });
  // Drives in steps of less than ten metres, as the server wants it
  let at: [number, number] = [car.x, car.y]; const to = (g: [number, number], ms: number) => { for (let n = Math.ceil(Math.hypot(g[0] - at[0], g[1] - at[1]) / 8), i = 1, [x, y] = at; i <= n; i++) a.say({ t: 'drive', c: car.id, x: x + ((g[0] - x) * i) / n, y: y + ((g[1] - y) * i) / n, a: 0, v: 13 }, ms); at = g; };
  to(r.gates[0], 500); expect(a.job()!.n).toEqual([0, r.gates.length - 1]); const had = a.coins(); for (const g of r.gates.slice(1)) to(g, 500);
  expect(a.job()).toBeNull(); expect(a.coins()).toBeGreaterThan(had); const mine = a.c.last('purse')!.laps![1]; expect(mine).toBeGreaterThan(10_000); expect(medalOf(r, mine)).toBeLessThan(3); expect(a.c.last('town')!.town.laps![1]).toEqual({ ms: mine, name: 'Di' }); expect(room.purses.open(secret('Di')).laps![1]).toBe(mine);
});

const golf = SHOWN.find((c) => costOf(c.color) === 1600)!, fast = SHOWN.find((c) => engineOf(c.color).class === 'fast')!, onLot = (c: { x: number; y: number }) => { for (let r = 1.2; r < 3; r += 0.2) for (let k = 0; k < 24; k++) { const x = c.x + Math.cos((k * Math.PI) / 12) * r, y = c.y + Math.sin((k * Math.PI) / 12) * r; if (!blocked(world, x, y) && forSaleAt(x, y) === SHOWN.indexOf(c as never)) return { x, y }; } return null; };
test('one can walk up to nearly every car that is for sale', () => { expect(SHOWN.filter((c) => !onLot(c)).length).toBeLessThan(SHOWN.length * 0.15); });
test('a car of my own costs money, comes when called, is mine alone, and goes home with me', () => {
  const { room, enter } = town(), a = enter('Ed', {}, 6000), b = enter('Flo', {}, 100); const lot = onLot(golf)!, n = SHOWN.indexOf(golf);
  a.say({ t: 'car', do: 'buy', n }); expect(a.coins()).toBe(6000); b.go(lot.x, lot.y); b.say({ t: 'car', do: 'buy', n }); expect(b.notes().at(-1)).toMatch(/Ти требаат 1600/);
  a.go(lot.x, lot.y); a.say({ t: 'car', do: 'buy', n }); expect(a.coins()).toBe(4400); expect(a.c.last('purse')!.car).toBe(golf.color);
  a.go(OX - 4.5, OY + 1); a.say({ t: 'car', do: 'call' }, 20_000); const [id, color, who] = b.c.last('paint')!.c[0]; expect([color, who]).toEqual([golf.color, a.id]);
  const cars = (room as unknown as { cars: { x: number; y: number; color: number }[] }).cars, c = cars[id]; expect(Math.hypot(c.x - OX + 4.5, c.y - OY - 1)).toBeLessThan(33); expect(world.tiles[idx(Math.floor(c.x), Math.floor(c.y))]).toBe(T.Road);
  b.go(c.x - 1.6, c.y); b.say({ t: 'board', c: id }); expect(b.me().car ?? null).toBeNull(); expect(b.notes().at(-1)).toMatch(/на Ed/);
  a.go(c.x - 1.6, c.y); a.say({ t: 'board', c: id }); expect(a.me()).toMatchObject({ car: id, carSeat: 0 }); b.say({ t: 'board', c: id }); expect(b.me()).toMatchObject({ car: id }); expect(b.me().carSeat).toBeGreaterThan(0);
  b.say({ t: 'alight' }); a.say({ t: 'alight' }); const better = onLot(fast)!; a.go(better.x, better.y); a.say({ t: 'car', do: 'buy', n: SHOWN.indexOf(fast) }); expect(a.coins()).toBe(4400 - costOf(fast.color) + tradeIn(golf.color));
  room.closed(a.c); for (let i = 0; i < 400; i++) { clock += 1000; room.tick(); } expect(b.c.last('paint')!.c[0][2]).toBeNull(); const home = parkedCars(); expect(cars.slice(0, home.length).every((q, i) => q.color === home[i].color)).toBe(true);
});
test('after a restart of the town the car I drive is still mine', () => {
  const { room, enter } = town(), car = parkedCars()[20]; room.purses.open(secret('Gi')).car = fast.color;
  const a = enter('Gi', { x: car.x, y: car.y, car: car.id, carSeat: 0, own: true }); expect(a.c.last('paint')!.c).toEqual([[car.id, fast.color, a.id]]);
});
test('a purse remembers the car, the times, the fish and the day', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'todo-')), 'purses.json'), p = new Purses(file, () => clock); Object.assign(p.open(secret('Hu')), { car: golf.color, laps: [0, 61_000, 0], fish: 4.2, day: { d: 7, n: [1, 0, 2] } }); p.touch(); p.save();
  expect(new Purses(file, () => clock).open(secret('Hu'))).toMatchObject({ car: golf.color, laps: [0, 61_000, 0], fish: 4.2, day: { d: 7, n: [1, 0, 2] } });
});
