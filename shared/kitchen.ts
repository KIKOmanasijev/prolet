/** The kitchen of Prolet: what is cooked there, how long, and how well it was done. Pure rules; server/kitchen.ts applies them. */
import type { Grade } from './careers.js';
import { FOODS } from './food.js';
import { OX, OY } from './world.js';

// Careful guesses, may be tuned; grades and pay are proved, see careers.ts
/** `opens`: at which rank. `s`: seconds to the perfect moment. `ease`: how forgiving. `min`: worth in minutes. `turn`: two sides of `s` seconds each, or once in the middle. */
export interface Dish { name: string; opens: number; s: number; ease: number; min: number; things: string[]; turn?: 'sides' | 'middle' }
/** Kept by index: only add at the end. The things are in the order in which they belong. */
export const DISHES: Dish[] = [
  { name: 'Тост', opens: 1, s: 6, ease: 1, min: 0.4, things: ['Леб', 'Шунка', 'Кашкавал'] },
  { name: 'Помфрит', opens: 1, s: 8, ease: 1, min: 0.4, things: ['Масло', 'Компири', 'Сол'] },
  { name: 'Скара', opens: 2, s: 10, ease: 0.9, min: 0.7, things: ['Масло', 'Ќебапи', 'Кромид'], turn: 'sides' },
  { name: 'Пиде', opens: 3, s: 12, ease: 0.9, min: 0.8, things: ['Тесто', 'Сирење', 'Јајце', 'Сусам'] },
  { name: 'Пица', opens: 4, s: 14, ease: 0.85, min: 0.9, things: ['Тесто', 'Сос', 'Кашкавал', 'Печурки'], turn: 'middle' },
  { name: 'Пилешко со ориз', opens: 5, s: 18, ease: 0.8, min: 1, things: ['Ориз', 'Вода', 'Пилешко', 'Зачини'] },
  { name: 'Тавче гравче', opens: 6, s: 22, ease: 0.75, min: 1.2, things: ['Грав', 'Кромид', 'Црвен пипер', 'Сува пиперка'] },
  { name: 'Сарма', opens: 7, s: 26, ease: 0.7, min: 1.4, things: ['Зелка', 'Месо', 'Ориз', 'Сос'] },
];
/** Seconds on each side of the perfect moment: great, good, poor; beyond it failed. */
export const HALF = [0.6, 1.5, 3] as const;
/** How long it may wait before it goes to the guest, and when somebody else takes it there. */
export const PASS = 10_000, WAITS = 20_000;
/** How far the time of a browser may be from ours: this and half the way there and back, and never more than that. */
export const LAG = 250, LAGMOST = 600;
/** From this rank on: two pans, and meals of real people. */
export const TWO = 3, REAL = 5;
/** A great dish does the one who ordered it so much more good. */
export const TASTY = 0.1;
/** For so long the meal of a real person may be cooked by somebody. They have theirs already: nobody waits. */
export const OFFER = 30_000;
/** At the hatch in the dark room: how close to begin, and how far away one has left. */
export const STOVE = { x: OX + 10.45, y: OY + 10, near: 1.15, leaves: 2.4 };
export const atStove = (p: { x: number; y: number }, r = STOVE.near) => Math.hypot(p.x - STOVE.x, p.y - STOVE.y) <= r;

export const wide = (dish: number, rank: number) => DISHES[dish].ease * (1 + 0.05 * (Math.max(1, rank) - 1));
/** How far from the perfect moment, in windows: below 0 is too early. */
export const off = (dish: number, rank: number, s: number, at = DISHES[dish].s) => (s - at) / wide(dish, rank);
const EPS = 1e-9;
export const cooked = (dish: number, rank: number, s: number): Grade => { const d = Math.abs(off(dish, rank, s)) - EPS; return d <= HALF[0] ? 0 : d <= HALF[1] ? 1 : d <= HALF[2] ? 2 : 3; };
export type Verdict = 'raw' | 'under' | 'right' | 'over' | 'burnt';
export const verdict = (dish: number, rank: number, s: number): Verdict => { const g = cooked(dish, rank, s), early = s < DISHES[dish].s; return g < 2 ? 'right' : g === 2 ? (early ? 'under' : 'over') : early ? 'raw' : 'burnt'; };
/** Turned in the middle: the worst it can still become is this good. Never turned: poor at best. */
export const turned = (dish: number, rank: number, s?: number): Grade => { if (s === undefined) return 2; const d = Math.abs(off(dish, rank, s, DISHES[dish].s / 2)) - EPS; return d <= HALF[1] ? 0 : d <= HALF[2] ? 1 : 2; };
/** After that many seconds nothing can be saved. */
export const ashes = (dish: number, rank: number) => DISHES[dish].s + HALF[2] * wide(dish, rank);
export const SAYS: Record<Verdict, string> = { raw: 'Внатре е сирово', under: 'Малку недопечено', right: 'Точно навреме', over: 'Малку препечено', burnt: 'Изгоре!' };
/** In words, with what would have been better. */
export const saying = (is: Verdict, g: Grade, early: boolean) => (is === 'right' && g === 1 ? (early ? 'Добро, момент прерано' : 'Добро, момент предоцна') : SAYS[is]);
/** One thing out of order: good at best. More: poor at best. */
export const slipped = (n: number): Grade => (n > 1 ? 2 : n ? 1 : 0);
/** How many of these taps were wrong; null when that is no whole recipe. */
export function slips(dish: number, taps: unknown): number | null {
  const n = DISHES[dish].things.length; if (!Array.isArray(taps) || taps.length < n || taps.length > 30) return null;
  let next = 0, wrong = 0; for (const t of taps) { if (next >= n) return null; if (t === next) next++; else wrong++; } return next === n ? wrong : null;
}
/** Which dish somebody in the hall ordered, by its place in FOODS. */
export const dishOf = (food: number) => DISHES.findIndex((d) => d.name === FOODS[food]);
export const opened = (rank: number) => DISHES.flatMap((d, i) => (d.opens <= rank ? [i] : []));

/* ---------- what goes over the wire ---------- */
/** One order. `things`: in which order they lie there. `at`: ms on the heat; `side`: turned already; `pass`: ms until it is late. */
export interface Pan { dish: number; who: string; real?: true; /** ordered by phone */ phone?: true; things: number[]; at?: number; side?: 1; pass?: number; g?: Grade; is?: Verdict; early?: true }
/** begin; onto the heat, with what I tapped; turn it; off the heat after `s` seconds; to the guest; enough for today; an answer, to know how slow the line is. `n`: which round, `i`: which pan */
export type KitchenAsk = { t: 'cook'; do: 'take' | 'on' | 'turn' | 'off' | 'pass' | 'leave' | 'here'; n?: number; i?: number; s?: number; o?: number[] };
export type KitchenTold =
  /** null: that one is done. `wait`: ms until the next ones, of how many; `back`: please say `here` */
  | { t: 'cook'; n: number; rank: number; pans: (Pan | null)[]; wait?: number; of?: number; back?: true }
  | { t: 'cook'; n: -1 }
  /** something burnt, for everybody in Prolet to see */
  | { t: 'cook'; smoke: number };
