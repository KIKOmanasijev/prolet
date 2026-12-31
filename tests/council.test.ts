import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { Accounts } from '../server/accounts.js';
import { cleanCivic } from '../server/council.js';
import { cleanFirm } from '../server/firms.js';
import { Purses, type Kept } from '../server/purse.js';
import { Room } from '../server/room.js';
import { Chest } from '../server/town.js';
import { ROLES } from '../shared/calendar.js';
import { parkedCars, SHOWN } from '../shared/cars.js';
import { dayOf, momentOf, skopje, weekOf } from '../shared/clock.js';
import { byParts, byTrust, choices, EVENTS, FROM, IDEA, MONDAY, nextProject, PARK, parkFits, PROJECTS, RESIDENTS, residentsOf, rhythm, shared, SIGNS, signsNeeded, TAX, taxFits, TERM, VOTES, type CouncilTold } from '../shared/council.js';
import { cashOf, forecast, PROFIT_TAX } from '../shared/economy.js';
import { frontOf, SPOTS } from '../shared/firms.js';
import { FISHING } from '../shared/fish.js';
import { FIELD } from '../shared/football.js';
import { doorSpot, homeAt, PLACES } from '../shared/homes.js';
import { FIRES, WOOD } from '../shared/koleda.js';
import { LIVE, OPENS, xpFor } from '../shared/levels.js';
import { SQUARE } from '../shared/newyear.js';
import { up } from '../shared/ponikva.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { housed, stuck } from '../shared/solid.js';
import { ASKERS } from '../shared/streets.js';
import { ways } from '../shared/traffic.js';
import { blocked, buildWorld, H, idx, OX, OY, SPAWN, STATION, T, W } from '../shared/world.js';

const HOUR = 3_600_000, DAY = 24 * HOUR;

/* ---------- the rules ---------- */
test('six weeks from a fixed Monday: vote from Friday noon, counted on Sunday at eight, summer and winter', () => {
  expect((MONDAY + 3) % 7).toBe(0); expect(dayOf(Date.UTC(2026, 11, 7, 12))).toBe(MONDAY);
  for (const term of [-3, 0, 1, 4, 5, 30]) {
    const day = MONDAY + term * TERM, clock = (ms: number) => new Date(skopje(ms)).toISOString().slice(11, 16), r = rhythm(momentOf(day + 3, 12)); expect(r).toMatchObject({ term, phase: 'calm' }); expect([r.stand, r.vote, r.count].map(dayOf)).toEqual([day + 28, day + 39, day + 41]); expect([r.stand, r.vote, r.count].map(clock)).toEqual(['00:00', '12:00', '20:00']);
    expect(rhythm(r.stand - 1).phase).toBe('calm'); expect(rhythm(r.stand).phase).toBe('stand'); expect(rhythm(r.vote - 1).phase).toBe('stand'); expect(rhythm(r.vote).phase).toBe('vote'); expect(rhythm(r.count - 1)).toMatchObject({ term, phase: 'vote' }); expect(rhythm(r.count)).toMatchObject({ term: term + 1, phase: 'calm' });
  }
});
test('no value outside the limits, and today is in the middle of them', () => {
  expect(choices(TAX)).toEqual([8, 9, 10, 11, 12]); expect(choices(PARK)).toEqual([10, 15, 20, 25, 30, 35, 40]); expect(TAX.now / 100).toBe(PROFIT_TAX); for (const v of [7, 13, 9.5, NaN, '9', null, undefined, Infinity, [9]]) expect(taxFits(v)).toBe(false); for (const v of [5, 45, 12, 0, -20, '20', null]) expect(parkFits(v)).toBe(false);
  for (const r of RESIDENTS) { expect(taxFits(r.tax)).toBe(true); expect(parkFits(r.park)).toBe(true); expect(PROJECTS[r.want]).toBeDefined(); }
});
test('the residents always have exactly a hundred votes', () => {
  expect(VOTES.trust + VOTES.parts + VOTES.luck).toBe(100); for (const by of [[1, 1, 1], [0, 0], [0], [100, 3, 7, 7], [0.1, 0.2], [5, 0]]) for (const n of [40, 20]) { const l = shared(n, by); expect(l.reduce((a, b) => a + b, 0)).toBe(n); expect(l.every((v) => Number.isInteger(v) && v >= 0)).toBe(true); }
  expect(shared(40, [0, 0])).toEqual([20, 20]); expect(byTrust([{ trust: 60, parts: 0 }, { trust: 20, parts: 5 }])).toEqual([30, 10]); expect(byParts([{ trust: 60, parts: 0 }, { trust: 20, parts: 5 }])).toEqual([0, 40]);
  for (const t of [-1, 0, 1, 2]) { const [a, b] = residentsOf(t); expect(a).not.toBe(b); expect(RESIDENTS[a] && RESIDENTS[b]).toBeTruthy(); } expect([0, 1, 5, 20, 90].map(signsNeeded)).toEqual([0, 1, 3, SIGNS, SIGNS]);
});
test('the tax only moves what is left, and looking ahead knows it', () => {
  const was = cashOf(2, 15_000, 1), low = cashOf(2, 15_000, 1, { tax: 0.08 }), top = cashOf(2, 15_000, 1, { tax: 0.12 }); expect(cashOf(2, 15_000, 1, { tax: 0.1 })).toEqual(was); expect(low.tax / was.tax).toBeCloseTo(0.8); expect(top.profit + top.tax).toBeCloseTo(low.profit + low.tax);
  const st = { kind: 2, others: 13, places: 14, near: 1, more: 1 }, me = { p: 1, seen: 1, q: 1, rep: 1 }, plan = { p: 1, att: 1, rank: 1, ups: 0, goods: 1, poster: false, man: false }; expect(forecast(me, st, { ...plan, tax: 0.12 }, 1)[0].profit / forecast(me, st, plan, 1)[0].profit).toBeCloseTo(0.88 / 0.9);
});
test('levels promise only what is there, and every word is Macedonian', () => {
  expect(LIVE.has(13)).toBe(true); expect(OPENS.filter((o) => o.release === 13).map((o) => o.level)).toEqual([FROM.ask, FROM.collect, FROM.stand]); expect(LIVE.has(17)).toBe(false);
  for (const w of [...PROJECTS.flatMap((p) => [p.name, p.short, p.about, p.where]), ...EVENTS.flatMap((e) => [e.name, e.about]), ...RESIDENTS.flatMap((r) => [r.name, r.about])]) expect(w).toMatch(/^[^a-zA-Z]+$/);
});

/* ---------- where they stand ---------- */
test('every project has free ground, away from everything that has a use, and one can walk to it', () => {
  const world = buildWorld(), seen = new Uint8Array(W * H), q = [idx(Math.floor(SPAWN.x), Math.floor(SPAWN.y))]; seen[q[0]] = 1; for (let i = 0; i < q.length; i++) { const c = q[i], x = c % W, y = Math.floor(c / W); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b, k = ny * W + nx; if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1 || seen[k] || blocked(world, nx + 0.5, ny + 0.5)) continue; seen[k] = 1; q.push(k); } }
  const cars = [...parkedCars(), ...SHOWN], used: [string, number, number][] = [...cars.map((c): [string, number, number] => ['car', c.x, c.y]), ...world.tables.map((t): [string, number, number] => ['table', t.x, t.y]), ...ASKERS.map((a): [string, number, number] => [a.id, a.x, a.y]), ['station', STATION.x, STATION.y], ['door', SPAWN.x, SPAWN.y]];
  const add = (n: string, l: readonly (readonly number[])[]) => { for (const [x, y] of l) used.push([n, x + OX, y + OY]); }; add('fire', FIRES.map((f) => f.at)); add('wood', WOOD); add('fishing', FISHING.map((f) => f.at)); for (const r of ROLES) { add(r.name, r.at ?? []); if (r.take) add(r.name, [r.take.at]); if (r.spot) add(r.name, [r.spot]); }
  SPOTS.forEach((l, k) => l.forEach((_, i) => { const f = frontOf(k, i)!; used.push([`firm ${k} ${i}`, f.x, f.y]); })); PLACES.forEach((_, i) => { const d = doorSpot(i); used.push([`home ${i}`, d.x, d.y]); });
  PROJECTS.forEach((p, i) => {
    const x = p.at[0] + OX, y = p.at[1] + OY, near = (a: number, b: number) => Math.hypot(a - x, b - y); expect(up(x)).toBe(false); expect(homeAt(x, y)).toBe(-1); expect(Math.hypot(p.at[0] - SQUARE[0], p.at[1] - SQUARE[1]), p.name).toBeGreaterThan(24 + p.r);
    for (let a = -Math.ceil(p.r); a <= p.r; a += 0.5) for (let b = -Math.ceil(p.r); b <= p.r; b += 0.5) if (Math.hypot(a, b) <= p.r) { const at = idx(Math.floor(x + a), Math.floor(y + b)); expect(blocked(world, x + a, y + b), p.name).toBe(false); expect(stuck(world, x + a, y + b, cars), p.name).toBe(false); expect(housed(x + a, y + b)).toBe(false); expect(seen[at], p.name).toBe(1); expect([T.Grass, T.Plaza, T.Concrete], `${p.name} ${T[world.tiles[at]]}`).toContain(world.tiles[at]); }
    for (const [n, a, b] of used) expect(near(a, b), `${p.name}: ${n}`).toBeGreaterThan(p.r + 1); for (const o of world.props) expect(near(o.x, o.y), `${p.name}: ${o.kind}`).toBeGreaterThan(p.r + 0.6); for (const w of ways) for (let j = 0; j < w.n; j++) expect(near(w.x[j], w.y[j]), p.name).toBeGreaterThan(p.r + 4);
    expect(near(Math.max(FIELD.x0, Math.min(FIELD.x1, x)), Math.max(FIELD.y0, Math.min(FIELD.y1, y)))).toBeGreaterThan(10); PROJECTS.forEach((o, j) => { if (j !== i) expect(near(o.at[0] + OX, o.at[1] + OY)).toBeGreaterThan(o.r + p.r + 1); });
  });
});

/* ---------- in town ---------- */
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
const START = momentOf(MONDAY + 24, 12); let clock = START;
const secret = (n: string) => `purse-${n}`.padEnd(24, 'x');
function town(files: { town?: string; purses?: string } = {}, at = START) {
  clock = at; const mail = new Map<string, string>(), room = new Room('a', () => {}, () => [], () => clock, () => 0.5); room.purses = new Purses(files.purses, () => clock); room.chest = new Chest(files.town, () => clock); room.keeps(); room.settle(new Accounts(undefined, async (m, c) => { mail.set(m, c); }, () => clock)); room.firms.start(files.purses); room.firms.chance = false;
  /** `days`: how often they were here lately. Without `account`: a guest. */
  const enter = async (name: string, level = 20, o: { account?: boolean; days?: number; coins?: number } = {}) => {
    const c = new Fake(); let session: string | undefined, u: Kept;
    if (o.account !== false) { const m = `${[...name].map((x) => x.charCodeAt(0)).join('')}@example.com`; await room.accounts.code(m, name); const a = room.accounts.login({ mail: m, code: mail.get(m), name, look: [] }, name); session = (a as { session: string }).session; u = room.purses.ofAccount(room.accounts.of(session)!.id); } else u = room.purses.open(secret(name));
    const today = dayOf(clock); Object.assign(u, { xp: xpFor(level), coins: o.coins ?? 50_000, hist: Array.from({ length: o.days ?? 4 }, (_, i) => [today - (o.days ?? 4) + i, 100]) });
    const hello = () => room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), ...(session && { session }), name, look: [], x: SPAWN.x, y: SPAWN.y })); hello();
    const say = (m: object, ms = 1500) => { clock += ms; room.message(c, JSON.stringify(m)); room.tick(); };
    return { c, u, name, key: room.purses.keyOf(u)!, say, hello, do: (what: string, v?: unknown) => { say({ t: 'council', do: what, v }); return c.last('council') as CouncilTold; }, told: () => c.last('council') as CouncilTold, notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | '), bye: () => room.message(c, JSON.stringify({ t: 'bye' })) };
  };
  /** To this day and hour of the six weeks. */
  const to = (term: number, day: number, hour: number) => { clock = momentOf(MONDAY + term * TERM + day, hour) + 1000; room.tick(); };
  return { room, council: room.council, enter, to, wait: (ms: number) => { clock += ms; room.tick(); } };
}
/** Somebody everybody would vote for. */
const strong = (u: Kept) => { u.power = { trust: 100 }; };
type Inside = { cands: { id: number; votes: number; k?: string; signs: string[] }[]; voted: string[]; pot: number; project: number | null; built: { p: number }[]; mayor: { k?: string; r?: number; name: string }; runs: number; asks: number[]; acting: boolean; event: [number, number] | null; park: number };
const inside = (c: unknown) => c as Inside;

test('before the first vote everything is as it was, and with nobody in town a resident becomes mayor', () => {
  const w = town(), c = inside(w.council); expect(w.council.tax).toBe(10); expect(w.council.parking).toBe(20); w.wait(1000); expect(c.mayor.r).toBeDefined(); expect(c.acting).toBe(true);
  w.to(0, 41, 21); expect(c.mayor.r).toBeDefined(); expect(c.acting).toBe(false); expect(taxFits(w.council.tax)).toBe(true); w.to(9, 3, 12); expect(c.mayor.r).toBeDefined(); expect(taxFits(w.council.tax)).toBe(true); expect(parkFits(c.park)).toBe(true);
});
test('one vote for each account, from level 10, three days here; and only sums are kept', async () => {
  const w = town(), ana = await w.enter('Ana'), guest = await w.enter('Guest', 40, { account: false }), low = await w.enter('Low', 9), fresh = await w.enter('Fresh', 40, { days: 1 }), c = inside(w.council); ana.do('vote', 1); expect(c.voted).toEqual([]);
  w.to(0, 39, 13); for (const [o, may] of [[ana, 'days'], [guest, 'account'], [low, 'level']] as const) expect(o.do('see').may).toBe(may); // two weeks later, one has to come again
  for (const o of [ana, guest, low]) o.u.hist = [1, 2, 3].map((d) => [dayOf(clock) - d, 5]); fresh.u.hist = [[dayOf(clock) - 1, 5]]; const l = ana.do('see').cands; expect(l).toHaveLength(2); expect(l.every((x) => x.res !== undefined)).toBe(true); const id = l[1].id;
  for (const o of [guest, low, fresh]) { expect(o.do('vote', id).voted).toBe(false); } expect(guest.notes()).toMatch(/сметка/); expect(low.notes()).toMatch(/ниво 10/); expect(fresh.notes()).toMatch(/3 од последните 14/); for (const v of [-1, 99, '1', null, [id], 1.5]) ana.do('vote', v); expect(c.voted).toEqual([]);
  const m = ana.do('vote', id); expect(m.voted).toBe(true); expect(c.cands.map((x) => x.votes)).toEqual([0, 1]); ana.do('vote', id); ana.do('vote', l[0].id); expect(c.cands.map((x) => x.votes)).toEqual([0, 1]); ana.bye(); ana.hello(); ana.do('vote', l[0].id); expect(c.cands.map((x) => x.votes)).toEqual([0, 1]);
  // Nobody is told how it stands, and nothing says who voted for whom
  expect(JSON.stringify(m)).not.toMatch(/votes|account:/); const file = JSON.stringify(w.council.save()); expect(file).not.toContain(ana.key); expect(c.voted).toHaveLength(1);
  w.to(0, 41, 21); const last = ana.do('see').last!; expect(last.voters).toBe(1); expect(last.rows.reduce((s, r) => s + r[1], 0)).toBe(101); expect(c.voted).toEqual([]);
});
test('a player stands with signatures and a program from the lists, wins, and what was promised holds', async () => {
  const w = town(), ana = await w.enter('Ana', 70), bo = await w.enter('Bo', 20), cane = await w.enter('Cane', 69), c = inside(w.council); strong(ana.u); ana.do('stand', [9, 15, 3]); expect(c.cands).toEqual([]);
  w.to(0, 30, 12); for (const o of [ana, bo, cane]) o.u.hist = [1, 2, 3].map((d) => [dayOf(clock) - d, 5]); w.wait(61_000);
  for (const v of [[7, 15, 3], [13, 20, 0], [9, 12, 0], [9, 45, 0], [9, 15, 99], [9, 15], [9, 15, 3, 1], 'x', null, [9, 15, '3'], [9, 15, 3.5]]) ana.do('stand', v); expect(c.cands).toEqual([]); bo.do('stand', [9, 15, 3]); expect(bo.notes()).toMatch(/ниво 69/);
  const id = ana.do('stand', [9, 15, 3]).cands[0].id; ana.do('stand', [8, 10, 1]); cane.do('stand', [12, 40, 1]); expect(c.cands).toHaveLength(2); expect(ana.told().cands[0]).toMatchObject({ name: 'Ana', me: true, tax: 9, park: 15, want: 3, signs: 0, need: 1 });
  ana.do('sign', id); expect(ana.told().cands[0].signs).toBe(0); bo.do('sign', id); bo.do('sign', id); expect(bo.told().cands[0]).toMatchObject({ signs: 1, signed: true }); bo.do('sign', c.cands[1].id);
  w.to(0, 39, 13); expect(c.cands.map((x) => x.k)).toEqual([ana.key, undefined]); // level 69 may only collect
  ana.do('back'); expect(c.cands).toHaveLength(2); bo.do('vote', id); w.to(0, 41, 21); expect(c.mayor.k).toBe(ana.key); expect(w.council.tax).toBe(9); expect(w.council.parking).toBe(15); expect(c.project).toBe(3); expect(ana.do('see').mayor).toMatchObject({ me: true, name: 'Ana', vow: { tax: 9, park: 15, want: 3 } }); expect(bo.told().mayor.me).toBeUndefined(); expect(bo.told().can).toBeUndefined();
});
/** Ana is mayor. */
async function ruled(files = {}) { const w = town(files), ana = await w.enter('Ana', 75), bo = await w.enter('Bo', 75), c = inside(w.council); strong(ana.u); w.to(0, 30, 12); ana.do('stand', [10, 20, 0]); c.cands[0].signs = ['a'.repeat(16)]; w.to(0, 41, 21); expect(c.mayor.k).toBe(ana.key); return { ...w, ana, bo, c }; }
test('the mayor sets only what the list allows, once a week, and nobody else sets anything', async () => {
  const { council, ana, bo, c, to } = await ruled(); ana.do('set', [8, 10]); expect(council.tax).toBe(10); expect(ana.notes()).toMatch(/од понеделник/); to(1, 0, 10); const had = ana.u.coins;
  for (const v of [[7, 20], [13, 20], [8, 9], [8, 41], [8.5, 20], ['8', 20], [8], [8, 20, 1], null, 8, { 0: 8, 1: 20 }]) ana.do('set', v); expect([council.tax, c.park]).toEqual([10, 20]); bo.do('set', [8, 40]); bo.do('project', 5); bo.do('event', 1); expect([council.tax, c.park, c.project]).toEqual([10, 20, 0]); expect(c.event).toBeNull();
  ana.do('set', [12, 40]); expect([council.tax, council.parking]).toEqual([12, 40]); expect(bo.notes()).toMatch(/12 %, а паркингот 40 ден/); ana.do('set', [8, 10]); expect(council.tax).toBe(12);
  for (const v of [-1, 99, '5', 0, null]) ana.do('project', v); expect(c.project).toBe(0); ana.do('project', 5); expect(c.project).toBe(5); ana.do('project', 4); expect(c.project).toBe(5); ana.do('event', 99); expect(c.event).toBeNull(); ana.do('event', 1); expect(c.event).toEqual([1, dayOf(clock) + 1]); ana.do('event', 0); expect(c.event![0]).toBe(1); expect(ana.u.coins).toBe(had); // and it brings no money
  expect(council.extra('town')).toBe(0); to(1, 1, 10); expect(council.extra('town')).toBe(0.1); expect(council.extra('taxi')).toBe(0); to(1, 2, 10); expect(council.extra('town')).toBe(0);
  to(1, 7, 10); ana.do('event', 0); to(1, 8, 10); expect(council.parking).toBe(0); to(1, 9, 10); expect(council.parking).toBe(40);
});
test('after seven days away the second takes over, and after two terms somebody else has a turn', async () => {
  const { council, ana, c, to } = await ruled(), second = ana.told().second!; expect(RESIDENTS.map((r) => r.name)).toContain(second); ana.bye(); to(1, 4, 12); expect(c.mayor.k).toBe(ana.key); to(1, 8, 12); expect(c.mayor.name).toBe(second); expect(council.tax).toBe(RESIDENTS[c.mayor.r!].tax);
  const x = await ruled(); for (const term of [1, 2]) { x.to(term, 30, 12); x.ana.u.hist = [1, 2, 3].map((d) => [dayOf(clock) - d, 5]); x.ana.do('stand', [9, 20, 1]); if (term === 1) { expect(x.c.cands).toHaveLength(1); x.c.cands[0].signs = ['a'.repeat(16)]; x.to(1, 41, 21); expect(x.c.mayor.k).toBe(x.ana.key); expect(x.c.runs).toBe(2); } else { expect(x.c.cands).toEqual([]); expect(x.ana.notes()).toMatch(/Два мандати/); } }
});

/* ---------- money ---------- */
test('gifts are taken once, never more than is missing, and whoever gave is part of it for good', async () => {
  const w = town(), ana = await w.enter('Ana', 62), bo = await w.enter('Bo', 5, { account: false, coins: 130 }), c = inside(w.council), all = () => ana.u.coins + bo.u.coins + c.pot; w.wait(1000); const p = c.project!, sum = all(); expect(p).toBe(nextProject([])); strong(ana.u); ana.u.power!.trust = 10;
  for (const v of [-100, 0, 50, 1e9, '100', null, [100]]) ana.do('give', v); expect(all()).toBe(sum); expect(ana.u.coins).toBe(50_000); expect(bo.do('give', 500).gave).toBe(0); expect(bo.notes()).toMatch(/Немаш толку/); expect(bo.do('give', 100)).toMatchObject({ gave: 100, givers: ['Bo'], many: 1, pot: 100 }); expect(all()).toBe(sum);
  ana.do('give', 500); expect(ana.told().pot).toBe(600); expect(ana.u.power!.inf).toBeGreaterThan(0.9); expect(ana.u.given!.at(-1)![1]).toBe(500); ana.do('give', 2000); expect(ana.u.coins).toBe(50_000 - (PROJECTS[p].cost - 100)); expect(c.pot).toBe(0); expect(c.project).toBeNull();
  expect(ana.told().built).toEqual([{ p, day: dayOf(clock), names: ['Ana', 'Bo'], many: 2, mine: true }]); expect(bo.u.civic).toEqual({ did: [[p, 100]] }); expect(ana.u.power!.trust).toBe(12); expect(bo.notes()).toMatch(/И ти си дел од ова/); ana.do('give', 100); expect(ana.u.coins).toBe(50_000 - (PROJECTS[p].cost - 100));
  w.wait(7 * DAY); expect(c.project).not.toBeNull(); expect(c.project).not.toBe(p); // the next week goes on by itself
});
test('another project keeps what was collected', async () => { const { ana, bo, c, to } = await ruled(); bo.do('give', 500); to(1, 0, 10); const had = c.pot; ana.do('project', 5); expect(c.pot).toBe(had); expect(had).toBeGreaterThanOrEqual(500); expect(bo.do('see').gave).toBe(500); });
test('an idea costs influence, counts for everybody, and residents follow it', async () => {
  const w = town(), ana = await w.enter('Ana', 62), bo = await w.enter('Bo', 61), c = inside(w.council); w.wait(1000); ana.u.power = { trust: 0, inf: 50 }; bo.u.power = { trust: 0, inf: 50 }; bo.do('idea', 5); expect(c.asks[5]).toBe(0); expect(bo.u.power.inf).toBe(50); ana.do('idea', 5); expect(ana.u.power.inf).toBe(50 - IDEA); expect(bo.do('see').asks[5]).toBe(1); ana.do('idea', 5); expect(c.asks[5]).toBe(1); for (const v of [99, -1, null, '5']) ana.do('idea', v); expect(ana.u.power.inf).toBe(10); expect(nextProject([1], c.asks)).toBe(5); expect(nextProject(PROJECTS.map((_, i) => i))).toBeNull();
});
test('the tax of the day goes to what is built, at the rate that is told', async () => {
  const w = town(), ana = await w.enter('Ana', 45), c = inside(w.council), day = w.room.firms.today(), f = cleanFirm({ id: 'f900', kind: 2, spot: 0, name: 4, col: 1, who: 'Ana', own: [[ana.key, 10]], p: 1, seen: 1, q: 1, rep: 1, open: day - 30, visit: day })!; w.room.firms.firms.push(f);
  w.wait(6 * HOUR); const x = f.now; expect(x.x).toBeGreaterThan(0); expect(x.x / (x.x + x.r + x.m)).toBeCloseTo(0.1, 1); ana.say({ t: 'firm', do: 'see', id: 'f900' }); expect(ana.c.last('books')!.b.rate).toBe(0.1); const had = c.pot; w.wait(16 * HOUR); expect(c.pot - had).toBeCloseTo(f.was!.x, 1);
  w.council.tax = 12; const rate = () => { const s = f.now; return s.x / (s.x + s.r + s.m); }; w.wait(24 * HOUR); expect(rate()).toBeCloseTo(0.12, 2); ana.say({ t: 'firm', do: 'see', id: 'f900' }); expect(ana.c.last('books')!.b.rate).toBe(0.12);
});

/* ---------- the files ---------- */
test('an old town and old purses load unchanged, strange things stay, and a restart changes nothing', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'council-')), files = { town: join(dir, 'town.json'), purses: join(dir, 'purses.json') }, read = () => JSON.parse(readFileSync(files.town, 'utf8')); writeFileSync(files.town, JSON.stringify({ coins: 340, from: { gifts: 50, parking: 90 }, until: 0, laps: [], levels: 1, novelty: { a: 1 } })); writeFileSync(files.purses, JSON.stringify({ someone: { coins: 77, xp: 500, drinks: [], seen: 20_800, odd: [1] } }));
  const a = await ruled(files); expect(a.room.chest.read()).toMatchObject({ coins: 340, from: { gifts: 50, parking: 90 } }); expect(a.room.purses.get('someone')).toMatchObject({ coins: 77, xp: 500 }); a.bo.do('give', 500); const s = read(); expect(s).toMatchObject({ coins: 340, levels: 1, novelty: { a: 1 } }); expect(s.council.pot).toBe(a.c.pot); expect(JSON.parse(readFileSync(files.purses, 'utf8'))[a.bo.key].civic).toEqual({ den: 500 }); expect(JSON.parse(readFileSync(files.purses, 'utf8')).someone.odd).toEqual([1]);
  s.council.later = 'x'; s.council.built.push({ p: 90, day: 5, names: [], many: 0, extra: 1 }); writeFileSync(files.town, JSON.stringify(s)); const b = town(files, clock), again = JSON.parse(JSON.stringify(b.council.save())); expect(again).toEqual(s.council); expect(inside(b.council).mayor.k).toBe(a.ana.key);
});
test('nonsense in the file does no harm', () => {
  const dir = mkdtempSync(join(tmpdir(), 'council-')), file = join(dir, 'town.json');
  for (const council of [null, 5, 'x', [], { tax: 99, park: -5, pot: -1, project: 77, mayor: { k: 'nobody', name: 'x' }, cands: [{ id: 'a' }, null], voted: 5, built: [{ p: 0 }, { p: 0 }, 7], runs: 1e9, event: [99, 1], asks: 'x', term: 1e9, last: { rows: [[1, 2]] } }]) { writeFileSync(file, JSON.stringify({ coins: 5, council })); const w = town({ town: file }), c = inside(w.council); expect([w.council.tax, w.council.parking, c.pot]).toEqual([10, 20, 0]); w.wait(1000); w.to(0, 41, 21); expect(c.mayor.r).toBeDefined(); expect(new Set(c.built.map((b) => b.p)).size).toBe(c.built.length); }
  expect(cleanCivic({ den: -5, did: [[0, 5], [1], 'x', [2, -1]] })).toEqual({ did: [[0, 5]] }); expect(cleanCivic({ den: 5, new: 1 })).toEqual({ den: 5, new: 1 }); expect(cleanCivic([])).toBeUndefined(); expect(weekOf(MONDAY)).toBe(weekOf(MONDAY + 6));
});
test('a mayor who deletes their account is followed by somebody else, and their name stays on nothing', async () => {
  const { room, ana, bo } = await ruled(), acc = [...room.accounts.list()].find((a) => a.name === 'Ana')!; ana.do('project', 0); ana.do('give', 2500); ana.do('give', 50_000); room.tick(); expect(JSON.stringify(room.council.save())).toMatch(/Ana/);
  room.erase(acc); expect(JSON.stringify(room.council.save())).not.toMatch(new RegExp(`Ana|${acc.id}`)); expect(bo.do('see').mayor.name).not.toBe('Ana');
});
