import { expect, test } from 'vitest';
import { blocked, buildWorld, OX, OY } from '../shared/world.js';
import { LEDGES } from '../shared/grove.js';
import { height } from '../src/motion.js';
import { jumpHeight, planVault, vaultPoint, type Vault } from '../src/vault.js';

const world = buildWorld(), clear = () => false;
function check(v: Vault, top: number) {
  expect(blocked(world, v.start.x, v.start.y)).toBe(false);
  expect(blocked(world, v.end.x, v.end.y)).toBe(false);
  expect(vaultPoint(v, 1)).toEqual(v.end);
  let over = 0;
  for (let i = 0; i <= 100; i++) {
    const k = i / 100, p = vaultPoint(v, k);
    if (blocked(world, p.x, p.y)) {
      over++;
      expect(jumpHeight(k, true)).toBeGreaterThan(top);
      expect(blocked(world, p.x, p.y, v.obstacle)).toBe(false);
    }
  }
  expect(over).toBeGreaterThan(0);
}

test('cross actual concrete park ledges in either direction without crossing another obstacle', () => {
  let count = 0;
  for (const [[ax, ay], [bx, by]] of LEDGES) {
    const length = Math.hypot(bx - ax, by - ay), dx = (by - ay) / length, dy = (ax - bx) / length;
    for (let i = 1; i < length - 1; i += 0.5) {
      const x = OX + ax - dy * i, y = OY + ay + dx * i;
      const a = planVault(world, { x: x - dx, y: y - dy }, dx, dy, clear, clear);
      const b = planVault(world, { x: x + dx, y: y + dy }, -dx, -dy, clear, clear);
      if (!a || !b || a.obstacle.low !== 'wall' || b.obstacle.low !== 'wall') continue;
      check(a, 0.5); check(b, 0.5); count++; break;
    }
  }
  expect(count).toBe(LEDGES.length);
});

test('clear the high back of a free bench but reject a sitter, blocked landing or sideways approach', () => {
  let count = 0;
  for (const t of world.tables) if (t.bench) {
    const a = t.seats[0].a!, dx = Math.sin(a), dy = Math.cos(a);
    const start = { x: t.x - dx * 0.59, y: t.y - dy * 0.59 };
    const v = planVault(world, start, dx, dy, clear, clear);
    if (!v || v.obstacle.table !== t.id) continue;
    check(v, 0.86);
    expect(planVault(world, start, dx, dy, id => id === t.id, clear)).toBeUndefined();
    expect(planVault(world, start, dx, dy, clear, (x, y) => Math.hypot(x - v.end.x, y - v.end.y) < 0.2)).toBeUndefined();
    expect(planVault(world, start, 0, 0, clear, clear)).toBeUndefined();
    expect(planVault(world, start, dy + dx * 0.1, -dx + dy * 0.1, clear, clear)).toBeUndefined();
    if (++count === 5) break;
  }
  expect(count).toBe(5);
});

test('trees and poles stay solid, ordinary jumps keep their original height', () => {
  for (const kind of ['lamp', 'tree']) {
    const p = world.props.find(p => p.kind === kind && !blocked(world, p.x - 0.9, p.y - 0.45))!;
    expect(planVault(world, { x: p.x - 0.9, y: p.y - 0.45 }, 1, 0, clear, clear)).toBeUndefined();
  }
  for (const k of [0, 0.25, 0.5, 0.75, 1]) expect(jumpHeight(k, false)).toBe(height(k));
});
