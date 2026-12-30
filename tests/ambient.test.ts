import { expect, test } from 'vitest';
import { around, bells, bird, clink, engine, foot, footOn, murmur, steam, water, wind } from '../src/ambient.js';
import { buildWorld, OX, OY } from '../shared/world.js';

const R = 24_000, made = { murmur: murmur(R, 4), river: water(R, false, 3), fountain: water(R, true, 3), wind: wind(R, 4), engine: engine(R), clink: clink(R, 1), steam: steam(R), bird: bird(R, 2), bells: bells(R), step: foot(R, 'hard', 1), grass: foot(R, 'grass', 2), wood: foot(R, 'wood', 3) };
test('every sound can be heard and none of them cracks', () => {
  for (const [name, s] of Object.entries(made)) {
    let peak = 0, sum = 0; for (const v of s) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
    expect(Number.isFinite(sum), name).toBe(true); expect(peak, name).toBeLessThan(0.96); expect(Math.sqrt(sum / s.length), name).toBeGreaterThan(0.01);
  }
});
test('loops have no step where they start again', () => {
  for (const name of ['murmur', 'river', 'fountain', 'wind', 'engine'] as const) { const s = made[name]; let step = 0; for (let i = 1; i < s.length; i++) step = Math.max(step, Math.abs(s[i] - s[i - 1])); expect(Math.abs(s[0] - s.at(-1)!), name).toBeLessThanOrEqual(step * 1.01); }
});
test('each place sounds like itself', () => {
  const at = (x: number, y: number, night = 0, car: number | null = null) => around(OX + x, OY + y, night, car);
  const cafe = at(10, 5), park = at(15, -40), river = at(-28, 20), square = at(3, -72), far = at(90, 90);
  expect(cafe.cafe).toBe(1); expect(cafe.birds).toBeLessThan(0.2); expect(park.cafe).toBe(0); expect(park.birds).toBe(1); expect(at(15, -40, 1).birds).toBe(0);
  expect(river.river).toBeGreaterThan(0.8); expect(river.ripple).toBeGreaterThan(0.5); expect(far.river).toBe(0); expect(park.river).toBeGreaterThan(0.02); expect(park.river).toBeLessThan(river.river / 3); expect(park.bankX).toBe(-1); expect(at(-52, 20).bankX).toBe(1); expect(square.fountain).toBeGreaterThan(0.4); expect(cafe.fountain).toBe(0);
  expect(park.engine).toBe(0); expect(at(0, 40, 0, 10).turns).toBeGreaterThan(at(0, 40, 0, 0).turns);
});
test('feet know what they walk on', () => { const w = buildWorld(), on = (x: number, y: number) => footOn(w, OX + x, OY + y); expect(on(10, 5)).toBe('wood'); expect(on(65, -119)).toBe('hard'); expect(on(14, -14)).toBe('grass'); });
