/** The mayor, the vote and what the town builds together. Pure rules and their words: server/council.ts applies them, src/council.ts shows the same numbers. An invented office in a game. */
import type { CareerId } from './careers.js';
import { dayOf, momentOf } from './clock.js';

/* ---------- the rhythm ---------- */
/** A fixed Monday, 7 December 2026: every six weeks begin there. */
export const MONDAY = 20_794, TERM = 42;
/** Day of the six weeks and hour: from when one can stand, from when one can vote, and when the votes are counted. */
export const STAND = [28, 0], VOTE = [39, 12], COUNT = [41, 20];
const at = (term: number, [day, hour]: number[]) => momentOf(MONDAY + term * TERM + day, hour);
export type Phase = 'calm' | 'stand' | 'vote';
/** The six weeks that run now, up to the moment their votes are counted. */
export function rhythm(ms: number): { term: number; phase: Phase; stand: number; vote: number; count: number } {
  let term = Math.floor((dayOf(ms) - MONDAY) / TERM); if (ms >= at(term, COUNT)) term++;
  const stand = at(term, STAND), vote = at(term, VOTE), count = at(term, COUNT); return { term, phase: ms >= vote ? 'vote' : ms >= stand ? 'stand' : 'calm', stand, vote, count };
}

/* ---------- who may do what ---------- */
/** From which level on. */
export const FROM = { vote: 10, ask: 62, collect: 69, stand: 70 };
/** A voter was in town on so many of the last days. */
export const ACTIVE = { days: 3, of: 14 };
/** Signatures: the most one needs. The residents sign for half of the active people, so that nobody can be kept out by a few who refuse. */
export const SIGNS = 10, signsNeeded = (others: number) => Math.min(SIGNS, Math.ceil(others / 2));
/** Two terms in a row at most; days away until the second takes over; candidates at most. */
export const RUNS = 2, AWAY = 7, MOST = 8;
/** What an idea for the town costs in influence, and what somebody gives at least to count as part of a project; the trust for it. */
export const IDEA = 40, PART = 100, THANKS = 2;

/* ---------- what the mayor may set ---------- */
/** Percent of the profit; denars for ten minutes. */
export const TAX = { least: 8, most: 12, step: 1, now: 10 }, PARK = { least: 10, most: 40, step: 5, now: 20 };
const fits = (v: unknown, r: { least: number; most: number; step: number }): v is number => Number.isInteger(v) && (v as number) >= r.least && (v as number) <= r.most && ((v as number) - r.least) % r.step === 0;
export const taxFits = (v: unknown): v is number => fits(v, TAX), parkFits = (v: unknown): v is number => fits(v, PARK);
export const choices = (r: { least: number; most: number; step: number }) => Array.from({ length: (r.most - r.least) / r.step + 1 }, (_, i) => r.least + i * r.step);
/** Kept by number: never reorder, only add at the end. `c`: this work brings more on that day. */
export interface Special { name: string; about: string; c?: CareerId }
export const BONUS = 0.1;
export const EVENTS: Special[] = [
  { name: 'Ден без наплата на паркинг', about: 'Цел ден паркирањето е бесплатно' },
  { name: 'Ден на чист град', about: 'Работата за градот носи 10 % повеќе', c: 'town' },
  { name: 'Ден на добра кујна', about: 'Готвењето носи 10 % повеќе', c: 'kitchen' },
  { name: 'Ден на доставата', about: 'Доставата носи 10 % повеќе', c: 'courier' },
  { name: 'Ден на таксистите', about: 'Возењето такси носи 10 % повеќе', c: 'taxi' },
];

/* ---------- what the town builds ---------- */
/** `at`: metres from Prolet's corner, where nothing else stands; `r`: how far it reaches. Nobody bumps into it: the shared world does not know when it came. Kept by number. */
export interface Project { name: string; /** on the map */ short: string; about: string; where: string; cost: number; at: [number, number]; r: number }
export const PROJECTS: Project[] = [
  { name: 'Нови клупи', short: 'Нови клупи', about: 'Две клупи со поглед кон сите што доцнат', where: 'во паркот, кај Ла Кучина', cost: 3000, at: [33, -15], r: 2.4 },
  { name: 'Кутија за книги', short: 'Кутија за книги', about: 'Земи една, остави една. Сметки не примаме', where: 'кај детското игралиште', cost: 2000, at: [0, -26], r: 1.2 },
  { name: 'Цветни леи', short: 'Цветни леи', about: 'Лалиња во три бои, за сликање и за баби', where: 'во паркот, на запад', cost: 4000, at: [-4, -43], r: 2.6 },
  { name: 'Маса за шах', short: 'Маса за шах', about: 'Камена, да не може никој да ја преврти кога губи', where: 'кај споменикот на Никола Карев', cost: 5000, at: [31, -39], r: 1.6 },
  { name: 'Млади дрвја', short: 'Млади дрвја', about: 'Пет фиданки. За сенка почекај малку', where: 'на тревникот северно од плоштадот', cost: 6000, at: [18, -105], r: 3.4 },
  { name: 'Светилки во паркот', short: 'Светилки', about: 'Три светилки, да се гледа кој со кого шета', where: 'во паркот, на исток', cost: 8000, at: [29, -26], r: 3.2 },
  { name: 'Градска чешма', short: 'Градска чешма', about: 'Ладна вода и две цевки: една за пиење, една за прскање', where: 'северно од плоштадот', cost: 10_000, at: [10, -98], r: 1.8 },
  { name: 'Мала сцена', short: 'Мала сцена', about: 'За музика, рецитали и оној што секогаш бара микрофон', where: 'среде паркот', cost: 20_000, at: [6, -40], r: 3.6 },
];
export const GIVES = [20, 100, 500, 2000];
const free = (built: readonly number[]) => PROJECTS.map((_, p) => p).filter((p) => !built.includes(p));
/** What the residents would build next: what was asked for most, else the cheapest. */
export const nextProject = (built: readonly number[], asks: readonly number[] = []): number | null => free(built).sort((a, b) => (asks[b] ?? 0) - (asks[a] ?? 0) || PROJECTS[a].cost - PROJECTS[b].cost)[0] ?? null;

/* ---------- residents ---------- */
/** They stand when fewer than two players do. Made up. Kept by number. */
export interface Resident { name: string; about: string; tax: number; park: number; want: number; trust: number }
export const RESIDENTS: Resident[] = [
  { name: 'Тетка Менка', about: 'Ги полева сите саксии на улицата, и туѓите.', tax: 10, park: 20, want: 2, trust: 40 },
  { name: 'Чичко Ставре', about: 'Секое утро проверува дали часовникот е точен.', tax: 8, park: 30, want: 5, trust: 40 },
  { name: 'Баба Вета', about: 'Знае која мачка е чија, и зошто.', tax: 11, park: 10, want: 0, trust: 40 },
  { name: 'Мајстор Стојче', about: 'Сѐ поправа со едно парче жица.', tax: 9, park: 25, want: 3, trust: 40 },
];
/** Two of them for these six weeks, others the next time. */
export const residentsOf = (term: number) => [0, 1].map((i) => (((term * 2 + i) % RESIDENTS.length) + RESIDENTS.length) % RESIDENTS.length);

/** The hundred votes of the residents: 40 by trust, 40 by town projects somebody was part of, 20 by luck. */
export const VOTES = { trust: 40, parts: 40, luck: 20 };
/** Whole votes, in the proportion of `by`; when nobody has anything, everybody the same. */
export function shared(votes: number, by: readonly number[]): number[] {
  const all = by.reduce((a, b) => a + b, 0), l = by.map((v) => (votes * (all > 0 ? v / all : 1 / by.length))), out = l.map((v) => Math.floor(v + 1e-9)); let left = votes - out.reduce((a, b) => a + b, 0);
  for (const i of l.map((_, k) => k).sort((a, b) => l[b] - out[b] - (l[a] - out[a]) || a - b)) if (left-- > 0) out[i]++; return out;
}
export interface Known { trust: number; parts: number }
export const byTrust = (l: readonly Known[]) => shared(VOTES.trust, l.map((c) => c.trust)), byParts = (l: readonly Known[]) => shared(VOTES.parts, l.map((c) => c.parts));

/* ---------- what goes over the wire ---------- */
export type May = 'ok' | 'account' | 'level' | 'days';
export interface CandTold { id: number; name: string; /** which of the residents */ res?: number; me?: true; tax: number; park: number; want: number; /** signatures it has and needs, before the vote */ signs: number; need: number; signed?: true; /** votes of the residents as it is now */ trust: number; parts: number }
export interface MayorTold { name: string; res?: number; me?: true; /** terms in a row */ runs: number; /** what was promised */ vow?: { tax: number; park: number; want: number } }
/** Total, and what of it came by trust and by projects. The rest is luck and the votes of players together: apart, they would tell who voted for whom when few people do. */
export type ResultRow = [name: string, all: number, trust: number, parts: number];
export type CouncilTold = {
  t: 'council'; now: number; mayor: MayorTold; second?: string; tax: number; park: number; /** the project that is collected for, and what is there; when nothing is chosen, only the sum */ project: number | null; pot: number;
  /** what I gave for it; who gave, the most first, and how many in all */ gave: number; givers: string[]; many: number;
  built: { p: number; day: number; names: string[]; many: number; mine?: true }[]; /** how often each was asked for */ asks: number[]; /** which, and the day of the town */ event?: [number, number];
  cands: CandTold[]; /** may I vote and sign; days I was here lately; did I vote */ may: May; days: number; voted: boolean; /** why I cannot stand, for those who are high enough */ twice?: true;
  /** as mayor, this week */ can?: { set: boolean; project: boolean; event: boolean }; last?: { rows: ResultRow[]; voters: number; day: number };
};
/** v: stand: tax, parking and a project; sign, vote: a candidate; set: tax and parking; project, idea, event: a number; give: one of GIVES. */
export type CouncilAsk = { t: 'council'; do: 'see' | 'stand' | 'back' | 'sign' | 'vote' | 'set' | 'project' | 'idea' | 'event' | 'give'; v?: number | number[] };
