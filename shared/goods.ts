/**
 * What kitchens and shops are made of: six goods with a price that moves a little every day, a store room, a warehouse, a kitchen that delivers, and a lorry.
 * Pure rules; server/goods.ts applies them. A place always buys from the town by itself at the usual price, exactly as before. Whoever runs it may do better:
 * goods from their own store go into the place first, and the place pays its owner what it would have paid the town.
 */
import { GOODS, hash, normalOf, PRODUCTS, SUPPLY } from './economy.js';

export interface Ware { name: string; unit: string; /** den for one, usually */ price: number; /** days until it is bad */ fresh?: number; icon: string; /** straight from the field and the bakery */ direct?: true }
/** Kept by index: only add at the end. */
export const WARES: Ware[] = [
  { name: 'Ориз', unit: 'кг', price: 60, icon: '🌾', direct: true }, { name: 'Брашно', unit: 'кг', price: 40, icon: '🥖', direct: true }, { name: 'Месо и сирење', unit: 'кг', price: 300, fresh: 5, icon: '🧀' },
  { name: 'Пиво и вода', unit: 'л', price: 50, icon: '🍺' }, { name: 'Кафе и чај', unit: 'кг', price: 500, icon: '☕' }, { name: 'Овошје и зеленчук', unit: 'кг', price: 60, fresh: 5, icon: '🍅' },
];
const RICE = 0, FLOUR = 1, MEAT = 2, BEER = 3, COFFEE = 4, GREENS = 5;
/** Which goods are in what a place sells, in den of its usual cost, by PRODUCTS. What is not here the town brings, as always. */
const shop: [number, number][][] = [[[COFFEE, 14]], [[COFFEE, 9]], [[COFFEE, 10]], [[COFFEE, 18]], [[COFFEE, 9]], [[GREENS, 30]], [[BEER, 13]], [[BEER, 36]], [[FLOUR, 20], [MEAT, 25]], [[FLOUR, 18], [MEAT, 35], [GREENS, 10]], [[RICE, 22], [MEAT, 40], [GREENS, 8]]];
export const RECIPES: [number, number][][][] = [
  [[[FLOUR, 9]], [[GREENS, 15]], [[COFFEE, 11]], [[COFFEE, 15]], [[GREENS, 23]], [[FLOUR, 24]]],
  [[[FLOUR, 15], [MEAT, 25]], [[FLOUR, 13], [MEAT, 20]], [[COFFEE, 14]], [[GREENS, 24]], [[BEER, 12]], [[RICE, 10], [FLOUR, 8]], []],
  shop, shop, [], [],
];
/** What the kitchen that delivers puts into one order. */
export const BOX: [number, number][] = [[RICE, 18], [FLOUR, 8], [MEAT, 22], [GREENS, 7]];
/** Den of each ware, at usual prices, in the things of this kind that were sold. */
export function eaten(kind: number, units: number[]) { const out = WARES.map(() => 0); (RECIPES[kind] ?? []).forEach((l, i) => { for (const [w, den] of l) out[w] += den * (units[i] ?? 0); }); return out; }
/** How much of each a place of this kind needs on a usual day, in units of the ware. */
export const NEEDS = RECIPES.map((_, kind) => { const l = PRODUCTS[kind], sum = l.reduce((s, x) => s + x.price * x.often, 0); return eaten(kind, l.map((x) => (x.often * normalOf(kind)) / sum)).map((den, w) => den / WARES[w].price); });
/** The part of what a place spends on goods that can come from a store. */
export const partOf = (kind: number) => NEEDS[kind].reduce((s, n, w) => s + n * WARES[w].price, 0) / (normalOf(kind) * SUPPLY);

/* ---------- prices ---------- */
/** Between these, against the usual price; most of a day; what trade, luck and a harvest do; how strongly it goes back to normal. */
export const MARKET = { least: 0.8, most: 1.25, day: 0.05, trade: 0.03, luck: 0.035, back: 0.12, harvest: 0.015, /** den of trade that count as a lot */ much: 6000 };
/** The next morning. `flow`: den bought by players less den they sold, at usual prices; `reaped`: harvests of players. */
export function moved(p: number, day: number, ware: number, flow: number, reaped = 0) {
  const by = Math.max(-1, Math.min(1, flow / MARKET.much)) * MARKET.trade + (hash(day, ware, 41) - 0.5) * 2 * MARKET.luck + (1 - p) * MARKET.back - (ware === RICE ? Math.min(3, reaped) * MARKET.harvest : 0);
  return Math.round(Math.max(MARKET.least, Math.min(MARKET.most, p * (1 + Math.max(-MARKET.day, Math.min(MARKET.day, by))))) * 1000) / 1000;
}
/**
 * What one may pay less, and what the town gives for goods that come back. BACK is below the lowest price anybody can ever buy at (0.8 x 0.92 x 0.96),
 * so no way of buying and selling brings money, whoever takes part and however long they wait. Keep it like that: tests/goods.test.ts looks.
 */
export const DIRECT = 0.92, LORRY = 0.96, OWNERS = 0.92, BACK = 0.7, SPOILT = 0.2;
export interface Terms { /** at the shed, from the level on */ direct?: boolean; lorry?: boolean }
/** Part of the usual price one pays the town for this ware now. */
export const buysAt = (p: number, ware: number, t: Terms = {}) => p * (t.direct && WARES[ware].direct ? DIRECT : 1) * (t.lorry ? LORRY : 1);
/** Between owners: 8 % less than the town asks, and always more than it gives. */
export const dealAt = (p: number) => p * OWNERS;
export const costOf = (ware: number, n: number, part: number) => Math.ceil(n * WARES[ware].price * part - 1e-6);
export const backFor = (ware: number, n: number) => Math.floor(n * WARES[ware].price * BACK + 1e-6);
/** What the place pays its owner, as part of the usual price: never more than it pays the town now, and never more than usual. `side`: contracts and guild. */
export const paysAt = (goods: number, side: number) => Math.min(1, GOODS[goods].cost * side);

/* ---------- where it is kept ---------- */
export const DAYS = { shelf: 2, house: 7, lorry: 14 };
export const COOL = { cost: 6000, days: 10 };
export const RENT = 60;
export const LORRY_COST = 45_000;
/** Days it keeps. */
export const freshOf = (ware: number, cool: boolean) => { const d = WARES[ware].fresh; return d === undefined ? Infinity : cool ? COOL.days : d; };
/** From which level on. Below `all` the store serves one place. */
export const FROM_STORE = { owner: 12, direct: 51, house: 52, kitchen: 53, all: 56, sell: 59, lorry: 82 };

/* ---------- a kitchen that delivers ---------- */
/** Bought once, for a shop or a café. Residents order so many boxes a day, all kitchens together share the street; what one costs and brings, den. */
export const KITCHEN = { cost: 30_000, kind: [2, 3], most: 16, street: 40, price: 140, goods: 55, hands: 45, tax: 0.1 };
/** What the kitchen has of a real order: the same part as Prolet has of a real drink. */
export const REAL_PART = 0.58;
/** Boxes that residents order from one kitchen on this day, when there are so many. */
export const boxes = (day: number, kitchens: number, i = 0) => Math.min(KITCHEN.most, KITCHEN.street / Math.max(1, kitchens)) * (0.85 + 0.3 * hash(day, i, 53));
/** What is left of so many boxes before goods. */
export const boxProfit = (n: number) => { const left = n * (KITCHEN.price - KITCHEN.goods - KITCHEN.hands); return left * (1 - KITCHEN.tax); };

/* ---------- what goes over the wire ---------- */
export interface Shelf { /** in store */ n: number; /** usual need of a day, what fits */ need: number; room: number; /** den for one now; what the place pays now */ price: number; pays: number; /** the last mornings, against the usual price */ was: number[]; /** goes bad in so many days, and how much of it */ bad?: [number, number]; /** offered to other owners */ ask?: true }
export interface Offered { /** whose, a number that means nothing else */ n: number; who: string; ware: number; have: number; price: number }
export type GoodsTold = { t: 'goods'; /** the place that is supplied; missing: none */ at?: { id: string; kind: number; spot: number; name: number }; all: boolean; /** places it could be */ places: { id: string; kind: number; spot: number; name: number }[]; shelves: Shelf[]; offers: Offered[]; /** saved in all, and since this morning */ saved: number; today: number; /** what my place used today, den */ used: number; house: boolean; cool: boolean; lorry: boolean; kitchen: boolean; /** boxes and den of yesterday, how many kitchens there are */ boxes: [number, number]; kitchens: number; direct: boolean };
export type GoodsAsk = { t: 'goods'; do: 'see' | 'buy' | 'fill' | 'back' | 'at' | 'ask' | 'deal' | 'house' | 'cool' | 'lorry' | 'kitchen'; /** a place */ id?: string; /** ware and days; the price I saw comes last */ v?: number | number[] };
