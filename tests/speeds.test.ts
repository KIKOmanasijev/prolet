import { expect, test } from 'vitest';
import { Room } from '../server/room.js';
import { MAP } from '../shared/protocol.js';
import { assist, colorOf, crashes, drive, engineOf, GT, MODEL_IDS, MODELS, parkedCars, POLICE, roll, STICKERS, TAXI, type Car, type ModelId } from '../shared/cars.js';
import { LAW } from '../shared/jobs.js';
import { CLASSES, CRUISE, ENGINES, gearOf, revs } from '../shared/speeds.js';
import { buildWorld, H, idx, W, type World } from '../shared/world.js';

const car = (model: ModelId, v = 0): Car => ({ id: 0, x: 200, y: 200, a: 0, v, at: 0, color: colorOf(model, 0) });
const ONE: [ModelId, number][] = [['yugo', 19], ['golf', 25], ['e92', 32]], FPS = [30, 60, 144];
/** Seconds until it goes this fast, with the foot down. */
const until = (model: ModelId, v: number, grade = 0) => { const c = car(model); let t = 0; while (c.v < v && t < 60) { drive(c, 1 / 60, 1, 0, false, grade); t += 1 / 60; } return t; };

test('the BMWs and the Alfas are fast and nothing else is; every class has cars in town', () => {
  for (const m of MODEL_IDS) expect(CLASSES[m] === 'fast', MODELS[m]).toBe(/^(BMW|Alfa)/.test(MODELS[m]));
  for (const c of ['slow', 'medium', 'fast'] as const) expect(parkedCars().filter((q) => engineOf(q.color).class === c).length, c).toBeGreaterThan(10);
  for (const other of [TAXI, GT, STICKERS]) expect(engineOf(other)).toBe(ENGINES.medium);
  const patrol = engineOf(POLICE); expect(patrol.top).toBeGreaterThan(ENGINES.medium.top); expect(patrol.top).toBeLessThan(ENGINES.fast.top); expect(patrol.top).toBeLessThanOrEqual(ENGINES.medium.top / 0.9);
});

test('each gets close to its own top speed and never past it, not even downhill', () => {
  for (const [m, top] of ONE) for (const fps of FPS) {
    const c = car(m); let most = 0; for (let i = 0; i < 30 * fps; i++) { drive(c, 1 / fps, 1, 0, false); most = Math.max(most, c.v); }
    expect(most, m).toBeGreaterThan(top * 0.98); expect(most, m).toBeLessThanOrEqual(top);
    for (let i = 0; i < 10 * fps; i++) { drive(c, 1 / fps, 1, 0, false, -0.27); expect(c.v).toBeLessThanOrEqual(top); }
  }
});

test('the gas alone keeps to the limit, downhill too; a boost goes past it, and afterwards the car eases back', () => {
  expect(CRUISE).toBeLessThan(LAW.limit);
  for (const [m, top] of ONE) for (const fps of FPS) {
    const c = car(m), go = (s: number, boost: boolean, grade = 0) => { for (let i = 0; i < s * fps; i++) drive(c, 1 / fps, 1, 0, false, grade, boost); return c.v; };
    expect(go(10, false), m).toBeCloseTo(CRUISE, 5); expect(go(5, false, -0.27)).toBeCloseTo(CRUISE, 5);
    expect(go(20, true)).toBeGreaterThan(top * 0.97); expect(go(1, false)).toBeGreaterThan(CRUISE); expect(go(6, false)).toBeCloseTo(CRUISE, 5);
  }
});

test('a fast car pulls away clearly quicker than a medium one, and that one quicker than a slow one', () => {
  const [slow, medium, fast] = ONE.map(([m]) => until(m, 50 / 3.6)); expect(fast * 1.3).toBeLessThan(medium); expect(medium * 1.3).toBeLessThan(slow); expect(slow).toBeLessThan(6);
});

test('the slowest car still climbs the steepest street', () => {
  expect(until('yugo', 8, 0.17)).toBeLessThan(7); expect(until('yugo', 4, 0.27)).toBeLessThan(6);
});

test('from full speed all stop in time: with the brake within 35 m, and the aid sees a wall early enough', () => {
  for (const [m, top] of ONE) for (const fps of FPS) { const c = car(m, top); let d = 0; for (let i = 0; i < 5 * fps; i++) { drive(c, 1 / fps, 0, 0, true); d += c.v / fps; } expect(c.v).toBe(0); expect(d, m).toBeLessThan(35); }
  const field: World = { ...buildWorld(), solid: new Uint8Array(W * H), tiles: new Uint8Array(W * H) as World['tiles'], props: [] }; for (let x = 0; x < W; x++) field.solid[idx(x, 60)] = 1;
  for (const [m, top] of ONE) { const c = { ...car(m, top), y: 180 }; let hit = 0; for (let i = 0; i < 480; i++) { const a = c.a; drive(c, 1 / 60, 0.5, assist(field, [], c, 1 / 60, 0), false); hit = Math.max(hit, roll(field, [], c, 1 / 60, a)); expect(crashes(field, [], 0, c.x, c.y, c.a)).toBe(false); } expect(hit, m).toBeLessThan(5); }
});

test('in a bend at full speed no car is pushed sideways harder than another', () => {
  for (const [m, top] of ONE) { const c = car(m, top); drive(c, 1 / 60, 1, 1, false); expect((c.v * c.a) / (1 / 60), m).toBeLessThan(9.5); }
});

test('all five gears are used in every car, and the engine never turns faster than it can', () => {
  for (const [, top] of ONE) { expect(gearOf(top * 0.9, top)).toBe(5); expect(gearOf(-1, top)).toBe(0); for (let v = 0; v <= top; v += 0.1) { expect(revs(v, top)).toBeGreaterThanOrEqual(0); expect(revs(v, top)).toBeLessThanOrEqual(1); } }
});

test('at the limit of the town every car goes along quietly in fourth', () => {
  for (const [m, top] of ONE) { expect(gearOf(CRUISE, top), m).toBe(4); expect(revs(CRUISE, top), m).toBeLessThan(0.56); expect(gearOf(CRUISE * 0.9, top), m).toBe(4); }
});

test('with the foot down and hands off, the aid takes every car past a lamp', () => {
  const field: World = { ...buildWorld(), solid: new Uint8Array(W * H), tiles: new Uint8Array(W * H) as World['tiles'], props: [{ kind: 'lamp', x: 50.5, y: 60.95, v: 0 }] }; field.solid[idx(50, 60)] = 1;
  for (const [m] of ONE) for (const v of [5, 10, 18]) for (const x of [49.7, 50.3, 50.8]) { const c = { ...car(m, v), x, y: 90 }; let hit = 0; for (let i = 0; i < 300 && c.y > 55; i++) { const a = c.a; drive(c, 1 / 60, 1, assist(field, [], c, 1 / 60, 0, false), false); hit = Math.max(hit, roll(field, [], c, 1 / 60, a)); } expect(hit, `${m} at ${x}`).toBe(0); expect(c.y).toBeLessThanOrEqual(55); }
});

test('the server believes no car more than its own top speed, and the fast ones theirs', () => {
  let clock = 1_000_000; const all = parkedCars();
  for (const kind of ['slow', 'medium', 'fast'] as const) {
    const room = new Room('a', () => {}, () => [], () => clock), at = all.find((c) => engineOf(c.color).class === kind && c.color !== POLICE && c.color !== TAXI)!, { top } = engineOf(at.color), got: any[] = [];
    const c = { send: (t: string) => { got.push(JSON.parse(t)); }, sound() {}, close() {} }, say = (m: object) => { clock += 100; room.message(c, JSON.stringify(m)); };
    say({ t: 'hello', map: MAP, v: 6, key: kind.padEnd(20, 'x'), name: 'Ana', look: [], x: at.x + 1.6, y: at.y }); say({ t: 'board', c: at.id });
    const v = (told: number) => { say({ t: 'drive', c: at.id, x: at.x, y: at.y, a: at.a, v: told }); return (room as any).cars[at.id].v; };
    // The top speed as the browser works it out passes unchanged
    const mine = { ...at, v: 0 }; for (let i = 0; i < 1800; i++) drive(mine, 1 / 60, 1, 0, false);
    expect(v(mine.v), kind).toBeCloseTo(mine.v, 1); expect(v(99), kind).toBe(top); expect(v(-99), kind).toBe(-top);
  }
});
