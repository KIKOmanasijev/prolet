import * as THREE from 'three';
import { expect, test } from 'vitest';
import type { Over } from '../shared/tops.js';
import { holds, posture } from '../src/three/climb.js';
import { stand } from '../src/three/pose.js';
import { along, beats, lasts, vaultHeight } from '../src/vault.js';
import { body } from './body.js';

const fence = (top: number): Over => ({ top, enter: top > 1.32 ? 0.7 : 0.58, hold: 1, leave: 1, exit: 1.4, distance: 1.9 }), car = (top: number): Over => ({ top, enter: 0.7, hold: 1.15, leave: 2.05, exit: 2.7, distance: 3 });
const ALL: [string, Over][] = [['low bed', fence(0.7)], ['bench', fence(0.88)], ['fence', fence(1.05)], ['white fence', fence(1.28)], ['iron fence', fence(1.75)], ['wall', fence(2.3)], ['bonnet', car(1)], ['roof', car(1.45)]];

test.each(ALL)('hands stay where they took hold: %s', (_, o) => {
  const { rig, P, show } = body(), n = 240, held = [0, 0, 0]; let worst = 0, jerk = 0, was: number[] | undefined; const log: string[] = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, air = vaultHeight(k, o), d = along(o, k), pose = posture(stand(0), k, o), h = holds(k, o); show(pose);
    [h[0], h[1], h[2]].forEach((v, j) => { if (v < 0.98) return; held[j]++; const p = rig.hands[j === 1 ? 1 : 0], e = Math.hypot(p.z + d - (j === 2 ? o.leave : o.hold), Math.max(0, Math.abs(p.y + air - o.top - 0.04) - 0.04)); worst = Math.max(worst, e); if (process.env.LOG && i % 6 === 0) log.push(`${k.toFixed(2)} hand${j} z ${(p.z + d - (j === 2 ? o.leave : o.hold)).toFixed(2)} y ${(p.y + air - o.top).toFixed(2)}`); });
    for (const f of ['foot_r', 'foot_l']) { const a = P(f), z = a.z + d, y = a.y + air; expect(a.y + air, `${f} in the ground at ${k}`).toBeGreaterThan(-0.02); if (Math.abs(z - o.hold) < 0.05 || (z > o.hold && z < o.leave)) expect(y, `${f} through it at ${k.toFixed(2)}`).toBeGreaterThan(o.top - 0.02); }
    const now = [...rig.hands, P('head')].flatMap((v) => [v.x, v.y + air, v.z + d]); if (was) jerk = Math.max(jerk, ...now.map((v, q) => Math.abs(v - was![q]) / (lasts(o) / n / 1000))); was = now;
  }
  if (process.env.LOG) console.log(_, held.map((v) => ((v / n) * lasts(o)).toFixed(0) + ' ms').join(' '), 'worst', worst.toFixed(3), 'fastest', jerk.toFixed(1), '\n' + log.join('\n'));
  expect((Math.max(held[0], held[1]) / n) * lasts(o)).toBeGreaterThan(110); if (o.top > 1.7) expect((held[1] / n) * lasts(o)).toBeGreaterThan(130); expect(worst).toBeLessThan(o.leave > o.hold ? 0.14 : 0.1); expect(jerk).toBeLessThan(23); expect(beats(o)[3]).toBeLessThan(1);
});

test.each(ALL)('hips and knees bend only as far as real ones: %s', (_, o) => {
  const { P, b, show } = body(), n = 200, deg = 180 / Math.PI, most = { knee: 0, up: 0, out: 0, in: 0 };
  for (let i = 0; i <= n; i++) {
    show(posture(stand(0), i / n, o)); const back = b.pelvis.getWorldQuaternion(new THREE.Quaternion()).invert();
    for (const [f, s] of [['r', -1], ['l', 1]] as const) {
      const hip = P(`thigh_${f}`), knee = P(`calf_${f}`), foot = P(`foot_${f}`), thigh = knee.clone().sub(hip), shin = foot.clone().sub(knee), t = thigh.clone().applyQuaternion(back).normalize(), out = Math.asin(t.x * s) * deg;
      most.knee = Math.max(most.knee, thigh.angleTo(shin) * deg); most.up = Math.max(most.up, Math.atan2(t.z, -t.y) * deg); most.out = Math.max(most.out, out); most.in = Math.max(most.in, -out);
    }
  }
  if (process.env.LOG) console.log(_, JSON.stringify(most, (k, v) => (typeof v === 'number' ? Math.round(v) : v)));
  expect(most.knee).toBeLessThan(142); expect(most.up).toBeLessThan(o.leave > o.hold ? 137 : 125); expect(most.out).toBeLessThan(45); expect(most.in).toBeLessThan(28);
});
