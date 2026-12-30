/** How two people shake hands, hug, dance and the like. Both know their side; `gap` in ../friends.ts puts them as far apart as the hands here need. */
import type { Act } from '../render.js';
import { beats } from '../../shared/together.js';
import { stepAt } from '../../shared/oro.js';
import { train } from './gym-moves.js';
import type { Pose } from './pose.js';

const TAU = Math.PI * 2;
export function together(p: Pose, act: Act): Pose {
  const { t, side } = act, low = p.seated ? 0.27 : 0, still = { ...p, turn: 0, twist: 0 }, s = Math.sin, other = p.arms[1];
  switch (act.k) {
    case 'wave': return { ...still, nod: -0.06, arms: [{ to: [0.3 + 0.1 * s(t * 11), 0.18, 1.74 - low], palm: 0 }, other], grip: 0 };
    case 'nice': return { ...still, lean: (p.lean ?? 0) + 0.07, nod: 0.08 + 0.05 * s(t * 3), arms: [{ to: [0, 0.2, 1.3 - low], palm: 0.1 }, other], grip: 0.2 };
    case 'shake': return { ...still, lean: (p.lean ?? 0) + 0.07, nod: 0.04 + 0.03 * s(t * 6), arms: [{ to: [0, 0.46, 1.04 - low * 0.3 + (t > 0.5 && t < 1.8 ? 0.035 * s(t * 15) : 0)], palm: 0 }, other], grip: 0.6 };
    case 'give': return { ...still, lean: (p.lean ?? 0) + 0.06, nod: 0.12, arms: [{ to: [0.02, 0.46, 1.1 - low * 0.4 - side * 0.05], palm: -0.7 }, other], grip: 0.35 };
    // Around the other one's back, each head over its own right
    case 'hug': return { ...still, lean: 0.07, sway: 0.012 * s(t * 2.2), turn: -0.45, nod: 0.06, arms: [{ to: [0.02, 0.47, 1.33 + 0.02 * s(t * 8)], palm: 0 }, { to: [0.14, 0.46, 1.12], palm: 0 }], grip: 0.15 };
    case 'toast': {
      const clink = t < 1.25, up = s(Math.min(1, t / 0.5) * (Math.PI / 2)), drink = Math.max(0, Math.min(1, (t - 1.4) / 0.4)) * Math.max(0, Math.min(1, (2.7 - t) / 0.3));
      return { ...still, nod: -0.24 * drink, arms: [clink ? { to: [0.05, 0.3 + 0.16 * up, 1.2 + 0.24 * up - low * 0.7], palm: 0.2 } : { to: [0.05, 0.36 - 0.12 * drink, 1.25 + 0.27 * drink - low], palm: 0.25 }, other], grip: 1 };
    }
    case 'rps': {
      const [mine, theirs] = side ? [act.v![1], act.v![0]] : act.v!, win = beats(mine, theirs), low2 = low * 0.6;
      if (t < 2.1) return { ...still, nod: 0.16, arms: [{ to: [0.08, 0.36, 1.12 - low2 + 0.17 * Math.abs(s((t / 0.7) * Math.PI))], palm: 0.1 }, { to: [0.03, 0.34, 1.0 - low2], palm: -1 }], grip: 1 };
      if (t < 3 || !win) return { ...still, nod: 0.12, arms: [{ to: [0.06, 0.45, 1.16 - low2], palm: mine === 1 ? 1 : 0.3 }, other], grip: [1, 0, 0.45][mine] };
      return win > 0 ? { ...still, nod: -0.12, arms: [{ to: [0.26, 0.12, 1.86 - low + 0.05 * s(t * 14)], palm: 0 }, { to: [0.26, 0.12, 1.86 - low + 0.05 * s(t * 14)], palm: 0 }], grip: 1 } : { ...still, lean: (p.lean ?? 0) + 0.08, nod: 0.35, arms: [{ swing: [0.05, 0.3] }, { swing: [0.05, 0.3] }], grip: 0.3 };
    }
    // A sparkler, drawing slow rings in the air
    case 'spark': return { ...still, nod: -0.1, arms: [{ to: [0.34 + 0.1 * s(t * 5), 0.32, 1.6 + 0.09 * Math.cos(t * 5) - low], palm: 0 }, other], grip: 1 };
    case 'train': return train(p, act.v![0], t);
    case 'oro': {
      // t counts bars. The feet take turns, crossing in front on the way to the right; hands are held low, the first one waves
      const { n, k } = stepAt(t), up = s(Math.PI * k) * 0.13, right = n % 2 === 0, going = n % 9 < 6, hop = act.hop === undefined ? 0 : s(Math.PI * act.hop), air = 0.2 * hop, bob = 0.025 * Math.abs(s(Math.PI * k)), cross = going ? 0.05 * s(Math.PI * k) : 0;
      const hand = (free: number): { to: [number, number, number]; palm: number } => (free ? { to: [0.33 + 0.05 * s(t * TAU), 0.16, 1.78 + 0.05 * s(t * TAU * 3) + air], palm: 0 } : { to: [0.56, 0.05, 1.0 + 0.06 * s(t * TAU) + air * 1.5], palm: 0.3 });
      return { ...still, hip: 0.79 + bob + air, sway: 0.03 * (right ? 1 : -1) * s(Math.PI * k), list: 0.03 * (right ? 1 : -1) * s(Math.PI * k), lean: 0.02, nod: -0.05 * hop, turn: going ? 0.3 : 0,
        feet: [[0.11, 0.02 + (right ? cross : 0), (right ? up : 0) + air, right ? up * 2 : 0], [0.11, 0.02 + (right ? 0 : cross * 2.4), (right ? 0 : up) + air, right ? 0 : up * 2]], arms: [hand(act.v?.[0] ?? 0), act.v?.[1] && !act.v[0] ? { to: [0.24, 0.02, 0.98 + air], palm: 0.4 } : hand(0)], grip: 0.5 };
    }
    case 'dance': {
      // One hand in each of theirs; steps from side to side, the same side for both as seen from outside
      const w = t * TAU * 0.98, m = side ? -1 : 1, beat = s(w) * m, a = 0.1 * s(w), hand = (q: number): [number, number, number] => [0.33, 0.45, 1.2 + a * q], lift = (up: number) => Math.max(0, up) * 0.075;
      return { ...still, hip: 0.8 - 0.018 * Math.abs(Math.cos(w)), sway: 0.055 * beat, list: 0.05 * beat, nod: 0.04 * s(w * 2), turn: 0.1 * beat, lean: 0.01, feet: [[0.11, 0.03, lift(-beat), lift(-beat) * 3], [0.11, 0.03, lift(beat), lift(beat) * 3]], arms: [{ to: hand(m), palm: 0.4 }, { to: hand(-m), palm: 0.4 }], grip: 0.6 };
    }
  }
}
