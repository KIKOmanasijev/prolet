import { expect, test } from 'vitest';
import { Carriage } from '../src/three/carriage.js';
import { stand, stride } from '../src/three/pose.js';

const F = 1 / 60, at = (y: number, anim: 'idle' | 'walk' = 'idle', x = 0) => ({ x, y, anim, seat: null }) as Parameters<Carriage['move']>[1];
test('whoever turns on the spot steps around: a foot on the ground stays where it is', () => {
  const c = new Carriage(); let was: number[][] | undefined, steps = 0, up = [false, false];
  for (let i = 0; i < 180; i++) {
    const a = Math.min(Math.PI, i / 30), p = c.move(stand(0), at(0), a, a, F), feet = p.feet.map((f, j) => { const q = j ? -f[0] : f[0]; return [-Math.cos(a) * q + Math.sin(a) * f[1], Math.sin(a) * q + Math.cos(a) * f[1], f[2]]; });
    if (i > 2) feet.forEach((f, j) => { if (f[2] < 1e-6 && was![j][2] < 1e-6) expect(Math.hypot(f[0] - was![j][0], f[1] - was![j][1])).toBeLessThan(0.002); if (f[2] > 0.01 && !up[j]) steps++; up[j] = f[2] > 0.01; }); expect(up[0] && up[1]).toBe(false); was = feet;
  }
  expect(steps).toBeGreaterThan(3); expect(steps).toBeLessThan(12);
});
test('leans into the start and back when stopping, and stands straight in the end', () => {
  const c = new Carriage(); let y = 0, v = 0, most = 0, least = 0, last = 0;
  for (let i = 0; i < 180; i++) { v = i < 60 ? Math.min(3.4, v + 0.25) : Math.max(0, v - 0.3); y += v * F; const p = v > 0.35 ? stride(0, v, v > 2.8) : stand(0), q = c.move(p, at(y, v > 0.35 ? 'walk' : 'idle'), 0, 0, F); last = q.lean! - p.lean!; most = Math.max(most, last); least = Math.min(least, last); }
  expect(most).toBeGreaterThan(0.08); expect(least).toBeLessThan(-0.08); expect(Math.abs(last)).toBeLessThan(0.01);
});
