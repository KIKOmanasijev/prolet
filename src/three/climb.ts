/**
 * Bodies on their way over things. The hands stay on the spot they took hold of while the body passes, so everything here is thought of in
 * the world: heights above the ground, metres from the start. Only at the end it becomes a pose around where the body is.
 * A shoulder is half a metre above the hips and an arm not much longer: whoever leans on a fence has their hips just above it.
 */
import type { Over } from '../../shared/tops.js';
import { along, beats, HAND_OVER, HOP_OVER, lasts, vaultHeight } from '../vault.js';
import type { Arm, Foot, Pose } from './pose.js';

const mix = (a: number, b: number, t: number) => a + (b - a) * t, cap = (t: number) => Math.max(0, Math.min(1, t)), ease = (t: number) => { const c = cap(t); return c * c * (3 - 2 * c); };
const HIP = 0.815, BENT = 0.69, /** ms: poses melt into each other and are that late, see people.ts */ LATE = 38;
type Spot = [side: number, forward: number, height: number];
const to = (a: Spot, b: Spot, t: number) => a.map((v, i) => mix(v, b[i], t)) as Spot;

export const climb = (p: Pose, k: number, o: Over): Pose => posture(p, Math.min(1, k + LATE / lasts(o)), o);

/** How firmly each hand holds on, 0 to 1: right, left, and the right one a second time on something wide. */
export function holds(k: number, o: Over): [number, number, number] {
  const [up, on, off, down] = beats(o), z = o.hold - along(o, k), c = (k - on) / (off - on), f = (k - off) / (down - off), high = o.top > HAND_OVER, wide = o.leave - o.hold > 0.4;
  if (o.top <= HOP_OVER) return [0, 0, 0];
  const take = high ? ease((hipAt(k, o) + 1.2 - o.top) / 0.4) * ease((k / up - 0.25) / 0.75) : ease((1 - z) / 0.5), go = ease((-0.18 - z) / 0.34);
  return [take * (1 - ease((c - (wide ? 0.1 : 0)) / 0.42)), take * (1 - go) * (1 - ease((f - 0.35) / 0.4)), wide ? ease((0.85 - (o.leave - along(o, k))) / 0.42) * (1 - ease((-0.2 - (o.leave - along(o, k))) / 0.4)) * (1 - ease((f - 0.3) / 0.4)) * ease((c - 0.05) / 0.3) : 0];
}
function hipAt(k: number, o: Over) {
  const [up, on, off, down] = beats(o), high = o.top > HAND_OVER, wide = o.leave - o.hold > 0.4, r = cap((k - up) / (on - up)), c = cap((k - on) / (off - on)), over = o.top + (wide ? 0.04 : 0.05);
  if (k < up) return mix(HIP, BENT, ease(k / up)); if (k < on) return mix(BENT, over, high ? ease(r) : 1 - (1 - r) ** 2);
  if (k < off) return over + (high ? 0.03 * Math.sin(Math.PI * c) : 0); if (k < down) return mix(over, BENT, cap((k - off) / (down - off)) ** 1.7); return mix(BENT, HIP, ease((k - down) / (1 - down)));
}
export function posture(p: Pose, k: number, o: Over): Pose {
  const [up, on, off, down] = beats(o), { top } = o, air = vaultHeight(k, o), d = along(o, k), pre = ease(k / up), r = cap((k - up) / (on - up)), c = cap((k - on) / (off - on)), f = cap((k - off) / (down - off)), end = ease((k - down) / (1 - down)), low = k < up ? pre : k > down ? 1 - end : Math.max(0, 1 - r * 3, f * 4 - 3);
  if (top <= HOP_OVER) { // like a hurdle: one leg goes first, the other follows bent
    const mid = Math.sin(Math.PI * cap((k - up) / (down - up))), swing = (a: number, b: number): Arm => ({ swing: [a, b] });
    return { ...p, hip: HIP - 0.1 * low, lean: 0.05 + 0.12 * low + 0.16 * mid, twist: 0.14 * mid, nod: -0.05 * mid, feet: [[0.11, mix(0.02, mix(0.5, 0.12, c), mid), 0.36 * mid * (1 - c * 0.6), 0.25 * mid], [mix(0.11, 0.2, mid), mix(-0.04, mix(-0.4, 0.1, c), mid), 0.42 * mid, 0.6 * mid * (1 - c)]], arms: [swing(mix(0, -0.7, mid), 0.9), swing(mix(0, 1, mid), 0.8)] };
  }
  const high = top > HAND_OVER, wide = o.leave - o.hold > 0.4, hip = hipAt(k, o), s = ease(r) * (1 - ease(f * 1.2)), side = wide ? 0.25 * s : s, over = top + 0.13;
  // The chest goes over the hands, and up again behind them
  const lean = k < up ? mix(0.03, high ? 0.1 : 0.35, pre) : k < on ? mix(high ? 0.1 : 0.35, high ? (wide ? 0.75 : 0.5) : 0.72, ease(r)) : k < off ? mix(high ? (wide ? 0.75 : 0.5) : 0.72, wide ? 0.12 : 0.34, ease(c * (wide ? 2 : 1))) : mix(wide ? 0.12 : 0.34, 0.3, ease(f)) * (1 - end) + 0.02 * end;
  // Legs: pulled up beside the hands, across, and stretched for the ground; on a high one they first push against it
  const leg = (i: number): Foot => {
    const late = i ? 0.22 : 0, tuck = wide ? 0.05 : 0, z1 = wide ? 0.05 : i ? -0.1 : 0.12, z2 = wide ? (i ? 0.42 : 0.55) : i ? 0.3 : 0.56;
    let y: number, z: number, x = mix(i ? 0.12 : 0.11, i ? -0.14 : 0.4, side), pitch = 0.4 * s;
    if (high) { const t = r * 2.4 + (i ? 1 : 0), push = Math.max(0, hip - 0.72) * ease(r * 4) + 0.16 * Math.max(0, Math.sin(Math.PI * t)) * ease(r * 4), lift = ease((r + c * 0.6 - 0.72 - late * 0.6) / 0.28); y = mix(push, over + tuck, lift); z = mix(mix(0.02, Math.min(0.2, o.hold - o.enter - 0.04), ease(r * 4)), z1, lift); x = mix(0.13, x, lift); pitch = mix(-0.5 * ease(r * 4), pitch, lift); }
    else { y = mix(0, over + tuck, ease(r * 1.25 - late)); z = mix(i ? -0.22 : 0.04, z1, ease(r * 1.2)); }
    z = mix(z, z2, ease((c - (i ? 0.12 : 0)) / 0.75));
    if (f > 0) { const q = ease(f * 1.35); y = mix(over + tuck, 0, ease(f * 1.3)); z = mix(z2, i ? -0.06 : 0.12, q); pitch = mix(0.4, 0, f); }
    return [x, z, Math.max(0, y - air), k > down ? 0 : pitch];
  };
  const [first, left, second] = holds(k, o), palm = top + 0.025 - air, h = hip - air, hang: Spot = [0.25, 0.07 + 0.3 * lean, h], out: Spot = [0.6, -0.02, h + 0.34], free = to(hang, out, Math.sin(Math.PI * cap(c * 0.5 + f * 0.5)) * (1 - f) * 1.3);
  const right = to(to(free, [high ? 0.25 : 0.2, o.hold - d, palm], first), [0.3, o.leave - d, palm], second), other = to(hang, [high && !wide ? 0.25 : 0.29, o.hold - d, palm], left);
  return { ...p, hip: h, sway: 0.1 * side, back: 0, lean, roll: 0.32 * side * (1 - 0.4 * f), twist: wide ? 0 : mix(-0.25, 0.4, ease(c + f * 0.4)) * s, pelvis: 0.1 * side, list: 0.2 * side, turn: 0, nod: high && k < on ? mix(-0.35, 0.1, ease(r * 1.4)) : 0.12 * s, feet: [leg(0), leg(1)], arms: [{ to: right, palm: Math.max(first, second) }, { to: other, palm: left }], rest: [Math.max(first, second), left], grip: 0.3 + 0.2 * Math.max(first, left) };
}
