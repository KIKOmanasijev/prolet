/** People who work at a place of a player: a resident who helps out, what an owner may do to a wage, and how somebody is let go. Pure rules; server/partners.ts applies them. */
import { WAGE_MIN } from './careers.js';
import { clamp, normalOf } from './economy.js';
import { STAFF } from './partners.js';

/**
 * A resident in a free spot of the staff. `like`: how much more the place is liked, half of what a player brings with three good shifts, and only on days the owner was there. `fee`: a day's
 * wage as part of a normal day, always, also when nobody looks after the place. A player who gets the job takes over.
 */
export const HELPER = { like: (STAFF.like / 2) * STAFF.shifts, fee: 0.024 };
export const helperWage = (kind: number) => Math.round(normalOf(kind) * HELPER.fee);
/** Den a week an owner may give the chief for a pool, out of the till; in steps. */
export const poolTop = (kind: number) => clamp(Math.floor((normalOf(kind) * 0.05) / 50) * 50, 50, 3000);
/** ms from the letter to the last day; shifts that are paid when somebody has to go at once; one step down a week, and only from the next day on. */
export const NOTICE = { ms: 86_400_000, shifts: STAFF.shifts, lower: 7 };
/** What a player gets who has to go today: the shifts of this day, at what the town pays for a good one at their rank. */
export const severance = (rank: number, done: number, v: number) => Math.round(Math.max(0, NOTICE.shifts - done) * STAFF.minutes * WAGE_MIN[clamp(Math.round(rank), 1, WAGE_MIN.length) - 1] * (1 + v / 100));
