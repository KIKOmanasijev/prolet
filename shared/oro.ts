/** Оро: people hold hands in an open circle and step to a tune in 7/8. Everybody works out by the clock where each dancer is, so nobody has to send steps for it. */
import type { Player } from './protocol.js';
import { OX, OY } from './world.js';

/** Where there is room for a circle: the name, and the middle in metres from Prolet. */
export const OROS: { name: string; at: [number, number]; /** no wider than this */ wide?: number }[] = [
  { name: 'плоштадот', at: [5.5, -69.5] },
  { name: 'Фонтаната на оризот', at: [-166, -275], wide: 4.65 },
  // Only while a wedding dances there, around the band: see CIRCLE in wedding.ts
  { name: 'свадбата пред Пролет', at: [23.6, -14.2], wide: 3.9 },
];
/** How close to the middle one can join; how many fit in; how far apart they stand; and the smallest and the widest circle. */
export const JOINS = 6.5, CROWD = 26, APART = 1.14, TIGHT = 2.4, WIDE = 5.2;
/** An eighth, and a bar of seven of them, in ms. Steps fall on the first, the fourth and the sixth. */
export const EIGHTH = 205, BAR = EIGHTH * 7, STEPS = [0, 3 / 7, 5 / 7, 1];
/** A jump counts as on the beat this close to the first of a bar, in ms. */
export const ONBEAT = 190;
/** So many bars are a round. Whoever jumped in time often enough gets something for it, more when more people dance, and so many times a day. */
export const ROUND = 10, ENOUGH = 5, ROUNDS = 60;
export const oroPays = (dancers: number) => ({ den: Math.min(12, 2 * dancers), xp: 2 });

export const oroAt = (x: number, y: number, r = JOINS) => OROS.findIndex(({ at }) => Math.hypot(at[0] + OX - x, at[1] + OY - y) <= r);
/** Who dances there, the leader first. */
export const chainOf = <P extends Pick<Player, 'id' | 'oro' | 'asleep'>>(all: Iterable<P>, n: number): P[] => [...all].filter((p) => p.oro?.[0] === n && !p.asleep).sort((a, b) => a.oro![1] - b.oro![1] || (a.id < b.id ? -1 : 1));
/** How far the closest first beat is away, in ms: negative is too early. */
export const offBeat = (clock: number) => { const d = ((clock % BAR) + BAR) % BAR; return d > BAR / 2 ? d - BAR : d; };

const ease = (t: number) => t * t * (3 - 2 * t);
/** Which step of a bar, and how far through it. */
export function stepAt(bars: number): { n: number; k: number } { const bar = Math.floor(bars), f = bars - bar, i = f < STEPS[1] ? 0 : f < STEPS[2] ? 1 : 2; return { n: bar * 3 + i, k: (f - STEPS[i]) / (STEPS[i + 1] - STEPS[i]) }; }
/** How far the circle has turned, in steps: two bars to the right, one on the spot. */
function turned(bars: number) { const { n, k } = stepAt(bars), nine = Math.floor(n / 9), i = n - nine * 9; return nine * 6 + Math.min(6, i) + (i < 6 ? ease(k) : 0); }
/** Where number `i` of `n` stands, in world metres, and where they look (0 is south, a quarter is east). Both may be in between, while somebody comes or goes. */
export function spotIn(oro: number, i: number, n: number, clock: number): { x: number; y: number; angle: number } {
  const bars = clock / BAR, wide = Math.max(TIGHT, Math.min(OROS[oro].wide ?? WIDE, (n * APART) / (Math.PI * 2) + 0.35)), gap = Math.min((Math.PI * 2) / Math.max(1, n), 2 * Math.asin(APART / 2 / wide));
  // To the right is against the clock as seen from above; now and then all go towards the middle and back
  const a = -((turned(bars) * 0.105) % (Math.PI * 2)) + i * gap, r = wide - 0.45 * Math.max(0, Math.sin((bars / 12) * Math.PI * 2)) ** 2, [x, y] = OROS[oro].at;
  return { x: x + OX + Math.cos(a) * r, y: y + OY + Math.sin(a) * r, angle: Math.atan2(-Math.cos(a), -Math.sin(a)) };
}
