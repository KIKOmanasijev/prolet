import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { cleanHome } from '../server/homes.js';
import { Purses } from '../server/purse.js';
import { Room } from '../server/room.js';
import { momentOf } from '../shared/clock.js';
import { parkedCars, SHOWN } from '../shared/cars.js';
import { frontOf, SPOTS } from '../shared/firms.js';
import { loudness, mayLink } from '../shared/hearing.js';
import { atDoor, BASE, blocksOf, costsOf, doorSpot, drift, dueOf, entry, fits, freeSpot, homeAt, HOME_FLOOR, LOAN, mostOf, newLoan, PLACES, PLANS, planFor, planOf, rentOf, seatsOf, SELL, sizeOf, SLOTS, THINGS, thingOf, VALUE, WELCOME, worthOf, type HomeAsk, type Item } from '../shared/homes.js';
import { heightAt, rise } from '../shared/heights.js';
import { LIVE, OPENS, xpFor } from '../shared/levels.js';
import { SHOP } from '../shared/online.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { housed, OUTLINES, stuck, within } from '../shared/solid.js';
import { SOUTH_BUILDINGS } from '../shared/south.js';
import { ways } from '../shared/traffic.js';
import { PX, PY } from '../shared/ponikva.js';
import { blocked, buildWorld, H, idx, OX, OY, SPAWN, T, W } from '../shared/world.js';

const world = buildWorld(), HOUR = 3_600_000, START = momentOf(20_900, 12);
const name = (p: number) => PLACES[p].name;

/* ---------- the arithmetic ---------- */
test('a loan of 30,000: 545 on the first day, less every day, nothing after 60', () => {
  const l = newLoan(30_000, 0); expect(dueOf(l)).toEqual({ back: 500, interest: 45, all: 545 }); let days = 0, last = Infinity; while (l.left > 0) { const d = dueOf(l); expect(d.all).toBeLessThanOrEqual(last); last = d.all; l.left -= d.back; days++; } expect(days).toBe(60); expect(l.left).toBe(0); const p = planOf(30_000); expect(p).toMatchObject({ first: 545, days: 60 }); expect(p.interest).toBeGreaterThan(1300); expect(p.interest).toBeLessThan(1450);
  for (const den of [1, 59, 61, 25_733, 105_000]) { const q = planOf(den); expect(q.days).toBeLessThanOrEqual(LOAN.days); expect(q.sum).toBe(den + q.interest); }
});
test('a flat of 60,000 leaves 180 a day; a street moves by 1 % at most and stays between 85 and 125', () => {
  expect(rentOf(60_000) - costsOf(60_000)).toBe(180); expect([10, 24, 29, 30, 45, 60, 120].map(mostOf)).toEqual([0, 1, 1, 2, 3, 4, 4]);
  const ends: number[] = []; for (const [taken, lively, luck] of [[0, 0, 0], [1, 100, 1], [0.5, 8, 0.5]]) { let v = 1; for (let i = 0; i < 300; i++) { const n = drift(v, taken, lively, luck); expect(Math.abs(n - v)).toBeLessThanOrEqual(VALUE.move + 1e-9); expect(n).toBeGreaterThanOrEqual(VALUE.least); expect(n).toBeLessThanOrEqual(VALUE.most); v = n; } ends.push(v); } expect(Math.max(...ends) * SELL).toBeLessThan(Math.min(...ends)); // buying low and selling to the town never pays
});
test('levels promise only what is there', () => { expect(LIVE.has(7)).toBe(true); expect(OPENS.filter((o) => o.release === 7).map((o) => o.level)).toEqual([22, 23, 24, 25, 27, 30, 48, 54, 71, 76]); });

/* ---------- the rooms on the map ---------- */
test('the rooms lie where nothing of the town is, and nobody gets there on foot', () => {
  const town = buildWorld(), seen = new Uint8Array(W * H), q = [idx(Math.floor(SPAWN.x), Math.floor(SPAWN.y))]; seen[q[0]] = 1; for (let i = 0; i < q.length; i++) { const c = q[i], x = c % W, y = Math.floor(c / W); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b, k = ny * W + nx; if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1 || seen[k] || blocked(town, nx + 0.5, ny + 0.5)) continue; seen[k] = 1; q.push(k); } }
  SLOTS.forEach((s, i) => {
    const p = PLANS[s.plan]; for (let y = -8; y < p.h + 8; y++) for (let x = -8; x < p.w + 8; x++) { const k = idx(s.x + x, s.y + y), inn = x >= 0 && y >= 0 && x < p.w && y < p.h; expect(seen[k], `${i}`).toBe(0); if (inn) { expect(town.tiles[k]).toBe(T.Floor); expect(town.solid[k]).toBe(0); } else expect(town.walking[k]).toBe(1); }
    const near = (x: number, y: number) => x > s.x - 8 && x < s.x + p.w + 8 && y > s.y - 8 && y < s.y + p.h + 8; expect(town.props.filter((o) => near(o.x, o.y))).toEqual([]); expect(town.tables.filter((t) => near(t.x, t.y))).toEqual([]); expect([...parkedCars(), ...SHOWN].filter((c) => near(c.x, c.y))).toEqual([]); for (const w of ways) for (let j = 0; j < w.n; j++) expect(near(w.x[j], w.y[j])).toBe(false); for (const [, o] of SOUTH_BUILDINGS) for (const [x, y] of o) expect(near(x + OX, y + OY)).toBe(false);
    SLOTS.forEach((o, j) => { if (i !== j) expect(Math.hypot(o.x - s.x, o.y - s.y)).toBeGreaterThanOrEqual(40); }); for (let n = 0; n < 9; n++) { const e = entry(i, n); expect(homeAt(e.x, e.y)).toBe(i); expect(stuck(town, e.x, e.y)).toBe(false); expect(heightAt(e.x, e.y) + rise(e.x, e.y)).toBeCloseTo(HOME_FLOOR); expect(heightAt(e.x, e.y)).toBeLessThan(HOME_FLOOR - 4); }
  }); expect(homeAt(SPAWN.x, SPAWN.y)).toBe(-1);
});
test('every door is in a wall, on free ground that one can walk to, and in nobody else\'s way', () => {
  const cars = [...parkedCars(), ...SHOWN];
  PLACES.forEach((p, i) => {
    expect(OUTLINES.some((o) => within(p.x + OX - Math.sin(p.a) * 0.3, p.y + OY - Math.cos(p.a) * 0.3, o)), p.name).toBe(true);
    for (let n = 0; n < 5; n++) { const s = doorSpot(i, n); expect(stuck(world, s.x, s.y, cars), `${p.name} ${n}`).toBe(false); expect(housed(s.x, s.y)).toBe(false); expect(blocked(world, s.x, s.y)).toBe(false); expect(world.tiles[idx(Math.floor(s.x), Math.floor(s.y))]).not.toBe(T.Road); expect(atDoor(i, s.x, s.y)).toBe(true); for (const w of ways) for (let j = 0; j < w.n; j += 2) expect(Math.hypot(w.x[j] - s.x, w.y[j] - s.y), p.name).toBeGreaterThan(2.5); }
    const s = doorSpot(i); expect(Math.hypot(s.x - SHOP.x, s.y - SHOP.y)).toBeGreaterThan(5); SPOTS.forEach((l, k) => l.forEach((_, j) => { const f = frontOf(k, j)!; expect(Math.hypot(f.x - s.x, f.y - s.y)).toBeGreaterThan(5); })); PLACES.forEach((_, j) => { if (j !== i) expect(Math.hypot(doorSpot(j).x - s.x, doorSpot(j).y - s.y)).toBeGreaterThan(6); });
  });
});
test('nothing goes through the walls of a home but the phone', () => {
  const a = { id: 'a', ...entry(0), table: null }, b = { id: 'b', ...entry(0, 1), table: null }, far = { id: 'c', ...entry(1), table: null }, out = { id: 'd', x: SPAWN.x, y: SPAWN.y, table: null }; expect(loudness(a, b)).toBeGreaterThan(0.9); for (const o of [far, out]) { expect(loudness(a, o)).toBe(0); expect(loudness(o, a)).toBe(0); expect(mayLink(a, o)).toBe(false); } expect(loudness({ ...a, call: 'd' }, out)).toBe(1); expect(mayLink({ ...a, call: 'd' }, out)).toBe(true); expect(loudness(out, { ...out, id: 'e', x: 5 })).toBeGreaterThan(0.5);
});

/* ---------- furniture ---------- */
test('every thing fits, turns, and leaves the door free; seats belong to their thing', () => {
  THINGS.forEach((t, k) => { for (const turn of [0, 1, 2, 3]) { const it: Item = [k, 2, 1, turn], [w, d] = sizeOf(it); expect(w * d).toBe(t.w * t.d); for (const [x, y, , a, b] of blocksOf([it], { x: 0, y: 0 })) { expect(x - a).toBeGreaterThanOrEqual(1); expect(x + a).toBeLessThanOrEqual(1 + w / 2); expect(y - b).toBeGreaterThanOrEqual(0.5); expect(y + b).toBeLessThanOrEqual(0.5 + d / 2); } for (const s of seatsOf([it], { x: 0, y: 0 })) { expect(s.x).toBeGreaterThan(1); expect(s.x).toBeLessThan(1 + w / 2); expect(s.y).toBeGreaterThan(0.5); expect(s.y).toBeLessThan(0.5 + d / 2); } } expect(freeSpot(2, [], k, [5, 4]), t.name).not.toBeNull(); });
  for (const plan of [0, 1, 2]) { const p = PLANS[plan]; BASE[plan].forEach((i, n, l) => expect(fits(plan, l.slice(0, n), i)).toBe(true)); for (let x = 0; x < p.w * 2; x++) for (let y = 0; y < p.h * 2; y++) if (fits(plan, [], [9, x, y, 0])) expect(Math.hypot(x / 2 + 0.25 - p.door, y / 2 + 0.25 - p.h)).toBeGreaterThan(0.7); } WELCOME.forEach((i, n, l) => { for (const plan of [1, 2]) expect(fits(plan, l.slice(0, n), i)).toBe(true); });
  expect(fits(1, [[1, 0, 0, 0]], [2, 3, 1, 0])).toBe(false); expect(fits(1, [[1, 0, 0, 0]], [8, 0, 0, 0])).toBe(true); for (const bad of [[1, -1, 0, 0], [1, 99, 0, 0], [1, 0.5, 0, 0], [99, 0, 0, 0], [1, 0, 0, 4], 'x', null]) expect(fits(1, [], bad as Item)).toBe(false);
  const l: Item[] = [[0, 0, 0, 0], [1, 4, 0, 0], [8, 0, 5, 0], [2, 9, 0, 0]]; expect([0, 1, 2, 3, 4].map((n) => thingOf(l, n))).toEqual([1, 1, 1, 3, -1]);
});

/* ---------- in town ---------- */
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
const clock = { t: START }, secret = (n: string) => `purse-${n}`.padEnd(24, 'x');
function town(file?: string, fresh = true) {
  if (fresh) clock.t = START; const room = new Room('a', () => {}, () => [], () => clock.t, () => 0.5); room.purses = new Purses(file, () => clock.t); room.homes.start(file); const homes = room.homes;
  const enter = (n: string, coins?: number, level = 31, extra = {}) => {
    const u = room.purses.open(secret(n)); if (coins !== undefined) Object.assign(u, { coins, xp: xpFor(level) }); const o = { c: new Fake() }, hello = (more = {}) => { o.c = new Fake(); room.message(o.c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: n.padEnd(20, 'x'), purse: secret(n), name: n, look: [], x: SPAWN.x, y: SPAWN.y, ...extra, ...more })); }; hello();
    const raw = (m: object, ms = 1000) => { clock.t += ms; room.message(o.c, JSON.stringify(m)); }, say = (m: Partial<HomeAsk>) => raw({ t: 'home', ...m }), id = () => o.c.last('welcome')!.id, me = () => room.players().find((p) => p.id === id())!, go = (x: number, y: number) => raw({ t: 'move', x, y, d: 0, m: false }, 3000), to = (place: number) => { const s = doorSpot(place); go(s.x, s.y); };
    const key = room.purses.keyOf(u)!, buy = (place = 0, v: number[] = [60_000, 0]) => { to(place); say({ do: 'buy', id: place, v }); return homes.homes.findLast((h) => h.own === key)!; };
    return { u, key, hello, raw, say, id, me, go, to, buy, state: () => o.c.last('homes')!, room: () => o.c.last('room')?.room ?? null, at: () => o.c.last('room')?.at, notes: () => o.c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | '), conn: () => o.c, drop: () => room.closed(o.c), leave: () => room.message(o.c, JSON.stringify({ t: 'bye' })), slot: () => homeAt(me().x, me().y) };
  };
  return { room, homes, enter, /** hours go by */ wait: (h: number) => { for (let i = 0; i < h; i++) { clock.t += HOUR; room.tick(); } } };
}
test('buying: only at the door, for the price that was shown, from the level on, and never twice', () => {
  const w = town(), a = w.enter('Ana', 100_000, 23); a.say({ do: 'buy', id: 0, v: [60_000, 0] }); expect(a.notes()).toMatch(/ниво 24/); a.u.xp = xpFor(24); a.say({ do: 'buy', id: 0, v: [60_000, 0] }); expect(a.notes()).toMatch(/Дојди до вратата/); a.to(0); a.say({ do: 'buy', id: 0, v: [50_000, 0] }); a.say({ do: 'buy', id: 0, v: [60_000, 1] }); expect(a.notes()).toMatch(/Кредит се дава од ниво 30/); for (const v of [undefined, 60_000, null, ['60000', 0]]) if (v !== 60_000) a.say({ do: 'buy', id: 0, v: v as never }); for (const id of [-1, 99, 'h9', null, 3]) a.say({ do: 'buy', id: id as never, v: [60_000, 0] }); expect(a.u.coins).toBe(100_000); expect(w.homes.homes).toEqual([]);
  a.say({ do: 'buy', id: 0, v: [60_000, 0] }); a.say({ do: 'buy', id: 0, v: [60_000, 0] }); expect(a.u.coins).toBe(40_000); expect(w.homes.homes).toHaveLength(1); expect(a.notes()).toMatch(/еден дом/); expect(a.state().mine).toMatchObject([{ kind: 1, place: 0, value: 60_000, let: false }]); expect(w.room.standing.score(a.u).worth).toBe(100_000); expect(w.homes.homes[0].things).toEqual(WELCOME);
});
test('in through the door, and out again; only for whoever is on the list', () => {
  const w = town(), a = w.enter('Ana', 100_000), b = w.enter('Bo', 500), f = a.buy(); a.say({ do: 'in', id: f.id }); const slot = a.slot(); expect(slot).toBeGreaterThanOrEqual(0); expect(a.room()).toMatchObject({ slot, me: true, who: 'Ana' }); expect(a.at()).toEqual({ x: a.me().x, y: a.me().y });
  const inside = { x: a.me().x + 1, y: a.me().y - 2 }; a.raw({ t: 'move', ...doorSpot(0), d: 0, m: true }, 100); expect(a.slot()).toBe(slot); a.go(inside.x, inside.y); expect(a.me()).toMatchObject(inside); // a step from before the door
  b.to(0); b.say({ do: 'in', id: f.id }); expect(b.slot()).toBe(-1); expect(b.notes()).toMatch(/заклучена/); b.go(inside.x, inside.y); expect(b.slot()).toBe(-1); b.raw({ t: 'sit', table: world.tables.findIndex((t) => t.cafe === 'Дома') + slot, mic: false }); expect(b.me().table).toBeNull(); b.raw({ t: 'drive', c: 1, x: inside.x, y: inside.y, a: 0, v: 0 }); expect(b.slot()).toBe(-1);
  a.say({ do: 'guest', id: f.id, to: b.id() }); expect(b.conn().last('ring')).toMatchObject({ place: 0, name: 'Ana' }); expect(b.state().asked).toEqual([{ id: f.id, place: 0, name: 'Ana' }]); b.say({ do: 'in', id: f.id }); expect(b.slot()).toBe(slot); expect(b.room()).toMatchObject({ me: false }); for (const m of [{ do: 'put', v: [-1, 2, 0, 5, 0] }, { do: 'take', v: 0 }, { do: 'sell' }, { do: 'let', v: 1 }, { do: 'sleep' }, { do: 'wall', v: 2 }] as const) b.say({ ...m, id: f.id } as never); expect(f.things).toEqual(WELCOME); expect(w.homes.homes).toHaveLength(1); expect(w.homes.rested(b.id())).toBe(0);
  a.say({ do: 'unguest', id: f.id, v: 0 }); expect(b.slot()).toBe(-1); expect(atDoor(0, b.me().x, b.me().y)).toBe(true); expect(b.room()).toBeNull(); b.say({ do: 'in', id: f.id }); expect(b.slot()).toBe(-1); a.say({ do: 'out' }); expect(a.slot()).toBe(-1); expect(atDoor(0, a.me().x, a.me().y)).toBe(true); a.raw({ t: 'move', ...inside, d: 0, m: true }, 50); expect(a.slot()).toBe(-1);
  for (const m of [{ x: NaN }, { x: 'a', y: 1 }, {}]) a.raw({ t: 'move', ...m }); a.say({ do: 'in', id: f.id }); a.raw({ t: 'move' }); a.go(SPAWN.x, SPAWN.y); expect(a.me()).toMatchObject({ x: SPAWN.x, y: SPAWN.y }); expect(a.room()).toBeNull(); // away with the map
});
test('nobody is ever stuck: a refresh, a lost line, a restart, a sentence and a lost flat all end in the street', () => {
  const dir = join(mkdtempSync(join(tmpdir(), 'homes-')), 'purses.json'), w = town(dir), a = w.enter('Ana', 100_000), f = a.buy(1), inn = () => { a.to(1); a.say({ do: 'in', id: f.id }); expect(a.slot()).toBeGreaterThanOrEqual(0); return { x: a.me().x, y: a.me().y }; }, out = () => { expect(a.slot()).toBe(-1); expect(stuck(world, a.me().x, a.me().y)).toBe(false); };
  let p = inn(); a.hello({ ...p, again: true }); out(); expect(atDoor(1, a.me().x, a.me().y)).toBe(true); expect(a.at()).toEqual({ x: a.me().x, y: a.me().y });
  p = inn(); const t = world.tables.findIndex((q) => q.cafe === 'Дома') + a.slot(); a.raw({ t: 'sit', table: t, mic: false }); expect(a.me().table).toBe(t); a.hello({ x: a.me().x, y: a.me().y, table: t, seat: 0, again: true }); out(); expect(a.me().table).toBeNull();
  p = inn(); a.drop(); clock.t += 20_000; w.room.tick(); expect(w.room.players()).toHaveLength(0); a.hello({ ...p, again: true }); out();
  p = inn(); (w.room as never as { law: { sentence(id: string, why: string): void } }).law.sentence(a.id(), 'Тест'); out(); w.room.tick(); expect(a.room()).toBeNull(); a.u.law = {}; a.go(SPAWN.x, SPAWN.y);
  p = inn(); a.say({ do: 'sell', id: f.id }); out(); expect(atDoor(1, a.me().x, a.me().y)).toBe(true); expect(w.homes.homes).toHaveLength(0);
  a.u.coins = 100_000; const g = a.buy(1); a.to(1); a.say({ do: 'in', id: g.id }); p = { x: a.me().x, y: a.me().y }; w.room.purses.save(); const v = town(dir, false), b = v.enter('Ana', undefined, 0, { ...p, again: true }); expect(b.slot()).toBe(-1); expect(atDoor(1, b.me().x, b.me().y), name(1)).toBe(true); expect(b.at()).toEqual({ x: b.me().x, y: b.me().y }); // the new town does not know the room any more
});
test('an account sleeps in front of the door, never in the room', () => {
  const w = town(), a = w.enter('Ana', 100_000), f = a.buy(); a.say({ do: 'in', id: f.id }); const l = (w.room as never as { locals: Map<string, { acc: unknown }> }).locals.get(a.id())!; const acc = { id: 'x1', name: 'Ana', made: 1, look: [], place: undefined as { x: number; y: number; table: null } | undefined }; l.acc = acc; w.room.rest(); expect(a.slot()).toBeGreaterThanOrEqual(0); expect(atDoor(0, acc.place!.x, acc.place!.y)).toBe(true); a.raw({ t: 'sit', table: world.tables.findIndex((t) => t.cafe === 'Дома') + a.slot(), mic: false }); w.room.rest(); expect(acc.place!.table).toBeNull(); a.leave(); expect(homeAt(acc.place!.x, acc.place!.y)).toBe(-1);
});
test('letting: the first whole day counts, 180 a day, it stops after a week away, and each day is paid once', () => {
  const w = town(), a = w.enter('Ana', 100_000), f = a.buy(); a.say({ do: 'let', id: f.id, v: 1 }); a.say({ do: 'in', id: f.id }); expect(a.slot()).toBe(-1); w.wait(18); expect(f.till).toBe(0); w.wait(24); const day = f.till; expect(day).toBeGreaterThan(170); expect(day).toBeLessThan(190); w.homes.settle(); w.homes.settle(); expect(f.till).toBe(day); const had = a.u.coins; a.say({ do: 'till', id: f.id }); a.say({ do: 'till', id: f.id }); expect(a.u.coins).toBe(had + day); expect(f.till).toBe(0);
  a.leave(); clock.t += 30 * 24 * HOUR; w.homes.settle(); expect(f.till).toBeGreaterThan(7 * 160); expect(f.till).toBeLessThan(8 * 200); const n = f.till, c = a.u.coins; a.hello(); expect(a.u.coins).toBe(c + Math.floor(n)); expect(f.till).toBeLessThan(1); a.say({ do: 'let', id: f.id, v: 0 }); expect(f.let).toBeUndefined();
});
test('a loan is paid every morning, out of the rent first; three mornings without money and the bank sells, but not while one is away', () => {
  { const w = town(), a = w.enter('Ana', 38_000), f = a.buy(0, [60_000, 1]); expect(a.u.coins).toBe(8000); expect(f.loan).toMatchObject({ left: 30_000, part: 500 }); expect(w.room.standing.score(a.u).worth).toBe(38_000); expect(w.homes.estate(f.own)).toEqual([60_000, 30_000]); w.wait(18); const cost = costsOf(worthOf(1, 1, w.homes.street[0])); expect(a.u.coins).toBe(8000 - 545 - cost); expect(f.loan!.left).toBe(29_500); a.say({ do: 'repay', id: f.id, v: 0 }); expect(f.loan!.left).toBe(29_000); a.u.coins = 50_000; a.say({ do: 'buy', id: 0, v: [worthOf(1, 1, w.homes.street[0]), 1] }); expect(a.notes()).toMatch(/Прво врати/); a.say({ do: 'repay', id: f.id, v: 1 }); a.say({ do: 'repay', id: f.id, v: 1 }); expect(a.u.coins).toBe(21_000); expect(f.loan).toBeUndefined(); }
  { const w = town(), a = w.enter('Ana', 80_000), f = a.buy(0, [60_000, 1]); w.wait(24 * 61); expect(f.loan).toBeUndefined(); expect(a.notes()).toMatch(/без долг/); }
  { const w = town(), a = w.enter('Ana', 38_000), f = a.buy(0, [60_000, 1]); a.say({ do: 'in', id: f.id }); a.u.coins = 100; w.wait(18); expect(f.loan!.missed).toBe(1); expect(a.notes()).toMatch(/Уште две/); w.wait(24); expect(f.loan!.missed).toBe(2); expect(a.slot()).toBeGreaterThanOrEqual(0); a.u.coins = 100; const left = f.loan!.left, value = worthOf(1, 1, w.homes.street[0]); w.wait(24); expect(w.homes.homes).toHaveLength(0); expect(a.slot()).toBe(-1); expect(a.u.coins).toBeGreaterThan(value * SELL - left - 1500); expect(a.u.coins).toBeLessThan(value * SELL - left + 1500); expect(a.notes()).toMatch(/Банката/); expect(a.state().box.sort()).toEqual(WELCOME.map((i) => i[0]).sort()); }
  { const w = town(), a = w.enter('Ana', 38_000), f = a.buy(0, [60_000, 1]); a.u.coins = 100; a.leave(); clock.t += 40 * 24 * HOUR; w.homes.settle(); expect(w.homes.homes).toHaveLength(1); expect(f.loan!.missed).toBeLessThanOrEqual(1); expect(f.loan!.left).toBeLessThan(30_100); a.u.coins = 5000; clock.t += 3 * 24 * HOUR; w.homes.settle(); expect(f.loan!.left).toBeLessThan(28_700); expect(a.u.coins).toBeGreaterThan(3000); }
});
test('a rented room: a hundred a day when one is here, a good night once, and out after three days without money', () => {
  const w = town(), a = w.enter('Ana', 1000, 22); a.to(3); a.say({ do: 'rent', id: 0 }); a.say({ do: 'rent', id: 3 }); a.say({ do: 'rent', id: 3 }); expect(a.u.coins).toBe(900); const f = w.homes.homes[0]; expect(w.homes.homes).toHaveLength(1); a.say({ do: 'in', id: f.id }); const s = SLOTS[a.slot()]; expect(s.plan).toBe(planFor(0)); a.say({ do: 'sleep', id: f.id }); expect(w.homes.rested(a.id())).toBe(0); a.go(s.x + 3, s.y + 1.5); a.say({ do: 'sleep', id: f.id }); expect(w.homes.rested(a.id())).toBe(0.05); expect(a.room()!.rested).toBe(true);
  w.wait(18); expect(a.u.coins).toBe(800); expect(w.homes.rested(a.id())).toBe(0); a.leave(); clock.t += 10 * 24 * HOUR; a.hello(); expect(a.u.coins).toBe(700); const day = () => { for (let i = 0; i < 24; i++) { a.u.coins = 0; w.wait(1); } }; day(); expect(f.late).toBe(1); day(); expect(w.homes.homes).toHaveLength(1); day(); expect(w.homes.homes).toHaveLength(0); expect(a.notes()).toMatch(/издаде/);
});
test('furniture: paid once, kept in store, never on top of somebody, and seats keep their people', () => {
  const w = town(), a = w.enter('Ana', 100_000), b = w.enter('Bo', 100), f = a.buy(); a.say({ do: 'put', id: f.id, v: [-1, 1, 5, 0, 0] }); expect(a.notes()).toMatch(/дома/); a.say({ do: 'in', id: f.id }); const had = a.u.coins; a.say({ do: 'put', id: f.id, v: [-1, 1, 5, 0, 0] }); expect(a.u.coins).toBe(had - THINGS[1].price); expect(f.things.at(-1)).toEqual([1, 5, 0, 0]); a.say({ do: 'put', id: f.id, v: [-1, 1, 5, 0, 0] }); expect(a.notes()).toMatch(/не собира/); a.say({ do: 'put', id: f.id, v: [-1, 12, 0, 6, 0] }); expect(a.notes()).toMatch(/ниво 48/); expect(a.u.coins).toBe(had - THINGS[1].price);
  for (const v of [[], [-1, 1], [0, 1, 5, 0, 0], [99, 1, 5, 0, 0], [-2, 1, 0, 0, 0], ['a', 1, 1, 1, 1], [-1, 1e9, 0, 0, 0]]) a.say({ do: 'put', id: f.id, v: v as never }); expect(f.things).toHaveLength(4); a.say({ do: 'guest', id: f.id, to: b.id() }); b.to(0); b.say({ do: 'in', id: f.id }); const s = SLOTS[a.slot()], table = world.tables.findIndex((t) => t.cafe === 'Дома') + a.slot(); b.go(s.x + 3.5, s.y + 1.4); b.raw({ t: 'sit', table, mic: false }); const seat = b.me().seat!; expect(seat).toBeGreaterThan(3); const x = b.me().x; a.say({ do: 'take', id: f.id, v: 3 }); expect(a.notes()).toMatch(/Некој седи/); a.say({ do: 'take', id: f.id, v: 1 }); expect(f.things).toHaveLength(3); expect(b.me()).toMatchObject({ seat: seat - 4, table, x }); expect(a.state().box).toEqual([4]);
  const c = a.u.coins; a.say({ do: 'put', id: f.id, v: [-1, 4, 0, 0, 0] }); expect(a.u.coins).toBe(c); expect(a.state().box).toEqual([]); a.go(s.x + 5.5, s.y + 3.2); a.say({ do: 'put', id: f.id, v: [-1, 2, 10, 5, 0] }); expect(blocked(world, a.me().x, a.me().y)).toBe(false); expect(a.at()).toEqual({ x: a.me().x, y: a.me().y }); expect(a.slot()).toBeGreaterThanOrEqual(0);
  b.raw({ t: 'laptop', on: true }); expect(b.me().laptop).toBeFalsy(); b.raw({ t: 'stand' }); expect(b.slot()).toBe(a.slot()); a.leave(); b.leave(); w.room.tick(); expect(seatsOf(f.things, s).length).toBeGreaterThan(0);
});
test('from one player to another, and an auction: the money moves once, also for whoever sleeps', () => {
  { const w = town(), a = w.enter('Ana', 60_000), b = w.enter('Bo', 90_000), f = a.buy(); a.say({ do: 'offer', id: f.id, v: 1.3 }); a.say({ do: 'offer', id: f.id, v: 9 }); expect(f.sale).toBe(78_000); a.leave(); const sum = a.u.coins + b.u.coins; b.to(0); b.say({ do: 'buy', id: f.id, v: [60_000, 0] }); b.say({ do: 'buy', id: f.id, v: [78_000, 0] }); b.say({ do: 'buy', id: f.id, v: [78_000, 0] }); expect([a.u.coins, b.u.coins]).toEqual([78_000, 12_000]); expect(a.u.coins + b.u.coins).toBe(sum); expect(w.homes.homes.map((h) => [h.own, h.unit])).toEqual([[b.key, 0]]); a.hello(); expect(a.notes()).toMatch(/го купи твојот дом/); }
  const w = town(), a = w.enter('Ana', 900_000, 76), b = w.enter('Bo', 900_000, 80), c = w.enter('Ce', 900_000, 70); for (const p of [a, b, c]) p.to(0); c.say({ do: 'bid', id: 0, v: 400_000 }); a.say({ do: 'bid', id: 0, v: 399_000 }); a.say({ do: 'bid', id: 0, v: 400_000 }); a.say({ do: 'bid', id: 0, v: 420_000 }); expect([a.u.coins, c.u.coins]).toEqual([500_000, 900_000]); expect(w.room.standing.score(a.u).worth).toBe(900_000); clock.t += 23.98 * HOUR; b.to(0); b.say({ do: 'bid', id: 0, v: 420_000 }); expect([a.u.coins, b.u.coins]).toEqual([900_000 - costsOf(0), 480_000]); expect(w.homes.bids[0].until - clock.t).toBeGreaterThan(290_000); b.leave(); clock.t += HOUR; w.room.tick(); expect(w.homes.bids).toEqual([]); expect(w.homes.homes).toMatchObject([{ kind: 3, own: b.key }]); expect(b.u.coins).toBe(480_000); a.say({ do: 'bid', id: 0, v: 400_000 }); expect(w.homes.bids).toEqual([]);
});
test('a house grows in three steps, and working at home is neither noisy nor a hub', () => {
  const w = town(), a = w.enter('Ana', 300_000, 71), f = a.buy(4, [90_000, 0]); expect(f.kind).toBe(2); a.say({ do: 'grow', id: f.id }); a.say({ do: 'grow', id: f.id }); a.say({ do: 'grow', id: f.id }); expect(f.stage).toBe(3); expect(a.u.coins).toBe(90_000); expect(a.state().mine[0].value).toBe(210_000); a.say({ do: 'in', id: f.id }); const s = SLOTS[a.slot()]; expect(s.plan).toBe(2); a.go(s.x + 4.7, s.y + 3.4); a.raw({ t: 'sit', table: world.tables.findIndex((t) => t.cafe === 'Дома') + a.slot(), mic: false }); a.raw({ t: 'laptop', on: true }); expect(a.me().laptop).toBe(true); a.raw({ t: 'it', do: 'see' }); expect(a.conn().last('it')).toMatchObject({ where: 'home', bonus: { place: 0 } });
});

/* ---------- the file ---------- */
const folder = () => join(mkdtempSync(join(tmpdir(), 'homes-')), 'purses.json'), read = (f: string) => JSON.parse(readFileSync(f, 'utf8')) as Record<string, any>;
const old = { abc: { coins: 12_345, xp: 5000, drinks: [1, 2, 3, 0, 0, 0, 0, 0], seen: 20_800, laps: [61_000], unknown: { a: 1 } }, 'town:firms': { v: 1, firms: [{ id: 'f1' }], n: [12, 10, 14] } };
test('an old file loads as it was, a copy is made first, homes, firms and money go into one write, and all of it comes back', () => {
  const file = folder(); writeFileSync(file, JSON.stringify(old)); const w = town(file); expect(read(`${file}.before-homes`)).toEqual(old); expect(read(file)).toEqual(old); const a = w.enter('Ana', 100_000), f = a.buy(0, [60_000, 1]), now = read(file); expect(now.abc).toMatchObject(old.abc); expect(now['town:firms']).toEqual(old['town:firms']); expect(now[a.key].coins).toBe(70_000); expect(now['town:homes'].homes).toHaveLength(1); expect(now['town:homes'].homes[0].loan.left).toBe(30_000);
  a.say({ do: 'let', id: f.id, v: 1 }); w.wait(50); a.say({ do: 'see' }); w.room.purses.save(); const v = town(file, false); expect(v.homes.homes[0]).toEqual(JSON.parse(JSON.stringify(f))); expect(v.homes.street).toEqual(w.homes.street); const till = f.till; v.homes.settle(); expect(v.homes.homes[0].till).toBe(till); expect(v.room.purses.get(a.key)!.coins).toBe(a.u.coins); expect(read(`${file}.before-homes`)).toEqual(old);
  v.room.firms.start(file); v.room.purses.touch(); v.room.purses.save(); expect(read(file)['town:homes'].homes).toHaveLength(1); expect(read(file)['town:firms'].firms).toHaveLength(1);
});
test('without a copy every door stays shut, and the purses are saved as before', () => {
  const file = folder(); writeFileSync(file, JSON.stringify(old)); mkdirSync(`${file}.before-homes.part`); const w = town(file), a = w.enter('Ana', 100_000); expect(w.homes.on).toBe(false); a.to(0); a.say({ do: 'buy', id: 0, v: [60_000, 0] }); expect(a.u.coins).toBe(100_000); expect(a.notes()).toMatch(/заклучени/); w.room.purses.touch(); expect(w.room.purses.save()).toBe(true); expect(read(file).abc.coins).toBe(12_345); expect(read(file)['town:homes']).toBeUndefined(); const bad = folder(); writeFileSync(bad, '{"half'); expect(town(bad).homes.on).toBe(false); expect(existsSync(bad)).toBe(false);
});
test('a broken entry never loses a purse, and what cannot be read is kept', () => {
  const ok = { id: 'h7', kind: 1, place: 0, unit: 3, own: 'abc', who: 'A', things: [[0, 0, 0, 0], [1, 0, 0, 0], [99, 1, 1, 1], 'x'], wall: 99, guests: [['k', 'N'], 5], later: 1 };
  for (const bad of ['x', 5, null, [], { homes: 'no' }, { day: 'x', street: [9, 'a'], bids: [{ place: 0 }, null], box: { abc: [1, 'x', 77], z: 4 }, slept: 3, homes: [null, 7, { id: 'h1' }, { ...ok, id: 'h2', kind: 9 }, ok, { ...ok, id: 'h8' }, { ...ok, id: 'h9', unit: 4, loan: 'much' }], later: { a: 1 } }]) {
    const file = folder(); writeFileSync(file, JSON.stringify({ ...old, broken: null, 'town:bills': { z: 1 }, 'town:homes': bad })); const w = town(file); expect(w.room.purses.broken).toBe(false); expect(w.homes.on).toBe(true); const a = w.enter('Ana', 100_000); a.buy(0, [worthOf(1, 1, w.homes.street[0]), 0]); w.wait(30); w.room.purses.save(); const now = read(file); expect(now.abc.coins).toBeGreaterThanOrEqual(12_000); expect(now['town:bills']).toEqual({ z: 1 }); expect(now['town:firms']).toEqual(old['town:firms']); expect(now[a.key].coins).toBeLessThan(40_001);
    if (bad && typeof bad === 'object' && 'later' in bad) { expect(now['town:homes'].later).toEqual({ a: 1 }); expect(now['town:homes'].homes).toHaveLength(8); expect(now['town:homes'].lostBids).toHaveLength(2); expect(w.homes.homes[0]).toMatchObject({ id: 'h7', wall: 9, things: [[0, 0, 0, 0]], later: 1, guests: [['k', 'N']] }); expect(now['town:homes'].box.abc).toEqual([1, 77, 1]); } else if (typeof bad !== 'object' || !bad || Array.isArray(bad)) expect(Object.keys(now).some((k) => k.startsWith('town:homes.broken-'))).toBe(true);
  }
  expect(cleanHome({ ...ok, loan: { left: 5, part: 0 } })).toBeNull(); expect(cleanHome({ ...ok, kind: 0, let: 4 })!.home.let).toBeUndefined();
});
test('a guest who makes an account keeps the home, and no message holds a key', () => {
  const w = town(), a = w.enter('Ana', 200_000), b = w.enter('Bo', 200_000), f = a.buy(); a.say({ do: 'guest', id: f.id, to: b.id() }); b.buy(1); b.say({ do: 'offer', id: w.homes.homes[1].id, v: 1 }); a.say({ do: 'in', id: f.id }); b.to(0); b.say({ do: 'in', id: f.id }); for (const p of [a, b]) p.say({ do: 'see' }); const all = JSON.stringify([a.conn().got, b.conn().got]); for (const p of [a, b]) expect(all).not.toContain(p.key); expect(all).not.toContain('"own"');
  const key = b.key; w.room.purses.claim(secret('Bo'), 'acc1'); expect(w.homes.homes[1].own).toBe('account:acc1'); expect(f.guests[0][0]).toBe('account:acc1'); expect(w.homes.owns('account:acc1')).toBe(true); expect(w.homes.owns(key)).toBe(false);
});

test('an account that is deleted leaves its homes free, its offer off, and no name behind', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'prolet-')), 'p.json'), day = Math.floor(START / 86_400_000), home = (id: string, unit: number, own: string, guests: [string, string][]) => ({ id, kind: 1, place: 1, unit, stage: 1, own, who: own, since: day, visit: day, till: 40, late: 0, wall: 0, things: [], guests });
  writeFileSync(file, JSON.stringify({ 'town:homes': { v: 1, day, next: 9, street: [], bids: [{ place: 0, until: START * 2, key: 'account:ana', name: 'Ana', den: 5 }], box: { 'account:ana': [1] }, slept: { 'account:ana': day }, mail: { 'account:ana': ['x'] }, homes: [home('h1', 0, 'account:ana', []), home('h2', 1, 'account:bojan', [['account:ana', 'Ana']])] } }));
  const room = new Room('a', () => {}, () => [], () => START, () => 0.5); room.purses = new Purses(file, () => START); room.homes.start(file); expect(room.homes.homes.length).toBe(2);
  room.purses.eraseAccount('ana'); expect(room.homes.homes.map((f) => [f.own, f.guests.length])).toEqual([['account:bojan', 0]]); expect(room.homes.owns('account:ana')).toBe(false); expect(JSON.stringify(room.homes.save())).not.toMatch(/ana/i);
});
test('food by phone comes to the front door of whoever is at home, and nobody brings it up the mountain', () => {
  const w = town(), a = w.enter('Ana', 100_000), f = a.buy(); a.say({ do: 'in', id: f.id }); expect(a.slot()).toBeGreaterThanOrEqual(0); a.raw({ t: 'food', do: 'order', food: 0 }); const meal = (w.room as any).orders.meals[0], s = doorSpot(f.place);
  expect(Math.hypot(meal.x - s.x, meal.y - s.y)).toBeLessThan(4); expect(homeAt(meal.x, meal.y, 1)).toBe(-1); const fed = a.u.coins; for (let i = 0; i < 300 && a.u.meal; i++) { clock.t += 1000; w.room.drive(); } expect(a.notes()).toMatch(/Пријатно/); expect(a.u.meal).toBeUndefined(); expect(a.u.coins).toBe(fed);
  const b = w.enter('Bo', 5000); Object.assign(b.me(), { x: PX, y: PY }); b.raw({ t: 'food', do: 'order', food: 0 }); expect(b.u.coins).toBe(5000); expect(b.notes()).toMatch(/До горе/);
});
