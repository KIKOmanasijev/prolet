import { describe, expect, it } from 'vitest';
import { Ponikva, type Host } from '../server/ponikva.js';
import { BAYS, FARE, FINISH, hillAt, HUT, inHut, LIFT, LIFT_LONG, onLift, PX, PY, RACK, ROAD_DOWN, ROAD_UP, sledge, snowy, SPOTS, START, touching, TOWN_END, tripAt, up, COURSE, LEAVE, type PonikvaTold, type Slide } from '../shared/ponikva.js';
import type { Player } from '../shared/protocol.js';
import { stuck } from '../shared/solid.js';
import { blocked, buildWorld, idx, SPAWN, T } from '../shared/world.js';

const world = buildWorld(), WINTER = Date.UTC(2026, 11, 30, 11), SUMMER = Date.UTC(2026, 6, 10, 11);
const person = (id: string, x: number, y: number, more: Partial<Player> = {}) => ({ id, name: id, look: [], x, y, dir: 0, moving: false, table: null, seat: null, mic: false, drink: null, since: 0, ...more }) as unknown as Player;
function town(people: Player[], now = WINTER) {
  let t = now; const told: [string, PonikvaTold][] = [], notes: string[] = [], purses = new Map(people.map((p) => [p.id, { coins: 300 } as { coins: number; sled?: { day?: number; n?: number; ms?: number } }])), cars = [{ id: 0, x: TOWN_END.x, y: TOWN_END.y, v: 0 }, { id: 1, x: 10, y: 10, v: 0 }], busy = new Map<string, string>();
  const h: Host = { now: () => t, here: () => people, mine: (id) => people.find((p) => p.id === id), purse: (id) => purses.get(id), busy: (id) => busy.get(id), changed: () => {}, note: (_, s) => { notes.push(s); }, tell: (id, m) => { told.push([id, m]); }, near: (p, m) => { told.push([p.id, m]); }, pay: (id, den) => { purses.get(id)!.coins += den; }, touch: () => {}, warm: () => {}, put: (id, x, y) => { Object.assign(people.find((p) => p.id === id)!, { x, y }); }, cars: () => cars, mayLeave: (c) => c !== 1, drive: (c, x, y) => { Object.assign(cars[c], { x, y }); for (const p of people) if (p.car === c) Object.assign(p, { x, y }); } };
  return { p: new Ponikva(h), told, notes, purses, cars, busy, later: (ms: number) => { t += ms; } };
}

describe('the way to Пониква', () => {
  it('has room everywhere one arrives', () => {
    for (const s of SPOTS) expect(touching(s.at[0] + PX, s.at[1] + PY, 0.3), s.name).toBeNull();
    for (let n = 0; n < 15; n++) { const [x, y] = ROAD_UP(n); expect(blocked(world, x, y)).toBe(false); expect(tripAt('bus', x, y)).toBe(true); }
    expect(stuck(world, ...ROAD_DOWN)).toBe(false); expect(world.tiles[idx(Math.floor(TOWN_END.x), Math.floor(TOWN_END.y))]).toBe(T.Road); for (const [x, y] of BAYS) expect(touching(x + PX, y + PY, 0.9)).toBeNull(); expect(touching(LEAVE[0] + PX, LEAVE[1] + PY, 0.9)).toBeNull();
  });
  it('goes by bus for money, in winter only, and not while busy', () => {
    const a = person('a', ...ROAD_DOWN), t = town([a]); t.p.trip('a', { by: 'bus' }); expect(up(a.x)).toBe(true); expect(t.purses.get('a')!.coins).toBe(300 - FARE.bus); expect(t.told[0][1]).toMatchObject({ t: 'trip', by: 'bus', home: false });
    t.p.trip('a', { by: 'taxi', home: true }); expect([a.x, a.y]).toEqual([SPAWN.x, SPAWN.y]); t.p.trip('a', { by: 'bus' }); expect(up(a.x)).toBe(false); // no bus at Prolet, and no money either
    const s = person('s', ...ROAD_DOWN), u = town([s], SUMMER); u.p.trip('s', { by: 'bus' }); expect(up(s.x)).toBe(false); expect(u.notes).toHaveLength(1); expect(snowy(SUMMER)).toBe(false);
    const b = person('b', ...ROAD_DOWN), v = town([b]); v.busy.set('b', 'не'); v.p.trip('b', { by: 'bus' }); expect(up(b.x)).toBe(false); for (const by of ['plane', undefined, 'toString']) v.p.trip('b', { by }); expect(v.told).toHaveLength(0);
  });
  it('takes everybody in the car along, to a free place', () => {
    const a = person('a', TOWN_END.x, TOWN_END.y, { car: 0, carSeat: 0 }), b = person('b', TOWN_END.x, TOWN_END.y, { car: 0, carSeat: 2 }), t = town([a, b]); t.p.trip('b', { by: 'car' }); expect(up(a.x)).toBe(false); t.p.trip('a', { by: 'car' }); expect(up(a.x) && up(b.x)).toBe(true); expect(t.told.map((q) => q[0])).toEqual(['a', 'b']);
    Object.assign(t.cars[0], { x: LEAVE[0] + PX, y: LEAVE[1] + PY }); Object.assign(a, { x: t.cars[0].x, y: t.cars[0].y }); t.p.trip('a', { by: 'car', home: true }); expect(up(a.x)).toBe(false); expect(up(b.x)).toBe(false);
  });
});

describe('sledging', () => {
  it('needs a sledge from the rail, and falls when one lets go', () => {
    const a = person('a', RACK[0] + PX, RACK[1] + PY + 1.5), b = person('b', RACK[0] + PX + 1, RACK[1] + PY + 1.5), t = town([a, b]); t.p.sled('a', { do: 'ride' }); expect(a.sled).toBeUndefined(); t.p.sled('a', { do: 'take' }); expect(a.sled).toBe(1); t.p.sled('b', { do: 'behind', who: 'a' }); expect(b.sled).toBeUndefined(); t.p.sled('a', { do: 'ride' }); t.p.sled('b', { do: 'behind', who: 'a' }); expect([b.sled, b.on]).toEqual([4, 'a']);
    t.p.sled('a', { do: 'pull' }); expect(a.sled).toBe(1); expect(b.sled).toBeUndefined(); a.table = 3; t.p.step(); expect(a.sled).toBeUndefined();
    const far = person('c', START.x + PX, START.y + PY), u = town([far]); u.p.sled('c', { do: 'take' }); expect(far.sled).toBeUndefined();
  });
  const down = (t: ReturnType<typeof town>, a: Player, long: number, jump = false) => { const n = Math.round(long / 90), y0 = START.y + 1 + PY, y1 = FINISH.y - 1 + PY; a.x = START.x + PX; a.y = y0; t.p.moved(a); for (let i = 1; i <= n; i++) { t.later(90); const k = jump && i > 5 ? 1 : i / n; a.x = (START.x + (FINISH.x - START.x) * k) + PX; a.y = y0 + (y1 - y0) * k; t.p.moved(a); } };
  it('believes a time only if it saw the run, pays for some a day and keeps the best', () => {
    const a = person('a', START.x + PX, START.y + PY + 3, { sled: 2 }), t = town([a]); t.p.sled('a', { do: 'done', ms: 15000 }); expect(t.told).toHaveLength(0);
    down(t, a, 16_000); t.p.sled('a', { do: 'done', ms: 15_700 }); expect(t.told.at(-1)![1]).toMatchObject({ t: 'sledged', ms: 15_700, best: true, record: true }); expect(t.purses.get('a')!.coins).toBe(340); t.p.sled('a', { do: 'done', ms: 15_700 }); expect(t.told).toHaveLength(1);
    down(t, a, 16_000); t.p.sled('a', { do: 'done', ms: 12_000 }); expect(t.told).toHaveLength(1); down(t, a, 16_000, true); t.p.sled('a', { do: 'done', ms: 15_700 }); expect(t.told).toHaveLength(1);
    for (let i = 0; i < 12; i++) { down(t, a, 18_000); t.p.sled('a', { do: 'done', ms: 17_800 }); } expect(t.told).toHaveLength(13); expect(t.purses.get('a')!.coins).toBe(340 + 7 * 25); expect(t.purses.get('a')!.sled!.ms).toBe(15_700);
    const other = town([a]); other.p.load(t.p.save()); expect(other.p.top).toEqual({ ms: 15_700, name: 'a' }); other.p.load({ ms: 'x' }); expect(other.p.top!.ms).toBe(15_700);
  });
  it('runs down the hill in a time that is fun, and stops behind the finish', () => {
    const s: Slide = { v: 0, a: Math.PI, h: 0, vh: 0 }; let x = START.x + PX, y = START.y + PY + 4, t = 0, came = 0, top = 0; const turn = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));
    while (t < 60 && !(came && s.v < 1)) { const g = COURSE.find((p) => p[1] < y - PY - 9) ?? [-63, 170], d = turn(Math.atan2(g[0] + PX - x, g[1] + PY - y) - s.a); ({ x, y } = sledge(s, x, y, 1 / 60, d > 0.03 ? -1 : d < -0.03 ? 1 : 0, false, !came && s.v < 2.4)); expect(touching(x, y, 0.3), `${x - PX}, ${y - PY}`).toBeNull(); t += 1 / 60; top = Math.max(top, s.v); if (!came && y - PY < FINISH.y) came = t; }
    expect(came).toBeGreaterThan(12); expect(came).toBeLessThan(24); expect(top).toBeGreaterThan(12); expect(y - PY).toBeGreaterThan(188);
  });
  it('has a lift with nothing in the way', () => { for (let i = 0; i <= 100; i++) { const p = onLift(i / 100); expect(touching(p.x, p.y, 0.25)).toBeNull(); } expect(LIFT_LONG).toBeGreaterThan(200); expect(LIFT[1][1]).toBeGreaterThan(START.y); });
  it('has a hut one can walk into, on level ground', () => { for (let a = 0; a < 6.3; a += 0.3) for (let r = 0; r <= HUT.r; r += 0.5) expect(hillAt(HUT.x + PX + Math.cos(a) * r, HUT.y + PY + Math.sin(a) * r)).toBeCloseTo(hillAt(HUT.x + PX, HUT.y + PY), 2); expect(inHut(HUT.x + PX + 1.5, HUT.y + PY)).toBe(true); for (let r = 1.2; r < 8; r += 0.2) expect(blocked(world, HUT.x + PX + Math.cos(HUT.door) * r, HUT.y + PY + Math.sin(HUT.door) * r), `${r}`).toBe(false); });
});
