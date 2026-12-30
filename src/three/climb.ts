/**
 * Bodies on their way over things. The hands stay on the spot they took hold of while the body passes, so everything here is thought of in
 * the world: heights above the ground, metres from the start. Only at the end it becomes a pose around where the body is.
 * A shoulder is half a metre above the hips and an arm not much longer: whoever goes over a rail on one arm leans far over to that side.
 */
import type { Over } from '../../shared/tops.js';
import { along, beats, HAND_OVER, HOP_OVER, lasts, vaultHeight } from '../vault.js';
import type { Arm, Foot, Pose } from './pose.js';

const mix = (a: number, b: number, t: number) => a + (b - a) * t, cap = (t: number) => Math.max(0, Math.min(1, t)), ease = (t: number) => { const c = cap(t); return c * c * (3 - 2 * c); };
const HIP = 0.815, BENT = 0.69, /** ms: poses melt into each other and are that late, see people.ts */ LATE = 38;
type Spot = [side: number, forward: number, height: number];
const to = (a: Spot, b: Spot, t: number) => a.map((v, i) => mix(v, b[i], t)) as Spot;

export const climb = (p: Pose, k: number, o: Over): Pose => posture(p, Math.min(1, k + LATE / lasts(o)), o);

/** How far the hips are above the rail while the body leans on one straight arm beside it, and how far it leans over then. */
const ABOVE = 0.27, BANK = 0.86, wideOf = (o: Over) => o.leave - o.hold > 0.4;
/** How firmly each hand holds on, 0 to 1: right, left, and the right one a second time on something wide. */
export function holds(k: number, o: Over): [number, number, number] {
  const [up, on, off, down] = beats(o), z = o.hold - along(o, k), c = (k - on) / (off - on), f = (k - off) / (down - off), high = o.top > HAND_OVER, wide = wideOf(o);
  if (o.top <= HOP_OVER) return [0, 0, 0];
  if (!wide) {
    // One hand stays on the rail while the body passes beside it; on a high one the other one pulls too, until the legs come up
    const take = high ? ease((hipAt(k, o) + 1.2 - o.top) / 0.4) * ease((k / up - 0.25) / 0.75) : ease((k / on - 0.45) / 0.45), go = ease((-0.13 - z) / 0.14);
    return [take * (1 - go), high ? take * (1 - ease((k - mix(up, on, 0.62)) / (on - up) / 0.36)) : 0, 0];
  }
  const take = high ? ease((hipAt(k, o) + 1.2 - o.top) / 0.4) * ease((k / up - 0.25) / 0.75) : ease((0.85 - z) / 0.4), go = ease((-0.18 - z) / 0.34);
  return [take * (1 - ease((c - 0.2) / 0.34)), high ? take * (1 - ease((k - mix(up, on, 0.55)) / (on - up) / 0.4)) * (1 - go) : 0, ease((0.85 - (o.leave - along(o, k))) / 0.42) * (1 - ease((-0.2 - (o.leave - along(o, k))) / 0.4)) * (1 - ease((f - 0.3) / 0.4)) * ease((c - 0.05) / 0.3)];
}
function hipAt(k: number, o: Over) {
  const [up, on, off, down] = beats(o), high = o.top > HAND_OVER, wide = wideOf(o), r = cap((k - up) / (on - up)), c = cap((k - on) / (off - on)), over = o.top + (wide ? 0.27 : high ? ABOVE + 0.07 : ABOVE), seat = wide ? 0.17 * ease(c * 2.2) : 0; // on a car first above the hands, then down on it
  if (k < up) return mix(HIP, BENT, ease(k / up)); if (k < on) return mix(BENT, over, high ? ease(r) : 1 - (1 - r) ** 2);
  if (k < off) return over - seat + (wide ? 0 : 0.03 * Math.sin(Math.PI * c)); if (k < down) return mix(over - seat, BENT, cap((k - off) / (down - off)) ** 1.7); return mix(BENT, HIP, ease((k - down) / (1 - down)));
}
export function posture(p: Pose, k: number, o: Over): Pose {
  const [up, on, off, down] = beats(o), { top } = o, r = cap((k - up) / (on - up)), c = cap((k - on) / (off - on)), f = cap((k - off) / (down - off)), end = ease((k - down) / (1 - down)), pre = ease(k / up);
  if (top <= HOP_OVER) { // like a hurdle: one leg goes first, the other follows bent
    const low = k < up ? pre : k > down ? 1 - end : Math.max(0, 1 - r * 3, f * 4 - 3), mid = Math.sin(Math.PI * cap((k - up) / (down - up))), swing = (a: number, b: number): Arm => ({ swing: [a, b] });
    return { ...p, hip: HIP - 0.1 * low, lean: 0.05 + 0.12 * low + 0.16 * mid, twist: 0.14 * mid, nod: -0.05 * mid, loose: [0.5 * mid, mid], feet: [[0.11, mix(0.02, mix(0.5, 0.12, c), mid), 0.36 * mid * (1 - c * 0.6), 0.25 * mid], [mix(0.11, 0.2, mid), mix(-0.04, mix(-0.4, 0.1, c), mid), 0.42 * mid, 0.6 * mid * (1 - c)]], arms: [swing(mix(0, -0.7, mid), 0.9), swing(mix(0, 1, mid), 0.8)] };
  }
  return wideOf(o) ? across(p, k, o) : beside(p, k, o);
}
/**
 * Over a rail: the body leans over the arm that carries it and the legs pass on the other side, tucked, the left one first. The feet are
 * thought of from the hips, as far as a hip and a knee let them, and only near the ground from the ground.
 */
function beside(p: Pose, k: number, o: Over): Pose {
  const [up, on, off, down] = beats(o), { top } = o, high = top > HAND_OVER, air = vaultHeight(k, o), d = along(o, k), hip = hipAt(k, o), pre = ease(k / up), r = cap((k - up) / (on - up)), c = cap((k - on) / (off - on)), f = cap((k - off) / (down - off)), end = ease((k - down) / (1 - down));
  const s = ease(high ? (r - 0.5) / 0.5 : r * 1.05) * (1 - ease(f / 0.8)), bank = BANK * s, tip = 0.3 * s * (1 - c * 0.6);
  const lean = k < up ? mix(0.03, high ? 0.08 : 0.3, pre) : k < on ? mix(high ? 0.08 : 0.3, high ? 0.45 : 0.4, ease(r)) : k < off ? mix(high ? 0.45 : 0.4, 0.12, ease(c)) : mix(0.12, 0.26, ease(f)) * (1 - end) + 0.02 * end;
  // From the hips: to their right, up along the back, and ahead
  const sway = -0.24 * s, cb = Math.cos(bank), sb = Math.sin(bank), ct = Math.cos(tip), st = Math.sin(tip), from = ([x, u, z]: Spot): Spot => { const v = u * ct - z * st; return [sway + x * cb + v * sb, z * ct + u * st, hip - x * sb + v * cb]; };
  const loose: [number, number] = [0, 0], leg = (i: number): Foot => {
    // Where the foot is while the leg swings past: behind and folded, then ahead
    const g = cap((k - (i ? on - 0.35 * (on - up) : on - 0.05 * (on - up))) / ((off - on) * (i ? 1.05 : 1.2))), swing = from(i ? [-0.15, mix(-0.4, -0.5, ease(g)), mix(0.06, 0.56, ease(g))] : [mix(-0.02, 0.0, g), mix(-0.3, -0.36, ease(g)), mix(-0.16, 0.42, ease(g))]);
    // Before: pushing off from the spot it stands on, on a high one stepping up against it
    const stands = i ? 0.06 : 0.16, t = r * 2.2 + (i ? 1 : 0), climbs = high ? ease(r * 4) : 0, foot: Spot = high ? [i ? -0.13 : 0.13, mix(stands - d, o.hold - 0.1 - d, climbs), climbs * (Math.max(0, hip - 0.78) + 0.14 * Math.max(0, Math.sin(Math.PI * t)))] : [i ? -0.12 : 0.12, stands - d, 0];
    const lift = high ? ease((r - (i ? 0.38 : 0.54)) / 0.34) : ease((k - up * (i ? 0.45 : 0.9)) / ((on - up) * (i ? 0.72 : 0.8)));
    // After: the left one reaches for the ground first
    const land: Spot = [i ? -0.12 : 0.12, i ? 0.17 : -0.08, 0], fall = ease((f - (i ? 0.1 : 0.22)) / (i ? 0.75 : 0.78)), a = to(foot, to(swing, land, fall), lift);
    loose[i] = lift * (1 - ease((f - 0.45) / 0.5)); const pitch = high ? 0.5 * climbs * (1 - lift) : -0.7 * ease((k - up * 0.6) / (on - up) * 1.6) * (1 - lift);
    return [i ? -a[0] : a[0], a[1], Math.max(0, a[2] - 0.073 * lift * (1 - fall)) - air, k > down ? 0 : pitch];
  };
  const [first, left] = holds(k, o), palm = top + 0.025 - air, h = hip - air, rail = o.hold - d;
  const free: Spot = [0.24 + sway, 0.08 + 0.3 * lean, h + 0.02], right = to(free, [0.25, rail, palm], first);
  // The other arm balances: out to its side and ahead
  const hang: Spot = [0.24, 0.08 + 0.3 * lean, h + 0.02], out: Spot = [0.62, 0.3, h + 0.5], other = to(to(hang, out, s), [0.24, rail, palm], left);
  return { ...p, hip: h, sway, back: 0, lean, roll: -bank * 0.92, list: -bank, tip, twist: 0.3 * s * (c - 0.4), pelvis: 0, turn: 0, nod: high && k < on ? mix(-0.35, 0.05, ease(r * 1.4)) : 0.1 * s, feet: [leg(0), leg(1)].map((q) => [q[0], q[1], Math.max(-air, q[2]), q[3]] as Foot) as Pose['feet'], loose, arms: [{ to: right, palm: first }, { to: other, palm: left }], rest: [first, left], grip: 0.3 + 0.2 * Math.max(first, left) };
}
/** Over a car: up on the hands, down on it with the hip, and sliding across with both legs ahead. */
function across(p: Pose, k: number, o: Over): Pose {
  const [up, on, off, down] = beats(o), { top } = o, high = top > HAND_OVER, air = vaultHeight(k, o), d = along(o, k), hip = hipAt(k, o), pre = ease(k / up), r = cap((k - up) / (on - up)), c = cap((k - on) / (off - on)), f = cap((k - off) / (down - off)), end = ease((k - down) / (1 - down));
  const s = ease(r) * (1 - ease(f * 1.2)), bank = 0.55 * ease(high ? (r - 0.5) / 0.5 : r) * (1 - ease((c - 0.25) / 0.5)), sway = -0.25 * bank, over = top + 0.04, start = high ? 0.1 : 0.35, most = 0.6, lean = k < up ? mix(0.03, start, pre) : k < on ? mix(start, most, ease(r)) : k < off ? mix(most, -0.12, ease(c * 2)) : mix(-0.12, 0.3, ease(f)) * (1 - end) + 0.02 * end;
  const loose: [number, number] = [0, 0], leg = (i: number): Foot => {
    const late = i ? 0 : 0.14, lift = ease((r - late) / (1 - late)), wall = high ? ease(r * 4) * Math.max(0, hip - 0.76) : 0, t = ease((c - late * 0.7) / 0.45), stands = i ? 0.04 : 0.14;
    let y = mix(wall, over + 0.1 * Math.sin(Math.PI * t), lift), z = mix(high ? mix(stands - d, o.hold - 0.12 - d, ease(r * 4)) : stands - d, mix(i ? 0.44 : 0.36, i ? 0.8 : 0.7, t), lift);
    const x = mix(0.12, 0.1, lift) + (i ? 0.32 : -0.22) * bank, q = ease((f - (i ? 0 : 0.1)) / 0.85); y = mix(y, 0, q); z = mix(z, i ? 0.17 : -0.05, q); loose[i] = lift * (1 - ease((f - 0.4) / 0.5));
    return [x, z, Math.max(0, y) - air, (1 - lift) * -0.5 * ease(r * 3)];
  };
  const [first, left, second] = holds(k, o), palm = top + 0.025 - air, h = hip - air, hang: Spot = [0.25, 0.07 + 0.3 * lean, h + 0.02], out: Spot = [0.45, 0.16, h + 0.3], wing: Spot = [0.58, 0.26, h + 0.42], free = to(hang, out, Math.sin(Math.PI * cap(c * 0.5 + f * 0.5)) * (1 - f));
  const right = to(to(free, [high ? 0.25 : 0.22, o.hold - d, palm], first), [0.3, o.leave - d, palm], second), other = to(to(hang, wing, Math.max(bank / 0.55, 0.6 * s)), [0.25, o.hold - d, palm], left);
  return { ...p, hip: h, sway, back: 0, lean, roll: -bank - 0.1 * s, list: -bank, tip: -0.4 * s, twist: -0.12 * s, pelvis: 0, turn: 0, nod: high && k < on ? mix(-0.35, 0.1, ease(r * 1.4)) : 0.1 * s, feet: [leg(0), leg(1)], loose, arms: [{ to: right, palm: Math.max(first, second) }, { to: other, palm: left }], rest: [Math.max(first, second), left], grip: 0.3 + 0.2 * Math.max(first, left) };
}
