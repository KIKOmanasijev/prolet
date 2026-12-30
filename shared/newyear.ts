/** New Year on the square: a rocket show every half hour of the evening, a long one at both New Years, and sparklers. Everybody works out by the clock which rocket is where, so nobody has to send them. */
import { OX, OY } from './world.js';

/** The middle of the square, in metres from Prolet, and how far it goes. */
export const SQUARE: [number, number] = [5.5, -69.5], WIDE_SQUARE = 24;
export const onSquare = (x: number, y: number, r = WIDE_SQUARE) => Math.hypot(SQUARE[0] + OX - x, SQUARE[1] + OY - y) <= r;
/** How long a sparkler burns, a show, and the long show, in ms. */
export const BURN = 45_000, SHOW = 45_000, LONG = 150_000;
/** The town is told this long before, and all count down together from ten. */
export const COMING = 120_000, COUNT = 10_000;

const HOUR = 3_600_000, HALF = HOUR / 2, DAY = 24 * HOUR;
/** Kočani's clock as if it were UTC. All of this is in winter, so it is always one hour ahead. */
const local = (clock: number) => new Date(clock + HOUR);
/** From Christmas until the old New Year. */
export function festive(clock: number) { const d = local(clock), m = d.getUTCMonth(), n = d.getUTCDate(); return (m === 11 && n >= 25) || (m === 0 && n <= 14); }
export interface Show { at: number; long: number; /** this year begins with it */ year?: number; /** the old calendar's New Year */ old?: boolean }
/** The show that begins exactly then, if one does: after dark, until one in the night. */
function begins(at: number): Show | null {
  if (!festive(at)) return null; const d = local(at), h = d.getUTCHours(), m = d.getUTCMinutes(), first = h === 0 && m === 0 && d.getUTCMonth() === 0;
  if (h < 17 && !(h === 0 || (h === 1 && m === 0))) return null;
  return first && d.getUTCDate() === 1 ? { at, long: LONG, year: d.getUTCFullYear() } : first && d.getUTCDate() === 14 ? { at, long: LONG, old: true } : { at, long: SHOW };
}
/** The next show, or null when none comes within a day. */
export function nextShow(clock: number): Show | null { for (let at = Math.ceil(clock / HALF) * HALF; at < clock + DAY; at += HALF) { const s = begins(at); if (s) return s; } return null; }
/** The one going on right now. */
export function showNow(clock: number): Show | null { const s = begins(Math.floor(clock / HALF) * HALF); return s && clock < s.at + s.long ? s : null; }
/** When the coming year begins, if that is within a week. */
export function newYear(clock: number): { at: number; year: number } | null { const y = local(clock).getUTCFullYear() + 1, at = Date.UTC(y, 0, 1) - HOUR; return at > clock && at - clock < 7 * DAY ? { at, year: y } : null; }

/** For being on the square at zero, and more with a sparkler that burns. */
export const greeted = (s: Show, sparkler: boolean) => { const k = s.year || s.old ? 5 : 1; return { den: (sparkler ? 40 : 20) * k, xp: (sparkler ? 10 : 5) * k }; };

const dice = (n: number) => { const s = Math.sin(n * 91.7 + 47.3) * 24634.6345; return s - Math.floor(s); };
/** One rocket: where it starts and bursts, in world metres; how high, and how wide compared to a small one. `gold` hangs down like a willow. */
export interface Shell { at: number; x: number; y: number; tx: number; ty: number; high: number; wide: number; gold: boolean; seed: number }
/** How far around the square they burst: far enough to be seen without looking straight up. */
const RING = 118;
/** The rockets of a show that start between two moments. */
export function shells(show: Show, from: number, to: number): Shell[] {
  const out: Shell[] = [], end = show.long - 6000, key = Math.floor(show.at / HALF) % 9973;
  for (let i = 0, t = 0; t < show.long; i++) {
    const last = t > end, seed = key + i * 7.13, at = show.at + t, a = i * 2.39996 + dice(seed), r = RING * (0.85 + 0.35 * dice(seed + 1)), cx = SQUARE[0] + OX, cy = SQUARE[1] + OY;
    if (at >= from && at < to) out.push({ at, x: cx + Math.sin(a) * r * 0.86, y: cy + Math.cos(a) * r * 0.86, tx: cx + Math.sin(a) * r, ty: cy + Math.cos(a) * r, high: 25 + 12 * dice(seed + 2), wide: (last ? 3.6 : 2.7) + 1.1 * dice(seed + 3), gold: last || i % 6 === 5, seed: Math.floor(seed * 10) % 9973 });
    t += last ? 200 : i % 12 === 11 ? 1100 : 220 + 260 * dice(seed + 4);
  }
  return out;
}
