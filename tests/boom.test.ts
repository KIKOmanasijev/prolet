import { expect, test } from 'vitest';
import { inCar } from '../shared/cars.js';
import { stuck, within } from '../shared/solid.js';
import { rails } from '../shared/tops.js';
import { BUILDINGS, buildWorld, OX, OY, SPAWN } from '../shared/world.js';
import { Boom } from '../src/three/boom.js';

const world = buildWorld(), boom = new Boom(world), HEAD = 1.64;
/** How far out the camera gets, level with h, like View3D.place does it. */
function out(x: number, z: number, a: number, want: number, h = HEAD, cars: { x: number; y: number; a: number; mine?: boolean }[] = []) {
  const dx = Math.sin(a), dz = Math.cos(a); boom.around(x, HEAD, z, x + dx * want, z + dz * want, cars);
  let d = 0.1; while (d < want && !boom.hits(x + dx * d, h, z + dz * d, true)) d += 0.08; if (d < want) d -= 0.2; else d = want;
  while (d > 0.35 && boom.hits(x + dx * d, h, z + dz * d)) d -= 0.05; return d;
}

test('the camera stays in front of a car, sees over its roof, and leaves its own car alone', () => {
  const c = { x: SPAWN.x, y: SPAWN.y - 4, a: Math.PI / 2 };
  expect(out(SPAWN.x, SPAWN.y - 1, Math.PI, 5, 1, [c])).toBeLessThan(2.1); expect(out(SPAWN.x, SPAWN.y - 1, Math.PI, 5, 2, [c])).toBe(5);
  expect(out(SPAWN.x, SPAWN.y - 1, Math.PI, 5, 1, [{ ...c, mine: true }])).toBe(5);
  const d = out(SPAWN.x, SPAWN.y - 1, Math.PI, 5, 1, [c]); expect(inCar(c, SPAWN.x, SPAWN.y - 1 - d)).toBe(false);
});
test('it is never inside a trunk or a post, though one may stand in between', () => {
  const posts = world.footprints.shapes.filter((p) => !p.low); let n = 0;
  for (const p of posts) {
    const x = p.x, z = p.y - 3; if (stuck(world, x, z)) continue; const end = out(x, z, 0, 3); if (end < 1.5) continue; n++;
    expect(3 - end).toBeGreaterThan(p.radius - 0.28);
  }
  expect(n).toBeGreaterThan(200);
  const lone = posts.find((p) => !stuck(world, p.x, p.y - 2) && out(p.x, p.y - 2, 0, 3.6) === 3.6); expect(lone).toBeTruthy();
});
test('it stops at the true outline of a house, whichever way that runs', () => {
  let n = 0;
  for (const [, , p] of BUILDINGS) for (let i = 0; i < p.length; i++) {
    const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, by - ay); if (l < 4) continue;
    for (const s of [1, -1]) {
      const nx = ((by - ay) / l) * s, ny = (-(bx - ax) / l) * s, x = (ax + bx) / 2 + OX + nx * 1.5, z = (ay + by) / 2 + OY + ny * 1.5; if (stuck(world, x, z) || within(x - OX, z - OY, p)) continue;
      n++; expect(out(x, z, Math.atan2(-nx, -ny), 5)).toBeLessThan(1.5);
    }
  }
  expect(n).toBeGreaterThan(300);
});
test('it does not stand in a fence', () => {
  let n = 0; for (const r of rails) { const l = Math.hypot(r.bx - r.ax, r.by - r.ay), x = (r.ax + r.bx) / 2, y = (r.ay + r.by) / 2, nx = (r.by - r.ay) / l, ny = -(r.bx - r.ax) / l; if (l < 2 || stuck(world, x + nx * 2, y + ny * 2) || !stuck(world, x, y)) continue; const d = out(x + nx * 2, y + ny * 2, Math.atan2(-nx, -ny), 2, r.top - 0.1); n++; expect(d).toBeLessThan(2 - r.half); } expect(n).toBeGreaterThan(10);
});
test('leaning against something does not pull the camera into the head', () => {
  let bad = 0, n = 0; for (const p of world.footprints.shapes) { if (p.low) continue; const z = p.y - p.radius - 0.01; if (stuck(world, p.x, z)) continue; n++; if (out(p.x, z, Math.PI, 3.6, 2.2) < 0.5) bad++; } expect(bad / n).toBeLessThan(0.05);
});
