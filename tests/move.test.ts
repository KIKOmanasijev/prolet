import { expect, test } from 'vitest';
import { against, FEET, hop, HOP, push, type V } from '../src/move.js';

const RUN = 7, dt = 1 / 60, speed = (m: V) => Math.hypot(m.vx, m.vy);
const go = (m: V, s: number, dx: number, dy: number, want: number, air = false, step = dt) => { for (let t = 0; t < s - 1e-9; t += step) push(m, step, dx, dy, want, RUN, air); return m; };

test('bodies need a moment to get going and to stop, and reach their full speed', () => {
  const m = { vx: 0, vy: 0 };
  expect(speed(go(m, 0.1, 1, 0, RUN))).toBeLessThan(RUN * 0.6); expect(speed(go(m, 1, 1, 0, RUN))).toBeCloseTo(RUN, 0);
  const n = { ...m }; expect(speed(go(m, 0.1, 0, 0, 0))).toBeGreaterThan(2); expect(speed(go(m, 0.9, 0, 0, 0))).toBe(0);
  go(n, 0.1, -1, 0, RUN); expect(n.vx).toBeLessThan(2); // pressing the other way stops at once
});
test('it is the same at 30 and at 60 pictures a second', () => {
  for (const t of [0.2, 0.5]) expect(speed(go({ vx: 0, vy: 0 }, t, 1, 1, RUN, false, 1 / 30))).toBeCloseTo(speed(go({ vx: 0, vy: 0 }, t, 1, 1, RUN)), 0);
});
test('in the air speed stays without a key, turns to the side, and even turns back', () => {
  const m = go({ vx: RUN, vy: 0 }, 0.6, 0, 0, 0, true); expect(m.vx).toBe(RUN); const s = go({ vx: RUN, vy: 0 }, 0.55, 0, 1, RUN, true); expect(s.vy).toBeGreaterThan(RUN * 0.8); expect(speed(s)).toBeGreaterThan(RUN * 0.8); expect(speed(s)).toBeLessThan(RUN * 1.01);
  expect(go({ vx: RUN, vy: 0 }, 0.6, -1, 0, RUN, true).vx).toBeLessThan(-2); expect(go({ vx: 0, vy: 0 }, 0.3, 1, 0, 3.4, true).vx).toBeCloseTo(3.4, 1);
});
test('good hops get faster up to a limit, late ones only cost a little', () => {
  const m = { vx: RUN, vy: 0 }; let was = RUN;
  for (let i = 0; i < 4; i++) { go(m, 0.6, 1, 0, RUN, true); expect(hop(m, RUN, 20)).toBe(true); expect(speed(m)).toBeGreaterThan(was); was = speed(m); }
  for (let i = 0; i < 30; i++) hop(m, RUN, 0); expect(speed(m)).toBeCloseTo(RUN * FEET.most);
  expect(hop(m, RUN, HOP.late + 1)).toBe(false); const l = { vx: RUN, vy: 0 }; for (let t = 0; t < 0.2; t += dt) push(l, dt, 1, 0, RUN, RUN, false, t * 1000); expect(speed(l)).toBeLessThan(RUN); expect(speed(l)).toBeGreaterThan(RUN * 0.88);
});
test('one cannot run through somebody, but squeezes past in the end', () => {
  const m = { vx: RUN, vy: 0 }; const hit = against(m, 0, 0, 0.4, 0, dt)!; expect(hit.v).toBe(RUN); expect(m.vx).toBeLessThan(RUN / 2);
  for (let i = 0; i < 60; i++) { push(m, dt, 1, 0, 2.2, RUN, false); against(m, 0, 0, 0.4, 0, dt); } expect(m.vx).toBeGreaterThan(0.2); expect(m.vx).toBeLessThan(1.4);
  expect(against({ vx: -1, vy: 0 }, 0, 0, 0.4, 0, dt)).toBeNull();
});
