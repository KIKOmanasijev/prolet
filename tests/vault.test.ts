import { stuck } from '../shared/solid.js';
import { expect, test } from 'vitest';
import { blocked, buildWorld, OX, OY } from '../shared/world.js';
import { LEDGES } from '../shared/grove.js';
import { packOver, rails, REACH, readOver } from '../shared/tops.js';
import { RINGS } from '../shared/south.js';
import { height } from '../src/motion.js';
import { beats, HAND_OVER, jumpHeight, lasts, planVault, vaultHeight, vaultPoint, type Vault } from '../src/vault.js';

const world = buildWorld(), clear = () => false;
function check(v: Vault) {
  expect(stuck(world, v.start.x, v.start.y)).toBe(false); expect(stuck(world, v.end.x, v.end.y)).toBe(false); expect(vaultPoint(v, 1)).toEqual(v.end);
  let was = v.start;
  for (let i = 0; i <= 200; i++) {
    const k = i / 200, p = vaultPoint(v, k), d = (p.x - v.start.x) * v.dx + (p.y - v.start.y) * v.dy; expect(Math.hypot(p.x - was.x, p.y - was.y)).toBeLessThan(0.3); was = p;
    if (d > v.enter + 0.05 && d < v.exit - 0.05) expect(vaultHeight(k, v)).toBeGreaterThan(v.top - 0.3); // with the legs pulled up nothing touches it
  }
  expect(vaultHeight(0, v)).toBe(0); expect(vaultHeight(1, v)).toBe(0);
}

test('over every low wall in the park, in both directions', () => {
  let count = 0;
  for (const [[ax, ay], [bx, by]] of LEDGES) {
    const length = Math.hypot(bx - ax, by - ay), dx = (by - ay) / length, dy = (ax - bx) / length;
    for (let i = 1; i < length - 1; i += 0.5) {
      const x = OX + ax - dy * i, y = OY + ay + dx * i, a = planVault(world, { x: x - dx, y: y - dy }, dx, dy, clear, clear), b = planVault(world, { x: x + dx, y: y + dy }, -dx, -dy, clear, clear);
      if (!a || !b) continue; expect(a.top).toBe(0.5); check(a); check(b); count++; break;
    }
  }
  expect(count).toBe(LEDGES.length);
});

test('over a free bench, but not with somebody on it, without room behind it, or along it', () => {
  let count = 0;
  for (const t of world.tables) if (t.bench) {
    const a = t.seats[0].a!, dx = Math.sin(a), dy = Math.cos(a), start = { x: t.x - dx * 0.62, y: t.y - dy * 0.62 }, v = planVault(world, start, dx, dy, clear, clear);
    if (!v || v.table !== t.id) continue; check(v);
    expect(planVault(world, start, dx, dy, id => id === t.id, clear)).toBeUndefined(); expect(planVault(world, start, dx, dy, clear, (x, y) => Math.hypot(x - v.end.x, y - v.end.y) < 0.2)).toBeUndefined();
    expect(planVault(world, start, 0, 0, clear, clear)).toBeUndefined(); expect(planVault(world, start, dy + dx * 0.1, -dx + dy * 0.1, clear, clear)).toBeUndefined(); if (++count === 5) break;
  }
  expect(count).toBe(5);
});

test('fences of every height can be climbed from both sides, and the body goes over where they stand', () => {
  const seen = new Map<number, number>(); let tall = 0;
  for (const r of rails) {
    expect(r.top).toBeLessThanOrEqual(REACH); const l = Math.hypot(r.bx - r.ax, r.by - r.ay), nx = (r.by - r.ay) / l, ny = (r.ax - r.bx) / l;
    for (const s of [1, -1]) for (let o = 0.5; o < l - 0.4; o += 1.5) for (const back of [1.3, 1.7]) {
      const x = r.ax + ((r.bx - r.ax) * o) / l, y = r.ay + ((r.by - r.ay) * o) / l, v = planVault(world, { x: x - nx * s * back, y: y - ny * s * back }, nx * s, ny * s, clear, clear, [], 1.2);
      if (!v) continue; check(v); expect((v.end.x - x) * nx * s + (v.end.y - y) * ny * s).toBeGreaterThan(0.2); seen.set(v.top, (seen.get(v.top) ?? 0) + 1); if (v.top > HAND_OVER) tall++;
    }
  }
  for (const top of [0.5, 0.6, 0.7, 1, 1.05, 0.98, 1.28, 1.68, 1.75]) expect(seen.get(top) ?? 0, `${top}`).toBeGreaterThan(0); expect(tall).toBeGreaterThan(50);
}, 20_000); // every fence in town

test('over a parked car, quicker over the bonnet, never over one that moves', () => {
  const start = { x: OX - 5, y: OY + 3 }; expect(blocked(world, start.x, start.y)).toBe(false); let v: Vault | undefined, c = { id: 1, x: 0, y: 0, a: 0, v: 0 }, at = start;
  for (let y = -20; y < 60 && !v; y++) for (let x = -30; x < 30 && !v; x++) { at = { x: OX + x, y: OY + y }; c = { ...c, x: at.x + 1.8, y: at.y }; v = planVault(world, at, 1, 0, clear, clear, [c]); }
  expect(v).toMatchObject({ car: 1, top: 1.45 }); check(v!); expect(planVault(world, at, 1, 0, clear, clear, [{ ...c, v: 5 }])).toBeUndefined();
  expect(planVault(world, at, 1, 0, clear, clear, [{ ...c, y: c.y + 1.3 }])?.top ?? 1).toBe(1); expect(lasts({ ...v!, top: 1 })).toBeLessThan(lasts(v!)); expect(readOver(packOver(v!))).toBeTruthy();
});

test('trees, poles and houses stay solid, ordinary jumps keep their height', () => {
  for (const kind of ['lamp', 'tree']) { const p = world.props.find(p => p.kind === kind && !blocked(world, p.x - 0.9, p.y - 0.45))!; expect(planVault(world, { x: p.x - 0.9, y: p.y - 0.45 }, 1, 0, clear, clear)).toBeUndefined(); }
  for (const k of [0, 0.25, 0.5, 0.75, 1]) expect(jumpHeight(k)).toBe(height(k));
  for (const top of [0.4, 1, 2.4]) { const b = beats({ top, enter: 0.6, hold: 1, leave: 1, exit: 1.3, distance: 1.7 }); expect([...b].sort((x, y) => x - y)).toEqual(b); expect(b[3]).toBeLessThan(1); }
});

test('the grass beside the streets out of town can be walked on, up to the pavement and further', () => {
  const [x, y] = RINGS[3]; for (let k = 0; k < 6; k++) expect(blocked(world, x + 24.6 + OX - k, y + 18.2 + OY), `${k}`).toBe(false);
});
