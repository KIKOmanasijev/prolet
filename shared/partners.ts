/**
 * Together and against each other: shares of one place, players who work for players, offers and contracts, and rivals who react.
 * Pure rules: server/partners.ts applies them, the page looks ahead with them. One place is always ten parts; what nobody holds is the town's.
 */
import { HOURS, normalOf, SUPPLY } from './economy.js';

// Proved by the simulation: do not tune by hand
/** Of ten parts: the most for one person in a place that is bought in shares, kept for people who have none anywhere, and how many one opens it with. */
export const SHARE = { most: 6, kept: 2, first: 3 };
// Careful guesses, may be tuned
export const TEN = 10;
/** From which level on. */
export const FROM_LEVEL = { supply: 16, hire: 31, work: 34, partner: 35, poach: 38, guild: 43, card: 44, music: 47, take: 49, second: 55, chain: 58, worker: 12 };
/** Days without a visit: then the next one runs it; then the town lets others buy the parts, at full value. */
export const GONE = { lead: 7, shares: 21 };
/** The owner of a cart, kiosk or shop keeps at least so many parts. */
export const OWNER_KEEPS = 6;
/** Days an offer waits; how many one can have out and in. */
export const OFFER = { days: 7, mine: 5, theirs: 10 };
/** People who work there: how many by kind; shifts a day that count, for one person and for the place; minutes of one; how much more the place is liked for each; the most the owner adds to one, as part of a normal day. */
export const STAFF = { most: [1, 1, 2, 3, 4, 6], shifts: 3, minutes: 2, like: 0.04, top: 0.015, steps: [0, 10, 20, 30] };
/** Somebody else's people: days between two offers, hours the owner has to match, hours it stays open. */
export const POACH = { rest: 7, match: 24, open: 48 };
/** A contract for shifts: den for one, how many, days; what whoever breaks it pays of the rest. */
export const WORK = { least: 50, most: 1000, shifts: 30, days: 14, broken: 0.2 };
/** Goods from one supplier: days, how much cheaper, and what has to be taken anyway, as part of a normal day. */
export const SUPPLIERS = [
  { name: 'Склад „Брза рака“', days: 7, off: 0.03, least: 0 }, { name: 'Набавка „Кај кумот“', days: 14, off: 0.05, least: 0.7 }, { name: 'Големо „Полна врека“', days: 30, off: 0.08, least: 0.9 },
];
export const CARD = { like: 1.06, fee: 0.02 }, CHAIN = 1.03, GUILD = { most: 6, goods: 0.96, like: 1.04, fee: 0.005 };
/** Live music from six to ten in the evening, for a shop or bigger. */
export const MUSIC = { like: 1.35, from: 18, to: 22, least: 200, part: 0.015, kind: 2 };
export const musicCost = (kind: number) => Math.round(Math.max(MUSIC.least, normalOf(kind) * MUSIC.part) / 10) * 10;
/** The part of a day's guests that comes while the music plays. */
export const EVENING = HOURS.slice(MUSIC.from, MUSIC.to).reduce((a, b) => a + b, 0) / 100;
/** Prolet serves real people, too: the price stays close to today's, and so much of a real drink is for its owners. */
export const PROLET = { least: 0.9, most: 1.05, part: 0.58 };
/** What breaking a contract for goods costs: a fifth of what it would still have saved. */
export const supplyBreak = (kind: number, which: number, days: number) => Math.ceil(WORK.broken * normalOf(kind) * SUPPLY * (SUPPLIERS[which]?.off ?? 0) * Math.max(0, days));
/** What an owner adds to one shift at most, den. */
export const topOf = (kind: number) => Math.floor(normalOf(kind) * STAFF.top);
/** One part in den. */
export const partPrice = (value: number, n = 1) => Math.round((value * n) / TEN);

/* ---------- rivals who are not players ---------- */
/** What they do when they lose guests: `seen` is a lower price, `like` more people who hear of them. */
export const MOVES = [
  { say: 'ги спушти цените', icon: '🏷️', seen: 0.88, like: 1, days: 3 }, { say: 'облепи постери по цела улица', icon: '📣', seen: 1, like: 1.15, days: 3 }, { say: 'донесе музика со кларинет', icon: '🎵', seen: 1, like: 1.22, days: 2 },
];
/** Evenings to win, days a beaten one rests, and how much less they are liked then. */
export const DUEL = { wins: 5, rest: 7, tired: 0.5 };

/* ---------- what goes over the wire ---------- */
/** Only for whoever holds a part of the place. */
export interface BooksSide {
  /** how many of ten are mine; do I run it; parts nobody holds */ part: number; lead: boolean; free: number; /** name, parts, days since they were here */ holders: [string, number, number][];
  /** who works there: name, percent on top, shifts today, in all; what it goes down to (-1: it does not), and ms until they leave */ staff: [string, number, number, number, number?, number?][]; /** a resident helps out, see helpers.ts */ help?: true; want?: number; shifts: number;
  sup?: { k: number; days: number }; card: boolean; music: 'no' | 'on' | 'late'; guild?: string; chain: boolean;
  /** all of that together, for looking ahead; `least`: goods that have to be taken */ like: number; cost: number; fee: number; /** only for a factory */ works?: import('./factory.js').WorksTold;
  rival?: { name: string; me: number; him: number; move?: number; days?: number; /** den a day that the move takes from me */ lost?: number }; wins: number; rests: { name: string; days: number }[];
}
export interface At { id: string; kind: number; spot: number; name: number }
/** An offer that waits. `mine`: I made it. */
export interface Offer {
  id: string; what: 'share' | 'take' | 'job' | 'work' | 'guild'; mine: boolean; who: string; at?: At; left: number;
  /** parts, or shifts */ n?: number; den?: number; days?: number; v?: number; /** what the place brought a day lately; what these parts are worth; bills that come off the price */ brings?: number; worth?: number; owe?: number; /** what one pays now, and gets back when all is done */ dep?: number;
  /** somebody else's worker: what they have now, ms until they may answer; `match`: I am the one who can offer the same */ was?: number; wait?: number; match?: true; name?: string;
}
export interface Pact { id: string; mine: boolean; who: string; at: At; n: number; left: number; den: number; paid: number; dep: number; ms: number }
export interface Job { at: At; who: string; v: number; /** done today */ today: number; /** den from the town for a good shift, and the most the owner adds */ wage: number; top: number; open: boolean; /** ms until it ends */ out?: number }
export type SideTold = { t: 'side'; offers: Offer[]; pacts: Pact[]; jobs: Job[]; guild?: { name: string; who: string[] } };
export type SideAsk = {
  t: 'side'; do: 'see' | 'buy' | 'out' | 'offer' | 'take' | 'yes' | 'no' | 'match' | 'want' | 'apply' | 'hire' | 'raise' | 'lower' | 'fire' | 'helper' | 'quit' | 'shift' | 'work' | 'break' | 'supply' | 'card' | 'music' | 'guild' | 'invite' | 'leave';
  /** a place, an offer or a contract */ id?: string; /** a player */ to?: string; v?: number | number[];
};
