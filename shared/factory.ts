/** Factories: a place in ten parts like a café, and two things only they have, the night shift and an order from abroad. Pure rules; server/factory.ts applies them. */
import { PROFIT_TAX, SUPPLY } from './economy.js';

export const FACTORY = 5;
// Careful guesses, may be tuned
/** From ten in the evening until the day of the places ends at five; whoever holds a part works there and gets so much on top, from the factory, inside the limit of every bonus. */
export const NIGHT = { level: 87, from: 22, to: 5, extra: 0.2 };
/** Once a week: so many good shifts, by anybody who works there, in so many days. `left`: den for the factory after goods and tax. Not done in time costs nothing. */
export const EXPORT = { level: 88, shifts: 12, days: 7, left: 12_000 };
export const isNight = (hour: number) => hour >= NIGHT.from || hour < NIGHT.to;
/** The bill of one order: takings, goods, tax. With 10 % tax `left` stays; the mayor may set another part, like for every profit. */
export const exportSum = (rate = PROFIT_TAX) => { const before = EXPORT.left / (1 - PROFIT_TAX), takings = before / (1 - SUPPLY); return { takings, goods: takings * SUPPLY, tax: before * rate, left: before * (1 - rate) }; };
/** Told with the books of a factory. `order`: days left (0: over), shifts done; `wait`: days until the next order. */
export interface WorksTold { night: boolean; /** my shifts today */ mine: number; order?: { days: number; done: number }; wait: number }
