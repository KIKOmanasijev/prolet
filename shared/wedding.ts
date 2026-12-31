/** Свадба: two players marry in Prolet. What it costs, how long everything takes, the way the convoy drives, and what goes over the wire. The server counts it all. */
import type { Look } from './look.js';
import type { Player } from './protocol.js';
import { ways } from './traffic.js';
import { OX, OY } from './world.js';

/* ---------- money and rules ---------- */
export const SIZES = [
  { name: 'Мала свадба', den: 300, about: 'Кратка колона, дувачи, оро и букет' },
  { name: 'Голема свадба', den: 1200, about: 'Долга колона низ градот, подолго оро и огномет' },
] as const;
export type Size = 0 | 1;
export const isSize = (v: unknown): v is Size => v === 0 || v === 1;
/** Each pays half; whoever has less pays what they have, and the other one the rest. Null: together they have too little. */
export function partsOf(den: number, a: number, b: number): [number, number] | null {
  if (a + b < den) return null; const half = Math.floor(den / 2), x = Math.min(a, Math.max(half, den - b)); return [x, den - x];
}
/** Notes for the band: how big, how much one guest and one wedding can take, and what the band keeps of each. */
export const NOTES = [20, 50, 100], GUEST_MOST = 500, WEDDING_MOST = 5000, BAND = 0.2;
/** What of a note goes to each of the two, and what the band keeps. */
export const shared = (den: number): { each: number; band: number } => { const each = Math.floor((den * (1 - BAND)) / 2); return { each, band: den - 2 * each }; };
/** For the two, once a day, when they are together somewhere in town. */
export const DAILY = { den: 20, xp: 10, near: 12 };
/** A question waits so long; after a no nobody asks the same one again for this long, the third time until the next day. */
export const WAITS = 45_000, NOES = [10 * 60_000, 60 * 60_000, 24 * 3_600_000];
/** So long after a divorce nobody marries again. */
export const REST = 24 * 3_600_000;
/** How close to ask, in metres. */
export const ASKS = 4;
/** The bouquet: how early or late a hand may close, and how long whoever caught it shows it. */
export const CATCH = 420, PROUD = 30 * 60_000, THROWS = 3, FLIES = 2600;
/** Whoever is not there gets so long to come back. */
export const MISSING = 180_000;

/** `Player.wed`: married, with a veil, with a bow tie, caught the bouquet. */
export const MARRIED = 1, VEIL = 2, TIE = 4, LUCKY = 8;
/** The same two for the pictures, beside the things from the bag: see bag.ts. */
export const WEAR_VEIL = 64, WEAR_TIE = 128;
export const wearOf = (wed: number | undefined) => ((wed ?? 0) & VEIL ? WEAR_VEIL : 0) | ((wed ?? 0) & TIE ? WEAR_TIE : 0);

/* ---------- the day itself ---------- */
export type Phase = 'waits' | 'gather' | 'drive' | 'rite' | 'rice' | 'oro' | 'bouquet' | 'after';
export const PHASES: Phase[] = ['waits', 'gather', 'drive', 'rite', 'rice', 'oro', 'bouquet', 'after'];
/** Seconds, for a small and a big one. The drive ends when they arrive, and the bouquet when it is caught. */
export const LONG: Record<Exclude<Phase, 'waits'>, [number, number]> = { gather: [75, 100], drive: [150, 270], rite: [90, 90], rice: [25, 35], oro: [130, 200], bouquet: [75, 75], after: [30, 45] };
/** So long Prolet is taken, at the most. */
export const lengthOf = (size: Size) => Object.values(LONG).reduce((s, l) => s + l[size], 0) * 1000;
/** From the word „now“ to the convoy: time for everybody in town to read it. */
export const SOON = 60_000;
/** What happens, and what comes then. */
export const NOW: Record<Phase, string> = { waits: 'Се спрема свадба', gather: 'Колоната се собира', drive: 'Колоната оди кон Пролет', rite: 'Венчавка пред Пролет', rice: 'Среќа и плод: ориз!', oro: 'Свадбено оро', bouquet: 'Се фрла букетот', after: 'Среќен живот!' };
export const THEN: Record<Phase, string> = { waits: 'потоа колона', gather: 'потоа низ градот', drive: 'потоа венчавка', rite: 'потоа ориз', rice: 'потоа оро', oro: 'потоа букет', bouquet: 'потоа слика', after: 'крај' };

/* ---------- places, in metres of the map ---------- */
type Pt = [number, number];
/** Where the two say yes, and later throw the bouquet from; where the band stands, with the circle around it; and which circle in oro.ts that is. */
export const ALTAR: Pt = [OX + 12.5, OY - 13.6], CATCHERS: Pt = [OX + 18, OY - 15], STAGE: Pt = [OX + 23.6, OY - 14.2], CIRCLE = 2;
/** How close counts as being there; how close one stands to throw rice, to reach the band, and to catch. */
export const THERE = 26, RICE_FAR = 9, BAND_FAR = 9, CATCH_FAR = 4.6;
export const atParty = (x: number, y: number) => Math.hypot(x - (ALTAR[0] + 6), y - ALTAR[1]) < THERE;
/** Where the cars end, west of Prolet, and how close the car of the two must come. */
export const END: Pt = [OX - 7.5, OY - 1], ARRIVED = 13;
/** Off the boulevard and up the street to Prolet. */
const SPUR: Pt[] = [[-12, 79], [-12, 72], [-14, 62], [-13, 50], [-11, 36], [-8.5, 20], [-7.5, 8], [-7.5, -1]];
const LEAVES = 455, STARTS = [130, 660 - 1080] as const;
const memo: Pt[][] = [];
/** The way of the convoy, a point about every metre: along the streets as everybody drives there, from the river, or once around the park. */
export function routeOf(size: Size): Pt[] {
  if (memo[size]) return memo[size]; const { x: wx, y: wy, n } = ways[0], out: Pt[] = []; for (let i = STARTS[size]; i < LEAVES; i++) { const k = ((i % n) + n) % n; out.push([wx[k], wy[k]]); }
  let [x, y] = out[out.length - 1]; for (const [a, b] of SPUR) { const u = OX + a, v = OY + b, l = Math.hypot(u - x, v - y), k = Math.max(1, Math.round(l)); for (let i = 1; i <= k; i++) out.push([x + ((u - x) * i) / k, y + ((v - y) * i) / k]); [x, y] = [u, v]; }
  return (memo[size] = out);
}
/** A pair of lights every so many metres. */
export const GATE = 55;
export const gatesOf = (size: Size): number[] => { const r = routeOf(size), out: number[] = []; for (let i = GATE; i < r.length - 20; i += GATE) out.push(i); out.push(r.length - 1); return out; };
/** The point of the way that is closest, looking only ahead of `from`: the way passes some streets twice. */
export function alongRoute(r: Pt[], x: number, y: number, from: number, far = 90): number { let best = from, d = Infinity; for (let i = Math.max(0, from - 5); i < Math.min(r.length, from + far); i++) { const q = Math.hypot(r[i][0] - x, r[i][1] - y); if (q < d) { d = q; best = i; } } return d < 25 ? Math.max(from, best) : from; }
/** So many guests can ask for a car at once. */
export const LENT = 8;

/* ---------- the album ---------- */
/** Who is on the picture: a name and how they looked. wear: with the veil or the bow tie. */
export interface Face { name: string; look: Look; wear: number }
export interface Album { two: [Face, Face]; at: number; size: Size; guests: Face[]; /** how many there were */ came: number; /** put on the band */ sum: number; lucky?: string }
export const FACES = 10;

/* ---------- over the wire ---------- */
export type WeddingAsk = { t: 'wed' } & (
  /** marry me */ | { do: 'ask'; to: string } | { do: 'answer'; yes: boolean }
  /** how big, and when: 0 is now, 10 in ten minutes, else a minute of today */ | { do: 'plan'; size: Size; when: number }
  /** yes to what the other one proposed, and with it to paying my part */ | { do: 'agree'; n: number } | { do: 'off' }
  | { do: 'come'; how: 'drive' | 'ride' | 'walk' } | { do: 'next' } | { do: 'yes' } | { do: 'rice' } | { do: 'note'; den: number; k: number } | { do: 'throw' } | { do: 'catch'; off: number }
  | { do: 'dress'; as: number } | { do: 'album' } | { do: 'part' });
/** The wedding everybody hears about. Times by the clock of the town. */
export interface Live {
  names: [string, string]; ids: [string | null, string | null]; size: Size; k: Phase; from: number; until: number;
  /** the car of the two first, then the others behind it */ line: number[]; /** who said yes */ said: [boolean, boolean]; /** on the band until now, and until when it plays twice as fast */ sum: number; hot: number;
  /** the bouquet is in the air: from whom, when it comes down, which throw */ toss?: { by: 0 | 1; at: number; n: number };
}
export interface Plan { size: Size; at: number; parts: [number, number]; /** who proposed it, and its number */ by: 0 | 1; n: number; when: number }
export interface Mine { /** 0 or 1: which of the two I am */ i: 0 | 1; with: string; /** proposed and not agreed on */ plan?: Plan; /** agreed and paid */ set?: { size: Size; at: number; part: number }; /** married */ since?: number }
export type WeddingTold = { t: 'wed' } & (
  | { now: number; live: Live | null; /** later today */ next?: { names: [string, string]; at: number } }
  | { mine: Mine | null } | { ask: { from: string; name: string; for: number } | null }
  | { yes: [string, string] } | { rice: string } | { note: { id: string; name: string; den: number; k: number } } | { lucky: { id: string; name: string } | null; dog?: true; again?: true }
  | { put: [number, number, number] } | { album: Album | null });

/** Why these two cannot marry, as far as one can see from outside, or null. */
export function cannotAsk(a: Pick<Player, 'x' | 'y' | 'wed' | 'car'>, b: Pick<Player, 'x' | 'y' | 'wed' | 'car' | 'asleep'>, far = true): string | null {
  if (b.asleep) return 'Спие'; if ((a.wed ?? 0) & MARRIED) return 'Веќе си во брак'; if ((b.wed ?? 0) & MARRIED) return 'Веќе е во брак'; if (a.car != null || b.car != null) return 'Прво излезете од колата';
  return far && Math.hypot(a.x - b.x, a.y - b.y) > ASKS ? 'Приближи се' : null;
}
