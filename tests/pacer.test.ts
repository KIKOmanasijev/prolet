import { expect, it } from 'vitest';
import { Pacer } from '../src/pacer.js';

/** Runs a screen for some time; returns the pictures let through and the longest wait between two. */
function run(p: Pacer, from: number, ms: number, hz: number, gap: number, eager: boolean) {
  let n = 0, last = from, longest = 0;
  for (let t = from; t < from + ms; t += 1000 / hz) if (p.go(t, gap, eager)) { n++; longest = Math.max(longest, t - last); last = t; }
  return { n, longest };
}

for (const hz of [60, 75, 120, 144, 240]) it(`never stands still after walking, at ${hz} Hz`, () => {
  const p = new Pacer(); run(p, 0, 2000, hz, 1000 / 30, false);
  const walk = run(p, 2000, 10_000, hz, 1000 / 60, true), rest = run(p, 12_000, 2000, hz, 1000 / 30, false);
  expect(walk.n).toBeGreaterThan(480); expect(walk.n).toBeLessThan(700);
  expect(rest.longest).toBeLessThan(50); expect(rest.n).toBeGreaterThan(45);
});
