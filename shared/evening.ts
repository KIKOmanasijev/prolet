/** What is on in Prolet: only one of these at a time, and Friday evening belongs to the quiz and the karaoke. */
import { eventAt } from './calendar.js';
import { DAY, dayOf, momentOf } from './clock.js';

export type Evening = { kind: 'quiz' | 'karaoke' | 'wedding'; until: number };
export const KINDS: Record<Evening['kind'], string> = { quiz: 'квиз', karaoke: 'караоке', wedding: 'свадба' };
/** Friday, in hours of the clock in Kočani. */
export const FRIDAY = { from: 20.5, to: 23 };
/** Around midnight on New Year's Eve everybody belongs to the square. */
const CALM = 30 * 60_000;

/** A day is a number since 1970, which began on a Thursday. */
export const isFriday = (day: number) => ((day % 7) + 7) % 7 === 1;
/** The Friday evening that touches this stretch of time, or null. */
export function fridayIn(from: number, until: number): { from: number; to: number } | null {
  for (let d = dayOf(from); d <= dayOf(until); d++) if (isFriday(d)) { const a = momentOf(d, FRIDAY.from), b = momentOf(d, FRIDAY.to); if (from < b && until > a) return { from: a, to: b }; }
  return null;
}
/** The midnight that counts, when this stretch of time comes too close to it. */
function midnightIn(from: number, until: number) { for (const t of [from, until, from + DAY / 48]) { const m = eventAt(t)?.midnight; if (m !== undefined && from < m + CALM && until > m - CALM) return m; } return null; }
const hour = (ms: number) => { const m = Math.round((((ms - momentOf(dayOf(ms), 0)) / 60_000) % 1440)); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
/** Why something of this kind may not take Prolet from `from` until `until`, in words, or null. `on`: what is there now. */
export function mayStart(kind: Evening['kind'], from: number, until: number, on: Evening | null): string | null {
  if (on && on.until > from) return `Во Пролет има ${KINDS[on.kind]} до ${hour(on.until)}`;
  if (kind === 'wedding') { const f = fridayIn(from, until); if (f) return `Петок од ${hour(f.from)} до ${hour(f.to)} во Пролет е квиз и караоке`; }
  const m = midnightIn(from, until); return m === null ? null : 'Околу полноќ сите се на плоштадот';
}
