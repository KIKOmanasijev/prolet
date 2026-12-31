/**
 * Crews: how many work at a place at once, the line, the chief of the shift, and the residents who work where nobody real does. Pure rules; server/crews.ts applies them.
 * A limit counts who is on duty now, never who learned that work: whoever is not here is in nobody's way. No rank is ever taken here.
 */
import type { CareerId } from './careers.js';
import { skopje } from './clock.js';
import { STOVE } from './kitchen.js';
import type { Look } from './look.js';
import { OX, OY } from './size.js';
import { SHOPS } from './trade.js';

type Pt = [number, number];
const MIN = 60_000;

/* ---------- places and their limits: tune them here ---------- */
/** `most`: on duty at once; `fill`: residents when nobody real is there. In Пролет the waiter who is always there is that one, so nobody else comes. `at`: where one begins. */
export interface CrewPlace { name: string; /** the resident who is chief when no player can be */ boss: string; most: number; fill: number; at: Pt; /** belongs to whoever runs Пролет */ prolet?: true }
export const PLACES = {
  prolet: { name: 'Пролет, сала', boss: 'Тетка Менка', most: 3, fill: 0, at: [7.5, 2.5], prolet: true },
  kitchen: { name: 'Кујна', boss: 'Тетка Роса', most: 2, fill: 1, at: [STOVE.x - OX, STOVE.y - OY], prolet: true },
  courier: { name: 'Достава', boss: 'Јове', most: 2, fill: 1, at: [7.5, 2.5], prolet: true },
  setek: { name: 'Сетек', boss: 'Благица', most: 5, fill: 2, at: [SHOPS.seller.x - OX, SHOPS.seller.y - OY] },
  barber: { name: 'Берберница', boss: 'Мики', most: 2, fill: 1, at: [SHOPS.barber.x - OX, SHOPS.barber.y - OY] },
  mechanic: { name: 'Сервис', boss: 'Љупчо', most: 3, fill: 1, at: [SHOPS.mechanic.x - OX, SHOPS.mechanic.y - OY] },
  town: { name: 'Комунална', boss: 'Дедо Санде', most: 4, fill: 1, at: [10, -31] },
  police: { name: 'Полиција', boss: 'Чичо Васе', most: 3, fill: 0, at: [-15, -42] },
  taxi: { name: 'Такси', boss: 'Чичо Пане', most: 4, fill: 0, at: [-5.5, -4] },
} satisfies Partial<Record<CareerId, CrewPlace>>;
export type PlaceId = keyof typeof PLACES;
export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];
export const isPlace = (p: unknown): p is PlaceId => typeof p === 'string' && Object.hasOwn(PLACES, p);
export const placeOf = (p: PlaceId): CrewPlace => PLACES[p];
/** Trainees take no spot: below this rank there, or below this level in town. */
export const TRAINEE = { rank: 2, level: 5 };
/** Trainees and everybody else together: only so that no list ever grows without an end. */
export const HALL = 24;
/**
 * `idle`: nothing pressed for so long, and the spot is free for whoever wants it; `slack`: no work done for so long while somebody waits. `turn`: after so long the spot
 * goes on to whoever waits; `pause`: a break this long begins a new turn. `take`: to begin once a spot is free, and once more when they are on their way. `keep`: the
 * park rests between two rounds. `back`: residents come back so long after the last real one left, one after the other.
 */
export const DUTY = { idle: 3 * MIN, slack: 6 * MIN, turn: 30 * MIN, pause: 5 * MIN, take: 2 * MIN, coming: 3 * MIN, keep: 150_000, back: 2 * MIN, apart: 20_000 };
export const trainee = (rank: number, level: number) => rank < TRAINEE.rank || level < TRAINEE.level;

/* ---------- the chief ---------- */
/** `days` of the last `of` in town; good minutes there last week; at most so many weeks in a row; weeks off after a vote. */
export const CHIEF = { rank: 7, early: 4, days: 3, of: 7, minutes: 10, row: 2, out: 2, bonus: 0.05, grades: 0.2 };
/** Two hours a day, chosen once a week. */
export const STRONG = { hours: 2, bonus: 0.05, last: 22 };
/** What a place gives a week, and how much of it one may get; for a minute of good work at most so much of what is left; from all places together at most so much a week. */
export const POOL = { den: 1500, part: 0.4, minutes: 10, each: 10, all: 1500, step: 100 };
/** A week, and for one pair of people in so many days. */
export const PRAISE = { week: 3, pair: 2, minutes: 10 };
export const PAIR = { days: 28, den: 1200 };
/** Reminders: only after a poor piece in the last day, once a week; two in so many days, and one may ask the owner. */
export const REMIND = { within: 24 * 60 * MIN, days: 14, propose: 2 };
/** A day of rest, only after so many poor pieces of the last ten. */
export const REST = { poor: 4, of: 10 };
/** From so many people who worked there a while on; more than half of them. */
export const VOTE = { crew: 3, minutes: 20 };
export const votesNeeded = (crew: number) => Math.floor(crew / 2) + 1;
/** Hours in Kočani. */
export const strongNow = (from: number | undefined, ms: number) => { if (from === undefined) return false; const h = Math.floor(skopje(ms) / 3_600_000) % 24; return h >= from && h < from + STRONG.hours; };
export const TIPS = ['Полека, па точно. Брзината доаѓа сама.', 'Прво погледни што бараат, па почни.', 'Ако нешто тргне наопаку, здив, и следното.'];

/** Somebody who could be chief here: `rank` there, `active` days in town, good minutes last week and the great part of them, chief in the last weeks without a break, kept off by a vote, a no or because they own it. */
export interface Candidate { key: string; rank: number; active: number; minutes: number; great: number; row: number; off?: boolean }
const score = (c: Candidate) => c.minutes * (1 + CHIEF.grades * c.great);
/** The open rule: best first. Rank 4 is enough while nobody active has rank 7; whoever had two weeks rests when anybody else can. */
export function ranked(l: Candidate[]): Candidate[] {
  const here = l.filter((c) => c.active >= CHIEF.days && c.rank >= CHIEF.early), high = here.some((c) => c.rank >= CHIEF.rank) ? CHIEF.rank : CHIEF.early;
  const ok = here.filter((c) => c.rank >= high && !c.off && c.minutes >= CHIEF.minutes).sort((a, b) => score(b) - score(a) || b.rank - a.rank || (a.key < b.key ? -1 : 1)), fresh = ok.filter((c) => c.row < CHIEF.row);
  return fresh.length ? [...fresh, ...ok.filter((c) => c.row >= CHIEF.row)] : ok;
}
/** One person is chief of one place only: the best result anywhere first. */
export function chiefs(all: [string, Candidate[]][], taken: Set<string> = new Set()): Map<string, string> {
  const out = new Map<string, string>(), used = new Set(taken), lists = all.map(([p, l]) => [p, ranked(l)] as const), left = new Set(lists.map(([p]) => p));
  for (;;) {
    const best = lists.filter(([p]) => left.has(p)).flatMap(([p, l]) => { const c = l.find((x) => !used.has(x.key)); return c ? [{ p, c }] : []; }).sort((a, b) => score(b.c) - score(a.c) || (a.p < b.p ? -1 : 1))[0];
    if (!best) return out; out.set(best.p, best.c.key); used.add(best.c.key); left.delete(best.p);
  }
}
/** What is left of a pool, evenly for those who worked, within the limits. `had`: den they got already, here and in all places together. */
export function leftover(pool: number, l: { key: string; minutes: number; here: number; all: number }[]): Map<string, number> {
  const out = new Map<string, number>(), ok = l.filter((x) => x.minutes >= POOL.minutes); let left = pool, n = ok.length;
  const room = (x: (typeof l)[0]) => Math.max(0, Math.floor(Math.min(POOL.den * POOL.part - x.here, POOL.all - x.all, x.minutes * POOL.each - x.here)));
  for (const x of [...ok].sort((a, b) => room(a) - room(b))) { const den = Math.min(room(x), Math.floor(left / n)); n--; left -= den; if (den > 0) out.set(x.key, den); } return out;
}

/* ---------- residents ---------- */
/** `way`: from where they come to their place, in metres from Пролет; the last one is where they work. `round`: those who go from place to place. */
export interface Folk { p: PlaceId; name: string; look: Look; way: Pt[]; heading: number; does: 'work' | 'wipe' | 'reach' | 'idle'; says: string[]; round?: Pt[] }
/** Kept by index. The names are invented. Whoever wears an apron has short or long hair and no beard: the map view has pictures of nothing else. */
export const FOLK: Folk[] = [
  { p: 'kitchen', name: 'Тетка Роса', look: [1, 1, 4, 3, 1, 0, 0, 1], way: [[14.5, 5.5], [14.5, 3.5], [12.5, 3.5], [10.5, 6.5], [10.5, 9.5]], heading: 0, does: 'work', says: ['Солта ја мерам на око.', 'Кој пак ја фати мојата лажица?'] },
  { p: 'courier', name: 'Јове', look: [2, 0, 1, 6, 2, 0, 0, 0], way: [[12, -7], [10.6, -5.6]], heading: 0, does: 'idle', says: ['Има ли нешто за носење?', 'Пешки сум, ама стигнувам.'] },
  { p: 'setek', name: 'Благица', look: [0, 1, 3, 1, 0, 0, 0, 1], way: [[-49, 30], [-51.4, 32.4]], heading: 6, does: 'reach', says: ['Последен модел, од минатата година.', 'Каблите се таму каде што секогаш.'] },
  { p: 'setek', name: 'Ристо', look: [3, 0, 5, 1, 3, 0, 0, 0], way: [[-49, 37], [-51.4, 34.8]], heading: 6, does: 'wipe', says: ['Прашината е со гаранција.', 'Пробај да го исклучиш и вклучиш.'] },
  { p: 'barber', name: 'Мики', look: [1, 0, 0, 7, 4, 0, 0, 0], way: [[30.5, 15.5], [29.8, 18]], heading: 7, does: 'wipe', says: ['Само крајчињата, ветувам.', 'Кој те шишаше минатиот пат?'] },
  { p: 'mechanic', name: 'Љупчо', look: [2, 0, 2, 5, 1, 0, 0, 0], way: [[-55.5, 177.5], [-55.5, 178.5], [-63.2, 180.6]], heading: 7, does: 'wipe', says: ['Чука, ама убаво чука.', 'Блеска како на свадба!'] },
  { p: 'town', name: 'Дедо Санде', look: [0, 0, 6, 2, 5, 0, 0, 0], way: [[17.5, -29.5], [15.5, -31.5], [15.2, -36]], heading: 0, does: 'wipe', says: ['Лисја колку сакаш, раце две.', 'Кантата е онаму, да не заборавиш.'], round: [[15.2, -36], [14.2, -43], [12.9, -50]] },
];
export const FROM = 'од маалото';
export const folkName = (n: number) => `${FOLK[n].name}, ${FROM}`;
/** At work since then, and on the way home since then. */
export type On = [n: number, from: number, to?: number];
/** How somebody stands or walks right now, whatever they are drawn on. */
export interface Spot { x: number; y: number; /** radians: 0 south, π/2 east */ a: number; moving: boolean; /** metres since they began */ far: number }
const WALK = 1.35, SAYS = 2600, SWEEP = 9000;
export const lengthOf = (l: Pt[]) => l.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0);
/** So far along a way. */
export function along(l: Pt[], m: number): { x: number; y: number; a: number } {
  let a = 0; for (let i = 1; i < l.length; i++) { const [px, py] = l[i - 1], dx = l[i][0] - px, dy = l[i][1] - py, d = Math.hypot(dx, dy); if (!d) continue; a = Math.atan2(dx, dy); if (m <= d) return { x: px + (dx / d) * Math.max(0, m), y: py + (dy / d) * Math.max(0, m), a }; m -= d; }
  const [x, y] = l.at(-1)!; return { x, y, a };
}
/** Where one of them is at this moment, in world metres; null when they are not there. Worked out from the clock, so nobody has to send it. */
export function folkAt([n, from, to]: On, ms: number): (Spot & { works: boolean; says?: string }) | null {
  const f = FOLK[n]; if (!f || ms < from) return null; const far = lengthOf(f.way), here = (p: { x: number; y: number; a: number }, moving: boolean, works: boolean, m = 0, says?: string) => ({ x: p.x + OX, y: p.y + OY, a: p.a, moving, works, far: m, ...(says && { says }) });
  const post = (t: number): ReturnType<typeof here> => {
    if (!f.round) return here({ x: f.way.at(-1)![0], y: f.way.at(-1)![1], a: (f.heading * Math.PI) / 4 }, false, true);
    // There and back again along the path, a while at each place
    const l = [...f.round, ...f.round.slice(1, -1).reverse()]; let left = Math.max(0, t) % l.reduce((s, p, i) => s + SWEEP + (Math.hypot(l[(i + 1) % l.length][0] - p[0], l[(i + 1) % l.length][1] - p[1]) / WALK) * 1000, 0);
    for (let i = 0; ; i = (i + 1) % l.length) { const p = l[i], q = l[(i + 1) % l.length], go = (Math.hypot(q[0] - p[0], q[1] - p[1]) / WALK) * 1000; if (left < SWEEP) return here({ x: p[0], y: p[1], a: (f.heading * Math.PI) / 4 }, false, true); left -= SWEEP; if (left < go) return here(along([p, q], (left / 1000) * WALK), true, false, (left / 1000) * WALK); left -= go; }
  };
  if (to !== undefined && ms >= to) {
    const was = post(to - from - (far / WALK) * 1000); if (ms - to < SAYS) return { ...was, moving: false, works: false, says: 'Ајде, ти си на ред!' };
    const back: Pt[] = [[was.x - OX, was.y - OY], ...[...f.way].reverse()], m = ((ms - to - SAYS) / 1000) * WALK; return m >= lengthOf(back) ? null : here(along(back, m), true, false, m);
  }
  const m = ((ms - from) / 1000) * WALK; return m < far ? here(along(f.way, m), true, false, m) : post(ms - from - (far / WALK) * 1000);
}

/* ---------- the resident who brings food ---------- */
/** A walk of the courier: metres of `way` done at the moment `at`, and how fast it goes on; 0 while he waits for a car or for somebody. Told only when one of these changes. */
export interface Run { /** world metres */ way: Pt[]; at: number; done: number; v: number; /** carries this, see food.ts */ food?: number; /** what he just said */ says?: string }
/** The one place where his position is worked out: x, y, where he looks and whether he moves. How he is drawn is up to src/crews.ts. */
export function runAt(r: Run, ms: number): Spot { const far = Math.min(lengthOf(r.way), r.done + (Math.max(0, ms - r.at) / 1000) * r.v), p = along(r.way, far); return { ...p, moving: r.v > 0 && far < lengthOf(r.way), far }; }

/* ---------- what goes over the wire: people are numbers, never keys ---------- */
/** see: every place in short, or the page of one; line: into it, or out of it; come: I am on my way; the rest is for the chief, the crew and the owner. `p`: a place, or the id of a firm. `n`: a person of that crew */
export type CrewAsk = { t: 'crew'; do: 'see' | 'line' | 'out' | 'come' | 'hours' | 'pool' | 'praise' | 'remind' | 'propose' | 'first' | 'vote' | 'resign' | 'name' | 'drop' | 'allow' | 'undo' | 'answer'; p?: string; n?: number; v?: number };
export type LineKind = 'chief' | 'town' | 'hours' | 'pool' | 'left' | 'praise' | 'remind' | 'first' | 'voted' | 'resign' | 'drop' | 'undo' | 'propose' | 'rest' | 'talk' | 'no' | 'named' | 'allow';
/** When, what, who, about whom, how much. */
export type BookLine = [at: number, kind: LineKind, who: string, whom?: string, n?: number];
export interface Mate { n: number; name: string; /** good minutes this week */ min: number; duty?: true; me?: true; /** den from the pool this week */ den?: number; /** may get praise, a reminder, a proposal; den that still fits */ can?: { praise?: true; remind?: true; propose?: true; den?: number } }
export interface CrewPage {
  p: string; name: string; on: string[]; most: number; residents: string[]; /** names in line; which one I am, from 1 */ line: { n: number; name: string }[]; mine?: number; /** I am on duty here */ duty?: true;
  chief: { name: string; me?: true; res?: true; weeks: number } | null; hours?: number; strong?: true; pool: { den: number; left: number }; crew: Mate[]; book: BookLine[]; now: number;
  /** I am the chief: what is left of this week */ lead?: { praise: number; hours: boolean; pool: boolean; first: boolean; praises: boolean };
  vote?: { crew: number; need: number; votes: number; may: boolean; done: boolean };
  owner?: string; /** I am the owner */ own?: { praise: boolean; hours: boolean; /** den a week out of the till, only at my own places */ pool?: number; top?: number; drop: boolean; asks: { n: number; name: string; rest: boolean }[]; undo?: { what: 'hours' | 'praise'; whom?: string }; /** staff who can be chief */ names?: { n: number; name: string }[] };
}
/** `on`: real people who take a spot, `new`: I would be a trainee and always get in. */
export interface CrewRow { p: PlaceId; on: number; most: number; chief: string; res?: true; line: number; new?: true; mine?: number }
export type CrewTold =
  | { t: 'crew'; all: CrewRow[] } | { t: 'crew'; page: CrewPage }
  /** no room: who is there, and what else is open */
  | { t: 'crew'; full: { p: PlaceId; on: string[]; line: number; other: PlaceId[] } }
  /** a spot is mine for so many ms; null: not any more */
  | { t: 'crew'; spot: { p: PlaceId; ms: number } | null }
  /** residents at work, and the one who walks; `now`: the clock of the town */
  | { t: 'crew'; folk: On[]; run: Run | null; now: number };
