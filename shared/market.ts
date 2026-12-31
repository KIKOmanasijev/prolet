/** The green market by the bus station (Зелен пазар), uphill of the shops on ул. Тодосија Паунов: two rows of four stalls that look at each other. What is known and what is made up: art/town-notes.md. */
import type { ItemId } from './bag.js';
import { skopje } from './clock.js';
import { OX, OY } from './size.js';

type Pt = [number, number];
/** The free strip begins at the pavement of ул. 9ти Мај and runs between the houses; u goes along it to the east, v across it to the south. */
const D: Pt = [0.834, 0.551];
export const at = (u: number, v: number): Pt => [u * D[0] - v * D[1], u * D[1] + v * D[0]];
const V0 = 4.8, V1 = 15.3, MID = (V0 + V1) / 2, END = 288;
/** The paving, in metres from Prolet; its western end lies along the pavement of the street. */
export const MARKET_LOT: Pt[] = [at(257.5, V0), at(END, V0), at(END, V1), at(263, V1)];
/** One can reach it from here, on the pavement. */
export const MARKET_GATE = (([x, y]) => ({ x: x + OX, y: y + OY }))(at(264, MID));

/** Half the width and half the depth of a counter; how far its middle is from the middle of the lane. */
export const COUNTER = { w: 1.55, d: 0.45, off: 3.05 };
const TURN = -Math.atan2(D[1], D[0]);
export interface MarketStall { x: number; y: number; /** 0 looks south, like everything that turns */ a: number; /** which of STALLS in bag.ts */ v: number }
const row = (kinds: number[], side: 1 | -1): MarketStall[] => kinds.map((v, i) => { const [x, y] = at(267.2 + i * 4.5, MID - side * COUNTER.off); return { x, y, a: side > 0 ? TURN : TURN + Math.PI, v }; });
/** The first kind of the green market in STALLS, and the stall that buys ајвар. */
export const FIRST = 5, BUYER = 12;
export const MARKET_STALLS: MarketStall[] = [...row([5, 6, 7, 8], 1), ...row([12, 9, 10, 11], -1)];
/** From the stall: u to its left as one stands before it, o towards the lane. Metres from Prolet. */
export const from = (s: MarketStall, u: number, o: number): Pt => [s.x + u * Math.cos(s.a) + o * Math.sin(s.a), s.y - u * Math.sin(s.a) + o * Math.cos(s.a)];
/** Beds with a small tree at the far end, and the benches between them. */
export const BEDS: Pt[] = [at(286, V0 + 1.5), at(286, V1 - 1.5)];
/** The two posts of the board over the way in. */
export const GATE_POSTS: [Pt, Pt] = [at(264.4, MID - 2.45), at(264.4, MID + 2.45)];
/** For footprints.ts and for cars, like shedBlocks and shedPosts. */
export const marketBlocks = (): [number, number, number, number, number][] => [
  ...MARKET_STALLS.map((s): [number, number, number, number, number] => [s.x + OX, s.y + OY, s.a, COUNTER.w, COUNTER.d]),
  ...BEDS.map(([x, y]): [number, number, number, number, number] => [x + OX, y + OY, TURN, 0.75, 0.75]), ...GATE_POSTS.map(([x, y]): [number, number, number, number, number] => [x + OX, y + OY, TURN, 0.06, 0.06]),
];
export const marketPosts = (): Pt[] => [...MARKET_STALLS.flatMap((s) => [-1.2, 0, 1.2].map((u) => from(s, u, 0))), ...BEDS].map(([x, y]) => [Math.floor(x + OX), Math.floor(y + OY)]);
/** The stall one stands before, in world metres, or null. */
export function marketStallAt(x: number, y: number, r = 1.75): MarketStall | null {
  let best: MarketStall | null = null; for (const s of MARKET_STALLS) { const [a, b] = from(s, 0, 1.05), e = Math.hypot(a + OX - x, b + OY - y); if (e < r) { r = e; best = s; } } return best;
}
/** Anywhere between the stalls. World metres. */
export function inMarket(x: number, y: number, more = 0) { const p = x - OX, q = y - OY, u = p * D[0] + q * D[1], v = q * D[0] - p * D[1]; return u > 259 - more && u < END + more && v > V0 - more && v < V1 + more; }

/** September, October and November, when everybody makes ајвар and peppers are cheap. */
export const autumn = (clock: number) => { const m = new Date(skopje(clock)).getUTCMonth(); return m >= 8 && m <= 10; };
export const PEPPERS = { usual: 180, autumn: 110 };
/** What a stall asks for this now: only peppers have a season. */
export const priceNow = (id: ItemId, price: number, clock: number) => (id === 'peppers' && autumn(clock) ? PEPPERS.autumn : price);
