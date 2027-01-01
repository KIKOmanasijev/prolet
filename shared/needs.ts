/** What a body asks for. The server counts, browsers only show it. Each is 100 when all is well, and 0 when it cannot wait any longer. */
import { TOILET } from './greenhub.js';
export const NEEDS = ['Храна', 'Пијалак', 'Тоалет', 'Одмор'] as const;
export const EAT = 0, SIP = 1, WC = 2, REST = 3;
export type Needs = [number, number, number, number];
/** How somebody new feels, and below which a need is shown as pressing. */
export const FRESH: Needs = [80, 75, 85, 90], PRESSING = 25;
/** How much each goes down in a minute, half of it on a chair, where one rests instead. */
export const FALLS: Needs = [3, 4, 3, 2.5], SEAT = 30;
/** What a meal does, by the index in FOODS: food, drink, toilet, rest. */
export const MEALS: Needs[] = [[60, 0, -12, 0], [80, 0, -15, 0], [90, 0, -15, 0]];
/** Whatever somebody drinks, nobody is thirsty after it. */
export const QUENCHED = 100;
/** And a drink, by the index in DRINKS: coffee wakes up. */
export const SIPS: Needs[] = [[0, QUENCHED, -12, 15], [0, QUENCHED, -8, 25], [0, QUENCHED, -10, 25], [5, QUENCHED, -12, 15], [0, QUENCHED, -15, 5], [10, QUENCHED, -15, 5], [0, QUENCHED, -15, 0], [5, QUENCHED, -28, -5]];
/** And what one eats out of the bag, by its number in the hand, see bag.ts: wine, cocoa, doughnut, gingerbread, chestnuts, candy floss; the lunches to go; and what the green market sells, ајвар last. */
export const BITES: Record<number, Needs> = { 3: [0, QUENCHED, -14, 0], 4: [10, QUENCHED, -10, 5], 5: [25, 0, 0, 0], 6: [18, 0, 0, 0], 7: [30, -5, 0, 0], 8: [10, -5, 0, 0], 14: [80, 0, -15, 0], 15: [90, 0, -15, 0], 16: [90, -5, -15, 0], 17: [15, 8, 0, 0], 18: [12, 12, -2, 0], 19: [20, 12, -4, 0], 20: [14, 12, -4, 0], 21: [45, -10, 0, 0], 22: [20, 0, 0, 10], 23: [35, -5, 0, 0], 24: [60, -5, 0, 0] };
/** Whoever is starving or parched loses this much health every so many ms, down to this part of it, and nothing heals by itself. */
export const STARVES = { n: 1, every: 12_000, floor: 0.4 };
/** With the toilet at 0 somebody has this long; then it is too late, and the laundry costs so many denars at most. */
export const TOO_LATE = 60_000, LAUNDRY = 20;
/** How long it takes in there, in ms. At once: standing still for seconds looks as if the game were stuck. */
export const SITS = 0;
/** How fast somebody still is who is worn out, or hungry or thirsty beyond reason. */
export const pace = (n: Needs | null) => (!n ? 1 : (n[REST] <= 0 ? 0.75 : 1) * (n[EAT] <= 0 || n[SIP] <= 0 ? 0.85 : 1));

/** Toilets: the name, metres from Prolet, and how close one has to be. The cabin behind the bar of Prolet, and three on the way out of town. */
export const TOILETS: [string, [number, number], number][] = [
  ['Пролет', [18.5, 7.6], 1], ['Автобуска станица', [182.4, 234.5], 1.8], ['Лукоил', [931.2, 133.6], 2], ['Макпетрол', [1267.5, 160.4], 2], ['Green Hub', TOILET, 0.7],
];
/** The toilet right here; x, y in metres from Prolet. */
export const toiletAt = (x: number, y: number, more = 0) => TOILETS.find(([, [a, b], r]) => Math.hypot(a - x, b - y) <= r + more);

const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v * 100) / 100));
export const plus = (n: Needs, by: Needs): Needs => n.map((v, i) => clamp(v + by[i])) as Needs;
/** Some time later. */
export const later = (n: Needs, ms: number, seated: boolean): Needs => { const m = ms / 60_000; return n.map((v, i) => clamp(v + (i === REST && seated ? SEAT : seated ? -FALLS[i] / 2 : -FALLS[i]) * m)) as Needs; };
export const cleanNeeds = (v: unknown): Needs => (Array.isArray(v) && v.length === 4 && v.every((x) => typeof x === 'number' && Number.isFinite(x)) ? (v.map(clamp) as Needs) : [...FRESH]);
