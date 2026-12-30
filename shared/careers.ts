/** Careers: what a minute of work is worth, how good and bad work counts, ranks and their exams. Pure rules; server/career.ts applies them. */
import { actOf, newsOf } from './acts.js';

// Proved by the simulation: do not tune by hand
export const WAGE_MIN = [100, 112, 125, 140, 155, 170, 185, 200, 220, 240]; // den for a minute of work, by rank
export const RANKS = [0, 8, 20, 40, 70, 110, 160, 220, 300, 400], SHIFT = 10; // shifts of ten minutes
export const TIRED = [[60, 1], [120, 0.9], [Infinity, 0.8]] as const; // minutes worked today, and what is left of the wage
export const XP = { work: 15, play: 8, tired: 120, less: 0.75 }; // for a minute; less after so many minutes in town
export const RESTED = { start: 30, perDay: 30, most: 120 }; // minutes that count double
export const HELP = { most: 0.5, until: 0.6, end: 60 };
export const WEEK = [[240, 1500], [480, 4000], [960, 10_000]] as const; // minutes of work in a week, den in all
export const BONUS_MOST = 0.6, TOOL = 0.08;
/** Great, good, poor, failed. */
export const GRADE = { pay: [1.4, 1, 0.4, 0], career: [1.3, 1, 0.5, -0.5], strike: [-0.7, -0.4, 0.2, 1] };
export const FIRED = { at: 10, night: 4, safe: 2, days: [1, 3, 7], within: 30, back: 0.25, least: 5, most: 40, town: 0.05, elsewhere: 0.8 };
/** Pieces a day that went wrong without anybody's fault and still pay half. */
export const NEUTRAL = 3;
export const FOUNDER = 3000;
// Careful guesses, may be tuned
/** Minutes of work that can be paid: what one begins with, and the most that saves up. */
export const BANK = { start: 0.5, most: 3 };
export const WARN = [4, 7, 9];
export const FOUNDER_XP = 250, FOUNDER_UNTIL = Date.UTC(2027, 0, 31, 23); // the end of 31 January in Kočani
/** Company: minutes a day that count, and how long somebody may be still. */
export const COMPANY = { most: 60, still: 120_000 };
/** One helps a newcomer: from which level, below which level, how close, how much more xp, minutes a day. */
export const MENTOR = { from: 18, below: 10, near: 60, xp: 0.1, most: 60, waits: 60_000 };
/** Races a day that pay in full, and what is left after that. */
export const RACED = { full: 5, then: 0.2 };
/** A drive after three without a bump. */
export const SMOOTH = { rides: 3, bonus: 0.3 };
/** From this level on a second career. */
export const SECOND = 11;
/** Kept by index: never reorder, only add at the end. */
export const CAREERS = ['prolet', 'kitchen', 'courier', 'photo', 'it', 'shop', 'taxi', 'mechanic', 'barber', 'police', 'town', 'rice', 'setek'] as const;
export type CareerId = (typeof CAREERS)[number];
export type Grade = 0 | 1 | 2 | 3;
export const GRADES = ['Одлично!', 'Добро', 'Слабо', 'Не успеа'];
export const MOODS = ['Сѐ е во ред', 'Внимавај', 'Последна опомена', 'Одмор од работа'];

/** What one can work as today. */
export interface Trade { c: number; name: string; from: number; about: string; ranks: string[]; /** what is new at rank 2 and 3 */ news: Record<number, string> }
const at = (id: CareerId) => CAREERS.indexOf(id);
export const TRADES: Trade[] = [
  { c: at('prolet'), name: 'Пролет', from: 1, about: 'Служи гости додека е топло', ranks: ['Помош во сала', 'Келнер', 'Искусен келнер', 'Помош на шанк', 'Шанкер', 'Бариста', 'Шеф на сала', 'Набавка', 'Менаџер', 'Десна рака'], news: { 2: 'Носиш две нарачки одеднаш', 3: 'Ја паметиш нарачката' } },
  { c: at('kitchen'), name: 'Кујна', from: 1, about: 'Тргни од оган во вистински момент', ranks: ['Помош во кујна', 'Помлад готвач', 'Готвач', 'Мајстор за пица', 'Втор готвач', 'Готвач на денот', 'Су-шеф', 'Шеф на кујна', 'Главен шеф', 'Мајстор на вкусот'], news: { 2: 'Печеш скара од двете страни', 3: 'Печеш пиде и готвиш во две тави одеднаш', 4: 'Печеш пица и ја вртиш на половина', 5: 'Готвиш за вистински гости, и пилешко со ориз', 6: 'Готвиш тавче гравче', 7: 'Готвиш сарма' } },
  { c: at('courier'), name: 'Достава', from: 1, about: 'Однеси храна топла и цела', ranks: ['Пешак', 'Курир', 'Курир со кола', 'Експрес', 'Градски курир', 'Рутер', 'Товарен курир', 'Шеф на смена', 'Договорен курир', 'Своја служба'], news: { 2: 'Носиш две нарачки, ти го бираш редот', 3: 'Носиш и торти, чувај ги од удари' } },
  { c: at('town'), name: 'Комунална', from: 1, about: 'Чист парк и прошетан Серџо', ranks: ['Помош во паркот', 'Чист град', 'Градинар', 'Вреден градинар', 'Мајстор градинар', 'Чувар на паркот', 'Домаќин на паркот', 'Водач на екипа', 'Шеф на зеленило', 'Градски мајстор'], news: { 2: 'Ги празниш и кантите', 3: 'Ги полеваш цвеќињата' } },
  { c: at('police'), name: 'Полиција', from: 3, about: 'Повици и брзи возачи, без удари', ranks: ['Приправник', 'Патрола', 'Полицаец', 'Сообраќаец', 'Виш полицаец', 'Инспектор', 'Водник', 'Истражител', 'Заменик командир', 'Командир'], news: { 3: 'Опоменуваш за погрешно паркирање' } },
  { c: at('taxi'), name: 'Такси', from: 5, about: 'Вози патници без удари', ranks: ['Нов возач', 'Таксист', 'Мирен возач', 'Ноќен возач', 'Градски возач', 'Искусен возач', 'Возач за далеку', 'Диспечер', 'Договорен возач', 'Легенда на воланот'], news: { 3: 'Три возења без удар носат бонус' } },
  { c: at('it'), name: 'ИТ', from: 3, about: 'Работи онлајн, на маса со лаптоп', ranks: ['Помош онлајн', 'Ловец на грешки', 'Поддршка', 'Два прозорци', 'Веб мајстор', 'Тимски мајстор', 'Проверка на квалитет', 'Водач на проект', 'Свој производ', 'Свој тим'], news: { 2: 'Редовно бараш и грешки', 3: 'Редовно им одговараш на клиенти', 4: 'Работиш во два прозорци' } },
  { c: at('shop'), name: 'Трговија', from: 12, about: 'Води своја тезга, киоск или дуќан', ranks: ['Почетник во трговија', 'Трговец', 'Искусен трговец', 'Вешт трговец', 'Познат трговец', 'Мајстор трговец', 'Газда', 'Голем газда', 'Стопанственик', 'Прв трговец'], news: { 2: 'Твоето место е за нијанса подобро', 3: 'Твоето место е уште подобро' } },
  { c: at('setek'), name: 'Сетек', from: 4, about: 'Најди ја вистинската кутија и врати кусур', ranks: ['Помош во продавница', 'Продавач', 'Помош на каса', 'Вешт продавач', 'Советник за купувачи', 'Мајстор за излог', 'Шеф на магацин', 'Прв продавач', 'Заменик шеф', 'Шеф на продавница'], news: { 2: 'Погодуваш што точно им треба', 3: 'Враќаш кусур до денар', 4: 'Продаваш две работи одеднаш', 5: 'Им пакуваш алатки на вистински купувачи' } },
  { c: at('barber'), name: 'Берберница', from: 7, about: 'Држи, шишај и пушти навреме', ranks: ['Помош во берберница', 'Млад бербер', 'Бербер', 'Добро око', 'Точна рака', 'Мајстор за бои', 'Стилист', 'Водач на салон', 'Бербер за свадби', 'Мајстор бербер'], news: { 2: 'Ја паметиш желбата и шишаш вистински луѓе, ако се согласат', 3: 'Бричиш и бради', 4: 'Желбата се гледа уште пократко', 6: 'Боиш коса' } },
  { c: at('mechanic'), name: 'Сервис', from: 9, about: 'Затегни, исправи, избриши', ranks: ['Помош во сервис', 'Лимар', 'Добро уво', 'Моторист', 'Градски механичар', 'Искусен механичар', 'Мајстор за мотори', 'Водач на сервис', 'Главен механичар', 'Мајстор механичар'], news: { 2: 'Исправаш вдлабнатини', 3: 'Бараш дефект', 4: 'Дотураш масло до цртата' } },
  { c: at('rice'), name: 'Оризово поле', from: 10, about: 'Посади, полеј, исплеви и ожнеј', ranks: ['Помош на поле', 'Садач', 'Оризар', 'Чувар на водата', 'Вешт оризар', 'Мајстор на браздите', 'Домаќин на полето', 'Водач на жетва', 'Прв оризар', 'Кочански оризар'], news: { 2: 'Работиш две бразди по ред', 3: 'Работиш три бразди по ред', 4: 'Имаш подобро око за водата' } },
  { c: at('photo'), name: 'Фотограф', from: 8, about: 'Убава рамка во вистински миг', ranks: ['Помош со фотоапарат', 'Уличен фотограф', 'Портретист', 'Фотограф на настани', 'Градски фотограф', 'Свадбен фотограф', 'Мајстор на портрет', 'Фоторепортер', 'Уредник на слики', 'Мајстор на светлината'], news: { 2: 'Ловиш насмевки', 3: 'Правиш портрети на вистински луѓе, ако се согласат' } },
];
for (const t of TRADES) Object.assign(t.news, newsOf(CAREERS[t.c])); // what the ranks bring is in acts.ts
export const tradeOf = (c: number) => TRADES.find((t) => t.c === c);

/** What has to go well to reach a rank. `mode`: the pieces are of this kind for as long as it lasts. `most`: the worst grade that still passes. */
export interface Exam { n: number; text: string; mode?: 'memory' | 'two' | 'cake' | 'own' | 'smile' | 'moment' | /** see acts.ts */ 'act'; most?: Grade }
const EXAMS: Partial<Record<CareerId, Record<number, Exam>>> = {
  prolet: { 2: { n: 4, text: 'Послужи четири гости, без ниту еден ладен пијалак.' }, 3: { n: 5, mode: 'memory', text: 'Послужи пет нарачки по сеќавање. По четири секунди веќе не се гледаат.' } },
  kitchen: { 2: { n: 3, text: 'Три јадења по ред, без ниту едно слабо.' }, 3: { n: 4, text: 'Четири јадења по ред, без ниту едно слабо.' }, 5: { n: 3, most: 0, text: 'Три одлични јадења по ред.' } },
  courier: { 2: { n: 2, mode: 'two', text: 'Однеси две нарачки во една тура, двете навреме.' }, 3: { n: 1, mode: 'cake', text: 'Однеси торта навреме, барем 90 % цела.' } },
  taxi: { 2: { n: 3, text: 'Три возења, со најмногу два удара секое.' }, 3: { n: 3, most: 0, text: 'Три возења без ниту еден удар.' } },
  police: { 2: { n: 2, text: 'Два повика, со најмногу еден удар секој.' }, 3: { n: 3, most: 0, text: 'Три повици без ниту еден удар.' } },
  town: { 2: { n: 2, text: 'Две работи во паркот, без одолговлекување.' }, 3: { n: 3, text: 'Три работи во паркот, без одолговлекување.' } },
  it: { 2: { n: 4, mode: 'own', text: 'Четири страници по ред, без ниту една слаба.' }, 3: { n: 5, mode: 'own', text: 'Пет работи по ред, без ниту една слаба.' }, 4: { n: 5, mode: 'own', text: 'Пет работи по ред, без ниту една слаба.' } },
  setek: { 2: { n: 4, text: 'Послужи четири купувачи по ред, без ниту еден слабо.' }, 3: { n: 4, text: 'Послужи четири купувачи по ред, без ниту еден слабо.' }, 5: { n: 3, most: 0, text: 'Послужи тројца купувачи по ред, сите одлично.' } },
  barber: { 2: { n: 3, text: 'Три фризури по ред, без ниту една слаба.' }, 3: { n: 4, text: 'Четири фризури по ред, без ниту една слаба.' }, 6: { n: 2, most: 0, text: 'Две фризури по ред, двете одлични.' } },
  mechanic: { 2: { n: 3, text: 'Три коли по ред, без ниту една слаба поправка.' }, 3: { n: 4, text: 'Четири коли по ред, без ниту една слаба поправка.' }, 4: { n: 2, most: 0, text: 'Две коли по ред, двете одлично.' } },
  rice: { 2: { n: 4, text: 'Четири бразди по ред, без ниту една слаба.' }, 3: { n: 4, text: 'Четири пати по две бразди, без ниту една слаба.' }, 4: { n: 2, most: 0, text: 'Двапати по три бразди, сите одлично.' } },
  photo: { 2: { n: 3, mode: 'smile', text: 'Улови три насмевки по ред, без ниту една слаба.' }, 3: { n: 1, mode: 'smile', most: 0, text: 'Улови една насмевка одлично.' }, 4: { n: 3, mode: 'moment', text: 'Три добри слики од случувања на плоштадот. Секоја вечер има во 20 часот.' } },
};
export const examOf = (c: number, to: number): Exam => EXAMS[CAREERS[c]]?.[to] ?? actOf(CAREERS[c], to)?.exam ?? { n: 5, text: 'Пет работи по ред, без ниту една слаба.' };
/** The parcel of the exam must be this whole. */
export const CAKE = 90;

/* ---------- the arithmetic ---------- */
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Two decimals are plenty, and keep the file small. */
export const fine = (v: number) => Math.round(v * 100) / 100;
export const tiredAt = (worked: number) => TIRED.find(([m]) => worked < m)![1];
export const helpOf = (level: number, middle: number) => (level < HELP.end ? HELP.most * clamp(1 - level / (HELP.until * Math.max(1, middle)), 0, 1) : 0);
export const bonusOf = (tools: number, more = 0) => Math.min(BONUS_MOST, TOOL * tools + more);
/** The minutes that can be paid, `ms` after the last look. */
export const saved = (bank: number, ms: number) => Math.min(BANK.most, bank + Math.max(0, ms) / 60_000);
/** Whoever is shut out of a better career does not begin at the bottom elsewhere. */
export const wageOf = (rank: number, shutRank = 0) => Math.max(WAGE_MIN[Math.max(1, rank) - 1], shutRank ? WAGE_MIN[Math.max(0, shutRank - 2)] * FIRED.elsewhere : 0);
export interface Piece { credit: number; wage: number; /** minutes, today before this */ worked: number; inTown: number; bonus: number; grade: Grade; neutral?: boolean; /** too many of those today */ spent?: boolean; rested: number; help: number }
/** What one piece brings; den and xp are rounded only here. */
export function pays(p: Piece) {
  const g = p.neutral ? { pay: p.spent ? 0 : 0.5, career: 0.5, strike: 0 } : { pay: GRADE.pay[p.grade], career: GRADE.career[p.grade], strike: GRADE.strike[p.grade] }, rest = Math.min(p.rested, p.credit);
  return {
    den: Math.round(p.credit * p.wage * tiredAt(p.worked) * (1 + Math.min(BONUS_MOST, p.bonus)) * g.pay), rest, career: g.career * p.credit, strike: g.strike * p.credit,
    xp: Math.max(0, Math.round(XP.work * (0.5 + 0.5 * g.career) * (p.credit + rest) * (1 + p.help) * (p.inTown >= XP.tired ? XP.less : 1))),
  };
}
/** Sent home at this rank with so many shifts: at most one rank is gone. */
export function dismissed(rank: number, shifts: number) {
  const step = (RANKS[rank] ?? RANKS[9] + 100) - RANKS[rank - 1], left = Math.max(RANKS[Math.max(0, rank - 2)], shifts - clamp(step * FIRED.back, FIRED.least, FIRED.most));
  return { shifts: left, lost: shifts - left, rank: left < RANKS[rank - 1] ? rank - 1 : rank };
}
/** On top for the week, when the minutes go from one to the other. */
export const weekly = (from: number, to: number) => { const of = (m: number) => WEEK.reduce((s, [n, den]) => (m >= n ? den : s), 0); return of(to) - of(from); };

/* ---------- how good was it ---------- */
/** A drink: `left` of WARM, below 0 when it is cold. */
export const served = (left: number, warm: number): Grade => (left >= warm / 2 ? 0 : left > 0 ? 1 : left > -warm ? 2 : 3);
/** A parcel: the part of the time that is used, and how whole it is in percent. */
export const delivered = (used: number, cond: number): Grade => (used > 1.5 || cond < 25 ? 3 : used > 1 || cond < 60 ? 2 : used > 0.7 || cond < 85 ? 1 : 0);
export const driven = (bumps: number): Grade => (bumps < 1 ? 0 : bumps < 3 ? 1 : bumps < 6 ? 2 : 3);
export const patrolled = (crashes: number): Grade => (crashes < 1 ? 0 : crashes < 2 ? 1 : 2);
export const quick = (ms: number, great: number, good: number): Grade => (ms < great ? 0 : ms < good ? 1 : 2);
/** What a crash takes from a parcel. */
export const dents = (v: number, cake: boolean) => Math.max(1, 2 * (v - 2.5)) * (cake ? 2 : 1);
export const SHAKEN = 15;
/** Worth in minutes. */
export const WORTH = { waiter: 0.4, clean: 0.8, dog: 0.7, caught: 1.2, parcel: (metres: number) => 0.5 + 0.004 * metres };
/** Under so many ms a round is great, and good. */
export const PACE = { clean: [90_000, 180_000], dog: [100_000, 200_000] } as const;

/* ---------- what goes over the wire ---------- */
export type CareerAsk = { t: 'career'; /** see mine; begin an exam or a career; choose where an early player starts; help somebody, say yes to that; the wall of the first ones, and my name on it; a drink I remember */ do: 'see' | 'exam' | 'start' | 'pick' | 'mentor' | 'yes' | 'wall' | 'sign' | 'drink'; c?: number; id?: string };
export type CareerTold =
  /** by career: rank (0: never), shifts and mood; `out`: ms until I may return; `on`: the ones that grow; `pick`: I may start one at this rank */
  | { t: 'career'; r: number[]; s: number[]; mood: number[]; out: Record<number, number>; rested: number; on: number[]; exam?: { c: number; left: number; of: number }; founder?: true; old?: true; pick?: number; signed?: true }
  /** one piece is done; `mine`: false when it was not my fault; `up`: a new rank; `exam`: how that ended, or pieces left */
  | { t: 'graded'; c: number; g: Grade; den: number; xp: number; why?: string; fair?: true; up?: number; exam?: 'failed' | number }
  | { t: 'fired'; c: number; rank: number; lost: number; xp: number; back: number }
  | { t: 'mentor'; id: string; name: string }
  | { t: 'wall'; names: string[] };
