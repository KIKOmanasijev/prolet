import { expect, test } from 'vitest';
import { NOTHING } from '../shared/drinks.js';
import { blocked, buildWorld } from '../shared/world.js';
import { HOME, Waiter, type Guest } from '../src/waiter.js';

const world = buildWorld();
function scene() {
  const w = new Waiter(world), guests: Guest[] = [];
  let now = 1000;
  const sit = (id: string, table: number, seat = 0): Guest => { const s = world.tables[table].seats[seat], g = { id, name: id, table, x: s.x, y: s.y, drink: null }; guests.push(g); return g; };
  const run = (ok: () => boolean, max = 30) => {
    for (let t = 0; t < max; t += 1 / 30) { if (ok()) return t; now += 1000 / 30; w.update(1 / 30, now, guests, 'me'); expect(blocked(world, w.x, w.y) && !w.moving).toBe(false); }
    throw new Error('the waiter never did it');
  };
  return { w, guests, sit, run };
}
const home = (w: Waiter) => !w.moving && Math.hypot(w.x - HOME.x, w.y - HOME.y) < 0.8;

test('he serves every seat of every table, in the hall and in the smoking area', () => {
  for (const t of world.tables.filter((t) => !t.cafe)) t.seats.forEach((_, i) => {
    const { w, sit, run } = scene(), g = sit('me', t.id, i);
    expect(run(() => w.asking('me')), t.name).toBeLessThan(11);
    expect(Math.hypot(w.x - g.x, w.y - g.y), `${t.name} ${i}`).toBeLessThan(2.7);
    expect(w.served.has('me')).toBe(false);
    g.drink = 3;
    run(() => w.bartender.ready === 3); // the bartender makes it first
    run(() => w.carry === 3);
    expect(w.bartender.ready).toBeNull();
    run(() => w.served.get('me') === 3);
    expect(w.carry).toBeNull();
    run(() => home(w));
  });
});
test('declining sends him away, calling brings him back, the same drink can be ordered twice', () => {
  const { w, sit, run } = scene(), g = sit('me', 0);
  run(() => w.asking('me')); g.drink = NOTHING; run(() => home(w));
  w.call(); run(() => w.asking('me')); g.drink = 0; run(() => w.served.get('me') === 0); run(() => home(w));
  w.call(); run(() => w.asking('me')); w.served.delete('me'); run(() => w.served.get('me') === 0);
});
test('food comes to the table, also with a drink, and is eaten bit by bit', () => {
  const { w, sit, run } = scene(), g = sit('me', 0) as Guest & { food?: number | null };
  run(() => w.asking('me')); g.drink = NOTHING; g.food = 1; w.answer(); run(() => w.carry === 101); run(() => w.plates.has('me')); expect(w.served.has('me')).toBe(false); expect(w.plate('me', w.plates.get('me')!.at)).toMatchObject({ food: 1, left: 3 }); expect(w.plate('me', w.plates.get('me')!.at + 60_000)!.left).toBe(0); run(() => home(w));
  // He waits for an answer although I wanted no drink before
  w.call(); run(() => w.asking('me')); let n = 0; run(() => ++n > 60); expect(w.asking('me')).toBe(true); g.drink = 0; w.answer(); run(() => w.served.get('me') === 0); expect(w.plates.has('me')).toBe(true); run(() => home(w));
  g.food = null; run(() => !w.plates.has('me')); g.food = 1; run(() => w.plates.has('me'));
});
test('an unanswered question does not trap him, and I am served before others', () => {
  const { w, sit, run } = scene();
  sit('a', 1); sit('b', 2); sit('me', 0);
  expect(run(() => w.asking('me'))).toBeLessThan(8);
  run(() => w.asking('a') || w.asking('b'), 60);
  run(() => home(w), 60);
});
test('people leaving mid-order and people who were here first', () => {
  const { w, guests, sit, run } = scene(), g = sit('a', 5);
  run(() => w.asking('a')); g.drink = 7; run(() => w.carry === 7);
  guests.length = 0; run(() => w.carry === null); expect(w.bartender.ready).toBeNull(); run(() => home(w)); expect(w.served.size).toBe(0);
  const old = sit('b', 4); old.drink = 1; w.known(old);
  w.update(0.03, 1e6, guests, 'me');
  expect(w.served.get('b')).toBe(1); expect(w.moving).toBe(false);
});

test('a guest never waits for the regulars, whatever he is doing for them', () => {
  for (const busy of ['fetch', 'carry'] as const) {
    const { w, sit, run } = scene();
    for (const i of [0, 1, 2]) Object.assign(sit(`r${i}`, 4 + i), { drink: 1, regular: true });
    run(() => (busy === 'carry' ? w.carry === 1 : w.moving));
    const g = sit('me', 0);
    expect(run(() => w.asking('me')), busy).toBeLessThan(11);
    g.drink = 2; run(() => w.served.get('me') === 2);
    run(() => ['r0', 'r1', 'r2'].every((id) => w.served.get(id) === 1), 120); // and then they get theirs after all
  }
});
