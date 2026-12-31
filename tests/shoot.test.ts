import { expect, test } from 'vitest';
import { cleanWork } from '../server/career.js';
import type { Kept } from '../server/purse.js';
import { Room } from '../server/room.js';
import { GROUP } from '../shared/calendar.js';
import { CAREERS, RANKS, TRADES, type CareerTold } from '../shared/careers.js';
import type { Job } from '../shared/jobs.js';
import { LEVELS, LIVE, nextOpens, OPENS } from '../shared/levels.js';
import { SHOT } from '../shared/photo.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { AIM, ASKS, framed, hidden, MODELS, offOf, ORDERS, PEOPLE, PLACES, REST, timed, turnOf, YES, type Shot } from '../shared/shoot.js';
import { OUTLINES, within } from '../shared/solid.js';
import { blocked, buildWorld, idx, OX, OY, SPAWN, T, TOWN, W } from '../shared/world.js';

const at = (iso: string) => Date.parse(`${iso}+01:00`), P = CAREERS.indexOf('photo'), secret = (n: string) => `purse-${n}`.padEnd(24, 'x');
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
function town(start = at('2027-02-03T12:00:00'), dice = 0.5) {
  let clock = start; const room = new Room('a', () => {}, () => [], () => clock, () => dice), run = (ms: number) => { const by = ms > 20_000 ? 500 : 50; for (let i = 0; i < ms; i += by) { clock += by; room.drive(); } };
  const enter = (name: string, level = 8, rank = 0) => {
    const c = new Fake(), u: Kept = room.purses.open(secret(name)); u.xp = LEVELS[level - 1]; if (rank) u.work = cleanWork({ on: [P], r: CAREERS.map((_, i) => (i === P ? rank : 0)), s: CAREERS.map((_, i) => (i === P ? RANKS[rank - 1] * 100 : 0)) });
    room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [] })); const say = (m: object, ms = 1100) => { clock += ms; room.message(c, JSON.stringify(m)); }, id = c.last('welcome')!.id;
    const a = { c, u, id, say, go: (x: number, y: number) => say({ t: 'move', x, y, d: 0, m: false }), start: (k: string) => say({ t: 'shoot', do: 'start', k }), shot: () => (c.got.filter((m) => m.t === 'shoot' && 'shot' in m).at(-1) as { shot: Shot | null } | undefined)?.shot ?? null, job: () => c.last('job')?.job as Job | null, p: () => room.players().find((p) => p.id === id)!,
      notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])), graded: () => c.got.filter((m) => m.t === 'graded') as Extract<CareerTold, { t: 'graded' }>[], /** a picture this far beside it */ snap: (off = 0, s?: number, ms = 1100) => { const q = a.shot() ?? { x: PLACES[0].at[0] + OX, y: PLACES[0].at[1] + OY }, p = a.p(), w = Math.atan2(q.y - p.y, q.x - p.x) + off; say({ t: 'shoot', do: 'take', dx: Math.cos(w), dy: Math.sin(w), ...(s !== undefined && { s }) }, ms); },
      /** waits until they smile, and that long after */ smile: (late = 0) => { const n = c.got.length; for (let i = 0; i < 400 && !c.got.slice(n).some((m) => m.t === 'shoot' && 'shot' in m && m.shot?.smile !== undefined); i++) run(50); run(a.shot()!.smile! + late - 50); a.snap(0, late, 50); } }; return a;
  };
  return { room, enter, run, now: () => clock };
}

/* ---------- the rules ---------- */
test('the frame and the second, on both sides of every edge', () => {
  expect([0.11, 0.13, 0.29, 0.31, 0.54, 0.56].map(framed)).toEqual([0, 1, 1, 2, 2, null]); expect([-390, 410, -990, 1010, 1990, -2010].map(timed)).toEqual([0, 1, 1, 2, 2, null]);
  const me = { x: 0, y: 0 }; expect(offOf(me, 0, -1, { x: 0, y: -5 })).toBeCloseTo(0); expect(offOf(me, 1, 0, { x: 0, y: 5 })).toBeCloseTo(Math.PI / 2); expect(offOf(me, -1, 0.01, { x: -5, y: -0.05 })).toBeLessThan(0.03); expect(turnOf(me, 0, -1, { x: 5, y: -5 })).toBeGreaterThan(0); expect(turnOf(me, 0, -1, { x: -5, y: -5 })).toBeLessThan(0);
  expect(hidden(me, { x: 10, y: 0 }, [{ x: 5, y: 0.3 }])).toBe(true); expect(hidden(me, { x: 10, y: 0 }, [{ x: 5, y: 0.6 }, { x: 12, y: 0 }, { x: -3, y: 0 }])).toBe(false);
});
test('every place has a good spot that can be reached; everybody of the town can be photographed, with their wish behind them', () => {
  const w = buildWorld(), seen = new Uint8Array(w.tiles.length), q = [idx(Math.floor(SPAWN.x), Math.floor(SPAWN.y))]; seen[q[0]] = 1; for (let i = 0; i < q.length; i++) { const x = q[i] % W, y = (q[i] - x) / W; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = idx(x + a, y + b); if (seen[k] || x + a < TOWN.x + 20 || x + a > TOWN.x + 440 || y + b < TOWN.y + 5 || y + b > TOWN.y + 500 || blocked(w, x + a + 0.5, y + b + 0.5)) continue; seen[k] = 1; q.push(k); } }
  const ok = (x: number, y: number) => !blocked(w, x, y) && !!seen[idx(Math.floor(x), Math.floor(y))] && w.tiles[idx(Math.floor(x), Math.floor(y))] !== T.Road, clear = (a: { x: number; y: number }, b: { x: number; y: number }, size: number) => { const d = Math.hypot(b.x - a.x, b.y - a.y); for (let s = 0.5; s < d - size; s += 0.5) if (OUTLINES.some((o) => within(a.x + ((b.x - a.x) * s) / d - OX, a.y + ((b.y - a.y) * s) / d - OY, o))) return false; return true; };
  for (const p of PLACES) { const from = { x: p.stand[0] + OX, y: p.stand[1] + OY }, to = { x: p.at[0] + OX, y: p.at[1] + OY }, d = Math.hypot(from.x - to.x, from.y - to.y); expect(ok(from.x, from.y), p.name).toBe(true); expect(d, p.name).toBeGreaterThan(p.near); expect(d).toBeLessThan(p.far); expect(clear(from, to, p.size), p.name).toBe(true); expect(hidden(from, to, MODELS, p.size), p.name).toBe(false); }
  for (const m of MODELS) { expect(ok(m.x, m.y), m.name).toBe(true); const back = { x: PLACES[m.wish].at[0] + OX, y: PLACES[m.wish].at[1] + OY }, l = Math.hypot(m.x - back.x, m.y - back.y); let good = 0; for (let d = 2; d < 8; d += 0.5) for (let k = -4; k <= 4; k++) { const a = Math.atan2(m.y - back.y, m.x - back.x) + k * 0.1, x = m.x + Math.cos(a) * d, y = m.y + Math.sin(a) * d; if (ok(x, y) && offOf({ x, y }, m.x - x, m.y - y, back) < AIM.wide) good++; } expect(good, `${m.name}, ${l}`).toBeGreaterThan(5); }
});
test('the career is there from level 8, and nothing is promised that is missing', () => {
  const t = TRADES.find((q) => q.c === P)!; expect(t).toMatchObject({ name: 'Фотограф', from: 8 }); expect(LIVE.has(6)).toBe(true); expect(OPENS.filter((o) => o.release === 6).map((o) => [o.level, o.text])).toEqual([[8, 'Фотограф'], [ORDERS, 'Портрети по нарачка']]); expect(nextOpens(30, 9).map((o) => o.text)).not.toContain('Свој мал настан');
});

/* ---------- in town ---------- */
test('a place: at the right distance and in the middle, paid by the career, then the next one', () => {
  const { enter } = town(), low = enter('Niko', 7); low.start('place'); expect(low.job()).toBeNull(); expect(low.notes().at(-1)).toContain('ниво 8');
  const a = enter('Ana'); a.start('smile'); expect(a.job()).toBeNull(); expect(a.notes().at(-1)).toMatch(/второто звање/); a.start('place'); const q = a.shot()!, j = a.job()!; expect(q.kind).toBe('place'); expect(j.k).toBe('photo'); expect(a.p().job).toEqual({ k: 'photo' }); expect(a.u.work!.r[P]).toBe(1);
  a.snap(); expect(a.graded()).toHaveLength(0); expect(a.notes().at(-1)).toMatch(/Предалеку/); a.go(j.x, j.y); a.snap(0.8); expect(a.graded()).toHaveLength(0); const had = a.u.coins; a.snap(0.05, undefined, 60_000); expect(a.graded().at(-1)).toMatchObject({ c: P, g: 0, den: Math.round(0.8 * 100 * 1.4) }); expect(a.u.coins).toBe(had + 112);
  expect(a.shot()!.name).not.toBe(q.name); a.go(a.job()!.x, a.job()!.y); a.snap(0.2); expect(a.graded().at(-1)!.g).toBe(1); a.go(a.job()!.x, a.job()!.y); a.snap(-0.4); expect(a.graded().at(-1)!.g).toBe(2); a.say({ t: 'quit' }); expect(a.job()).toBeNull(); expect(a.shot()).toBeNull(); expect(a.p().job).toBeUndefined();
});
test('somebody in front costs a grade', () => { const { enter } = town(), a = enter('Ana'), b = enter('Bojan'); a.start('place'); const q = a.shot()!, j = a.job()!; a.go(j.x, j.y); b.go(j.x + (q.x - j.x) * 0.3, j.y + (q.y - j.y) * 0.3); a.snap(); expect(a.graded().at(-1)).toMatchObject({ g: 1 }); });
test('a smile: the right second counts, and a browser cannot say it was in time', () => {
  const { enter, run } = town(), a = enter('Ana', 9, 2), near = () => { const q = a.shot()!; a.go(q.x, q.y + 4); }; a.start('smile'); expect(a.shot()!.smile).toBeUndefined(); near(); a.snap(); expect(a.graded()).toHaveLength(0); a.smile(100); expect(a.graded().at(-1)!.g).toBe(0);
  near(); a.smile(-700); expect(a.graded().at(-1)!.g).toBe(1); near(); a.smile(1500); expect(a.graded().at(-1)!.g).toBe(2);
  near(); for (let i = 0; i < 100 && a.shot()!.smile === undefined; i++) run(50); run(a.shot()!.smile! + 1500); a.snap(0, 0, 50); expect(a.graded().at(-1)!.g).toBe(2); // says: exactly then
  near(); for (let i = 0; i < 100 && a.shot()!.smile === undefined; i++) run(50); run(a.shot()!.smile! + 800); a.snap(0, 350, 50); expect(a.graded().at(-1)!.g).toBe(0); // a slow line
});
test('the exam for the second rank asks for smiles before one may work with them', () => {
  const { enter } = town(), a = enter('Ana', 9, 1); a.u.work!.s[P] = 800; a.say({ t: 'career', do: 'exam', c: P }); a.start('smile'); for (let i = 0; i < 3; i++) { const q = a.shot()!; a.go(q.x, q.y + 4); a.smile(0); } expect(a.graded().at(-1)!.up).toBe(2); expect(a.u.work!.r[P]).toBe(2); expect(a.shot()!.kind).toBe('smile');
});
test('a portrait needs a yes: no pay without it, once in ten minutes, and the one asked may change their mind', () => {
  const { enter, run } = town(), a = enter('Ana', 12, 3), b = enter('Bojan', 1), ask = () => a.say({ t: 'shoot', do: 'ask', id: b.id }), asked = () => b.c.got.filter((m) => m.t === 'shoot' && 'ask' in m).length; b.go(a.p().x + 5, a.p().y); a.start('face'); expect(a.shot()).toBeNull();
  ask(); expect(asked()).toBe(1); expect(a.shot()).toBeNull(); const had = a.u.coins; a.say({ t: 'shoot', do: 'take', dx: 1, dy: 0 }); expect(a.u.coins).toBe(had); expect(a.graded()).toHaveLength(0); b.say({ t: 'shoot', do: 'no' }); expect(a.notes().at(-1)).toMatch(/не сака/); ask(); expect(asked()).toBe(1);
  run(REST); ask(); expect(asked()).toBe(2); run(ASKS + 500); b.say({ t: 'shoot', do: 'yes' }); expect(a.shot()).toBeNull(); // too late
  ask(); b.say({ t: 'shoot', do: 'yes' }); expect(a.shot()).toMatchObject({ kind: 'face', who: b.id }); expect(a.job()!.left).toBeLessThanOrEqual(YES); b.go(a.p().x + 3, a.p().y); a.snap(0.05); expect(a.graded().at(-1)).toMatchObject({ g: 0, den: Math.round(125 * 1.4) }); expect(b.notes().at(-1)).toMatch(/портрет од тебе/); expect(a.job()).toBeNull(); ask(); expect(asked()).toBe(3);
  run(REST + 1000); ask(); b.say({ t: 'shoot', do: 'yes' }); b.say({ t: 'shoot', do: 'no' }); expect(a.shot()).toBeNull(); expect(a.job()).toBeNull(); b.say({ t: 'shoot', do: 'yes' }); expect(a.shot()).toBeNull(); expect(a.graded()).toHaveLength(1);
});
test('a portrait of the same person from two windows is not another person, and below rank 3 there is none', () => { const { enter } = town(), a = enter('Ana', 12, 2), b = enter('Bojan', 1); a.say({ t: 'shoot', do: 'ask', id: b.id }); a.say({ t: 'shoot', do: 'ask', id: a.id }); a.say({ t: 'shoot', do: 'ask', id: 7 }); expect(b.c.got.some((m) => m.t === 'shoot')).toBe(false); expect(a.notes().at(-1)).toMatch(/третото/); });
test('an order has a wish: without it in the picture nothing is taken', () => {
  const { enter } = town(), a = enter('Ana', 17, 1); enter('Eva', 16, 1).start('order'); a.start('order'); const q = a.shot()!; expect(q.behind).toBeDefined(); const w = Math.atan2(q.behind!.y - q.y, q.behind!.x - q.x); a.go(q.x + Math.cos(w) * 3, q.y + Math.sin(w) * 3); a.smile(0); expect(a.graded()).toHaveLength(0); expect(a.notes().at(-1)).toMatch(/позади/);
  a.go(q.x - Math.cos(w) * 4, q.y - Math.sin(w) * 4); for (let i = 0; i < 3 && !a.graded().length; i++) a.smile(0); expect(a.graded().at(-1)).toMatchObject({ g: 0 });
});
test('the person with the press shirt begins at the second rank, and free pictures pay as before', () => {
  const { enter } = town(), a = enter('vkr', 1), b = enter('Bojan', 1); expect(a.u.work?.r[P] ?? 0).toBe(0); b.go(a.p().x + 4, a.p().y); const had = a.u.coins; a.say({ t: 'deed', what: 'photo', dx: 1, dy: 0 }); expect(a.u.coins).toBe(had + SHOT.den); a.say({ t: 'deed', what: 'photo', dx: 1, dy: 0 }); expect(a.u.coins).toBe(had + SHOT.den);
  a.start('smile'); expect(a.u.work!.r[P]).toBe(2); expect(a.shot()!.kind).toBe('smile'); const c = enter('Cane', 9, 1), was = c.u.coins; b.go(c.p().x + 4, c.p().y); c.say({ t: 'deed', what: 'photo', dx: 1, dy: 0 }); expect(c.u.coins).toBe(was);
});
test('fireworks and evenings: one picture each, for everybody who is there, also at level 1', () => {
  const stand: [number, number] = [1.5 + OX, -64.8 + OY], { enter, run, now } = town(at('2026-12-31T20:59:50')), a = enter('Ana', 1); a.go(...stand); a.snap(); expect(a.graded()).toHaveLength(0); run(at('2026-12-31T21:00:05') - now()); a.snap(1); expect(a.notes().at(-1)).toMatch(/Насочи/); a.snap(0.02); expect(a.graded()).toHaveLength(1); expect(a.graded()[0]).toMatchObject({ c: P, g: 0 }); expect(a.u.work?.r[P] ?? 0).toBe(0); a.snap(); a.snap(); expect(a.graded()).toHaveLength(1);
  run(at('2026-12-31T21:30:03') - now()); a.snap(); expect(a.graded()).toHaveLength(2); expect(a.graded()[1].den).toBe(210); expect(a.u.now!.e! & (1 << 9)).toBeTruthy();
  const s = town(at('2027-02-03T20:02:10')), b = s.enter('Bojan', 9, 1); b.go(...stand); b.snap(); expect(b.graded()).toHaveLength(1); s.run(120_000); b.snap(); expect(b.graded()).toHaveLength(1); s.run(at('2027-02-03T20:05:05') - s.now()); b.snap(); expect(b.graded()).toHaveLength(2);
});
test('the picture of everybody before midnight: once, by level 1, when they smile', () => {
  const { enter, run } = town(at('2026-12-31T23:22:00')), a = enter('Ana', 1); a.say({ t: 'event', do: 'take', r: 6 }); expect(a.shot()).toMatchObject({ kind: 'group' }); const j = a.job()!; a.go(j.x, j.y); expect(blocked(buildWorld(), j.x, j.y)).toBe(false); expect(Math.hypot(j.x - OX - GROUP[0], j.y - OY - GROUP[1])).toBeGreaterThan(PEOPLE.near); a.smile(50); expect(a.graded().at(-1)).toMatchObject({ c: P, g: 0 }); expect(a.job()).toBeNull(); a.say({ t: 'event', do: 'take', r: 6 }); expect(a.shot()).toBeNull(); expect(a.notes().at(-1)).toMatch(/веќе/);
  const b = enter('Bojan', 1); b.say({ t: 'event', do: 'take', r: 6 }); run(25 * 60_000); expect(b.job()).toBeNull();
});
test('rubbish from a browser does nothing', () => { const { enter } = town(), a = enter('Ana', 20, 3); for (const m of [{}, { do: 'take' }, { do: 'take', dx: 'x', dy: null }, { do: 'take', dx: 0, dy: 0 }, { do: 'start', k: 'gold' }, { do: 'ask' }, { do: 'yes' }, { do: 'no' }]) a.say({ t: 'shoot', ...m }); expect(a.graded()).toHaveLength(0); a.start('place'); a.say({ t: 'shoot', do: 'take', dx: 1e999, dy: 1 }); a.say({ t: 'shoot', do: 'take', dx: 1, dy: 0, s: 'now' }); expect(a.graded()).toHaveLength(0); });
