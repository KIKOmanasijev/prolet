import { expect, test } from 'vitest';
import { Room } from '../server/room.js';
import { WOOD as ARMS } from '../shared/bag.js';
import { AGAIN, BEATS, doorAt, DOORS, EMBERS, evening, eveningOf, FIRES, FULL, gifts, HOLDS, left, LASTS, PIECE, season, SONG, stepOf, tonight, WOOD } from '../shared/koleda.js';
import { MAP, type Player, type ServerMsg } from '../shared/protocol.js';
import { housed } from '../shared/solid.js';
import { blocked, buildWorld, H, OX, OY, TOWN, W } from '../shared/world.js';

const at = (iso: string) => Date.parse(`${iso}+01:00`), S = 1000;
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
let clock = 0;
function town() {
  const room = new Room('a', () => {}, () => [], () => clock, () => 0.5), inside = (room as unknown as { locals: Map<string, { p: Player; purse: { coins: number } }> }).locals;
  return { room, inside, enter: (name: string) => {
    const c = new Fake(); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: `purse-${name}`.padEnd(24, 'x'), name, look: [] }));
    const id = (c.got.find((m) => m.t === 'welcome') as Extract<ServerMsg, { t: 'welcome' }>).id, say = (m: object, ms = 600) => { clock += ms; room.message(c, JSON.stringify(m)); }, all = () => c.got.flatMap((m) => (m.t === 'koleda' ? [m] : []));
    // Nobody can be somewhere else at once: a long time passes on the way
    return { c, id, say, go: ([x, y]: [number, number]) => { inside.get(id)!.p.x = x + OX; inside.get(id)!.p.y = y + OY; }, does: (d: string, hits?: number, ms = 600) => say({ t: 'koleda', do: d, hits }, ms), hand: () => inside.get(id)!.p.hand ?? 0, coins: () => inside.get(id)!.purse.coins, last: <K extends string>(k: K) => all().filter((m) => k in m).at(-1) as Record<K, never> | undefined };
  } };
}

test('from the days before New Year until Christmas, the doors only after dark', () => {
  expect(['2026-12-27T23:59', '2026-12-28T00:00', '2027-01-07T23:59', '2027-01-08T00:00', '2026-07-01T20:00'].map((d) => season(at(`${d}:00`)))).toEqual([false, true, true, false, false]);
  expect(['2026-12-30T16:59', '2026-12-30T17:00', '2026-12-31T01:59', '2026-12-31T02:00'].map((d) => evening(at(`${d}:00`)))).toEqual([false, true, true, false]);
  expect(['2027-01-04T23:00', '2027-01-05T17:00', '2027-01-06T01:00', '2027-01-06T18:00'].map((d) => tonight(at(`${d}:00`)))).toEqual([false, true, true, false]);
  expect(eveningOf(at('2026-12-30T17:00:00'))).toBe(eveningOf(at('2026-12-31T01:30:00'))); expect(eveningOf(at('2026-12-31T17:00:00'))).toBe(eveningOf(at('2026-12-30T17:00:00')) + 1);
  expect(left(20, 5 * LASTS)).toBe(15); expect(left(20, 99 * LASTS)).toBe(EMBERS); expect(gifts(6, 2, true, 1).den).toBe(2 * gifts(6, 2, false, 1).den); expect(gifts(3, 0, false, 0).item).toBeUndefined();
});
test('one can walk to every fire, piece of wood and door, and nothing stands in a fire', () => {
  const w = buildWorld(), seen = new Uint8Array(W * H), q = [[OX - 6, OY - 6]]; seen[q[0][1] * W + q[0][0]] = 1;
  for (let i = 0; i < q.length; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = q[i][0] + a, y = q[i][1] + b; if (x < 0 || y < 0 || x > OX + 188 || y > TOWN.y + 560 || seen[y * W + x] || blocked(w, x + 0.5, y + 0.5)) continue; seen[y * W + x] = 1; q.push([x, y]); }
  const free = ([x, y]: [number, number]) => !!seen[Math.floor(y + OY) * W + Math.floor(x + OX)] && !blocked(w, x + OX, y + OY) && !housed(x + OX, y + OY);
  expect(WOOD.filter((p) => !free(p))).toEqual([]); expect(DOORS.map((_, i) => stepOf(i)).filter((p) => !free(p))).toEqual([]);
  for (const f of FIRES) for (let a = 0; a < 6.28; a += 0.3) for (const r of [0, 1.4, 2.5, 4]) expect(free([f.at[0] + Math.sin(a) * r, f.at[1] + Math.cos(a) * r])).toBe(true);
  DOORS.forEach((_, i) => expect(doorAt(stepOf(i)[0] + OX, stepOf(i)[1] + OY)).toBe(i)); for (const [i, a] of WOOD.entries()) for (const f of FIRES) expect(Math.hypot(a[0] - f.at[0], a[1] - f.at[1]), `wood ${i}`).toBeGreaterThan(5);
});
test('three pieces fit in the arms, the fire takes them and pays, and the wood comes back later', () => {
  clock = at('2026-12-30T12:00:00'); const { room, inside, enter } = town(), a = enter('Ana'), b = enter('Bojan'), was = a.coins();
  a.does('take'); expect(a.hand()).toBe(0); for (let i = 0; i < HOLDS + 1; i++) { a.go(WOOD[i]); a.does('take'); } expect(a.hand()).toBe(ARMS); expect(a.last('mine')).toMatchObject({ mine: HOLDS }); expect(b.last('gone')).toMatchObject({ gone: [0, 1, 2] });
  b.go(WOOD[0]); b.does('take'); expect(b.hand()).toBe(0); a.does('feed'); expect(a.coins()).toBe(was); a.go([FIRES[1].at[0] + 2, FIRES[1].at[1]]); a.does('feed'); a.does('feed'); expect(a.coins() - was).toBe(PIECE.den * HOLDS); expect(a.hand()).toBe(0);
  const fires = (b.last('fires') as unknown as { fires: [number, number][] }).fires; expect(fires[1][1]).toBe(HOLDS); expect(fires[1][0]).toBeGreaterThan(fires[0][0]); expect(fires.every(([l]) => l <= FULL)).toBe(true);
  clock += AGAIN; room.drive(); expect(b.last('gone')).toMatchObject({ gone: [] }); b.does('take'); expect(b.hand()).toBe(ARMS); inside.get(b.id)!.p.car = 0; room.drive(); expect(b.hand()).toBe(0); expect(b.last('mine')).toMatchObject({ mine: 0 });
});
test('a door opens once an evening for whoever sang to the end, and gives more to two together', () => {
  clock = at('2026-12-30T19:00:00'); const { enter } = town(), a = enter('Ana'), b = enter('Bojan'), was = a.coins(); a.go(stepOf(2)); b.go(stepOf(2));
  a.does('sung', 6); a.does('sing'); a.does('sung', 6, 500); expect(a.coins()).toBe(was); a.does('sing'); a.does('sung', 1, SONG); expect(a.coins()).toBe(was); expect(a.last('open')).toBeUndefined();
  a.does('sing'); b.does('sing'); a.does('sung', 6, SONG); expect(a.coins() - was).toBe(gifts(6, 1, false, 2).den); expect(b.last('open')).toMatchObject({ open: [a.id, 2] }); const had = b.coins(); b.does('sung', 99, 700); expect(b.coins() - had).toBe(gifts(6, 1, false, 2).den);
  const now = a.coins(); a.does('sing'); a.does('sung', 6, SONG); expect(a.coins()).toBe(now); clock += 24 * 3600 * S; a.does('sing'); a.does('sung', 6, SONG); expect(a.coins()).toBeGreaterThan(now); expect(BEATS.at(-1)).toBeLessThan(SONG);
  clock = at('2026-12-31T12:00:00'); a.go(stepOf(3)); const day = a.coins(); a.does('sing'); a.does('sung', 6, SONG); expect(a.coins()).toBe(day);
});
