/**
 * After the highest level: stars, a new page, and a name with a sentence on the plaque at the fountain. A new page changes one number only: from which point on the
 * level of the town is counted. All points stay in the purse, so everything that was open once stays open, and only new places, homes and tools ask for the level again.
 * Pure rules; server/legacy.ts applies them.
 */
import { CAREERS, RANKS, tradeOf } from './careers.js';
import { LEVELS, levelOf, STAR, starsOf } from './levels.js';

/** From which level on: a name on the plaque, two trades on the card, a new page, a second sentence, a moving frame. `word`: what has to be typed. */
export const PAGE = { from: 110, word: 'НОВА' }, PLAQUE = { from: 105, second: 114 }, MASTER = { from: 106, trades: 2 }, MOVING = 117;
/** `base` comes with the money to a browser, and lies in `legacy` in a purse. */
type Paged = { xp: number; base?: number; legacy?: { base: number } } | null | undefined;
/** Points of the page that is open now: these make the level that everybody sees. */
export const pageXp = (u: Paged) => Math.max(0, (u?.xp ?? 0) - (u?.base ?? u?.legacy?.base ?? 0));
export const townLevel = (u: Paged) => levelOf(pageXp(u));
/** Points missing to the next star, counted over all pages. */
export const toStar = (xp: number) => STAR - (((xp - LEVELS.at(-1)!) % STAR) + STAR) % STAR;
export const isWord = (v: unknown) => typeof v === 'string' && v.trim().toUpperCase() === PAGE.word;

/** What a new page keeps and what begins again: the page of the window says exactly this, and tests/legacy.test.ts holds it to it. */
export const STAYS = ['парите, местата, деловите и домовите', 'кариерите, звањата, алатките и колата', 'сите поени, ѕвезди, вештини, почести и дневникот', 'сѐ што веќе ти е отворено во градот'];
export const AGAIN = ['нивото што го гледаат другите: пак од 1', 'за ново место, нов дом, нова алатка или опрема за трки пак треба нивото', 'и колку места и домови можеш да додадеш се брои по новото ниво'];

/** Sentences for the plaque, never free text. Kept by index: only add at the end. */
export const LINES: string[][] = [
  ['Прво кафе, па сѐ друго.', 'Почна со една тацна.', 'Го знае секој сокак.', 'Никогаш не одби гостин.', 'Градот е поголем кога се дели.', 'Секој почеток мириса на пролет.', 'Работеше со срце, спиеше кога стигна.', 'Кочани, па цел свет.'],
  ['Кусурот нека остане за градот.', 'А Серџо сѐ уште ме познава.', 'Ако ме барате, на тераса сум.', 'Оризот расте полека, и јас така.', 'Фала на сите што застанаа крај мене.', 'Вратата е отворена, влези.', 'Утре пак, во исто време.', 'Најубавото допрва доаѓа.'],
];

/* ---------- what others see ---------- */
/** On everybody: stars, pages begun, first places of seasons and the best place, trades they are a master of. Missing: nothing of it. */
export interface Shine { s?: number; t?: number; w?: number; b?: number; m?: number[] }
export function shineOf(u: { xp: number; legacy?: { turn: number }; season?: { won?: [number, number, number][] }; work?: { r: number[] } }): Shine | undefined {
  const s = starsOf(u.xp), won = u.season?.won ?? [], m = levelOf(u.xp) >= MASTER.from ? (u.work?.r ?? []).flatMap((r, c) => (r >= RANKS.length && c < CAREERS.length ? [c] : [])) : [], out: Shine = {};
  if (s) out.s = s; if (u.legacy?.turn) out.t = u.legacy.turn; if (won.length) { out.w = won.length; out.b = Math.min(...won.map((x) => x[2])); } if (m.length >= MASTER.trades) out.m = m; return Object.keys(out).length ? out : undefined;
}
/** Short, behind a name; and the same in words. */
export const shineShort = (q?: Shine) => (q ? [q.s && `★${q.s}`, q.t && `📖${q.t + 1}`, q.w && `🏆${q.w}`].filter(Boolean).join(' ') : '');
export const shineWords = (q?: Shine) => (q ? [q.s && `ѕвезди: ${q.s}`, q.t && `отворена ${q.t + 1}. страница`, q.w && `почести од сезони: ${q.w}`, q.m && `мајстор: ${q.m.map((c) => tradeOf(c)?.name).filter(Boolean).join(', ')}`].filter(Boolean).join(' · ') : '');

/* ---------- what goes over the wire ---------- */
export type LegacyAsk = { t: 'legacy'; /** see; a new page, with the word; my name on the plaque with these sentences (-1: none), or off it */ do: 'see' | 'page' | 'sign' | 'off'; v?: string | number[] };
/** One line of the plaque. `legend`: reached the last level. */
export interface Carved { name: string; turn: number; stars: number; legend?: 1; lines: number[] }
export interface LegacyTold { t: 'legacy'; turn: number; /** points before this page */ base: number; /** my sentences, when my name is up */ lines?: number[]; plaque: Carved[]; /** a new page was just begun */ fresh?: 1 }
