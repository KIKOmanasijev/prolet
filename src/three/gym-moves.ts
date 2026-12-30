/** How one trains in Premium Gym: one movement for every kind of machine, and where the hands are, so that the bars and handles go along (gym.ts). */
import { DECK, MACHINES, type Machine } from '../../shared/gym.js';
import { stride, type Foot, type Pose } from './pose.js';

type Spot = [side: number, forward: number, height: number];
const TAU = Math.PI * 2, s = Math.sin, c = Math.cos;
/** Up and down again, 0 to 1 to 0, once in so many seconds; it begins at 0. */
const rep = (t: number, every: number) => 0.5 - 0.5 * c((TAU * t) / every);
/** How long one repetition takes. */
const EVERY: Partial<Record<Machine['k'], number>> = { squat: 3, bench: 2.8, chin: 2.6, row: 2.3, ski: 1.9, legs: 2.8 };
const how = (m: Machine, t: number) => rep(t, EVERY[m.k] ?? 2.5);

/** Under a bar: the hips, how far they go back, and how far one leans. */
const deep = (r: number) => ({ hip: 0.8 - 0.33 * r, back: 0.05 + 0.24 * r, lean: 0.06 + 0.5 * r });
/** Where each hand is, seen from the feet; null where nothing is held that moves. */
export function hands(m: Machine, t: number): Spot | null {
  const r = how(m, t);
  switch (m.k) {
    case 'bench': return m.look ? [0.3, -0.44, 1.06 - 0.34 * r] : [0.34, -0.44, 1.08 - 0.32 * r];
    case 'squat': { const d = deep(r); return [0.36, 0.53 * s(d.lean) - d.back - 0.13, d.hip + 0.53 * c(d.lean) + 0.06]; }
    case 'pull': return m.look ? [0.09, 0.66 - 0.42 * r, 0.92] : [0.4, 0.24, 1.86 - 0.62 * r];
    case 'curl': { const a = 0.25 + 2 * r, [f, h] = m.look ? [0.32, 1.02] : [0.04, 1.1]; return [m.look ? 0.17 : 0.27, f + 0.27 * s(a), h - 0.27 * c(a)]; }
    case 'fly': return [0.68 - 0.56 * r, 0.12 + 0.36 * r, 1.3 - 0.12 * r];
    case 'row': return [0.09, 0.62 - 0.66 * r, 0.72 + 0.12 * r];
    case 'ski': return [0.15, 0.36 - 0.12 * r, 1.86 - 1.04 * r];
    case 'bar': return [0.13, 0.42 - 0.08 * r, 0.52 + 0.32 * r];
    default: return null;
  }
}
/** How high the feet are above the floor. */
export const upAt = (n: number, t: number) => { const m = MACHINES[n]; return m.k === 'chin' ? 0.37 + 0.4 * how(m, t) : DECK[m.k] ?? 0; };

/** Who trains where at this moment, for the things that move with them. */
export const busy = new Map<number, { t: number; at: number }>();
export function train(p: Pose, n: number, t: number): Pose {
  const m = MACHINES[n]; if (!m) return p; busy.set(n, { t, at: performance.now() });
  const r = how(m, t), h = hands(m, t), still: Pose = { ...p, turn: 0, twist: 0, sway: 0, nod: 0, lean: 0.02, seated: false, grip: 1 }, both = (q: Spot, palm = 1): Pose['arms'] => [{ to: q, palm }, { to: q, palm }], sat: Pose = { ...still, seated: true, hip: 0.56, feet: [[0.14, 0.42, 0, 0], [0.14, 0.4, 0, 0]] };
  const turn = (k: number, side: number, z: number, y: number, a: number): Foot => [side, z + a * c(k), y + a * s(k), 0.15 - 0.25 * c(k)];
  switch (m.k) {
    case 'run': return { ...stride(t * 1.32, 2.9, true), turn: 0 };
    case 'bike': { const k = -t * TAU * 1.25, air = m.look ? 0.13 * s(k) : 0; return { ...sat, hip: 0.97, lean: m.look ? 0.22 : 0.48, nod: -0.12, feet: [turn(k, 0.1, 0.2, 0.27, 0.16), turn(k + Math.PI, 0.1, 0.2, 0.27, 0.16)], arms: [{ to: [0.22, 0.5 + air, 1.2], palm: 0.6 }, { to: [0.22, 0.5 - air, 1.2], palm: 0.6 }] }; }
    case 'step': {
      const k = t * TAU * 0.8, w = s(k); if (m.look === 'climb') return { ...still, hip: 0.8, lean: 0.14, list: 0.05 * w, feet: [[0.12, 0.08, 0.13 + 0.12 * w, 0], [0.12, 0.08, 0.13 - 0.12 * w, 0]], arms: both([0.3, 0.42, 1.02]) };
      return { ...still, hip: 0.83, lean: 0.08, pelvis: 0.1 * w, feet: [[0.11, 0.21 * w, 0.06 + 0.06 * c(k), 0.2 * -w], [0.11, -0.21 * w, 0.06 - 0.06 * c(k), 0.2 * w]], arms: [{ to: [0.25, 0.4 - 0.14 * w, 1.2], palm: 0 }, { to: [0.25, 0.4 + 0.14 * w, 1.2], palm: 0 }] };
    }
    case 'row': return { ...sat, hip: 0.44, back: -0.12 + 0.34 * r, lean: 0.38 - 0.62 * r, feet: [[0.11, 0.62, 0.2, -0.7], [0.11, 0.62, 0.2, -0.7]], arms: both(h!) };
    case 'ski': return { ...still, hip: 0.81 - 0.13 * r, back: 0.16 * r, lean: 0.04 + 0.62 * r, feet: [[0.12, 0, 0, 0], [0.12, 0, 0, 0]], arms: both(h!, 0.3) };
    case 'bench': return { ...sat, hip: 0.55, lean: -1.43, nod: 0.12, feet: [[0.24, 0.42, 0, 0], [0.24, 0.42, 0, 0]], arms: both(h!) };
    case 'squat': return { ...still, ...deep(r), nod: -0.25 * r, feet: [[0.17, 0, 0, 0], [0.17, 0, 0, 0]], yaw: [-0.25, 0.25], arms: both(h!, 0.4) };
    case 'pull': return m.look ? { ...sat, hip: 0.5, lean: 0.24 - 0.32 * r, feet: [[0.12, 0.72, 0.2, -0.6], [0.12, 0.72, 0.2, -0.6]], arms: both(h!, 0) } : { ...sat, lean: -0.06 - 0.12 * r, nod: -0.22 * (1 - r), arms: both(h!) };
    case 'push': return { ...sat, lean: -0.08, arms: both(m.look === 'pec' ? [0.62 - 0.52 * r, 0.16 + 0.3 * r, 1.14] : [0.25, 0.26 + 0.3 * r, 1.08], m.look === 'pec' ? 0 : 1) };
    case 'legs': return m.look === 'extension' ? { ...sat, lean: -0.12, feet: [[0.1, 0.4 + 0.42 * r, 0.06 + 0.44 * r, -0.7 * r], [0.1, 0.4 + 0.42 * r, 0.06 + 0.44 * r, -0.7 * r]], arms: both([0.27, 0.04, 0.6]) } : { ...sat, hip: 0.5, lean: -0.55, nod: 0.25, feet: [[0.14, 0.5 + 0.28 * r, 0.52 + 0.06 * r, -1], [0.14, 0.5 + 0.28 * r, 0.52 + 0.06 * r, -1]], arms: both([0.29, 0, 0.55]) };
    case 'curl': return { ...still, lean: m.look ? 0.22 : -0.03 * r, arms: both(h!, m.look ? -0.8 : -0.6) };
    case 'fly': return { ...still, lean: 0.16, feet: [[0.1, 0.18, 0, 0], [0.12, -0.16, 0, 0]], arms: both(h!, 0) };
    case 'chin': return { ...still, nod: -0.2, tip: 0.05, feet: [[0.08, -0.1, 0.03, 0.8], [0.08, -0.12, 0.06, 0.8]], loose: [1, 1], arms: both([0.33, 0.06, 2.3 - upAt(n, t)]) };
    case 'bar': return { ...still, hip: 0.72, back: 0.24, lean: 0.92 - 0.1 * r, nod: -0.4, feet: [[0.2, 0, 0, 0], [0.2, 0, 0, 0]], arms: both(h!) };
  }
}
