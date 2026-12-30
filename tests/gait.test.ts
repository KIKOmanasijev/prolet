import { expect, test } from 'vitest';
import * as THREE from 'three';
import { gait, LEGS, strideOf, Walker, type Legs } from '../src/gait.js';
import { Motion, RUN, WALK } from '../src/motion.js';
import { buildWorld, SPAWN } from '../shared/world.js';
import { body } from './body.js';
import { BACK, ELBOW, stride, WRIST } from '../src/three/pose.js';

const SMALL: Legs = { ...LEGS, thigh: 0.394, shin: 0.399, ankle: 0.07, hip: 0.097, ball: 0.112 }, deg = (r: number) => (r * 180) / Math.PI;
const ALL = [[0.5, false], [1, false], [1.4, false], [1.76, false], [WALK, false], [2.6, false], [2.7, true], [3.5, true], [5, true], [RUN, true]] as const, N = 400;

const between = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => Math.PI - a.clone().sub(b).angleTo(c.clone().sub(b));

test('step length and cadence are those of real people', () => {
  const steps = (v: number, r: boolean) => gait(v, r).rate * 120;
  expect(steps(1.4, false)).toBeGreaterThan(105); expect(steps(1.4, false)).toBeLessThan(125);
  expect(steps(WALK, false)).toBeLessThan(150); expect(steps(3.5, true)).toBeGreaterThan(160); expect(steps(RUN, true)).toBeLessThan(215);
  for (const [v, r] of ALL) { const g = gait(v, r); expect(g.duty * g.stride).toBeLessThan(1.25); expect(r ? g.duty < 0.5 : g.duty > 0.5).toBe(true); expect(g.rate * g.stride).toBeCloseTo(v, 5); }
});
test('feet do not slide: heel, sole or ball stays on one spot while a foot is down', () => {
  for (const legs of [LEGS, SMALL]) for (const [v, r] of ALL) {
    const w = new Walker(v, r, legs), spot = { heel: [] as number[], ball: [] as number[] };
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * w.g.duty, f = w.foot(t), move = t * w.g.stride, at = (arm: number) => ({ z: f.z + move + arm * Math.cos(f.pitch) + legs.ankle * Math.sin(f.pitch), y: f.y + arm * Math.sin(f.pitch) - legs.ankle * Math.cos(f.pitch) }), heel = at(-legs.heel), ball = at(legs.ball);
      expect(heel.y).toBeGreaterThan(-1e-6); expect(ball.y).toBeGreaterThan(-1e-6); expect(Math.min(heel.y, ball.y)).toBeLessThan(1e-6);
      if (f.pitch >= 0) spot.heel.push(heel.z); if (f.pitch <= 0) spot.ball.push(ball.z);
    }
    for (const s of Object.values(spot)) expect(Math.max(...s) - Math.min(...s)).toBeLessThan(0.001);
  }
});
test('the skeleton puts the feet where the step wants them', () => {
  const { rig, P, show } = body();
  for (const [v, r] of ALL) { const w = new Walker(Math.round(v * 20) / 20, r, rig.legs); for (let i = 0; i < 60; i++) { const t = i / 60; show(stride(t, v, r, rig.legs, rig.tall)); const f = w.foot(t), a = P('foot_r'); expect(Math.hypot(a.z - f.z, a.y - f.y), `${v} at ${t}`).toBeLessThan(0.012); } }
});
test('joints stay within what bodies can do, and knees bend as measured', () => {
  const { rig, P, show } = body();
  for (const [v, r] of ALL) {
    let knee = 0, least = 9;
    for (let i = 0; i < 100; i++) {
      show(stride(i / 100, v, r, rig.legs, rig.tall));
      for (const n of ['r', 'l']) {
        const k = between(P(`thigh_${n}`), P(`calf_${n}`), P(`foot_${n}`)), e = between(P(`upperarm_${n}`), P(`lowerarm_${n}`), P(`hand_${n}`)), h = between(P(`lowerarm_${n}`), P(`hand_${n}`), P(`middle_01_${n}`)), hip = Math.atan2(P(`calf_${n}`).z - P(`thigh_${n}`).z, P(`thigh_${n}`).y - P(`calf_${n}`).y), shin = Math.atan2(P(`calf_${n}`).z - P(`foot_${n}`).z, P(`calf_${n}`).y - P(`foot_${n}`).y);
        knee = Math.max(knee, k); least = Math.min(least, k);
        expect(P(`calf_${n}`).z - (P(`thigh_${n}`).z + P(`foot_${n}`).z) / 2, 'knees bend forwards').toBeGreaterThan(-0.03);
        expect(e).toBeLessThan(ELBOW + 0.01); expect(h).toBeLessThan(BACK + 0.35); expect(deg(hip)).toBeGreaterThan(-40); expect(deg(hip)).toBeLessThan(85); void shin;
      }
    }
    if (r) { expect(deg(knee)).toBeGreaterThan(80); expect(deg(knee)).toBeLessThan(135); } else { expect(deg(knee)).toBeGreaterThan(50); expect(deg(knee)).toBeLessThan(75); expect(deg(least)).toBeLessThan(18); }
  }
  expect(WRIST).toBeLessThan(0.7);
});
test('no joint snaps, and the end of a cycle runs into its beginning', () => {
  const { rig, b, show } = body(), names = Object.keys(b).filter((n) => /pelvis|spine|head|thigh|calf|foot|arm|hand_/.test(n)), q = () => names.map((n) => b[n].quaternion.clone());
  for (const [v, r] of ALL) {
    const g = gait(v, r); show(stride(-1 / N, v, r, rig.legs, rig.tall)); let last = q(), step = names.map(() => 0);
    for (let i = 0; i <= N; i++) { // across the seam at 1
      show(stride(i / N, v, r, rig.legs, rig.tall)); const now = q();
      now.forEach((o, k) => { const a = o.angleTo(last[k]), rate = a * N * g.rate; expect(rate, `${names[k]} at ${i / N}, ${v} m/s`).toBeLessThan(r ? 30 : 21); if (i) expect(deg(Math.abs(a - step[k])), `${names[k]} jerks at ${i / N}, ${v} m/s`).toBeLessThan(1.25); step[k] = a; }); last = now;
    }
    show(stride(0, v, r, rig.legs, rig.tall)); const a = q(); show(stride(1, v, r, rig.legs, rig.tall)); q().forEach((o, k) => expect(o.angleTo(a[k])).toBeLessThan(1e-4));
  }
});
test('hips and chest turn against each other, arms against legs, and the head stays still', () => {
  const { rig, P, b, show } = body();
  for (const [v, r] of [[WALK, false], [RUN, true]] as const) {
    show(stride(0, v, r, rig.legs, rig.tall)); // right heel in front
    expect(P('foot_r').z).toBeGreaterThan(P('foot_l').z); expect(P('thigh_r').z).toBeGreaterThan(P('thigh_l').z); expect(P('upperarm_r').z).toBeLessThan(P('upperarm_l').z); expect(P('hand_r').z).toBeLessThan(P('hand_l').z);
    const face: THREE.Quaternion[] = [], tip = (n: string, k: number) => { let best = 0, at = 0; for (let i = 0; i < 100; i++) { const a = (stride(i / 100, v, r).arms[0] as { swing: number[] }).swing[k]; if (!i || a > best) { best = a; at = i / 100; } } void n; return at; };
    for (let i = 0; i < 50; i++) { show(stride(i / 50, v, r, rig.legs, rig.tall)); face.push(b.head.getWorldQuaternion(new THREE.Quaternion())); }
    for (const f of face) expect(deg(f.angleTo(face[0]))).toBeLessThan(2.5);
    expect(tip('shoulder', 0)).toBeLessThan(tip('elbow', 1)); expect(tip('elbow', 1)).toBeLessThan(tip('wrist', 2));
  }
});
test('the body covers one stride of ground in one cycle, at any frame rate', () => {
  const world = buildWorld();
  for (const v of [1.4, WALK, RUN]) for (const step of [1 / 30, 1 / 60]) {
    const m = new Motion(world, SPAWN.x, SPAWN.y, 0); let x = SPAWN.x, turns = 0, last = 0; const go = () => { x += v * step; m.update(step, { x, y: SPAWN.y }); };
    for (let t = 0; t < 1; t += step) go(); const from = x; last = m.cycle; const c0 = m.cycle;
    for (let t = 0; t < 4; t += step) { go(); if (m.cycle < last) turns++; last = m.cycle; }
    expect(turns + m.cycle - c0).toBeCloseTo((x - from) / strideOf(v, v > 2.95), 1); expect(m.running).toBe(v === RUN);
  }
});
