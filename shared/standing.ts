/** What somebody has, how they stand in town, what they are good at beyond work, and their diary. Pure rules; server/standing.ts applies them. */
import { RANKS, SHIFT, TRADES, WAGE_MIN } from './careers.js';
import { slotsOf, TIERS, upCost } from './economy.js';
import { tradeIn } from './garage.js';
import { levelOf } from './levels.js';
import { TOOLS } from './online.js';
import { bestOf, honourText, type Honour } from './seasons.js';

/* ---------- what somebody has ---------- */
/** What is known of one person. Everything may be missing: purses are older than this. */
export interface Person { coins: number; xp: number; car?: number; moped?: number; bills?: { den: number }[]; work?: { r: number[]; s?: number[]; t: number[]; on?: number[] }; laps?: number[]; served?: Record<string, number>; given?: [number, number][]; perk?: number[]; /** homes of theirs at market value, and what is left of the loans */ home?: [value: number, loan: number]; /** lies in offers, contracts and goods */ held?: number; /** see legacy.ts and seasons.ts */ legacy?: { turn: number }; season?: { won?: Honour[] } }
/** A place of theirs. `share`: 1 is all of it; `till`: lies there and can be taken. */
export interface Place { kind: number; rep: number; ups: number; share: number; till: number; owe: number }
/** Kept by index: never reorder, only add at the end. */
export const HAVE = ['Во џеб', 'Мои места', 'Возила', 'Алатки', 'Сметки за плаќање', 'Домови', 'Кредит', 'Договори и стока'];
/** Den by HAVE; what is owed is below zero. */
export function belongings(u: Person, places: Place[]): number[] {
  const firms = places.reduce((s, f) => s + f.share * ((TIERS[f.kind]?.price ?? 0) * (0.6 + 0.3 * f.rep) + (upCost(f.kind) / 2) * f.ups + f.till), 0);
  const tools = (u.work?.t ?? []).reduce((s, n) => s + TOOLS.slice(0, n).reduce((a, t) => a + t.price / 2, 0), 0);
  const owed = (u.bills ?? []).reduce((s, b) => s + b.den, 0) + places.reduce((s, f) => s + f.share * f.owe, 0);
  return [u.coins, firms, tradeIn(u.car) + tradeIn(u.moped), tools, -owed, u.home?.[0] ?? 0, -(u.home?.[1] ?? 0), u.held ?? 0].map((n) => Math.round(n) || 0);
}
export const worthOf = (u: Person, places: Place[]) => belongings(u, places).reduce((a, b) => a + b, 0);

/* ---------- standing ---------- */
export const PARTS = [{ name: 'Имот', most: 300 }, { name: 'Занает', most: 250 }, { name: 'Добар глас', most: 200 }, { name: 'Луѓе', most: 150 }, { name: 'Дарување', most: 100 }];
export const NAMED: [number, string][] = [[0, 'Ново лице во градот'], [150, 'Познато име'], [300, 'Збор што важи'], [450, 'Угледно име'], [600, 'Стожер'], [750, 'Прво име во градот'], [900, 'Гордост на Кочани']];
export const NAMES_OF = NAMED.map(([, n]) => n);
export const namedAt = (all: number) => NAMED.findLastIndex(([from]) => all >= from);
/** People count for so many days, and so many of them are enough; somebody real counts more. */
export const PEOPLE = { days: 30, enough: 30, real: 3, most: 60 };
/** Gifts to the town count for so many weeks. */
export const GIVING = { weeks: 13, base: 5000, level: 100 };
const part = (v: number) => Math.max(0, Math.min(1, v));

/** Real ones begin with this letter, the others are numbers. */
export const REAL = 'p';
/** How many days somebody is remembered. */
export const remembered = (u: Person) => PEOPLE.days + (u.perk?.[1] ?? 0);
export function peopleOf(u: Person, day: number) { let real = 0, others = 0; for (const [k, d] of Object.entries(u.served ?? {})) if (day - d < remembered(u)) { if (k.startsWith(REAL)) real++; else others++; } return { real, others }; }
export const givenOf = (u: Person, week: number) => (u.given ?? []).reduce((s, [w, den]) => (week - w < GIVING.weeks ? s + den : s), 0);
const enoughGiven = (u: Person) => GIVING.base + GIVING.level * levelOf(u.xp);
const moneyPart = (worth: number) => part(Math.log10(Math.max(1, worth) / 1000) / 4);
const bestRanks = (u: Person) => [...(u.work?.r ?? [])].sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0);

/** So much of a place counts as a place for the good name; less counts less. */
const WHOLE = 0.3;
export interface Score { parts: number[]; all: number; worth: number }
/** 0 to 1000. `day` and `week` are those of clock.ts. */
export function standing(u: Person, places: Place[], day: number, week: number): Score {
  const worth = worthOf(u, places), { real, others } = peopleOf(u, day), rep = places.length ? places.reduce((s, f) => s + f.rep, 0) / places.length : 0;
  const own = places.reduce((s, f) => s + Math.min(1, f.share / WHOLE), 0), parts = [moneyPart(worth), part(bestRanks(u) / 30), part(rep * Math.min(1, own / 3)), part((others + real * PEOPLE.real) / PEOPLE.enough), part(givenOf(u, week) / enoughGiven(u))].map((v, i) => Math.round(v * PARTS[i].most));
  return { parts, all: parts.reduce((a, b) => a + b, 0), worth };
}

/* ---------- what helps most now ---------- */
/** `gain`: points of standing. `c`: which career; `n`: den, or the rank. */
export type Tip = { what: 'people' | 'friends' | 'give' | 'exam' | 'rank' | 'place' | 'name' | 'money' | 'top'; gain: number; c?: number; n?: number };
/** How many different ones there are who are not players, see NAMES in jobs.ts. */
const OTHERS = 16;
/** The one thing that brings most for a minute of work. Every den counts as the time it takes to earn it. */
export function tipOf(u: Person, places: Place[], day: number, week: number): Tip {
  const level = levelOf(u.xp), r = u.work?.r ?? [], best = Math.max(1, ...r), wage = WAGE_MIN[Math.min(10, best) - 1], worth = worthOf(u, places), { real, others } = peopleOf(u, day), seen = others + real * PEOPLE.real;
  const list: [Tip, number][] = [], add = (tip: Tip, minutes: number) => { if (tip.gain > 0) list.push([tip, tip.gain / minutes]); };
  if (seen < PEOPLE.enough) add(others < OTHERS ? { what: 'people', gain: 5 } : { what: 'friends', gain: Math.min(PEOPLE.real, PEOPLE.enough - seen) * 5 }, others < OTHERS ? 1.5 : 10);
  const left = enoughGiven(u) - givenOf(u, week); if (left > 0 && u.coins >= 500) add({ what: 'give', gain: Math.round((Math.min(left, 50) / enoughGiven(u)) * 1000) / 10, n: 50 }, 50 / wage);
  // Only a rank that would be among the best three counts
  const third = [...r].sort((a, b) => b - a)[2] ?? 0;
  for (const { c, from } of TRADES) {
    const has = r[c] ?? 0, need = RANKS[has]; if (!has || has < third || need === undefined || level < from || !u.work?.on?.includes(c)) continue;
    const shifts = need - (u.work.s?.[c] ?? 0) / 100; add(shifts <= 0 ? { what: 'exam', gain: 8, c, n: has + 1 } : { what: 'rank', gain: 8, c, n: has + 1 }, Math.max(3, shifts * SHIFT));
  }
  const cheap = TIERS[0]; if (level >= cheap.level && places.length < Math.min(3, slotsOf(level)) && u.coins >= cheap.price) add({ what: 'place', gain: Math.round(200 / 3), n: cheap.price }, 10);
  const weak = places.length ? 1 - places.reduce((s, f) => s + f.rep, 0) / places.length : 0; if (weak > 0.03) add({ what: 'name', gain: Math.max(1, Math.round(weak * Math.min(1, places.length / 3) * 200)) }, 40);
  // Doubling what one has is always the same number of points
  if (moneyPart(worth) < 1) add({ what: 'money', gain: 23 }, (2 * Math.max(1000, worth) - worth) / wage);
  return list.sort((a, b) => b[1] - a[1])[0]?.[0] ?? { what: 'top', gain: 0 };
}

/* ---------- what one is good at ---------- */
export const PERK = { every: 5, steps: 10, lines: 3, all: 24, /** den to take one point back, and all of them at most */ price: 500, most: 10_000, /** days between two changes */ rest: 7 };
/** What one step of each line does. Only the first is money, and it counts into BONUS_MOST. */
export const STEP = { wage: 0.01, strike: 0.04, career: 0.02 };
export const PERKS = [
  { name: 'Вешти раце', step: 'Секој поен: +1 % плата во секоја работа.', now: (n: number) => `+${n} % плата`, who: 'За оние што сакаат полн џеб.' },
  { name: 'Топла дума', step: 'Секој поен: слабата работа ти се брои 4 % помалку кај шефот, а луѓето те паметат еден ден подолго.', now: (n: number) => `−${n * 4} % лутина кај шефот, луѓето те паметат ${PEOPLE.days + n} дена`, who: 'За оние на кои сѐ им се простува.' },
  { name: 'Умна глава', step: 'Секој поен: до следното звање стигаш 2 % побрзо.', now: (n: number) => `+${n * 2} % напредок до звање`, who: 'За оние што учат и додека јадат.' },
];
export const pointsAt = (level: number) => Math.min(PERK.all, Math.floor(level / PERK.every));
export const spentOf = (perk?: number[]) => (perk ?? []).reduce((a, b) => a + b, 0);
export const freePoints = (u: { xp: number; perk?: number[] }) => Math.max(0, pointsAt(levelOf(u.xp)) - spentOf(u.perk));
export const changeCost = (perk?: number[]) => Math.min(PERK.most, spentOf(perk) * PERK.price);
export const wagePerk = (perk?: number[]) => STEP.wage * (perk?.[0] ?? 0);
/** What is left of a strike, and how much more a good shift counts. */
export const strikePerk = (perk?: number[]) => 1 - STEP.strike * (perk?.[1] ?? 0);
export const careerPerk = (perk?: number[]) => 1 + STEP.career * (perk?.[2] ?? 0);

/* ---------- history and diary ---------- */
export type Dot = [day: number, den: number];
export const HIST = { days: 60, most: 120 };
/** One dot a day for two months, before that one a week. */
export function thinned(hist: Dot[], day: number): Dot[] {
  return hist.filter(([d], i) => day - d < HIST.days || i === hist.length - 1 || Math.floor((d + 3) / 7) !== Math.floor((hist[i + 1][0] + 3) / 7)).slice(-HIST.most);
}
/** Day 0: was there before the diary. */
export type Entry = [day: number, code: number, n: number];
export const DIARY = 60, BEST_FROM = 500;
/** Kept by number: never reorder, only add. */
export const CODE = { hello: 0, begun: 1, level: 2, rank: 3, worth: 4, named: 5, place: 6, places: 7, car: 8, tool: 9, race: 10, given: 11, people: 12, best: 13, page: 14, season: 15, chief: 16 } as const;
export const WORTHS = [2000, 5000, 10_000, 25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000, 5_000_000];
const LEVELS_TOLD = [5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120];
const SEASONS_TOLD = 6;
/** What of an entry says whether it is there already: for a rank not in which career. */
export const markOf = (code: number, n: number) => `${code}:${code === CODE.rank ? n % 100 : code === CODE.best || code === CODE.car ? 0 : n}`;
/** Everything somebody has reached. All of it together fits into the diary, so nothing is ever written twice. */
export function reached(u: Person, places: Place[], s: Score, day: number): [code: number, n: number][] {
  const out: [number, number][] = [], level = levelOf(u.xp), r = u.work?.r ?? [], { real, others } = peopleOf(u, day);
  for (const l of LEVELS_TOLD) if (level >= l) out.push([CODE.level, l]);
  for (let n = 2; n <= Math.max(0, ...r); n++) out.push([CODE.rank, r.indexOf(Math.max(...r)) * 100 + n]);
  for (const n of WORTHS) if (s.worth >= n) out.push([CODE.worth, n]);
  for (let i = 1; i <= namedAt(s.all); i++) out.push([CODE.named, i]);
  for (const k of new Set(places.map((f) => f.kind))) out.push([CODE.place, k]);
  if (places.length >= 3) out.push([CODE.places, 3]); if (u.car !== undefined) out.push([CODE.car, 1]); if (u.work?.t.some((t) => t > 0)) out.push([CODE.tool, 1]); if (u.laps?.some((ms) => ms > 0)) out.push([CODE.race, 1]);
  if (u.given?.length) out.push([CODE.given, 1]); if (real + others >= 10) out.push([CODE.people, 10]); if (real) out.push([CODE.people, 1]);
  if (u.legacy?.turn) out.push([CODE.page, u.legacy.turn + 1]);
  // The best honour of each season, in one number; a few of them, so that the rest of the diary has room
  const won = u.season?.won ?? []; for (const n of [...new Set(won.map((w) => w[0]))].slice(0, SEASONS_TOLD)) { const [, list, place] = bestOf(won.filter((w) => w[0] === n)); out.push([CODE.season, n * 1000 + list * 10 + place]); }
  return out;
}
const den = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
export function entryText(code: number, n: number): string {
  switch (code) {
    case CODE.hello: return 'Прв ден во градот';
    case CODE.begun: return 'Дневникот се отвори, на прва страница';
    case CODE.level: return `Ниво ${n}`;
    case CODE.rank: { const t = TRADES.find((x) => x.c === Math.floor(n / 100)); return t ? `Ново звање: ${t.ranks[(n % 100) - 1]} (${t.name})` : `Звање ${n % 100}`; }
    case CODE.worth: return `Имотот надмина ${den(n)} ден`;
    case CODE.named: return `Градот вели: „${NAMES_OF[n] ?? ''}“`;
    case CODE.place: return ['Прва своја тезга', 'Прв свој киоск', 'Прв свој дуќан', 'Прв удел во кафуле', 'Прв удел во голема куќа', 'Прв удел во фабрика'][n] ?? 'Ново свое место';
    case CODE.places: return 'Три свои места одеднаш';
    case CODE.car: return 'Прва своја кола';
    case CODE.tool: return 'Прва своја алатка';
    case CODE.race: return 'Прва завршена трка';
    case CODE.given: return 'Прв подарок за градот';
    case CODE.people: return n === 1 ? 'Прв вистински играч кај тебе' : 'Десет различни луѓе ти рекоа фала';
    case CODE.page: return `Отворена ${n}. страница`;
    case CODE.season: return honourText([Math.floor(n / 1000), Math.floor(n / 10) % 100, n % 10]);
    case CODE.chief: return `Прв пат шеф на смена: ${TRADES.find((x) => x.c === n)?.name ?? ''}`;
    case CODE.best: return `Најдобар ден досега: +${den(n)} ден`;
  }
  return '';
}

/* ---------- what goes over the wire ---------- */
export interface Row { n: number; name: string; all: number; me?: true; /** only when they show it */ den?: number }
export type StandingAsk = { t: 'standing'; /** see mine; one point into line v; take all points back; show what I have to others or not */ do: 'see' | 'perk' | 'reset' | 'show'; v?: number };
export interface StandingTold {
  t: 'standing'; parts: number[]; all: number; tip: Tip; /** by HAVE */ have: number[]; worth: number; /** the mornings; what I have now comes after them */ hist: Dot[]; day: number; diary: Entry[];
  /** ten people, me among them; how many there are; and the same among those who came in the last 30 days, if I am one */ around: Row[]; of: number; fresh?: Row[];
  perk: number[]; free: number; /** den to change, days until that is possible */ cost: number; wait: number; shown: boolean; people: { real: number; others: number }; given: number; enough: number;
}
export const giftsEnough = enoughGiven;
