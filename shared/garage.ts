/** A car of one's own, from the lot of Autowelt. Denars. */
import { lookOf, SHOWN, type ModelId } from './cars.js';
import { isMoped, MOPED_PRICE } from './moped.js';

const COSTS: Partial<Record<ModelId, number>> = { astra: 1200, focus: 1300, p407: 1400, duster: 1500, golf: 1600, octavia: 1700, passat: 1800, a4: 2100, cclass: 2300, bmw3: 2800, e92: 3600, f11: 3900, giulia: 4500 };
export const costOf = (color: number) => (isMoped(color) ? MOPED_PRICE : undefined) ?? COSTS[lookOf(color)?.model ?? 'golf'] ?? 1500;
/** What the old one still brings. */
export const tradeIn = (color: number | undefined) => (color === undefined ? 0 : Math.round(costOf(color) / 20) * 10);
export const LOT_REACH = 3.2;
/** The car for sale right here: its place in SHOWN, or -1. */
export function forSaleAt(x: number, y: number, more = 0) { let best = -1, d = LOT_REACH + more; SHOWN.forEach((c, i) => { const e = Math.hypot(c.x - x, c.y - y); if (e < d) { d = e; best = i; } }); return best; }
export const isCarColor = (v: unknown): v is number => Number.isInteger(v) && lookOf(v as number) !== null;
