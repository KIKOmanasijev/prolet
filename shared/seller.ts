/** Behind the counter of Сетек: what somebody needs, which box that is, and the change. Pure rules; server/seller.ts applies them. */
import { slipped } from './trade.js';

/** From this rank on: several of a kind and only one fits; to the last denar, without help; two things at once; tools of real people. */
export const FITS = 2, EXACT = 3, TWO = 4, REAL = 5;
/** Worth in minutes: one thing, two things, a real person. */
export const WORTH = { one: 0.5, two: 0.8, real: 1 };
/** Kept by index: the pictures go by it. `says`: what people say who need it. `den`: from and to, in hundreds. */
export const GOODS: { name: string; says: string[]; den: [number, number] }[] = [
  { name: 'Фен', says: ['Косата ми е мокра, а надвор минус пет.', 'Нешто да ме исуши пред излегување.'], den: [6, 18] },
  { name: 'Тостер', says: ['Сабајле сакам топол леб, без шпорет.', 'Две парчиња леб, па да скокнат сами!'], den: [9, 24] },
  { name: 'Пегла', says: ['Кошулата ми е како хармоника.', 'На свадба сум, а сѐ ми е стуткано.'], den: [12, 34] },
  { name: 'Правосмукалка', says: ['Мачката се лини, тепихот оживеа.', 'Под креветот има прашина од минатата година.'], den: [28, 78] },
  { name: 'Вентилатор', says: ['Лето е, а јас се топам како сладолед.', 'Сакам промаја, ама од добрата.'], den: [11, 29] },
  { name: 'Греалка', says: ['Дома ми е како во фрижидер.', 'Нозете ми се мраз додека гледам серија.'], den: [14, 39] },
  { name: 'Бокал за вода', says: ['Сакам вода за чај за една минута.', 'Нешто да зоврие, а да не чувам стража.'], den: [8, 22] },
  { name: 'Миксер', says: ['Правам торта, а раката ми отпаѓа од матење.', 'Белките да станат снег, ама без мака.'], den: [13, 36] },
  { name: 'Телевизор', says: ['Финале е, а дома гледаме на телефон.', 'Баба сака серија на големо.'], den: [89, 189] },
  { name: 'Слушалки', says: ['Комшијата дупчи, а јас учам.', 'Сакам музика, а да не ме брка маалото.'], den: [7, 32] },
  { name: 'Ламба', says: ['Читам навечер, а свети само месечината.', 'Нешто да ми свети на биро.'], den: [5, 16] },
  { name: 'Вага', says: ['По празниците сакам да ја знам вистината.', 'Доктор рече да се мерам. Доктор!'], den: [8, 19] },
];
/** Things people want on top of it. */
export const TRAITS = ['тивок модел', 'мал модел', 'бел модел', 'црн модел', 'со две години гаранција', 'штеди струја'];
/** Notes and coins in the till. */
export const CASH = [2000, 1000, 500, 200, 100, 50, 10, 5, 1];
/** One box on the shelf. `off`: tried and wrong; `sold`: that was it. */
export interface Box { g: number; den: number; trait?: number; off?: true; sold?: true; /** a tool a player bought: its name */ tool?: string }
/** What one customer wants: this thing, for so much at most, like that. */
export interface Need { g: number; say: number; most?: number; trait?: number; tool?: string }
export interface SellerTask { needs: Need[]; boxes: Box[]; slips: number; /** all found: the price of it all and what they gave; `help`: the change is shown */ till?: { den: number; given: number; help: boolean }; /** what the customer says now, after a mistake */ says?: string }
export const fits = (b: Box, n: Need) => b.g === n.g && b.tool === n.tool && (n.most === undefined || b.den <= n.most) && (n.trait === undefined || b.trait === n.trait);
/** The notes one would pay this with, always a little more than it costs. */
export const givenFor = (den: number) => { for (const n of [500, 1000, 2000]) if (den < n) return n; const step = den < 10_000 ? 1000 : 5000; return (Math.floor(den / step) + 1) * step; };
/** What these pieces from the till are together; null when that is no change. */
export function sumOf(taps: unknown): number | null { if (!Array.isArray(taps) || !taps.length || taps.length > 40 || !taps.every((i) => Number.isInteger(i) && i >= 0 && i < CASH.length)) return null; return taps.reduce((s: number, i: number) => s + CASH[i], 0); }
export const sold = slipped;
