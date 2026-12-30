/** Accounts: an address that was verified with a code by email. No passwords. */
import type { Look } from './look.js';

/** Digits in a code, how long it works, and how long to wait for the next one, in ms. */
export const DIGITS = 6, CODE_LASTS = 10 * 60_000, CODE_WAIT = 60_000;
/** Whoever has an account and leaves stays asleep where they were, in sight for this long. Their place is kept longer. */
export const SLEEPS = 3 * 86_400_000;
export type AccountAsk =
  | { do: 'code'; mail: string }
  /** `purse`: the secret of what this browser earned as a guest, which a new account takes over */
  | { do: 'login'; mail: string; code: string; purse?: string; name?: string; look?: Look }
  | { do: 'out'; session: string };
export type AccountTold =
  | { ok: true; /** after the code */ session?: string; /** the account was just made */ fresh?: boolean; name?: string; look?: Look }
  | { ok: false; why: 'mail' | 'wait' | 'code' | 'old' | 'many' | 'off' | 'send' };
export const SESSION = /^[\w-]{43}$/;
/** The address the way it is compared, or '' when it is none. */
export function cleanMail(v: unknown) {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : '';
  return s.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(s) ? s : '';
}
