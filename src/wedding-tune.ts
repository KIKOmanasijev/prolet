/** The brass band at weddings: a fast oro in 7/8 and a чочек in 9/8, made for this game, and the horns of the convoy. */
import { BAR, EIGHTH } from '../shared/oro.js';
import { horn, skin, type Tone } from './oro.js';

/** Steps from D to the notes of this scale, for the second trumpet. */
const SCALE = [0, 2, 3, 6, 7, 9, 10], hz = (n: number) => 293.66 * 2 ** (n / 12);
const below = (n: number, by: number) => { const o = Math.floor(n / 12), i = SCALE.indexOf(n - o * 12), k = i - by; return i < 0 ? n - 4 : SCALE[((k % 7) + 7) % 7] + 12 * (o + Math.floor(k / 7)); };
type Line = [at: number, note: number, long: number][];
/** Two bars each. */
const ORO: Line[] = [
  [[0, 7, 2], [2, 6, 1], [3, 7, 2], [5, 9, 1], [6, 7, 1], [7, 6, 1], [8, 7, 1], [9, 6, 1], [10, 3, 2], [12, 2, 2]],
  [[0, 0, 2], [2, 2, 1], [3, 3, 1], [4, 6, 1], [5, 7, 2], [7, 6, 1], [8, 3, 1], [9, 2, 1], [10, 0, 4]],
  [[0, 12, 1], [1, 12, 1], [2, 10, 1], [3, 9, 1], [4, 10, 1], [5, 12, 2], [7, 10, 1], [8, 9, 1], [9, 7, 1], [10, 9, 2], [12, 7, 2]],
  [[0, 10, 2], [2, 9, 1], [3, 7, 2], [5, 6, 2], [7, 7, 1], [8, 6, 1], [9, 3, 1], [10, 2, 1], [11, 3, 1], [12, 0, 2]],
], ORDER = [0, 1, 0, 1, 2, 3, 2, 3], ROOTS = [0, 0, 0, 0, 5, 0, -2, 0];
const COCEK: Line[] = [
  [[0, 7, 1], [1, 9, 1], [2, 7, 1], [3, 6, 1], [4, 7, 2], [6, 12, 1], [7, 10, 1], [8, 9, 1]],
  [[0, 7, 2], [2, 6, 1], [3, 3, 1], [4, 2, 2], [6, 3, 1], [7, 2, 1], [8, 0, 1]],
];
/**
 * What begins between two moments of the clock, in ms. hot: bars that begin before this moment are played twice as fast. crowd: how many dance; the more, the fuller it sounds.
 * The bars are those of the dance, so the steps always fit.
 */
export function brass(from: number, to: number, kind: 'oro' | 'cocek', hot = 0, crowd = 0): Tone[] {
  const out: Tone[] = [], seven = kind === 'oro', beats = seven ? 7 : 9, long = seven ? BAR : EIGHTH * 9, on = seven ? [0, 3, 5] : [0, 2, 4, 6];
  const add = (at: number, name: string, make: Tone['make'], loud: number) => { if (at >= from && at < to) out.push({ at, name, make, loud }); };
  for (let bar = Math.floor(from / long) - 1; bar * long < to; bar++) {
    const fast = bar * long < hot ? 2 : 1, e = long / beats / fast, up = fast === 2 ? 1.3 : 1;
    for (let u = 0; u < fast; u++) {
      const t0 = bar * long + (u * long) / fast, part = fast === 2 ? bar * 2 + u : bar, line = Math.floor(part / 2), k = ((line % 8) + 8) % 8, half = ((part % 2) + 2) % 2, root = seven ? ROOTS[k] : half && 0;
      const notes = seven ? ORO[ORDER[k]].filter(([at]) => Math.floor(at / 7) === half).map(([at, n, l]) => [at % 7, n, l] as const) : COCEK[half];
      for (const [at, n, l] of notes) { const ll = l / fast; add(t0 + at * e, `wed${n}/${ll}`, horn(hz(n), ll, 0.9), 0.34 * up); const low = below(n, 2); if (crowd > 1 || !seven || k > 3) add(t0 + at * e + 7, `wed2${low}/${ll}`, horn(hz(low), ll, 1.4), 0.2 * up); if (crowd > 7) add(t0 + at * e + 12, `wed3${n - 12}/${ll}`, horn(hz(n - 12), ll, 1.8), 0.16); }
      on.forEach((q, i) => add(t0 + q * e, `wedt${root + (i % 2 ? 7 : 0)}/${fast}`, horn(hz(root + (i % 2 ? 7 : 0) - 24), 1.5 / fast, 2.2), (i ? 0.36 : 0.5) * up));
      for (let q = 0; q < beats; q++) if (on.includes(q)) add(t0 + q * e, 'dum', skin(true), (q ? 0.36 : 0.78) * up); else add(t0 + q * e, 'tek', skin(false), q % 2 ? 0.1 : 0.15);
      if (crowd > 4) for (let q = 0; q < beats; q++) add(t0 + (q + 0.5) * e, 'tek', skin(false), 0.06);
    }
  }
  return out;
}
/** A roll on the тапан while the bouquet flies. */
export const roll = (rate: number) => { const one = skin(false)(rate), out = new Float32Array(Math.floor(rate * 2.4)); for (let k = 0; k * 0.055 < 2.3; k++) { const at = Math.floor(k * 0.055 * rate), v = 0.25 + 0.55 * (k / 42); for (let i = 0; i < one.length && at + i < out.length; i++) out[at + i] += one[i] * v; } return out; };
/** Car horns as at weddings: short, short, short, long. */
export const honk = (rate: number) => { const out = new Float32Array(Math.floor(rate * 1.05)), when = [[0, 0.11], [0.17, 0.11], [0.34, 0.11], [0.52, 0.48]]; for (let i = 0; i < out.length; i++) { const t = i / rate, w = when.find(([a, l]) => t >= a && t < a + l); if (!w) continue; const u = t - w[0], env = Math.min(1, u / 0.012, (w[1] - u) / 0.02); let v = 0; for (const f of [415, 523]) for (let h = 1; h < 8; h++) v += Math.sin(2 * Math.PI * f * h * t) / (h ** 0.8); out[i] = Math.tanh(v * 0.35) * env * 0.5; } return out; };
