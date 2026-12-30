/** Phone calls between two people in town, however far apart, and what is said when nobody picks up. */
import { decode, encode } from './audio.js';
export const RINGS = 30_000; // ms until nobody picked up
/** Why a call is over: hung up, not taken, nobody picked up, on another call already, or gone from town. */
export type Over = 'ended' | 'declined' | 'missed' | 'busy' | 'gone';

/** Voice messages: as narrow as a phone line, one mu-law byte per sample. */
export const LINE = 8000;
export const LONGEST = 20; // seconds
export const SHORTEST = 0.7;
/** One piece on its way to the server, in samples; and as text. */
export const PIECE = LINE;
export const PIECE_TEXT = Math.ceil(PIECE / 3) * 4;
/** `n`: its number, `id`: who left it, `ms`: how long it is. */
export interface Voicemail { n: string; id: string; name: string; at: number; ms: number; heard: boolean }

export type PhoneAsk = { t: 'phone'; do: 'call'; to: string } | { t: 'phone'; do: 'answer' | 'end' }
  /** after an unanswered call: a piece of what I say; `last`: that was all; `never`: forget it */
  | { t: 'phone'; do: 'leave'; b: string; last?: boolean } | { t: 'phone'; do: 'never' }
  /** a message left for me: let me hear it, or throw it away */
  | { t: 'phone'; do: 'hear' | 'drop'; n: string };
/** `id` and `name`: the other one. calling: I ring them; ringing: they ring me; on: we talk, for `ms` already. over with `mail`: I may leave a message. */
export type PhoneTold = { t: 'phone'; is: 'calling' | 'ringing' | 'on'; id: string; name: string; ms: number } | { t: 'phone'; is: 'over'; id: string; name: string; why: Over; mail?: boolean }
  /** every message kept for me; `fresh`: the first one has just come */
  | { t: 'phone'; is: 'box'; mails: Voicemail[]; fresh?: boolean }
  | { t: 'phone'; is: 'sound'; n: string; b: string }
  /** what I said is kept, or not */
  | { t: 'phone'; is: 'left'; ok: boolean };

/** Half as many samples: from the microphone (16 kHz) to the line. */
export function halve(x: Float32Array): Float32Array { const out = new Float32Array(x.length >> 1); for (let i = 0; i < out.length; i++) out[i] = 0.25 * (x[2 * i - 1] ?? x[0]) + 0.5 * x[2 * i] + 0.25 * x[2 * i + 1]; return out; }
export const toText = (x: Float32Array) => btoa(String.fromCharCode(...encode(x)));
export const fromText = (b: string) => decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)));
