import { expect, test } from 'vitest';
import { HALF } from '../shared/cars.js';
import { BODY_R, fenced, glide, stuck } from '../shared/solid.js';
import { rails } from '../shared/tops.js';
import { buildWorld, SPAWN } from '../shared/world.js';
import { planVault } from '../src/vault.js';

const world = buildWorld(), no = () => false;
/** Fences with free ground on both sides, as somebody meets them. */
const open = rails.flatMap((r) => { const l = Math.hypot(r.bx - r.ax, r.by - r.ay); if (l < 4) return []; const ux = (r.bx - r.ax) / l, uy = (r.by - r.ay) / l, x = (r.ax + r.bx) / 2, y = (r.ay + r.by) / 2, far = 1.4; return fenced(world, Math.floor(x), Math.floor(y)) && !stuck(world, x - uy * far, y + ux * far) && !stuck(world, x + uy * far, y - ux * far) ? [{ r, x, y, ux, uy }] : []; });

test('one gets as close to a fence as it is thin, slides along it, and never through it', () => {
  expect(open.length).toBeGreaterThan(30);
  for (const { r, x, y, ux, uy } of open) for (const s of [1, -1]) {
    let q = { x: x - uy * 1.4 * s, y: y + ux * 1.4 * s }; const away = () => ((q.x - x) * -uy + (q.y - y) * ux) * s;
    for (let i = 0; i < 40; i++) q = glide(world, q.x, q.y, uy * 0.1 * s, -ux * 0.1 * s); expect(away()).toBeGreaterThan(BODY_R + r.half - 0.03);
    if (Math.abs(away() - BODY_R - r.half) > 0.02) continue; // something else stands there
    const at = { ...q }; for (let i = 0; i < 8; i++) q = glide(world, q.x, q.y, (uy * s + ux) * 0.08, (-ux * s + uy) * 0.08); if (stuck(world, at.x + ux * 0.64, at.y + uy * 0.64)) continue;
    expect((q.x - at.x) * ux + (q.y - at.y) * uy).toBeGreaterThan(0.55);
  }
});
test('from right beside a low fence one still gets over it', () => {
  let over = 0; for (const { r, x, y, ux, uy } of open) { if (r.top > 1.3 || r.top < 0.65) continue; const d = BODY_R + r.half + 0.02; if (planVault(world, { x: x - uy * d, y: y + ux * d }, uy, -ux, no, no)) over++; } expect(over).toBeGreaterThan(5);
});
test('a parked car at any angle is walked along and around, and never into', () => {
  for (let a = 0; a < 6.2; a += 0.37) {
    const c = { x: SPAWN.x, y: SPAWN.y, a }, free = { ...world, walking: new Uint8Array(world.walking.length), footprints: { contact: () => undefined } } as unknown as typeof world; let q = { x: c.x - Math.sin(a) * 1.5 - Math.cos(a) * 3, y: c.y + Math.cos(a) * 1.5 - Math.sin(a) * 3 }, slow = 9;
    // At its side, a bit ahead: it only turns the way
    for (let i = 0; i < 120; i++) { const w = q; q = glide(free, q.x, q.y, (Math.cos(a) + Math.sin(a)) * 0.05, (Math.sin(a) - Math.cos(a)) * 0.05, [c]); slow = Math.min(slow, Math.hypot(q.x - w.x, q.y - w.y)); expect(stuck(free, q.x, q.y, [c])).toBe(false); }
    expect(slow).toBeGreaterThan(0.045); expect((q.x - c.x) * Math.sin(a) - (q.y - c.y) * Math.cos(a)).toBeGreaterThan(HALF.l);
  }
});
test('a car that stopped on somebody lets them out', () => { const c = { x: SPAWN.x, y: SPAWN.y, a: 0.4 }; let q = { ...SPAWN }; for (let i = 0; i < 60; i++) q = glide(world, q.x, q.y, 0.08, 0, [c]); expect(q.x - SPAWN.x).toBeGreaterThan(1); });
