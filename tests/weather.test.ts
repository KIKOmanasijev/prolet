import { expect, test } from 'vitest';
import { DRY, RAIN, shower, SLOT, weather } from '../shared/weather.js';

test('a shower: rain, wet streets, then dry again before the next one', () => {
  const first = Math.floor(1_798_000_000_000 / SLOT), slots = Array.from({ length: 400 }, (_, i) => first + i), wet = slots.filter((s) => shower(s) !== null);
  expect(wet.length).toBeGreaterThan(140); expect(wet.length).toBeLessThan(260);
  for (const s of wet) {
    const a = shower(s)!; expect(a).toBeGreaterThanOrEqual(s * SLOT); expect(a + RAIN + DRY).toBeLessThanOrEqual((s + 1) * SLOT);
    expect(weather(a - 1)).toEqual({ rain: 0, wet: 0 }); expect(weather(a + RAIN / 2)).toEqual({ rain: 1, wet: 1 });
    const after = weather(a + RAIN + DRY / 2); expect(after.rain).toBe(0); expect(after.wet).toBeCloseTo(0.5); expect(weather(a + RAIN + DRY)).toEqual({ rain: 0, wet: 0 });
  }
});
test('nothing jumps: the weather changes little within a second', () => {
  const s = Array.from({ length: 50 }, (_, i) => 499_500 + i).find((k) => shower(k) !== null)!; let old = weather(shower(s)! - 5000);
  for (let t = shower(s)! - 4000; t < shower(s)! + RAIN + DRY + 5000; t += 1000) { const w = weather(t); expect(Math.abs(w.rain - old.rain)).toBeLessThan(0.04); expect(Math.abs(w.wet - old.wet)).toBeLessThan(0.02); old = w; }
});
