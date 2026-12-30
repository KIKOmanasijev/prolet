/** The barber: what a customer wishes, how fast the clipper cuts, and how well it was done. Pure rules; server/barber.ts applies them. */
import type { Grade } from './careers.js';
import { HAIR_COLOR, HAIR_STYLES, isGirl, PIG, type Look } from './look.js';
import { slipped, together } from './trade.js';

/** Style, colour, beard: the three parts of a look a barber may touch. */
export type Hair = [number, number, number];
export const ZONES = ['Страни', 'Горе', 'Тил', 'Брада'];
/** With "on": „страните на 3“. */
const THE = ['страните', 'горе', 'тилот', 'брадата'];
/** From this rank on: three places, and the wish has to be remembered; beards; only a short look at it; real people from the second; colours. */
export const REMEMBER = 2, BEARDS = 3, SHORT = 4, REAL = 2, COLOURS = 6;
/** All hair begins this long; the clipper takes so much a second. */
export const GROWN = 10, SPEED = 2.8;
/** How far from the wish: great, good, poor. */
export const OFF = [0.55, 1.3, 2.6] as const;
/** ms the wish can be seen, by rank; nothing: all the time. */
export const seenFor = (rank: number) => (rank < REMEMBER ? undefined : rank < SHORT ? 7000 : 4500);
/** Worth in minutes: two places, three or with a colour, a real person. */
export const WORTH = { easy: 0.5, full: 0.7, real: 1 };
/** So long one may have the old hair back. */
export const BACK = 7 * 86_400_000;

export interface Cut { /** by ZONES */ z: number; /** this long */ to: number }
/** `len`: how long the hair is now, by ZONES. `at`: which cut is the present one, -1 before the first. `dye`: the colour they want, once it is time for that. */
export interface BarberTask { cuts: Cut[]; dye?: number; joke: number; at: number; len: number[]; slips: number; peeked?: true; /** ms the wish is still seen */ seen?: number; /** the clipper runs, for so many ms */ cutting?: number; /** a real person's new style */ style?: number; /** how they look now */ look: Look }
export const JOKES = ['И да ме препознаат дома.', 'Утре имам свадба, не се шегувај.', 'Последниот пат излегов како четка.', 'Мајка ми вели дека личам на грмушка.', 'Ама да не ми е ладно на ушите.', 'Нешто за слика, ама и за на работа.', 'Комшијата нека пукне од мака.', 'Брзам, ме чека кафе во Пролет.', 'Како на телевизија, ама поевтино.', 'Само не ме прашувај за политика.'];
/** „Прво страните на 3, па горе на 6“. */
export const wishOf = (cuts: Cut[]) => `Прво ${cuts.map((c) => `${THE[c.z]} ${c.to ? `на ${c.to}` : 'до кожа'}`).join(', па ')}.`;

/** Nobody chooses a cap at the barber's. */
export const STYLES = HAIR_STYLES.flatMap((n, i) => (/апа/.test(n) ? [] : [i]));
const LENGTHS: Record<number, [number, number, number]> = { 0: [3, 4, 2], 1: [7, 8, 7], 2: [2, 6, 2], 3: [0, 0, 0], 5: [5, 8, 6], 7: [5, 7, 4] };
/** How to cut this style. */
export const cutsFor = (style: number, shave: boolean): Cut[] => [...(LENGTHS[style] ?? LENGTHS[0]).map((to, z) => ({ z, to })), ...(shave ? [{ z: 3, to: 0 }] : [])];
export const hairOf = (l: Look): Hair => [l[1], l[2], l[5]];
export const withHair = (l: Look, [s, c, b]: Hair): Look => [l[0], s, c, l[3], l[4], isGirl(l) ? 0 : b, l[6], l[7]];
/** Some looks are given by a name, nobody cuts those. */
export const mayCut = (l: Look) => l[7] < PIG;
/** What somebody asked for, or null when that is no hair. */
export function cleanHair(v: unknown): Hair | null {
  if (!Array.isArray(v) || v.length !== 3 || !v.every((x) => Number.isInteger(x) && x >= 0)) return null; const [s, c, b] = v as Hair; return s < HAIR_STYLES.length && c < HAIR_COLOR.length && b < 2 ? [s, c, b] : null;
}
export const sameHair = (a: Hair, b: Hair) => a.every((v, i) => v === b[i]);

export const cutGrade = (left: number, to: number): Grade => { const d = Math.abs(left - to) - 1e-9; return d <= OFF[0] ? 0 : d <= OFF[1] ? 1 : d <= OFF[2] ? 2 : 3; };
/** All places, the order, the memory; before it is known whether it took too long. `dyed`: null without a colour, else how many bowls were wrong. */
export function barbered(k: Pick<BarberTask, 'cuts' | 'len' | 'slips' | 'peeked'>, wrong = 0): { g: Grade; why: string } {
  const l = k.cuts.map((c) => cutGrade(k.len[c.z], c.to)), cut = together(l), order = Math.min(2, slipped(k.slips + wrong)), g = Math.max(cut, order, k.peeked ? 1 : 0) as Grade; if (!g) return { g, why: 'Точно како што сакаше' };
  if (cut === g) { const i = l.indexOf(Math.max(...l) as Grade), c = k.cuts[i], short = k.len[c.z] < c.to; return { g, why: `${ZONES[c.z]}: ${g > 1 ? (short ? 'прекратко' : 'остана предолго') : short ? 'момент пократко' : 'момент подолго'}` }; }
  return { g, why: order === g ? (wrong > k.slips ? 'не беше таа боја' : 'не беше по ред') : 'мораше да прашаш пак' };
}
