/** Phone calls between two people in town, however far apart. */
export const RINGS = 30_000; // ms until nobody picked up
/** Why a call is over: hung up, not taken, nobody picked up, on another call already, or gone from town. */
export type Over = 'ended' | 'declined' | 'missed' | 'busy' | 'gone';
export type PhoneAsk = { t: 'phone'; do: 'call'; to: string } | { t: 'phone'; do: 'answer' | 'end' };
/** `id` and `name`: the other one. calling: I ring them; ringing: they ring me; on: we talk, for `ms` already. */
export type PhoneTold = { t: 'phone'; is: 'calling' | 'ringing' | 'on'; id: string; name: string; ms: number } | { t: 'phone'; is: 'over'; id: string; name: string; why: Over };
