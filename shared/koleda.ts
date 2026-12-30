/** Коледе: every neighbourhood has a fire, which burns higher the more wood is brought to it, and after dark one sings at the doors for nuts and sweets. */
import type { ItemId } from './bag.js';
import { OX, OY } from './size.js';

type Pt = [number, number];
/** The fires, in metres from Prolet. */
export const FIRES: { name: string; at: Pt }[] = [{ name: 'Оган кај Пролет', at: [4.5, 39] }, { name: 'Оган кај зградите', at: [20.5, 136] }, { name: 'Оган кај куќите', at: [105, -78] }];
/** Where an old board or a few branches lie. */
export const WOOD: Pt[] = [[-47.8, -63.4], [37.2, 40.8], [65.6, -55.7], [88.3, 82.8], [70, -33.6], [91.5, 21.6], [-19.4, -67.7], [32.9, 104.5], [0.7, -74.4], [22, -57.9], [84.9, -2.8], [-38.9, -19.1], [60.9, 100], [-86.1, 85.7], [-93.3, -15.3], [104.2, -61.1], [-80.4, 110.9], [80.2, 103.2], [-107.7, -54.2], [-93.7, -114.6], [40.7, 59.9], [103.4, 118.8], [-56.6, 63.3], [31.8, -9.9], [-102, -81.7], [103.7, -11.5], [-51.4, 43.4], [103.7, -96.6], [12, 61.8], [61.7, -89.5], [5.2, -6.5], [-72.3, -86.4], [-100.2, 35.3], [-95.9, 63], [-56.4, 95.1], [77.1, 51.2], [-2.8, 97.3], [14.2, 83.9], [-2.6, -55], [22, 20.2], [13.3, 40.8], [15, 118], [36.6, -103.9], [-67.4, -55.7], [-41.8, -44], [-1.6, 18.2], [100.9, 43.9], [60, -112.6]];
/** The doors: the middle of each at its wall, and which way it looks. */
export const DOORS: { at: Pt; out: Pt }[] = ([[87, -31, 0, 1], [71, -85.5, -1, 0], [68, -98, 0, 1], [103.5, -108, -1, 0.1], [111.5, -19, 0, 1], [80.5, 22.5, 0.93, -0.36], [63.1, -47.5, 0.98, -0.22], [55.8, -77.5, 0.98, -0.2], [86.5, 111, 0, -1], [-100.5, 24, 0, 1]] as const).map(([x, y, a, b]) => ({ at: [x, y], out: [a, b] }));
/** Where one stands to sing at a door. */
export const stepOf = (d: number): Pt => [DOORS[d].at[0] + DOORS[d].out[0] * 1.2, DOORS[d].at[1] + DOORS[d].out[1] * 1.2];

const closest = (list: Pt[], x: number, y: number, r: number) => { let best = -1, near = r; list.forEach(([a, b], i) => { const d = Math.hypot(a + OX - x, b + OY - y); if (d <= near) { near = d; best = i; } }); return best; };
const AT = FIRES.map((f) => f.at), STEPS = DOORS.map((_, i) => stepOf(i));
/** The one right here, in world metres, or -1. */
export const fireAt = (x: number, y: number, r = FEED) => closest(AT, x, y, r), doorAt = (x: number, y: number, r = 1.5) => closest(STEPS, x, y, r);
/** `gone`: somebody took it a moment ago. */
export const woodAt = (x: number, y: number, gone: (i: number) => boolean, r = 1.6) => { const i = closest(WOOD, x, y, r); return i >= 0 && !gone(i) ? i : -1; };

/** How close one has to be to throw wood in, to be warm, and what nobody walks into. */
export const FEED = 3, WARM = 6, HOT = 1.35;
/** How many pieces fit in the arms; how long until new ones lie there. */
export const HOLDS = 3, AGAIN = 4 * 60_000;
/** A piece burns this long; a fire never goes below the first number, and takes no more than the second. */
export const LASTS = 6 * 60_000, EMBERS = 3, FULL = 30;
export const left = (logs: number, ms: number) => Math.max(EMBERS, logs - ms / LASTS);
export const PIECE = { den: 6, xp: 2 };

const HOUR = 3_600_000, local = (clock: number) => new Date(clock + HOUR); // only in winter, so always an hour ahead
/** Wood is gathered from the days before New Year; it ends with Christmas. */
export function season(clock: number) { const d = local(clock), m = d.getUTCMonth(), n = d.getUTCDate(); return (m === 11 && n >= 28) || (m === 0 && n <= 7); }
/** After dark, when the doors open. */
export const evening = (clock: number) => { const h = local(clock).getUTCHours(); return season(clock) && (h >= 17 || h < 2); };
/** The evening of the 5th of January is the real one. */
export const tonight = (clock: number) => { const d = local(clock - 6 * HOUR); return evening(clock) && d.getUTCMonth() === 0 && d.getUTCDate() === 5; };
/** Which evening this is: until the next noon it is still the same one. */
export const eveningOf = (clock: number) => Math.floor((clock + HOUR - 12 * HOUR) / (24 * HOUR));

/** The song: when its beats are, in ms from the beginning, how exactly one has to hit them, and when it is over. */
export const BEATS = [0, 1, 2, 3, 4, 5].map((i) => 1500 + i * 850), EXACT = 230, SONG = BEATS[5] + 700;
export const VERSE = ['Коледе, леде, отвори ни, деде!', 'Орев и костен, домаќине добар!', 'Весели да сте, за многу години!'];
/** How many people singing at the same door count, and how far away they may stand. */
export const CHOIR = 4, TOGETHER = 6;
/** What the house gives: more for every beat that was hit, and for everybody who sings along. */
export function gifts(hits: number, others: number, great: boolean, door: number): { den: number; xp: number; item?: ItemId } {
  const k = great ? 2 : 1; return { den: (6 + 4 * hits + 5 * Math.min(CHOIR, others)) * k, xp: (3 + hits) * k, ...(hits >= 4 && { item: door % 2 ? 'ginger' : 'chestnuts' }) };
}
/** What everybody knows: the wood in each fire and what was brought to it since the first day; which wood is gone. */
export interface News { fires?: [number, number][]; gone?: number[]; /** in my arms */ mine?: number; /** doors where I sang tonight */ done?: number[]; /** begins to sing there */ sings?: [string, number]; /** and the door opened */ open?: [string, number] }
