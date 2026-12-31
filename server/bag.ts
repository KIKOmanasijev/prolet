/** What is in everybody's bag, of the things that run out or cost something. It is kept with the money, so one thing never has two owners. */
import { IDS, ITEMS, SANTA, SHADES, type Item, type ItemId } from '../shared/bag.js';
import { KIT } from '../shared/ajvar.js';
import { FULL, GIVABLE } from '../shared/together.js';
import type { Kept } from './purse.js';

/** Everybody gets some of these for nothing, again after an hour when they are used up. */
const FREE: Partial<Record<ItemId, number>> = { treat: 3, rocket: 3 }, AGAIN = 3_600_000;
export type Counts = Partial<Record<ItemId, number>>;
/** Worth money, and there only since the server counts: nobody brings these along. */
const BOUGHT: ItemId[] = [...KIT, 'ajvar'];
const most = (id: ItemId) => ((ITEMS[id] as Item).n ? FULL : 1);
/** Only what the server counts, in whole numbers that are possible. */
export function cleanBag(v: unknown): Counts {
  const out: Counts = {}; if (typeof v !== 'object' || v === null || Array.isArray(v)) return out;
  for (const id of GIVABLE) { const n = (v as Record<string, unknown>)[id]; if (Number.isInteger(n) && (n as number) > 0) out[id] = Math.min(most(id), n as number); }
  return out;
}
/** Somebody came. `brought` is the bag from before the server kept it, believed only once; pages that send none have none here. True when something changed. */
export function openBag(k: Kept, brought: unknown, now: number) {
  if (!k.bag) { if (typeof brought !== 'object' || brought === null) return false; k.bag = cleanBag(brought); for (const id of BOUGHT) delete k.bag[id]; }
  else if (now - (k.filled ?? 0) < AGAIN) return false;
  for (const id of Object.keys(FREE) as ItemId[]) if (!k.bag[id]) k.bag[id] = FREE[id];
  k.filled = now; return true;
}
export const count = (k: Kept | undefined, id: ItemId) => k?.bag?.[id] ?? 0;
export const room = (k: Kept, id: ItemId) => !!k.bag && count(k, id) < most(id);
export function put(k: Kept, id: ItemId, n = 1) { if (k.bag) k.bag[id] = Math.min(most(id), count(k, id) + n); }
export function take(k: Kept, id: ItemId) { const n = count(k, id); if (!k.bag || n < 1) return false; if (n > 1) k.bag[id] = n - 1; else delete k.bag[id]; return true; }

const BY_HAND = new Map(IDS.flatMap((id) => { const i = ITEMS[id] as Item; return i.hand && i.n ? [[i.hand, id] as [number, ItemId]] : []; }));
/** The thing in a hand that gets used up. */
export const inHand = (hand: number | undefined) => BY_HAND.get(hand ?? 0);
/** Nobody holds or wears what is not theirs. Without a counted bag anything goes, as before. */
export const holds = (k: Kept | undefined, hand: number) => { const id = inHand(hand); return !k?.bag || !id || count(k, id) > 0; };
export const wears = (k: Kept | undefined, wear: number) => (!k?.bag ? wear : wear & ~((k.bag.santa ? 0 : SANTA) | (k.bag.shades ? 0 : SHADES)));
/** What is inside a gift. */
export function unwrap(k: Kept, dice: () => number): [ItemId, number] {
  const all: [ItemId, number][] = [['rocket', 3], ['treat', 4], ['ginger', 2], ...(['santa', 'shades'] as ItemId[]).filter((id) => !count(k, id)).map((id) => [id, 1] as [ItemId, number])];
  const [id, n] = all[Math.floor(dice() * all.length) % all.length]; put(k, id, n); return [id, n];
}
