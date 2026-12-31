/**
 * Seasons: ninety days in which everybody begins at zero, on several short lists. What counts is only work that the career has already checked and limited by the
 * clock, so two people who serve each other get no further than two who serve anybody. A season ends with an honour that stays; it never pays and never takes.
 * Pure rules; server/seasons.ts applies them.
 */
import { MENTOR, type CareerId } from './careers.js';

/** `first`: the Monday on which the first one began, 28 December 2026, as a day of clock.ts. `top`: how many get an honour. */
export const SEASON = { days: 90, first: 20_815, top: 3 };
/** Which season this day is in; below 1 there is none yet. */
export const seasonOf = (day: number) => Math.floor((day - SEASON.first) / SEASON.days) + 1;
export const startOf = (n: number) => SEASON.first + (n - 1) * SEASON.days;
/** Days left, this one too. */
export const leftOf = (day: number) => SEASON.days - ((((day - SEASON.first) % SEASON.days) + SEASON.days) % SEASON.days);

/** `least`: with less than this there is no honour. */
export interface List { name: string; icon: string; about: string; unit: 'points' | 'den'; least: number }
/** Kept by index: never reorder, only add at the end. The first five are counted, `NEW` is worked out of the first three. */
export const LISTS: List[] = [
  { name: 'Гости', icon: '☕', about: 'Пролет, кујна, Сетек, берберница и свое место', unit: 'points', least: 60 },
  { name: 'На пат', icon: '🚕', about: 'Достава, такси и полиција', unit: 'points', least: 60 },
  { name: 'Вредни раце', icon: '🧰', about: 'Парк, поле, сервис, фотографија и онлајн', unit: 'points', least: 60 },
  { name: 'Рамо до рамо', icon: '🤝', about: 'Работа заедно со некој што штотуку почнува', unit: 'points', least: 30 },
  { name: 'Плата', icon: '💰', about: 'Заработено со работа, меѓу луѓе што почнаа од слично ниво', unit: 'den', least: 5000 },
  { name: 'Најдобар почеток', icon: '🌱', about: 'Сите работи заедно, само за нови лица во градот', unit: 'points', least: 30 },
];
export const TAUGHT = 3, EARNED = 4, NEW = 5, COUNTED = 5;
const WHERE: Record<CareerId, number> = { prolet: 0, kitchen: 0, setek: 0, barber: 0, shop: 0, courier: 1, taxi: 1, police: 1, town: 2, rice: 2, mechanic: 2, photo: 2, it: 2 };
export const listOf = (c: CareerId) => WHERE[c];
/** Whoever came so many days before the season, or in it, is new. */
export const FRESH = 14;
export const isFresh = (since: number | undefined, n: number) => since !== undefined && since >= startOf(n) - FRESH;
/** With one newcomer only so many minutes count in a season: whoever helps several people gets further. */
export const PUPIL = { most: 2 * MENTOR.most, people: 40 };
/** Wages grow with the level, so only the like are compared there: by the level at the first work of the season. */
export const GROUPS = [1, 11, 31, 61];
export const groupOf = (level: number) => GROUPS.findLastIndex((from) => level >= from);
export const groupName = (g: number) => (GROUPS[g + 1] ? `ниво ${GROUPS[g]} до ${GROUPS[g + 1] - 1}` : `ниво ${GROUPS[g]} и погоре`);

/** A kept honour: season, list, place. */
export type Honour = [n: number, list: number, place: number];
export const PLACES = ['прво место', 'второ место', 'трето место'];
export const seasonName = (n: number) => `Сезона ${n}`;
export const honourText = ([n, list, place]: Honour) => `${seasonName(n)}: ${PLACES[place - 1] ?? `${place}. место`}, „${LISTS[list]?.name ?? ''}“`;
/** The best one: the highest place, the newest of these. */
export const bestOf = (won: Honour[]) => [...won].sort((a, b) => a[2] - b[2] || b[0] - a[0])[0];

/* ---------- what goes over the wire ---------- */
export type SeasonAsk = { t: 'season'; do: 'see' };
export interface Standings { /** mine, and my place among so many; place 0: not on it yet */ v: number; place: number; of: number; /** the first ones, whoever is right before me, and me */ rows: [place: number, name: string, v: number, me?: 1][] }
export interface SeasonTold {
  t: 'season'; n: number; /** days left, today too; the last day, by clock.ts */ left: number; last: number; /** by LISTS; null: not for me */ lists: (Standings | null)[]; group: number;
  won: Honour[]; /** the season before: its number, and my place on each list (0: none) */ was?: [n: number, places: number[]]; /** everybody with an honour, the newest season first */ hall: [...Honour, name: string][];
}
