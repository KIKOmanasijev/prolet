/** How much of their money somebody may hand to others: accounts that are only made to feed another one bring nothing. */
import { dayOf } from '../shared/clock.js';
import { levelOf } from '../shared/levels.js';
import { GROWN, NEWCOMER, OPEN_HANDED, PER_DAY } from '../shared/together.js';
import type { Kept } from './purse.js';

const given = (u: Kept, now: number) => (Array.isArray(u.gifts) && u.gifts[0] === dayOf(now) && u.gifts[1] > 0 ? u.gifts[1] : 0);
/** What they may still give now. */
export function mayGive(u: Kept, now: number) { const level = levelOf(u.xp); return level >= OPEN_HANDED ? Infinity : Math.max(0, Math.min(PER_DAY - given(u, now), level < GROWN ? NEWCOMER - (u.gave ?? 0) : Infinity)); }
/** Why not, in words, or null. */
export function tooMuch(u: Kept, den: number, now: number) {
  const left = mayGive(u, now); if (den <= left) return null;
  return levelOf(u.xp) < GROWN && (u.gave ?? 0) + PER_DAY > NEWCOMER ? `До ниво ${GROWN} можеш да подариш вкупно ${NEWCOMER} ден${left ? `: остануваат ${left} ден` : ''}` : `Убаво од тебе! До ниво ${OPEN_HANDED} можеш да подариш ${PER_DAY} ден на ден${left ? `: денес уште ${left}` : '. Утре пак!'}`;
}
export function gave(u: Kept, den: number, now: number) { u.gifts = [dayOf(now), given(u, now) + den]; u.gave = Math.min(1_000_000_000, (u.gave ?? 0) + den); }
