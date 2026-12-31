import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { BufferGeometry } from 'three';
import { expect, test } from 'vitest';
import { Purses } from '../server/purse.js';
import { Room } from '../server/room.js';
import { depth, halfOf } from '../shared/bulk.js';
import { CAREERS, delivered } from '../shared/careers.js';
import { assist, colorOf, crashes, drive, engineOf, inCar, lookOf, nameOf, outline, parkedCars, roll, seatsOf, SHOWN, sizeOf, type Car } from '../shared/cars.js';
import { costOf, forSaleAt, isCarColor, tradeIn } from '../shared/garage.js';
import { LAW, STOPS, warmFor } from '../shared/jobs.js';
import { wayTo } from '../server/ways.js';
import { GO, RUN } from '../src/motion.js';
import { xpFor } from '../shared/levels.js';
import { COURIER, FALL, isMoped, isOwnMoped, MOPED, MOPED_LEVEL, MOPED_PAINTS, MOPED_PRICE, mopedColor, STANDS, WORK_MOPED } from '../shared/moped.js';
import { MAP } from '../shared/protocol.js';
import { stationAt } from '../shared/wreck.js';
import { steerOn, still } from '../shared/slide.js';
import { CHASER, inTheWay, isTraffic, townCars } from '../shared/traffic.js';
import { stuck } from '../shared/solid.js';
import { blocked, buildWorld, COUNTER, H, idx, OX, OY, T, W, type World } from '../shared/world.js';
import { Mopeds } from '../src/moped.js';
import { shapes } from '../src/three/moped.js';

const RED = mopedColor(0), world = buildWorld(), field = (): World => ({ ...world, solid: new Uint8Array(W * H), walking: new Uint8Array(W * H), tiles: new Uint8Array(W * H) as World['tiles'], props: [], footprints: { contact: () => undefined } as never });
const one = (color = RED, v = 0): Car => ({ id: 0, x: 300, y: 200, a: 0, v, at: 0, color });

test('a moped is its own kind: a colour that no car has, and none of the old numbers changed', () => {
  for (const c of [WORK_MOPED, ...MOPED_PAINTS.map((_, i) => mopedColor(i))]) { expect(isMoped(c)).toBe(true); expect(lookOf(c)).toBeNull(); expect(isCarColor(c)).toBe(false); expect(engineOf(c).top).toBeLessThan(LAW.limit); expect(nameOf(c)).toMatch(/мопед/); }
  for (const c of [...parkedCars(), ...SHOWN.slice(0, 85)]) expect(isMoped(c.color)).toBe(false); expect(isOwnMoped(WORK_MOPED)).toBe(false); for (const v of [undefined, null, 1.5, '1001', 1007, 999, NaN]) expect(isOwnMoped(v)).toBe(false);
  const all = townCars(); all.forEach((c, i) => expect(c.id).toBe(i)); expect(all.slice(CHASER + 1).map((c) => c.color)).toEqual(STANDS.map(() => WORK_MOPED)); expect(isTraffic(CHASER)).toBe(true); expect(isTraffic(CHASER + 1)).toBe(false);
  expect([seatsOf(RED), seatsOf(WORK_MOPED), seatsOf(colorOf('golf', 0))]).toEqual([2, 1, 5]);
});

test('it pulls away like the fast ones, is much slower at the top, and never too fast for the police', () => {
  const until = (color: number, v: number) => { const c = one(color); let t = 0; while (c.v < v && t < 60) { drive(c, 1 / 60, 1, 0, false); t += 1 / 60; } return t; };
  expect(until(RED, 6)).toBeLessThan(until(colorOf('golf', 0), 6)); const c = one(); for (let i = 0; i < 1200; i++) drive(c, 1 / 60, 1, 0, false, -0.2); expect(c.v * 3.6).toBeGreaterThan(45); expect(c.v * 3.6).toBeLessThan(50); expect(c.v).toBeLessThan(engineOf(colorOf('yugo', 0)).top * 0.8);
  for (let i = 0; i < 600; i++) drive(c, 1 / 60, -1, 0, false); expect(c.v).toBeGreaterThan(-1.5); const up = one(); for (let i = 0; i < 360; i++) drive(up, 1 / 60, 1, 0, false, 0.27); expect(up.v).toBeGreaterThan(4); // the steepest street
});

test('it turns in less room than a car, and does not slide away with the brake pulled', () => {
  const wide = (color: number) => { const c = one(color, 4); let x0 = 1e9, x1 = -1e9; for (let i = 0; i < 600; i++) { c.v = 4; drive(c, 1 / 60, 0.3, 1, false); c.x += Math.sin(c.a) * (c.v / 60); c.y -= Math.cos(c.a) * (c.v / 60); x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); } return x1 - x0; };
  expect(wide(RED)).toBeLessThan(wide(colorOf('golf', 0)) * 0.65); const c = one(RED, 12), s = still(); for (let i = 0; i < 120; i++) steerOn(c, s, 1 / 60, 0, 1, true, 0, false, undefined); expect(Math.abs(s.side)).toBeLessThan(0.5); expect(c.v).toBe(0);
});

test('it goes through a gap that is too narrow for a car, and never where nobody could stand', () => {
  const w = field(); for (let x = 290; x < 310; x++) if (x !== 300) w.solid[idx(x, 180)] = w.walking[idx(x, 180)] = 1;
  const through = (color: number) => { const c = { ...one(color, 6), x: 300.5 }; for (let i = 0; i < 400 && c.y > 170; i++) { const a = c.a; drive(c, 1 / 60, 0.6, assist(w, [], c, 1 / 60, 0, false), false); roll(w, [], c, 1 / 60, a); } return c.y < 175; };
  expect(through(RED)).toBe(true); expect(through(colorOf('golf', 0))).toBe(false);
  for (let y = OY - 9; y < OY + 14; y += 0.5) for (let x = OX - 12; x < OX + 26; x += 0.5) if (!crashes(world, [], -1, x, y, 0, RED)) { expect(blocked(world, x, y)).toBe(false); expect(world.tiles[idx(Math.floor(x), Math.floor(y))]).not.toBe(T.Floor); } // not into Prolet
});

test('its size counts for cars, people and other mopeds', () => {
  const m = one(), car = { ...one(colorOf('golf', 0)), id: 1, x: 301.5 }; expect(crashes(field(), [m, car], 0, m.x, m.y, 0)).toBe(false); expect(crashes(field(), [m, { ...car, x: 301.1 }], 0, m.x, m.y, 0)).toBe(true); expect(crashes(field(), [{ ...m, color: colorOf('golf', 0) }, car], 0, m.x, m.y, 0)).toBe(true);
  expect(crashes(field(), [m, { ...m, id: 2, x: 300.8 }], 0, m.x, m.y, 0)).toBe(false); expect(inCar(m, 300.6, 200)).toBe(false); expect(outline(0, 0, 0, 0, sizeOf(RED)).every(([x, y]) => Math.abs(x) <= 0.36 && Math.abs(y) <= 0.91)).toBe(true); expect(halfOf(RED)).toEqual([0.9, 0.35]);
  const there = { ...m, x: OX - 12, y: OY + 30 }; expect(stuck(world, there.x + 0.8, there.y)).toBe(false); expect(stuck(world, there.x + 0.5, there.y, [there])).toBe(true); expect(stuck(world, there.x + 0.8, there.y, [there])).toBe(false);
});

test('the mopeds of Prolet stand free, beside each other and not in the lane', () => {
  const all = townCars(); STANDS.forEach((s, i) => { expect(crashes(world, all, CHASER + 1 + i, s.x, s.y, s.a), `${i}`).toBe(false); expect(inTheWay(s.x, s.y)).toBe(false); expect(blocked(world, s.x, s.y + 1.5), `${i} from behind`).toBe(false); });
});

test('those for sale can be reached, stand in no car and are cheaper than any of them', () => {
  const l = SHOWN.filter((c) => isMoped(c.color)); expect(l).toHaveLength(MOPED_PAINTS.length); expect(MOPED_PRICE).toBeLessThan(Math.min(...SHOWN.filter((c) => !isMoped(c.color)).map((c) => costOf(c.color)))); expect(costOf(l[0].color)).toBe(MOPED_PRICE); expect(tradeIn(l[0].color)).toBe(MOPED_PRICE / 2);
  for (const c of l) { let found = false; for (let r = 1; r < 3 && !found; r += 0.2) for (let k = 0; k < 24; k++) { const x = c.x + Math.cos((k * Math.PI) / 12) * r, y = c.y + Math.sin((k * Math.PI) / 12) * r; if (!blocked(world, x, y) && forSaleAt(x, y) === SHOWN.indexOf(c)) found = true; } expect(found).toBe(true); for (const o of SHOWN) if (o !== c && Math.hypot(o.x - c.x, o.y - c.y) < 5) expect(depth(c, halfOf(c.color), o, halfOf(o.color))).toBeLessThan(0); expect(stuck(world, c.x, c.y)).toBe(true); }
});

test('every address can be reached in time on foot, along the real way; running and riding are great', () => {
  const bar = { x: COUNTER.x0 - 1, y: OY + 5 }; for (const [name, [x, y]] of STOPS) {
    const way = wayTo(world, bar, { x: x + OX, y: y + OY }), used = (v: number, more: number, stop = 0) => ((way * more) / v + stop) / (warmFor(way) / 1000); expect(way, name).toBeGreaterThanOrEqual(Math.hypot(x + OX - bar.x, y + OY - bar.y) - 1); expect(way, name).toBeLessThan(400);
    expect(delivered(used(GO, 1.35), 100), `${name}, a walk with wrong turns`).toBeLessThan(2); expect(delivered(used(RUN, 1.2), 100), `${name}, running`).toBe(0); expect(delivered(used(11, 1.3, 8), 100), `${name}, moped`).toBe(0);
  }
  const way = (n: string) => { const [, [x, y]] = STOPS.find((q) => q[0] === n)!; return wayTo(world, bar, { x: x + OX, y: y + OY }) / Math.hypot(x + OX - bar.x, y + OY - bar.y); }; expect(way('Пошта')).toBeGreaterThan(1.5); // over the bridge
});

/* ---------- the town ---------- */
const secret = (n: string) => n.padEnd(24, 'x');
function town(file?: string) {
  let t = 1_790_000_000_000; const room = new Room('a', () => {}, () => [], () => t, () => 0.5, () => {}); if (file) room.purses = new Purses(file, () => t); const inner = room as any;
  const enter = (name: string, level = 5, rank = 1, coins = 5000, extra = {}) => {
    const got: any[] = [], c = { send: (s: string) => { got.push(JSON.parse(s)); }, sound() {}, close() {} }, u = room.purses.open(secret(name)); if (!file) Object.assign(u, { coins, xp: xpFor(level) }), (inner.careers.begun(u).r[CAREERS.indexOf('courier')] = rank);
    const say = (m: object, ms = 300) => { t += ms; room.message(c, JSON.stringify(m)); }; say({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'k'), purse: secret(name), name, look: [], x: OX + 7, y: OY + 4, ...extra }); const id = got.find((m) => m.t === 'welcome').id, p = () => inner.locals.get(id).p;
    return { c, u, id, got, say, p, notes: () => got.filter((m) => m.t === 'note').map((m) => m.text), go: (x: number, y: number) => { Object.assign(p(), { x, y }); say({ t: 'move', x, y, d: 0, m: false }); } };
  };
  const pass = (ms: number) => { for (let i = 0; i < ms; i += 1000) { t += 1000; room.tick(); } };
  return { room: inner, enter, pass };
}
const FIRST = CHASER + 1, deliver = (w: ReturnType<typeof town>, a: { id: string; p: () => any }) => { w.room.jobs.set(a.id, { ...w.room.jobs.toBack() }); };

test('work mopeds: only couriers of the second rank, only while they deliver, and back by themselves', () => {
  const w = town(), a = w.enter('Ana', 5, 1), b = w.enter('Boro', 5, 2), at = (p: typeof a) => p.go(STANDS[0].x, STANDS[0].y + 1.6);
  at(a); deliver(w, a); a.say({ t: 'board', c: FIRST }); expect(a.p().car ?? null).toBeNull(); expect(a.notes().at(-1)).toMatch(/2\. звање/);
  at(b); b.say({ t: 'board', c: FIRST }); expect(b.p().car ?? null).toBeNull(); expect(b.notes().at(-1)).toMatch(/достава/);
  deliver(w, b); b.say({ t: 'board', c: FIRST }); expect(b.p()).toMatchObject({ car: FIRST, carSeat: 0 }); a.say({ t: 'board', c: FIRST }); expect(a.p().car ?? null).toBeNull(); expect(a.notes().at(-1)).toMatch(/кутијата/);
  const c = w.room.cars[FIRST], to = (x: number, y: number) => { for (let i = 0; i < 40 && Math.hypot(c.x - x, c.y - y) > 0.1; i++) { const d = Math.hypot(x - c.x, y - c.y), k = Math.min(1, 6 / d); b.say({ t: 'drive', c: FIRST, x: c.x + (x - c.x) * k, y: c.y + (y - c.y) * k, a: 3, v: d > 6 ? 9 : 0 }, 700); } };
  to(OX - 7, OY + 30); w.pass(20_000); expect(b.p().car).toBe(FIRST); expect(b.u.bills).toBeUndefined();
  // Left at a door while the work goes on: it waits, but not for ever
  b.say({ t: 'alight' }); w.pass(COURIER.left - 20_000); expect(Math.hypot(c.x - OX + 7, c.y - OY - 30)).toBeLessThan(1); w.pass(30_000); expect([c.x, c.y]).toEqual([STANDS[0].x, STANDS[0].y]); expect(b.u.bills).toBeUndefined();
  // The work is over: told once, and off as soon as it stands
  at(b); b.say({ t: 'board', c: FIRST }); to(OX - 7, OY + 30); w.room.jobs.stop(b.id); w.pass(8000); expect(b.notes().filter((n: string) => /Доставата заврши/.test(n))).toHaveLength(1); expect(b.p().car).toBeNull(); w.pass(3000); expect(c.x).toBe(STANDS[0].x);
});

test('a hard crash throws the rider off and hurts a little; a bump never knocks anybody out', () => {
  const w = town(), a = w.enter('Ana', 5, 2); deliver(w, a); a.go(STANDS[1].x, STANDS[1].y + 1.6); a.say({ t: 'board', c: FIRST + 1 }); expect(a.p().car).toBe(FIRST + 1); const full = w.room.full(w.room.locals.get(a.id));
  a.u.hp = 1; a.say({ t: 'crash', v: FALL.from - 0.5 }); expect(a.p().car).toBe(FIRST + 1); expect(a.u.hp).toBe(1); expect(a.got.some((m) => m.t === 'faint')).toBe(false);
  delete a.u.hp; a.say({ t: 'crash', v: 13 }, 2000); expect(a.p().car).toBeNull(); expect(a.u.hp).toBeLessThan(full); expect(a.u.hp).toBeGreaterThan(full - 30); expect(a.got.at(-1) && a.got.some((m) => m.t === 'fell' && m.id === a.id && m.c === FIRST + 1)).toBe(true); expect(blocked(world, a.p().x, a.p().y)).toBe(false);
  a.say({ t: 'board', c: FIRST + 1 }, 200); expect(a.p().car).toBeNull(); a.say({ t: 'board', c: FIRST + 1 }, FALL.down); expect(a.p().car).toBe(FIRST + 1);
});

test('one buys a moped beside the car: nobody loses anything, it comes when called, and it is mine', () => {
  const w = town(), a = w.enter('Ana', 1), n = SHOWN.findIndex((c) => c.color === mopedColor(2)), s = SHOWN[n]; a.u.car = colorOf('golf', 0); const lot = () => a.go(s.x, s.y + 1.5);
  lot(); a.say({ t: 'car', do: 'buy', n }); expect(a.u.moped).toBeUndefined(); expect(a.notes().at(-1)).toMatch(new RegExp(`ниво ${MOPED_LEVEL}`)); a.u.xp = xpFor(MOPED_LEVEL);
  a.say({ t: 'car', do: 'buy', n }, 2000); expect(a.u).toMatchObject({ moped: mopedColor(2), car: colorOf('golf', 0), coins: 5000 - MOPED_PRICE }); expect(a.got.filter((m) => m.t === 'purse').at(-1).moped).toBe(mopedColor(2));
  a.go(OX - 4.5, OY + 1); a.say({ t: 'car', do: 'call', moped: true }, 20_000); const m = w.room.carOf(a.id, true); expect(m).toBeDefined(); a.go(OX - 40, OY - 10); a.say({ t: 'car', do: 'call' }, 20_000); const g = w.room.carOf(a.id); expect(g, a.notes().at(-1)).toBeDefined(); expect(g).toBeDefined(); expect(m).not.toBe(g); expect([w.room.cars[m].color, w.room.cars[g].color]).toEqual([mopedColor(2), colorOf('golf', 0)]);
  const b = w.enter('Boro'), c = w.room.cars[m]; b.go(c.x + 1, c.y); b.say({ t: 'board', c: m }); expect(b.p().car ?? null).toBeNull(); expect(b.notes().at(-1)).toMatch(/Овој мопед е на Ana/);
  a.go(c.x + 1, c.y); a.say({ t: 'board', c: m }); b.say({ t: 'board', c: m }); expect([a.p().carSeat, b.p().carSeat]).toEqual([0, 1]); const d = w.enter('Cane'); d.go(c.x + 1, c.y); d.say({ t: 'board', c: m }); expect(d.p().car ?? null).toBeNull(); expect(d.notes().at(-1)).toMatch(/двајца/);
  b.say({ t: 'horn' }); expect(a.got.some((x) => x.t === 'horn')).toBe(false); a.say({ t: 'horn' }); a.say({ t: 'horn' }, 50); expect(b.got.filter((x) => x.t === 'horn')).toHaveLength(1);
  a.say({ t: 'race', n: 0 }); expect(w.room.jobs.doing.has(a.id)).toBe(false); expect(a.notes().at(-1)).toMatch(/за коли/);
  // They leave: the town has its car back
  b.say({ t: 'alight' }); a.say({ t: 'bye' }); w.pass(12_000); expect(w.room.cars[m].color).toBe(townCars()[m].color); expect(w.room.cars[m]).toMatchObject({ x: townCars()[m].x, y: townCars()[m].y });
});

test('nobody pays for a bay with a moped, but in the lane it is towed', () => {
  const w = town(), a = w.enter('Ana'), l = w.room.locals.get(a.id); w.room.paint(20, RED, a.id); const c = w.room.cars[20]; l.drove = 100; const lane = townCars()[CHASER - 1]; Object.assign(c, { x: OX + 40, y: OY - 25 }); w.room.parked(l, 20); expect(w.room.left.has(20)).toBe(false);
  Object.assign(c, { x: lane.x, y: lane.y }); expect(inTheWay(c.x, c.y)).toBe(true); w.room.parked(l, 20); expect(a.notes().at(-1)).toMatch(/Мопедот им пречи/); expect(w.room.left.get(20).place).toBeNull();
});

test('after a restart the moped is mine again, and a car stays a car', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'moped-')), 'p.json'), old = town(); const u = old.room.purses.open(secret('Ana')); writeFileSync(file, '{}'); const p = new Purses(file); Object.assign(p.open(secret('Ana')), { coins: 50, car: colorOf('yugo', 1), moped: mopedColor(4) }); p.touch(); p.save(); expect(u).toBeDefined();
  const w = town(file), a = w.enter('Ana', 0, 0, 0, { car: 12, carSeat: 0, carAt: [OX - 7, OY + 30, 0], own: 'moped' }); expect(w.room.cars[12]).toMatchObject({ color: mopedColor(4) }); expect(a.p().car).toBe(12); expect(a.u.car).toBe(colorOf('yugo', 1));
  // Nonsense in a file is dropped, and files from before load unchanged
  const text = JSON.parse(readFileSync(file, 'utf8')), k = Object.keys(text)[0]; for (const v of [WORK_MOPED, 5, 'x', 1e9, -1]) { writeFileSync(file, JSON.stringify({ [k]: { ...text[k], moped: v } })); const q = new Purses(file).get(k)!; expect(q.moped).toBeUndefined(); expect(q.car).toBe(colorOf('yugo', 1)); }
  delete text[k].moped; writeFileSync(file, JSON.stringify(text)); expect('moped' in new Purses(file).get(k)!).toBe(false);
});

test('petrol and repairs work at the pumps as for a car', () => {
  const w = town(), a = w.enter('Ana'); w.room.paint(20, RED, a.id); const c = w.room.cars[20]; let at: { x: number; y: number } | undefined; for (let x = OX; x < W && !at; x += 4) for (let y = 0; y < H; y += 4) if (stationAt(x, y)) { at = { x, y }; break; }
  Object.assign(c, at, { v: 0 }); Object.assign(a.p(), { ...at, car: 20, carSeat: 0 }); w.room.wrecks.hit(20, 9, 0, 1, 0); const had = a.u.coins; a.say({ t: 'service', what: 'fix' }); expect(a.u.coins).toBeLessThan(had); expect(w.room.wrecks.of(20).d).toEqual([0, 0, 0, 0]); w.room.wrecks.hit(20, 9, 0, 1, 0); expect(w.room.trades.h?.damage?.(a.id) ?? null).toBeNull();
});

/* ---------- how it looks ---------- */
test('it leans into the bend, stands upright on its foot, and lies down after a fall', () => {
  const m = new Mopeds(), who = [{ id: 'a', name: 'A', outfit: { look: [0, 0, 0, 0, 0, 0, 0, 0] as never } }]; let x = 100, y = 100, a = 0, r = m.show({ id: 5, x, y, a, color: RED }, who, 0);
  const go = (v: number, turn: number, s: number, from: number) => { for (let i = 1; i <= s * 60; i++) { a += turn / 60; x += Math.sin(a) * (v / 60); y -= Math.cos(a) * (v / 60); r = m.show({ id: 5, x, y, a, color: RED }, who, from + i * (1000 / 60)); } };
  go(10, 0.6, 2, 0); expect(r.car.moped!.lean).toBeGreaterThan(0.45); expect(r.actors[0].ride!.lean).toBe(r.car.moped!.lean); expect(r.actors[0].outfit.helmet).toMatch(/^#/); go(10, -0.6, 2, 2000); expect(r.car.moped!.lean).toBeLessThan(-0.45); go(0, 0, 2, 4000); expect(Math.abs(r.car.moped!.lean)).toBeLessThan(0.1); expect(Math.hypot(r.actors[0].x - x, r.actors[0].y - y)).toBeLessThan(0.3);
  m.fell(5, 6000); for (let i = 1; i < 60; i++) r = m.show({ id: 5, x, y, a, color: RED }, [], 6000 + i * 16); expect(r.car.moped!.lean).toBeGreaterThan(1.1); expect(r.actors).toHaveLength(0);
});

test('the model has the size it drives with, and its faces look outwards', () => {
  const l = Object.entries(shapes()) as [string, BufferGeometry][]; let tris = 0;
  for (const [n, g] of l) {
    const p = g.attributes.position, q = g.attributes.normal, ix = g.index!.array; tris += ix.length / 3; let wrong = 0;
    for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]], u = [p.getX(b) - p.getX(a), p.getY(b) - p.getY(a), p.getZ(b) - p.getZ(a)], v = [p.getX(c) - p.getX(a), p.getY(c) - p.getY(a), p.getZ(c) - p.getZ(a)], d = (u[1] * v[2] - u[2] * v[1]) * q.getX(a) + (u[2] * v[0] - u[0] * v[2]) * q.getY(a) + (u[0] * v[1] - u[1] * v[0]) * q.getZ(a); if (d < -1e-9) wrong++; }
    expect(wrong, `${n}: faces against their light`).toBeLessThan(ix.length / 3 / 50); g.computeBoundingBox(); const b = g.boundingBox!; if (n !== 'wheel') { expect(b.max.z).toBeLessThan(MOPED.long / 2 + 0.03); expect(b.min.z).toBeGreaterThan(-MOPED.long / 2 - 0.03); expect(Math.max(b.max.x, -b.min.x)).toBeLessThan(MOPED.wide / 2 + 0.03); }
  }
  const g = shapes().body, p = g.attributes.position, q = g.attributes.normal, feel = g.attributes.feel; let out = 0, into = 0; for (let i = 0; i < p.count; i++) if (feel.getZ(i) && p.getZ(i) > 0.15 && p.getZ(i) < 0.75) { if (p.getX(i) * q.getX(i) + (p.getY(i) - 0.52) * q.getY(i) > 0) out++; else into++; } expect(out).toBeGreaterThan(into * 20); expect(tris).toBeLessThan(9000);
});
