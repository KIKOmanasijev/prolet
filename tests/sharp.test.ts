import { expect, it } from 'vitest';
import { beat, judge, Pacer, typical } from '../src/three/quality.js';

/** A computer: how long its card needs for the sharpest picture, its processor for any, and how long the screen shows one. The card clocks down when it has little to do, so its timer always shows it well used. */
function play(p: Pacer, o: { card: number; cpu: number; screen: number; steps?: number; odd?: (i: number) => number }) {
  const seen: number[] = [];
  for (let i = 0; i < (o.steps ?? 200); i++) {
    const gap = beat(o.screen, p.full), works = Math.max(o.cpu, o.card * (0.15 + 0.85 * p.quality ** 2)) * (o.odd?.(i) ?? 1), ms = Math.max(gap, Math.ceil(works / o.screen - 0.05) * o.screen);
    p.step(ms, ms > gap * 1.2, Math.max(o.card * (0.15 + 0.85 * p.quality ** 2), gap * 0.8)); seen.push(p.quality);
  }
  return seen;
}
it('a few slow pictures are not the typical one', () => {
  expect(typical([...Array(41).fill(10), 120, 90, 60, 240])).toBeCloseTo(10); expect(typical(Array(45).fill(25))).toBe(25);
  expect(typical([...Array(22).fill(10), ...Array(23).fill(20)])).toBeGreaterThan(12); // every second one late is not a hitch
});
it('a card that clocks down because it is bored keeps the sharp picture', () => { const seen = play(new Pacer(0.35), { card: 9, cpu: 5, screen: 10 }); expect(Math.min(...seen)).toBe(1); });
it('one slow moment takes nothing away', () => { const p = new Pacer(0.35); play(p, { card: 8, cpu: 5, screen: 10, odd: (i) => (i % 20 === 7 ? 3 : 1) }); expect(p.quality).toBe(1); });
it('starts lower and gets sharper by itself where the card can do it', () => { const p = new Pacer(0.35, 0.6), seen = play(p, { card: 9, cpu: 5, screen: 10, steps: 24 }); expect(seen[0]).toBeLessThan(0.7); expect(seen.at(-1)).toBe(1); });
it('comes back after something else kept the card busy for a while', () => { const p = new Pacer(0.35); play(p, { card: 8, cpu: 4, screen: 10, steps: 260, odd: (i) => (i < 20 ? 2.5 : 1) }); expect(p.quality).toBe(1); expect(p.full).toBe(true); });
it('fewer pixels are no help for a busy processor: fewer pictures, evenly, and all of them sharp', () => { const p = new Pacer(0.35); play(p, { card: 6, cpu: 14, screen: 10 }); expect(p.quality).toBe(1); expect(p.full).toBe(false); });
it('a slower card gets a picture it can draw, and holds it', () => {
  const p = new Pacer(0.35), seen = play(p, { card: 40, cpu: 6, screen: 16.67, steps: 400 }), last = seen.slice(-200); expect(Math.max(...last)).toBeLessThan(0.75); expect(Math.min(...last)).toBeGreaterThan(0.4);
  let turns = 0; for (let i = 2; i < last.length; i++) if ((last[i] - last[i - 1]) * (last[i - 1] - last[i - 2]) < 0 || last[i] < last[i - 1]) turns++; expect(turns).toBeLessThan(5);
});
it('takes even steps of the screen', () => {
  expect(beat(10, true)).toBe(10); expect(beat(10, false)).toBe(20); expect(beat(16.67, true)).toBeCloseTo(16.67); expect(beat(16.67, false)).toBeCloseTo(16.67);
  expect(beat(1000 / 144, true)).toBeCloseTo(6.94, 1); expect(beat(1000 / 144, false)).toBeCloseTo(13.9, 1); expect(beat(1000 / 240, true)).toBeCloseTo(8.33, 1); expect(beat(1000 / 120, false)).toBeCloseTo(16.67, 1);
});
it('a real card may draw the whole screen sharp', () => { expect(judge('Apple M5 Pro', 15, 16, false).pixels).toBeGreaterThanOrEqual(9e6); expect(judge('Intel(R) Iris(R) Xe Graphics', 8, 8, false).pixels).toBe(1.6e6); });
