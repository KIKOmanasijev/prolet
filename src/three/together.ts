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
    // Football. The other leg goes on with whatever it was doing
    case 'kick': {
      const back = Math.min(1, t / 0.12), hit = Math.max(0, Math.min(1, (t - 0.12) / 0.09)), home = Math.max(0, Math.min(1, (t - 0.23) / 0.19)), f = -0.42 * back + 1.02 * hit - 0.55 * home, h = 0.3 * back * (1 - hit) + 0.34 * hit * (1 - home);
      return { ...p, turn: 0, lean: 0.1 * back - 0.22 * hit * (1 - home), twist: 0.25 * back - 0.5 * hit * (1 - home), nod: 0.16, feet: [[0.09, f, h, 0.7 * back - 1.1 * hit * (1 - home)], p.feet[1]], arms: [{ swing: [0.5 * back - 0.9 * hit * (1 - home), 0.5] }, { swing: [-0.5 * back + 1 * hit * (1 - home), 0.6] }], grip: 0.4 };
    }
    case 'spin': return { ...p, turn: 0, hip: p.hip - 0.05, lean: 0.1, arms: [{ to: [0.52, 0.12, 1.12] }, { to: [0.5, 0.05, 1.06] }], grip: 0.3 };
    case 'cut': { const k = s(Math.PI * Math.min(1, t / 0.38)); return { ...p, turn: 0, hip: p.hip - 0.1 * k, list: 0.16 * k, sway: 0.09 * k, lean: 0.12 + 0.1 * k, arms: [{ to: [0.5, 0.1, 1.05] }, { swing: [-0.4 * k, 0.7] }], grip: 0.3 }; }
    case 'slide': {
      const k = Math.min(1, t / 0.13) * (1 - Math.max(0, Math.min(1, (t - 0.6) / 0.25))), m = (a: number, b: number) => a + (b - a) * k;
      return { ...still, hip: m(0.8, 0.2), lean: m(0.05, -0.5), nod: 0.3 * k, seated: k > 0.5, feet: [[0.08, m(0.05, 0.88), 0.09 * k, -0.5 * k], [0.16, m(0, 0.42), 0.02 * k, 0.2 * k]], arms: [{ to: [0.34, m(0.05, -0.3), m(0.85, 0.16)], palm: 1 }, { to: [0.42, m(0.05, 0.22), m(0.85, 0.72)] }], grip: 0.2 };
    }
    case 'trip': { const k = s(Math.PI * Math.min(1, t / 0.46)); return { ...p, turn: 0, hip: p.hip - 0.1 * k, lean: (p.lean ?? 0) + 0.42 * k, sway: 0.05 * k, arms: [{ to: [0.4, 0.36, 1.05] }, { to: [0.42, 0.24, 1.12] }], grip: 0.1 }; }
    case 'fall': {
      const k = Math.min(1, t / 0.24) * (1 - Math.max(0, Math.min(1, (t - 0.62) / 0.38))), m = (a: number, b: number) => a + (b - a) * k;
      return { ...still, hip: m(0.8, 0.34), lean: m(0.05, 0.95), nod: -0.25 * k, feet: [[0.12, m(0.02, -0.42), 0.04 * k, 1 * k], [0.13, m(0, -0.2), 0.04 * k, 0.9 * k]], arms: [{ to: [0.24, m(0.1, 0.62), m(0.85, 0.12)], palm: 1 }, { to: [0.22, m(0.1, 0.58), m(0.85, 0.12)], palm: 1 }], grip: 0.05 };
    }
    case 'cheer': { const up = Math.abs(s(t * 7)) * 0.2, w = 0.05 * s(t * 14); return { ...still, hip: 0.8 + up, nod: -0.2, feet: [[0.12, 0.03, up, up * 2], [0.12, 0, up, up * 2]], arms: [{ to: [0.32 + w, 0.1, 1.92 + up], palm: 0 }, { to: [0.32 - w, 0.1, 1.92 + up], palm: 0 }], grip: 1 }; }
    // Low on the boards, feet on the runners; whoever sits behind holds the one in front
    case 'sled': { const [l, up] = act.v!, j = up > 0.05 ? 0.09 : 0, b = 0.008 * s(t * 23), h = up + b; return { ...still, seated: true, hip: 0.35 + h + j, lean: (side ? 0.12 : -0.14) + j, sway: 0.05 * l, roll: 0.16 * l, nod: side ? 0.02 : 0.1, turn: 0.2 * l, feet: side ? [[0.27, 0.42, 0.1 + h, 0], [0.27, 0.42, 0.1 + h, 0]] : [[0.2, 0.62, 0.17 + h, -0.35], [0.2, 0.62, 0.17 + h, -0.35]], arms: side ? [{ to: [0.17, 0.42, 0.66 + h], palm: 0.4 }, { to: [0.17, 0.42, 0.66 + h], palm: 0.4 }] : [{ to: [0.24, 0.3 + 0.05 * l, 0.43 + h], palm: 0.7 }, { to: [0.24, 0.3 - 0.05 * l, 0.43 + h], palm: 0.7 }], grip: 0.8 }; }
    case 'tow': return { ...still, hip: 0.79, lean: -0.13, feet: [[0.1, 0.16, 0.01, -0.1], [0.12, 0.05, 0.01, -0.1]], arms: [{ to: [0.03, 0.3, 1.42 + 0.02 * s(t * 5)], palm: 0 }, { swing: [-0.35, 0.3] }], grip: 1 };
    case 'train': return train(p, act.v![0], t);
    // The band at weddings: a trumpet at the lips, the big drum on the belly, and whatever is thrown
    case 'play': { const b = 0.02 * s(t * 8.8), big = act.v?.[0] ?? 0; return { ...still, hip: 0.8 - 0.012 * Math.abs(s(t * 4.4)), sway: 0.03 * s(t * 2.2), lean: -0.04, nod: -0.06, arms: big ? [{ to: [0.12, 0.34, 1.2 + b], palm: 0.2 }, { to: [0.16, 0.3, 1.02 + b], palm: 0.4 }] : [{ to: [0.05, 0.31, 1.47 + b], palm: 0.1 }, { to: [0.02, 0.27, 1.43 + b], palm: 0.1 }], grip: 0.8 }; }
    case 'drum': { const a = Math.max(0, s(t * 8.8)), b = Math.max(0, s(t * 17.6 + 1)); return { ...still, hip: 0.8 - 0.015 * a, sway: 0.03 * s(t * 2.2), nod: 0.08 * a, arms: [{ to: [0.5 - 0.1 * a, 0.36, 1.16 - 0.12 * a], palm: 0.2 }, { to: [0.42 - 0.06 * b, 0.4, 1.02 - 0.05 * b], palm: 0.2 }], grip: 1 }; }
    case 'toss': { const up = s(Math.min(1, t / 0.45) * (Math.PI / 2)) * (1 - Math.max(0, Math.min(1, (t - 0.7) / 0.4))), over = act.v?.[0] ?? 0; return { ...still, lean: -0.1 * up * over, nod: -0.12 * up, arms: over ? [{ to: [0.14, 0.3 - 0.36 * up, 1.05 + 0.85 * up], palm: 0 }, { to: [0.14, 0.3 - 0.36 * up, 1.05 + 0.85 * up], palm: 0 }] : [{ to: [0.1, 0.3 + 0.2 * up, 1.05 + 0.6 * up], palm: -0.4 }, other], grip: 0.4 * (1 - up) }; }
    case 'oro': {
      // t counts bars. The feet take turns, crossing in front on the way to the right; hands are held low, the first one waves
      const { n, k } = stepAt(t), up = s(Math.PI * k) * 0.13, right = n % 2 === 0, going = n % 9 < 6, hop = act.hop === undefined ? 0 : s(Math.PI * act.hop), air = 0.2 * hop, bob = 0.025 * Math.abs(s(Math.PI * k)), cross = going ? 0.05 * s(Math.PI * k) : 0;
      const hand = (free: number): { to: [number, number, number]; palm: number } => (free ? { to: [0.33 + 0.05 * s(t * TAU), 0.16, 1.78 + 0.05 * s(t * TAU * 3) + air], palm: 0 } : { to: [0.56, 0.05, 1.0 + 0.06 * s(t * TAU) + air * 1.5], palm: 0.3 });
      return { ...still, hip: 0.79 + bob + air, sway: 0.03 * (right ? 1 : -1) * s(Math.PI * k), list: 0.03 * (right ? 1 : -1) * s(Math.PI * k), lean: 0.02, nod: -0.05 * hop, turn: going ? 0.3 : 0,
        feet: [[0.11, 0.02 + (right ? cross : 0), (right ? up : 0) + air, right ? up * 2 : 0], [0.11, 0.02 + (right ? 0 : cross * 2.4), (right ? 0 : up) + air, right ? 0 : up * 2]], arms: [hand(act.v?.[0] ?? 0), act.v?.[1] && !act.v[0] ? { to: [0.24, 0.02, 0.98 + air], palm: 0.4 } : hand(0)], grip: 0.5 };
    }
    case 'groove': {
      // Down on the beat, up between: a step from side to side, hands in the air, a jump, or a turn with open arms
      const k = act.v?.[0] ?? 0, beat = s(t * Math.PI), dip = Math.abs(beat), l = beat > 0 ? 1 : -1, lift = (up: number) => Math.max(0, up) * 0.09, side_ = 0.06 * beat;
      if (k === 1) return { ...still, hip: 0.78 + 0.03 * dip, sway: side_, list: 0.05 * beat, nod: -0.12, feet: [[0.13, 0.03, lift(-beat) * 0.5, 0], [0.13, 0, lift(beat) * 0.5, 0]], arms: [{ to: [0.28 + 0.08 * beat, 0.12, 1.86 + 0.06 * dip], palm: 0 }, { to: [0.28 - 0.08 * beat, 0.12, 1.86 + 0.06 * dip], palm: 0 }], grip: 0.1 };
      if (k === 2) { const up = Math.max(0, s(t * TAU)) * 0.16; return { ...still, hip: 0.78 + up, nod: -0.05, feet: [[0.12, 0.03, up, up * 2], [0.12, 0, up, up * 2]], arms: [{ to: [0.4, 0.2, 1.3 + up * 2], palm: 0.2 }, { to: [0.4, 0.2, 1.3 + up * 2], palm: 0.2 }], grip: 0.6 }; }
      if (k === 3) return { ...still, hip: 0.8 - 0.02 * dip, list: 0.06, nod: -0.05, feet: [[0.12, 0.06 * beat, lift(-beat), 0], [0.12, -0.06 * beat, lift(beat), 0]], arms: [{ to: [0.58, 0.08, 1.38 + 0.05 * beat], palm: 0.2 }, { to: [0.58, 0.08, 1.38 - 0.05 * beat], palm: 0.2 }], grip: 0.1 };
      return { ...still, hip: 0.79 - 0.03 * dip, sway: side_ * 1.4, list: 0.05 * beat, turn: 0.18 * beat, nod: 0.05 * dip, feet: [[0.12 + (l < 0 ? 0.07 * dip : 0), 0.02, lift(-beat), lift(-beat) * 2], [0.12 + (l > 0 ? 0.07 * dip : 0), 0.02, lift(beat), lift(beat) * 2]], arms: [{ to: [0.24, 0.3 + 0.1 * beat, 1.12 + 0.05 * beat], palm: 0.4 }, { to: [0.24, 0.3 - 0.1 * beat, 1.12 - 0.05 * beat], palm: 0.4 }], grip: 0.8 };
    }
    case 'dance': {
      // One hand in each of theirs; steps from side to side, the same side for both as seen from outside
      const w = t * TAU * 0.98, m = side ? -1 : 1, beat = s(w) * m, a = 0.1 * s(w), hand = (q: number): [number, number, number] => [0.33, 0.45, 1.2 + a * q], lift = (up: number) => Math.max(0, up) * 0.075;
      return { ...still, hip: 0.8 - 0.018 * Math.abs(Math.cos(w)), sway: 0.055 * beat, list: 0.05 * beat, nod: 0.04 * s(w * 2), turn: 0.1 * beat, lean: 0.01, feet: [[0.11, 0.03, lift(-beat), lift(-beat) * 3], [0.11, 0.03, lift(beat), lift(beat) * 3]], arms: [{ to: hand(m), palm: 0.4 }, { to: hand(-m), palm: 0.4 }], grip: 0.6 };
    }
  }
}
