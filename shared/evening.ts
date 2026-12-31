/**
 * What is on in Prolet: only one of these at a time, and Friday evening belongs to the quiz and the karaoke. This is the only rule for who has the place:
 * the big Friday, weddings, what players planned for a time (agenda.ts) and what somebody starts on the spot all ask here.
 */
import { eventAt } from './calendar.js';
import { DAY, dayOf, momentOf } from './clock.js';

export type Kind = 'quiz' | 'karaoke' | 'mic' | 'tombola' | 'party' | 'wedding';
export type Evening = { kind: Kind; until: number };
/** Something that has a time, now or later. */
export interface Booked extends Evening { from: number }
export const KINDS: Record<Kind, string> = { quiz: 'квиз', karaoke: 'караоке', mic: 'отворен микрофон', tombola: 'томбола', party: 'журка', wedding: 'свадба' };
/** Friday, in hours of the clock in Kočani. */
export const FRIDAY = { from: 20.5, to: 23 };
const MIN = 60_000;
/** Around midnight on New Year's Eve everybody belongs to the square. */
const CALM = 30 * MIN;
export const QUARTER = 15 * MIN;

/** A day is a number since 1970, which began on a Thursday. */
export const isFriday = (day: number) => ((day % 7) + 7) % 7 === 1;
/** The Friday evening that touches this stretch of time, or null. */
export function fridayIn(from: number, until: number): { from: number; to: number } | null {
  for (let d = dayOf(from); d <= dayOf(until); d++) if (isFriday(d)) { const a = momentOf(d, FRIDAY.from), b = momentOf(d, FRIDAY.to); if (from < b && until > a) return { from: a, to: b }; }
  return null;
}
/** The midnight that counts, when this stretch of time comes too close to it. */
function midnightIn(from: number, until: number) { for (const t of [from, until, from + DAY / 48]) { const m = eventAt(t)?.midnight; if (m !== undefined && from < m + CALM && until > m - CALM) return m; } return null; }
export const hour = (ms: number) => { const m = Math.round((((ms - momentOf(dayOf(ms), 0)) / MIN) % 1440)); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const WEEKDAYS = ['недела', 'понеделник', 'вторник', 'среда', 'четврток', 'петок', 'сабота'];
/** „денес“, „утре“, „сабота, 2.1.“ */
export function dayName(day: number, today: number) { const d = new Date(day * DAY), away = day - today; return away === 0 ? 'денес' : away === 1 ? 'утре' : `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()}.${d.getUTCMonth() + 1}.`; }
/** „денес во 20:00“ */
export const whenOf = (ms: number, now: number) => `${dayName(dayOf(ms), dayOf(now))} во ${hour(ms)}`;

/** Why something of this kind may not take Prolet from `from` until `until`, in words, or null. `on`: what is there now, `booked`: what has a time already, `friday`: false once the big evening is over for this week. */
export function mayStart(kind: Kind, from: number, until: number, on: Evening | null, booked: readonly Booked[] = [], friday = true): string | null {
  if (on && on.until > from) return `Во Пролет има ${KINDS[on.kind]} до ${hour(on.until)}`;
  const f = friday && fridayIn(from, until); if (f) return `Петок од ${hour(f.from)} до ${hour(f.to)} во Пролет е квиз и караоке`;
  const b = booked.filter((o) => o.from < until && o.until > from).sort((a, c) => a.from - c.from)[0]; if (b) return `Од ${hour(b.from)} до ${hour(b.until)} во Пролет има ${KINDS[b.kind]}`;
  return midnightIn(from, until) === null ? null : 'Околу полноќ сите се на плоштадот';
}
/** The next quarter of an hour from which it would be free for so long, within two days, or null. */
export function nextFree(kind: Kind, from: number, long: number, on: Evening | null, booked: readonly Booked[] = [], fits: (at: number) => boolean = () => true): number | null {
  for (let t = Math.ceil(from / QUARTER) * QUARTER, end = from + 2 * DAY; t < end; t += QUARTER) if (fits(t) && !mayStart(kind, t, t + long, on, booked)) return t;
  return null;
}
/** What is there, and when it would be free. */
export const refusal = (why: string, free: number | null, now: number) => (free === null ? `${why}.` : `${why}. Слободно е ${whenOf(free, now)}.`);
/** Until when nothing else comes. */
export function openUntil(from: number, booked: readonly Booked[]) { const f = fridayIn(from, from + DAY); return Math.min(f ? f.from : Infinity, ...booked.filter((b) => b.until > from).map((b) => b.from), midnightIn(from, from + 6 * 60 * MIN) !== null ? midnightIn(from, from + 6 * 60 * MIN)! - CALM : Infinity); }
