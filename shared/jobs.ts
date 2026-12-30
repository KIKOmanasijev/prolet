/** Money, levels, and what one can do for them. The server decides; browsers only show it. Denars. */
import type { Look } from './look.js';
import { DRINKS } from './drinks.js';
import type { Bill } from './streets.js';
import type { Pt } from './world.js';

/** What everybody begins with, and how much of the money from before there were wages one may bring along. */
export const START = 300, CARRIED = 1000;
/** Whoever has less than this gets a little every minute, so nobody is ever stuck. */
export const POOR = 100, POCKET = 10;
/** By the index in DRINKS. */
export const PRICES = [40, 30, 30, 50, 30, 60, 30, 70];
/** What each level needs. */
export const LEVELS = [0, 50, 130, 250, 400, 700, 1100, 1700, 2600, 4000];
export const TITLES = ['Гостин', 'Познато лице', 'Редовен', 'Дел од друштвото', 'Кочанец', 'Срце на маалото', 'Домаќин', 'Легенда', 'Ѕвезда на Кочани', 'Душа на градот'];
/** From here on the bar knows your usual drink (half price), and you may work as a taxi driver. */
export const USUAL = 3, DRIVER = 5;
/** From here on the police takes you. */
export const OFFICER = 3;
export const levelOf = (xp: number) => { let l = 1; while (l < LEVELS.length && xp >= LEVELS[l]) l++; return l; };
export const titleOf = (level: number) => TITLES[Math.max(0, Math.min(TITLES.length, level) - 1)];
/** 0 to 1: how far to the next level. */
export const toNext = (xp: number) => { const l = levelOf(xp); return l >= LEVELS.length ? 1 : (xp - LEVELS[l - 1]) / (LEVELS[l] - LEVELS[l - 1]); };
/** The drink somebody has most often, once they had it a few times. */
export const usualOf = (drinks: number[]) => { const most = Math.max(...drinks); return most >= 3 ? drinks.indexOf(most) : null; };
export const priceOf = (drink: number, xp: number, usual: number | null) => (levelOf(xp) >= USUAL && usual === drink ? PRICES[drink] / 2 : PRICES[drink]);

export const JOBS = ['waiter', 'dog', 'taxi', 'police', 'clean', 'deliver', 'race'] as const;
export type JobKind = (typeof JOBS)[number];
/** Something somebody dropped: 0 paper, 1 a can, 2 a bottle, 3 a banana skin. */
export interface Litter { x: number; y: number; what: number }
export const LITTER = ['хартија', 'лименка', 'шише', 'лушпа од банана'];
/** What I have to do now. */
export interface Job {
  k: JobKind; text: string; /** where, and how close */ x: number; y: number; r: number;
  /** what E does there; without it, being there is enough */ act?: string;
  /** I carry this, or fetch it from the bar */ drink?: number;
  /** milliseconds left, of how many */ left?: number; of?: number;
  /** done and all, for a walk */ n?: [number, number];
  /** what still lies around, for whoever cleans the park; any of it may be next */ litter?: Litter[];
}
/** Somebody who waits for a waiter or a taxi. */
export interface Customer { id: string; name: string; look: Look; x: number; y: number; dir: 0 | 1 | 2 | 3; table: number | null; seat: number | null; drink: number | null; say?: string }
export interface Purse { coins: number; xp: number; usual: number | null; /** what I owe the town */ bills?: Bill[]; /** the colour of my own car, see garage.ts */ car?: number; /** my best time in each race, 0 for none */ laps?: number[]; /** the heaviest fish so far, kg */ fish?: number; /** what just came or went, and why */ got?: { den: number; xp: number; what: string } }

/** Waiter: pay, the most that can come on top, how long a drink stays warm; a cold one pays half. */
export const WAGE = 40, TIP = 30, WARM = 45_000, WAITER_XP = 12;
/** A walk with Serdzho: how many places, pay, and how long he sleeps afterwards. */
export const WALK = { stops: 5, pay: 70, xp: 30, rest: 180_000 };
/** Cleaning the park: how many things lie around, pay, how close, and how long it stays clean afterwards. */
export const TIDY = { things: 7, pay: 80, xp: 30, reach: 2, rest: 120_000 };
/** Food from the bar to somebody in town: pay, what each metre adds, the most that can come on top, and how long it stays warm. Cold food pays half. */
export const PARCEL = { base: 40, metre: 0.3, tip: 40, xp: 18, near: 5, first: 20_000, slow: 4.5 };
/** Every so many times the police catches somebody, it is the cell instead of only a fine. */
export const JAILED = 2;
/** A ride costs this at least and at most, every bump takes something off. */
export const FARE = { base: 40, metre: 0.45, least: 80, most: 200, bump: 10, xp: 20, near: 13 };
export const fareOf = (metres: number) => Math.max(FARE.least, Math.min(FARE.most, Math.round((FARE.base + FARE.metre * metres) / 5) * 5));
/**
 * The police. A driver above `limit` (metres per second, 40 km/h) for `over` ms can be chased by a patrol car within `sight` metres. Whoever has them within
 * `near` metres for `hold` ms in all has caught them; after `chase` ms they got away. The ride to the station takes `ride` ms at most, the cell `jail` ms, and
 * then nobody bothers them for `peace` ms. In between, an officer fetches people who did something silly: a call pays between `least` and `most`.
 */
export const LAW = { limit: 14, over: 2500, sight: 160, near: 13, hold: 3000, chase: 60_000, ride: 90_000, jail: 30_000, peace: 180_000, fine: 50, pay: 120, xp: 30, base: 40, metre: 0.3, least: 60, most: 160, callXp: 18, door: 11 };
export const callPay = (metres: number) => Math.max(LAW.least, Math.min(LAW.most, Math.round((LAW.base + LAW.metre * metres) / 5) * 5));
export const CRIMES = ['изеде цела тава баклава и избега', 'пее турбо-фолк во три сабајле', 'ја кажа лозинката за Wi-Fi на Пролет', 'паркира во фонтаната', 'му даде на Серџо десет колбаси', 'продаде струмички ориз како кочански', 'не плати макијато', 'нацрта срце на полициската станица', 'му свирна на полицаец'];
/** Where taxis stop: a spot on the road, metres from Prolet. */
export const STOPS: [string, Pt][] = [
  ['Пролет', [-5.5, -4]], ['Стоковна', [-107.5, -238]], ['Културен центар', [30.5, -98]], ['Плоштад', [-47.5, -58]], ['Аптека Зегин', [94.5, 78]],
  ['Мистер Блек', [-9.5, 100]], ['Пошта', [-49.5, -30]], ['Буре', [-121.5, -130]], ['Училиште', [-171.5, 90]], ['Парк Асном', [-7.5, -184]],
  ['Трговски центар', [-107.5, -214]], ['Лолипоп', [54.5, -16]], ['Ловен Дом', [102.5, 0]],
];
export const NAMES = ['Марија', 'Стојан', 'Елена', 'Никола', 'Ивана', 'Борис', 'Сања', 'Дарко', 'Катерина', 'Филип', 'Тања', 'Зоран', 'Ангела', 'Владо', 'Симона', 'Перо'];
export const drinkName = (d: number) => DRINKS[d].toLowerCase();
