import { expect, test } from 'vitest';
import { cleanWork } from '../server/career.js';
import type { Kept } from '../server/purse.js';
import { Purses } from '../server/purse.js';
import { Room } from '../server/room.js';
import { CAREERS, RANKS, TRADES, WAGE_MIN, type CareerTold } from '../shared/careers.js';
import { parkedCars, SHOWN } from '../shared/cars.js';
import { BED, CROP, FLOW, FROGS, fromField, handAt, HOLES, PADDY, planted, PLANTS, reapGrade, SHED, SHED_AT, SHEAVES, SLOW, STAGES, STRIPS, SWEEP, WEEDS, waterGrade, WORTH } from '../shared/field.js';
import { frontOf, SPOTS } from '../shared/firms.js';
import { heightAt } from '../shared/heights.js';
import { doorSpot, homeAt, PLACES } from '../shared/homes.js';
import { ASKERS } from '../shared/streets.js';
import { xpFor } from '../shared/levels.js';
import { MAP, type Player, type ServerMsg } from '../shared/protocol.js';
import { RAILS } from '../shared/south.js';
import { housed, stuck } from '../shared/solid.js';
import { up } from '../shared/ponikva.js';
import { COUNTERS, inShop, SHOPS, type Duty } from '../shared/trade.js';
import { ways } from '../shared/traffic.js';
import { STATIONS } from '../shared/wreck.js';
import { buildWorld, H, idx, OX, OY, SPAWN, T, W } from '../shared/world.js';

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
type Task = Extract<Duty, { c: 'field' }>; const secret = (n: string) => `purse-${n}`.padEnd(24, 'x'), K = CAREERS.indexOf('rice'), S = SHOPS.field;
function town() {
  let clock = Date.UTC(2026, 11, 30, 9), seed = 7; const dice = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return ((seed >> 8) % 100_000) / 100_000; };
  const room = new Room('a', () => {}, () => [], () => clock, dice), wait = (s: number) => { for (let i = 0; i < Math.round(s * 20); i++) { clock += 50; room.drive(); } }; room.purses = new Purses(undefined, () => clock); room.firms.start(); room.goods.start(); room.goods.paddy.step();
  const enter = (name: string, rank = 1, level = 20) => {
    const c = new Fake(), u: Kept = room.purses.open(secret(name)); u.xp = xpFor(level); if (rank > 1) u.work = cleanWork({ on: [K], r: CAREERS.map((_, i) => (i === K ? rank : 0)), s: CAREERS.map((_, i) => (i === K ? RANKS[rank - 1] * 100 : 0)) }); const hello = (more = {}) => room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [], x: S.x, y: S.y, dir: 0, ...more })); hello();
    const say = (m: object) => room.message(c, JSON.stringify(m)), all = <X extends ServerMsg['t']>(t: X) => c.got.filter((m) => m.t === t) as Extract<ServerMsg, { t: X }>[], id = all('welcome')[0].id, duty = () => all('trade').filter((m) => 'n' in m).at(-1) as Task & { n: number }, act = (what: string, more = {}) => say({ t: 'trade', c: 'field', do: what, n: duty()?.n, ...more });
    const ready = () => { for (let i = 0; i < 400 && duty().wait !== undefined; i++) wait(0.1); expect(duty().task).toBeDefined(); };
    const row = (good = true) => { const n = duty().n; for (let i = 0; i < 60 && duty().n === n && duty().task; i++) { const q = duty().task!.now; wait(0.2);
      if (q.k === 'plant') { let s = (q.at + 200) / 1000, w = 0; const free = q.holes.filter((_, k) => !q.done.includes(k)), hit = () => Math.min(...free.map((h) => Math.abs(h - handAt(s)))); while ((good ? hit() > 0.02 : hit() < 0.095) && w < 4) { s += 0.05; w += 0.05; } wait(w); act('hit', { s }); }
      else if (q.k === 'water') { act('down'); const s = (good ? q.line : 0.1) / FLOW; wait(s); act('up', { s }); } else if (q.k === 'weed') act('part', { i: good ? q.weeds[0] : Array.from({ length: PLANTS }, (_, k) => k).find((k) => !q.weeds.includes(k))! }); else act('wipe', { o: good ? q.left : [...q.frogs, ...q.left] }); } };
    return { c, u, id, hello, say, all, duty, act, ready, row, me: () => room.players().find((p) => p.id === id) as Player, go: (x: number, y: number) => say({ t: 'move', x, y, d: 0, m: false }), graded: () => all('graded') as Extract<CareerTold, { t: 'graded' }>[], notes: () => all('note').map((m) => m.text).join(' | '), take: () => { act('take'); ready(); } };
  };
  return { room, wait, enter, paddy: room.goods.paddy, now: () => clock, jump: (ms: number) => { clock += ms; } };
}

test('the small games: what is great, good, poor and lost', () => {
  expect(handAt(0)).toBe(0); expect(handAt(SWEEP / 2)).toBeCloseTo(1); expect(handAt(SWEEP)).toBeCloseTo(0); const s = (x: number) => (x * SWEEP) / 2; expect(planted(s(0.31), [0.1, 0.3], [])).toEqual({ i: 1, g: 0 }); expect(planted(s(0.31), [0.1, 0.3], [1]).g).toBe(3); expect(planted(s(0.35), [0.1, 0.3], []).g).toBe(1); expect(planted(s(0.38), [0.1, 0.3], []).g).toBe(2);
  expect([0.6, 0.68, 0.75, 0.95].map((v) => waterGrade(v, 0.6))).toEqual([0, 1, 2, 3]); expect(waterGrade(0.66, 0.6, 1.35)).toBe(0); expect([0, 2, 6, 20].map((n) => reapGrade(n, 0))).toEqual([0, 1, 2, 3]); expect(reapGrade(0, 1)).toBe(1); expect(reapGrade(20, 2)).toBe(3); expect([PLANTS, SHEAVES]).toEqual([BED.cols * BED.rows, CROP.cols * CROP.rows]); expect(TRADES.find((t) => t.c === K)).toMatchObject({ from: 10 }); expect(WORTH).toHaveLength(4); expect(WEEDS + FROGS).toBeLessThan(20); expect(HOLES).toBe(5);
});
test('a whole season by hand: every stage pays as work does, everybody sees the field change, and rice gets cheaper', () => {
  const w = town(), a = w.enter('Ana'), had = a.u.coins, t = w.now(); a.take(); expect(a.me().trade).toBe('field'); for (let i = 0; i < STRIPS * STAGES.length; i++) { a.ready(); expect(a.duty().task!.steps).toEqual([STAGES[Math.floor(i / STRIPS)]]); a.row(); expect(a.graded()).toHaveLength(i + 1); expect(a.graded().at(-1)!.g, STAGES[Math.floor(i / STRIPS)]).toBe(0); }
  expect(w.paddy).toMatchObject({ s: 0, n: 0, r: 1, reaped: 1 }); const seen = a.all('field').map((m) => m.s * 10 + m.n); expect(seen).toContain(35); expect(new Set(seen).size).toBe(32); const min = (w.now() - t) / 60_000; expect(a.u.coins - had).toBeLessThanOrEqual(WAGE_MIN[0] * 1.4 * 1.6 * (min + 0.5) + 200); expect(a.graded().every((g) => g.c === K)).toBe(true);
});
test('bad rows do not help the field, more rank means more rows, and a browser cannot lie about time', () => {
  const w = town(), a = w.enter('Ana', 3), n = () => w.paddy.n; a.take(); expect(new Set(a.duty().task!.steps).size).toBe(3); for (let i = 0; i < 4; i++) { const was = n(); a.ready(); a.row(false); const g = a.graded().at(-1)!.g; expect(g).toBeGreaterThan(1); expect(n() - was).toBe(g < 3 ? 1 : 0); }
  const b = w.enter('Bo'); w.paddy.s = 1; w.paddy.n = 0; b.take(); expect(b.duty().task!.now.k).toBe('water'); const line = (b.duty().task!.now as { line: number }).line; b.act('down'); w.wait(0.3); b.act('up', { s: line / FLOW }); expect(b.graded().at(-1)!.g).toBeGreaterThan(1); b.ready(); b.act('down'); w.wait(6); expect(b.graded().at(-1)!.g).toBe(3); for (const m of [{ do: 'part', i: -1 }, { do: 'wipe', o: 'x' }, { do: 'hit', s: NaN }, { do: 'done' }, { do: 'give' }, {}]) b.act((m as { do: string }).do, m);
});
test('residents go on slowly, also while nobody looks, and their harvest moves no price', () => {
  const w = town(); w.jump(SLOW * 3 + 5000); w.paddy.step(); expect([w.paddy.s, w.paddy.n]).toEqual([0, 3]); w.jump(SLOW * STRIPS * STAGES.length); w.paddy.step(); expect([w.paddy.s, w.paddy.n, w.paddy.reaped]).toEqual([0, 3, 0]); w.jump(SLOW * 30); w.paddy.step(); expect(w.paddy).toMatchObject({ s: 0, n: 1, r: 1, reaped: 0 });
});
test('one job at a time: only from the level on, free hands, close to the field; prison ends it without a mark', () => {
  const w = town(), young = w.enter('De', 1, 9); young.act('take'); expect(young.me().trade).toBeUndefined(); expect(young.notes()).toMatch(/ниво 10/); const a = w.enter('Ana'); a.go(S.x - 40, S.y); a.act('take'); expect(a.me().trade).toBeUndefined(); a.go(S.x, S.y); a.take(); a.say({ t: 'trade', c: 'mechanic', do: 'take' }); expect(a.me().trade).toBe('field'); expect((w.room as any).kitchen.h.busy).toBeDefined(); a.say({ t: 'home', do: 'buy', id: 0, v: [60_000, 0] }); expect((w.room as any).homes.h.busy(a.id)).toBe(true); expect((w.room as any).events.h.busy(a.id)).toBe(true); expect((w.room as any).careers.busy(a.id)).toBe(false); a.act('part', { i: 0 }); a.act('down'); a.act('hit', { s: 0.2 }); expect((w.room as any).careers.busy(a.id)).toBe(true);
  const n = a.graded().length; (w.room as any).law.h.stop(a.id); w.wait(0.2); expect(a.me().trade).toBeUndefined(); expect(a.graded()).toHaveLength(n); a.take(); a.go(S.x + 40, S.y); w.wait(0.2); expect(a.me().trade).toBeUndefined(); expect(a.graded()).toHaveLength(n); a.go(S.x, S.y); a.take(); a.hello({ again: true }); w.wait(0.2); expect(a.duty().n).toBeGreaterThan(0);
});

test('field and shed stand on free ground one can walk to, away from everything else', () => {
  const world = buildWorld(), cars = [...parkedCars(), ...SHOWN], seen = new Uint8Array(W * H), q = [idx(Math.floor(SPAWN.x), Math.floor(SPAWN.y))]; seen[q[0]] = 1; while (q.length) { const k = q.pop()!, x = k % W, y = (k - x) / W; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, n = idx(X, Y); if (X < 0 || Y < 0 || X >= W || Y >= H || seen[n] || world.walking[n]) continue; seen[n] = 1; q.push(n); } }
  const spots: [number, number][] = [[SHED_AT.x, SHED_AT.y], [S.boss.x, S.boss.y]]; for (let x = PADDY.x0 - 1; x <= PADDY.x1 + 1; x += 0.5) for (let y = PADDY.y0 - 1; y <= PADDY.y1 + 1; y += 0.5) spots.push([x + OX, y + OY]); const line = (x: number, y: number, p: readonly (readonly number[])[]) => { let d = 1e9; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, e] = p[i], t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2 || 1))); d = Math.min(d, Math.hypot(a + (c - a) * t - x, b + (e - b) * t - y)); } return d; };
  for (const [x, y] of spots) {
    const at = `${x - OX},${y - OY}`; expect(stuck(world, x, y, cars), at).toBe(false); expect(housed(x, y), at).toBe(false); expect(seen[idx(Math.floor(x), Math.floor(y))], at).toBe(1); expect(up(x)).toBe(false); expect(homeAt(x, y, 2)).toBe(-1); expect([T.Grass, T.Gravel], at).toContain(world.tiles[idx(Math.floor(x), Math.floor(y))]);
    for (const c of cars) expect(Math.hypot(c.x - x, c.y - y), at).toBeGreaterThan(3); for (const w of ways) for (let j = 0; j < w.n; j += 2) if (Math.abs(w.x[j] - x) < 9) expect(Math.hypot(w.x[j] - x, w.y[j] - y), `${at} on a street`).toBeGreaterThan(4); for (const p of RAILS) expect(line(x - OX, y - OY, p), `${at} on the rails`).toBeGreaterThan(3);
    for (const p of world.props) if (Math.abs(p.x - x) < 5) expect(Math.hypot(p.x - x, p.y - 0.45 - y), `${at} ${p.kind}`).toBeGreaterThan(2); for (const t of world.tables) if (Math.abs(t.x - x) < 5) expect(Math.hypot(t.x - x, t.y - y), at).toBeGreaterThan(3); for (const a of ASKERS) expect(Math.hypot(a.x - x, a.y - y)).toBeGreaterThan(8); for (const s of STATIONS) expect(Math.hypot(s.x - x, s.y - y)).toBeGreaterThan(20);
    SPOTS.forEach((l, k) => l.forEach((_, i) => { const f = frontOf(k, i)!; expect(Math.hypot(f.x - x, f.y - y)).toBeGreaterThan(20); })); PLACES.forEach((_, i) => { const d = doorSpot(i); expect(Math.hypot(d.x - x, d.y - y), at).toBeGreaterThan(8); }); for (const c of COUNTERS) if (c !== 'field') expect(Math.hypot(SHOPS[c].x - x, SHOPS[c].y - y)).toBeGreaterThan(20);
  }
  expect(stuck(world, SHED.x + OX, SHED.y + OY)).toBe(true); for (let g = 0; g < 40; g++) { const a = (g / 40) * Math.PI * 2, r = 1 / Math.max(Math.abs(Math.cos(a)) / (SHED.w + 0.45), Math.abs(Math.sin(a)) / (SHED.d + 0.45)); expect(stuck(world, SHED.x + OX + Math.cos(a) * r, SHED.y + OY + Math.sin(a) * r, cars)).toBe(false); }
  const h = [[PADDY.x0, PADDY.y0], [PADDY.x1, PADDY.y0], [PADDY.x0, PADDY.y1], [PADDY.x1, PADDY.y1]].map(([x, y]) => heightAt(x + OX, y + OY)); expect(Math.max(...h) - Math.min(...h)).toBeLessThan(0.5); expect(inShop('field', SHED_AT)).toBe(false); expect(fromField(SHED_AT.x, SHED_AT.y)).toBeGreaterThan(1.5); expect(inShop('field', S)).toBe(true);
});
