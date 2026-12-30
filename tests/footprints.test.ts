import { expect, test } from 'vitest';
import { Footprints } from '../shared/footprints.js';
import { blocked, buildWorld, idx, standPoint } from '../shared/world.js';

const world = buildWorld();

test('posts leave room at the corners and a boosted player cannot pass through', () => {
  const f = new Footprints([{ kind: 'lamp', x: 2, y: 2.45, v: 0 }], []);
  expect(f.contact(2, 2)).toBeDefined();
  expect(f.contact(1.65, 1.65)).toBeUndefined();
  expect(f.slide(1.5, 2, 0.7, 0).x).toBeCloseTo(1.56);
  const glance = f.slide(1.5, 2.2, 0.4, 0);
  expect(glance.y).toBeGreaterThan(2.2);
  expect(f.contact(glance.x, glance.y)).toBeUndefined();
});

test('trees and lamps keep the car grid but pedestrians can pass beside them', () => {
  for (const kind of ['lamp', 'tree', 'pine']) {
    const p = world.props.find(p => p.kind === kind && !world.walking[idx(Math.floor(p.x), Math.floor(p.y))] &&
      !blocked(world, p.x + 0.53, p.y - 0.02));
    expect(p, kind).toBeDefined();
    expect(world.solid[idx(Math.floor(p!.x), Math.floor(p!.y))]).toBe(1);
    expect(blocked(world, p!.x, p!.y - 0.45)).toBe(true);
  }
});

test('every bench follows its seat angle and has room to stand up', () => {
  const benches = world.tables.filter(t => t.bench && t.turn === undefined);
  expect(benches.length).toBeGreaterThan(0);
  for (const t of benches) {
    const a = t.seats[0].a!, c = Math.cos(a), s = Math.sin(a);
    const f = new Footprints([], [t]);
    expect(f.contact(t.x + c, t.y - s)).toBeDefined();
    expect(f.contact(t.x + s * 0.65, t.y + c * 0.65)).toBeUndefined();
    const step = f.slide(t.x + s * 0.6, t.y + c * 0.6, c * 0.1 - s * 0.1, -s * 0.1 - c * 0.1);
    expect((step.x - t.x) * c - (step.y - t.y) * s).toBeCloseTo(0.1);
    t.seats.forEach((seat, i) => {
      expect(blocked(world, seat.x, seat.y)).toBe(true);
      const p = standPoint(world, t, i);
      expect(blocked(world, p.x, p.y)).toBe(false);
      expect(Math.hypot(p.x - seat.x, p.y - seat.y)).toBeLessThan(2.5);
    });
  }
});
