/** Life on the streets: paid parking, people who ask for a little money, and the town chest that all of it goes to. Denars. */
import type { Look } from './look.js';
import { inside } from './looks.js';
import { OX, OY } from './size.js';
import { CENTRE_PARKINGS } from './centre.js';
import { BAYS, RIVERSIDE } from './walk.js';
import type { Pt } from './world.js';

/** What an hour of the town's clock costs: a price, how long it lasts, and what a ticket is. ms */
export const PARKING = { price: 20, lasts: 600_000, ticket: 60, tow: 80 };
/** With this many bills nobody gives you the wheel until they are paid. */
export const CLAMP = 3;
const ZONES: [string, Pt[]][] = [['Трговски центар', CENTRE_PARKINGS[0]], ['Маршал Тито', RIVERSIDE], ...BAYS.map((p): [string, Pt[]] => ['Кеј на Револуцијата', p])];
/** The paid car park at this spot. */
export const zoneAt = (x: number, y: number) => ZONES.find(([, p]) => inside(x - OX, y - OY, p))?.[0] ?? null;

/** See law.ts. `k`: a fine, a bill, or what is left of one; `first`: the amount before it grew; `at`: when it was on their screen; `due`: when the next step comes; `more`: how often a part gave more days; `w`: they work this one off; `g`: had its extra time after an absence. */
export interface Bill { den: number; what: string; k?: 0 | 1 | 2; first?: number; at?: number; due?: number; step?: number; more?: number; w?: 1; g?: 1 }
/** What the town has together, where it came from, and until when it pays the drinks. */
export interface Town { coins: number; goal: number; from: Partial<Record<Income, number>>; /** ms left of free drinks */ treat?: number; /** the best time of each race, and whose it is */ laps?: ({ ms: number; name: string } | null)[] }
export type Income = 'parking' | 'tickets' | 'repairs' | 'gifts' | 'fines' | 'doctor';
export const INCOME: Record<Income, string> = { parking: 'паркинг', tickets: 'казни за паркинг', repairs: 'поправки', gifts: 'подароци', fines: 'казни за брзина', doctor: 'докторот' };
export const GOAL = 600, TREAT = 600_000;

/** What a crash costs, by how fast it was in m/s. Below about 30 km/h it is only a bump. */
export const damage = (v: number) => (v < 8 ? 0 : Math.min(80, 10 + Math.round(((v - 8) * 4) / 5) * 5));

/** People who ask for a little money, always at the same place. Made up. */
export interface Asker { id: string; name: string; look: Look; x: number; y: number; dir: 0 | 1 | 2 | 3; say: string; thanks: string[] }
export const ASKERS: Asker[] = [
  { id: 'ask0', name: 'Стар музичар', look: [1, 4, 6, 9, 2, 1, 0, 0], x: OX - 12, y: OY - 64, dir: 0, say: 'Имаш ли нешто ситно?', thanks: ['Бог да те чува!', 'Фала ти, дете.', 'За тебе ќе отсвирам една.'] },
  { id: 'ask1', name: 'Баба со цвеќе', look: [0, 5, 6, 8, 2, 0, 1, 2], x: OX + 24, y: OY - 98, dir: 0, say: 'Помогни, синко, за лебот…', thanks: ['Да си жив и здрав!', 'Господ да ти врати.'] },
  { id: 'ask2', name: 'Човек без дом', look: [2, 6, 5, 5, 1, 1, 0, 0], x: OX - 115, y: OY - 262, dir: 0, say: 'Нешто за топол чај?', thanks: ['Фала од срце.', 'Денес ќе биде потопло.'] },
];
export const GIFTS = [10, 20, 50];
/** How often the same person can be helped for points, and how close one stands. */
export const HELPED = 600_000, ASK_REACH = 2.2;
