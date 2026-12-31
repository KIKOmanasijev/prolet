/** Places of one's own in town: where they stand, what they are called, who the others on the street are, and what goes over the wire. The arithmetic is in economy.ts. */
import type { Kind } from './economy.js';
import { OX, OY } from './size.js';

export const KINDS = ['Тезга', 'Киоск', 'Дуќан', 'Кафуле', 'Голема куќа', 'Фабрика'], KINDS_MANY = ['Тезги', 'Киосци', 'Дуќани', 'Кафулиња', 'Големи куќи', 'Фабрики'];

/** Metres from Prolet; `a`: which way its front looks, 0 south, π/2 east. `near`: how many people pass by, 1 is usual. */
export interface Spot { x: number; y: number; a: number; near: number; where: string; /** how wide the window is */ w?: number }
const S = (x: number, y: number, near: number, where: string, a = 0): Spot => ({ x, y, a, near, where });
/** A closed shop front: the middle of its window, and the way out of the wall. */
const F = (x: number, y: number, nx: number, ny: number, w: number, near: number, where: string): Spot => ({ x, y, a: Math.atan2(nx, ny), near, where, w });
export const SPOTS: Spot[][] = [
  [ // carts
    S(8, -59, 1.2, 'Плоштад'), S(-5, -64, 1.15, 'Плоштад'), S(22, -93, 1.15, 'Новогодишен пазар'), S(-20, -93, 1.1, 'Новогодишен пазар'), S(19, -56, 1.05, 'Парк на Револуцијата', Math.PI), S(26, -35, 1, 'Парк, кај споменикот'),
    S(18, -120, 0.95, 'Кеј на Револуцијата', 1.15), S(-104, 122, 0.9, 'Спортски терени', -Math.PI / 2), S(-131, 115, 0.9, 'Спортски терени'), S(-146, 116, 0.85, 'Игралиште кај „Кирил и Методиј“'), S(221, 239, 0.95, 'Автобуска станица', Math.PI), S(-34, -164, 0.8, 'Парк на кејот'),
  ],
  [ // kiosks
    S(-179.6, 118, 1.05, 'СОУ „Љупчо Сантов“'), S(-171, 102, 1, 'СОУ „Љупчо Сантов“', -Math.PI / 2), S(-189, 180, 0.95, 'ОУ „Кирил и Методиј“'), S(-209, 140, 0.9, 'ОУ „Кирил и Методиј“'), S(14, 156, 0.9, 'ООУ „Никола Карев“', Math.PI / 2),
    S(206.6, 231.4, 1.05, 'Автобуска станица', Math.PI / 2), S(-152, -254, 1.2, 'Фонтана на Оризот'), S(-171, -246, 1.1, 'Фонтана на Оризот'), S(-166, -228, 1.05, 'Трговски центар'), S(-110, -262, 0.8, 'Стоковна куќа'),
  ],
  [ // shops
    F(37.25, 57, 0, 1, 3.22, 1.05, 'бул. Стево Теодосиевски'), F(10.08, 56.58, -0.053, 0.999, 2.89, 1, 'бул. Стево Теодосиевски'), F(43.5, 33.42, 0.055, 0.998, 2.72, 0.95, 'зад Пролет'), F(48.25, -56.35, -0.972, 0.235, 2.7, 1.05, 'ул. Тодосија Паунов'),
    F(-152.7, -262.88, -0.657, 0.753, 4.23, 1.2, 'Стоковна куќа'), F(-211.07, -265.48, -1, -0.021, 2.69, 1, 'ул. Димитар Влахов'), F(-211.12, -235.77, -1, 0.01, 2.77, 1, 'ул. Димитар Влахов'), F(-145.43, -182.31, -1, 0.004, 2.85, 1.1, 'Трговски центар'),
    F(-172.27, -167.07, 0.012, 1, 3.87, 0.95, 'Детско игралиште'), F(-170.44, -189.36, 1, -0.011, 3.15, 1.05, 'Трговски центар'), F(-171.1, -144.25, 0.01, -1, 3.05, 0.85, 'ул. Димитар Влахов'), F(-116, -219.63, 1, 0, 2.97, 1.1, 'Трговски центар'),
    F(-60.03, -284.69, -0.91, 0.415, 2.88, 0.85, 'Кочански кеј'), F(-98, -21.5, 0.107, 0.994, 2.85, 0.85, 'Крушарско Маало'),
  ],
  [ // cafés, in shares: Prolet itself and thirteen invented ones
    F(20.5, -4.02, 0, -1, 2.8, 1.2, 'Пролет'), F(-244.25, -93.8, -0.673, 0.74, 2.8, 0.85, 'горе кај ул. Димитар Влахов'), F(-71, -92.5, 0.21, 0.978, 2.8, 1.2, 'кај плоштадот'), F(-68, -78, 1, 0, 2.8, 1.2, 'кај плоштадот'), F(-75, -67, -0.11, -0.994, 2.8, 0.95, 'зад плоштадот'),
    F(-77, -126, 0.164, 0.986, 2.8, 1.1, 'кај кејот'), F(28.35, -140.9, 0.498, 0.867, 2.8, 1.05, 'Кеј на Револуцијата'), F(76, -55, -1, 0, 2.8, 0.95, 'ул. Тодосија Паунов'), F(28.5, 44, 0, -1, 2.8, 0.9, 'зад Пролет'), F(-78, 12.5, 0.268, 0.964, 2.8, 1, 'кај ул. Маршал Тито'),
    F(-132.7, -174.6, 0.008, 1, 2.8, 0.95, 'Трговски центар'), F(-144.5, 45, 0, -1, 2.8, 1, 'Крушарско Маало'), F(-228.35, -101.25, 0.735, 0.678, 2.8, 0.85, 'кај ул. Димитар Влахов'), F(11, 113, 1, 0, 2.8, 0.8, 'ул. Никола Карев'),
  ],
  [ // big houses, in shares: Сетек and five invented ones
    F(-57, 49.5, 0.928, 0.371, 2.8, 1.15, 'Сетек, ул. Маршал Тито'), F(-222.8, -113.05, -0.075, 0.997, 2.8, 1, 'кај ул. Димитар Влахов'), F(-115.5, 45, 0, -1, 2.8, 1.05, 'кај бул. Стево Теодосиевски'), F(-192.85, -316.9, 0, -1, 2.8, 1, 'горе кај центарот'), F(-213.75, -118.4, 0.997, 0.075, 2.8, 0.9, 'ул. Димитар Влахов'), F(-169, 52.25, 1, 0.015, 2.8, 0.9, 'Крушарско Маало'),
  ],
  [ // factories, in shares: invented, in halls nobody used
    F(700.01, 281.81, -0.999, -0.038, 2.8, 1, 'кај ул. Индустриска'), F(871.66, 75.62, 0.406, -0.914, 2.8, 1.05, 'ул. Тодосија Паунов'), F(973.97, 202.03, -0.998, -0.059, 2.8, 0.95, 'зад теретаната'),
  ],
];
/** Half the width and half the depth of what stands there. */
export const BODY: [number, number][] = [[1.15, 0.65], [1.35, 1.05]];
/** How close to its front one deals with a place. */
export const NEAR = 2.6;
/** The spot, or a place in the side street that is only in the list. */
export const spotOf = (kind: number, spot: number): Spot | undefined => SPOTS[kind]?.[spot];
export const nearOf = (kind: number, spot: number) => SPOTS[kind]?.[spot]?.near ?? 0.95;
export const whereOf = (kind: number, spot: number) => SPOTS[kind]?.[spot]?.where ?? 'Во странска улица';
/** Where one stands in front of it, in metres of the world. */
export function frontOf(kind: number, spot: number) { const s = spotOf(kind, spot); if (!s) return null; const o = (BODY[kind]?.[1] ?? 0) + 0.75; return { x: s.x + OX + Math.sin(s.a) * o, y: s.y + OY + Math.cos(s.a) * o }; }
export const reaches = (kind: number, spot: number, x: number, y: number, more = 0) => { const f = frontOf(kind, spot); return !f || Math.hypot(f.x - x, f.y - y) < NEAR + more; };
/** For footprints.ts: the middle in world metres, the turn, half the width and half the depth. */
export const firmBlocks = () => BODY.flatMap(([w, d], k) => SPOTS[k].map((s): [number, number, number, number, number] => [s.x + OX, s.y + OY, s.a, w, d]));
/** The squares a car cannot drive over. */
export const firmPosts = () => BODY.flatMap(([w, d], k) => SPOTS[k].flatMap((s) => [-1, 0, 1].flatMap((i) => [-0.7, 0.7].map((j): [number, number] => { const u = i * (w - 0.2), v = j * d; return [Math.floor(s.x + OX + u * Math.cos(s.a) + v * Math.sin(s.a)), Math.floor(s.y + OY - u * Math.sin(s.a) + v * Math.cos(s.a))]; }))));

/* ---------- names: a word and what it is, never free text ---------- */
export const WORDS = [
  'Сонце', 'Месечина', 'Ѕвезда', 'Роса', 'Бисер', 'Јаболко', 'Оревче', 'Багрем', 'Липа', 'Јоргован', 'Калинка', 'Дуња', 'Зрно', 'Кочан', 'Клас', 'Мелница', 'Кладенец', 'Бранче', 'Мост', 'Кејче',
  'Часовник', 'Фенер', 'Свеќа', 'Огниште', 'Шпорет', 'Џезве', 'Шолја', 'Лажичка', 'Вртелешка', 'Лулашка', 'Балон', 'Змеј', 'Штрк', 'Ластовица', 'Врапче', 'Еж', 'Мечка', 'Лисица', 'Зајак', 'Мачор',
  'Добро утро', 'Добар ден', 'Муабет', 'Комшија', 'Маало', 'Сокак', 'Чаршија', 'Утрина', 'Попладне', 'Распуст', 'Викенд', 'Празник', 'Пролетен ден', 'Снегулка', 'Северко', 'Ветрец', 'Виножито', 'Магла', 'Лето', 'Среќа',
];
/** What stands in front of the word, by kind; carts, kiosks and shops choose from their own. */
export const STYLES = ['', 'Кај', 'Тезга', 'Киоск', 'Кафе', 'Дуќан', 'Бистро', 'Вкусно', 'Кафетерија', 'Хотел', 'Трговска куќа', 'Палата', 'Фабрика', 'Пекара', 'Пиварница'], STYLES_OF = [[0, 1, 2, 7], [0, 1, 3, 7], [1, 4, 5, 6], [4, 1, 6, 8], [10, 9, 11, 0], [12, 13, 14]];
/** The two real ones keep their name, and nothing bad is ever told of them in the street. */
export const REAL = 10_000, REAL_NAMES = ['Пролет', 'Сетек'];
export const realOf = (kind: number, spot: number) => (spot === 0 && (kind === 3 || kind === 4) ? REAL + kind - 3 : undefined);
export const nameOf = (n: number) => { if (n >= REAL) return REAL_NAMES[n - REAL] ?? REAL_NAMES[0]; const style = STYLES[Math.floor(n / WORDS.length)] ?? '', word = WORDS[n % WORDS.length] ?? WORDS[0]; return style ? `${style} „${word}“` : `„${word}“`; };
export const isName = (kind: number, n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < WORDS.length * STYLES.length && !!STYLES_OF[kind]?.includes(Math.floor((n as number) / WORDS.length));
/** Cloth and letters of the sign. */
export const COLORS: [string, string][] = [['#a8282a', '#fff3d6'], ['#2c6a45', '#fff3d6'], ['#2f5488', '#ffffff'], ['#e0b02e', '#2a1f14'], ['#6b3f87', '#ffffff'], ['#d9722e', '#fff7e8'], ['#22252c', '#ffe57a'], ['#e9e2d2', '#7a2b2b']];

/* ---------- the others on the street, all invented ---------- */
export interface Rival { name: string; /** what they ask; `follows`: a little more than the lowest around, two days late */ p: number; follows?: true; posters?: true }
export const RIVALS: Rival[] = [
  { name: 'Цецка', p: 0.92 }, { name: 'Мајстор Ацо', p: 1.02 }, { name: 'Газда Бранко', p: 1, follows: true, posters: true }, { name: 'Тетка Рајна', p: 1 }, { name: 'Чичо Пере', p: 1.01 }, { name: 'Стрико Ване', p: 1.01 }, { name: 'Кума Дафина', p: 1 },
  { name: 'Дедо Методија', p: 0.99 }, { name: 'Баба Лена', p: 1 }, { name: 'Вујко Мирче', p: 1.02 }, { name: 'Снаа Виолета', p: 1.01 }, { name: 'Бај Тоше', p: 1 }, { name: 'Мајка Роса', p: 0.99 }, { name: 'Зет Спасе', p: 1.01 },
];
/** Each kind begins with somebody else at its first spot. */
export const rivalOf = (kind: number, spot: number) => RIVALS[(spot + kind * 4) % RIVALS.length];

/* ---------- what goes over the wire ---------- */
/** One day: guests, takings, what was left for the owner, stars x 10. */
export type DayRow = [number, number, number, number];
export interface Sums { guests: number; takings: number; goods: number; fixed: number; upkeep: number; poster: number; tax: number; man: number; profit: number }
export interface Row { /** in PRODUCTS */ what: number; sold: number; /** the last whole day, and what is usual */ was: number; usual: number; price: number; cost: number }
export interface Books {
  id: string; kind: Kind; spot: number; name: number; col: number; /** today since five in the morning, and the last whole day */ now: Sums; was: Sums | null; rows: Row[]; days: DayRow[];
  /** what I can take now; what the place owes, for how many nights; days left in care */ till: number; owe: number; late: number; care?: number;
  p: number; each?: number[]; seen: number; q: number; rep: number; ups: number; ad: boolean; goods: number; man: boolean; /** asked price, while it is for sale */ sale?: number; value: number; made: number;
  /** which of the three things are done today */ done: number; att: number; rank: number; share: number; street: [string, number][];
  /** for looking ahead */ others: number; places: number; near: number; more: number; tip: import('./economy.js').Tip; tax?: number; /** the part of the profit that goes to the town */ rate: number; /** partners, people who work there, rivals: see partners.ts */ side: import('./partners.js').BooksSide;
}
export interface FirmTold { /** for places nobody owns: "kind-spot" */ id: string; kind: Kind; spot: number; /** -1: one of the others runs it */ name: number; col: number; stars: number; open: boolean; owner?: string; me?: true; /** den; missing: not for sale. In places with shares: for one of ten */ price?: number;
  /** I run it; how many of ten are mine; how many can be bought now; everybody who holds some, when there are several */ lead?: true; part?: number; free?: number; who?: [string, number][]; /** looks for people, with so many percent on top; I work here for so many */ want?: number; job?: number; /** place of the week */ top?: true }
/** What the owner has to solve right now. */
export type Task =
  | { what: 'order'; id: string; rows: { what: number; sold: number; left: number; more: number; opts: number[] }[] }
  | { what: 'case'; id: string; who: string; say: string; facts: [string, string][]; left: number; of: number }
  | { what: 'fix'; id: string; say: string; opts: string[] }
  | { what: 'greet'; id: string; n: number; of: number; who: string; say: string; opts: number[] }
  | { what: 'wait'; id: string; say: string; left: number }
  | { what: 'over'; id: string; say: string; good: boolean };
export type FirmAsk = { t: 'firm'; do: 'see' | 'buy' | 'sell' | 'price' | 'goods' | 'poster' | 'up' | 'name' | 'round' | 'say' | 'till' | 'bills' | 'manager' | /** see factory.ts */ 'night' | 'export'; id?: string; v?: number | number[] };
export type FirmsTold = { t: 'firms'; list: FirmTold[] } | { t: 'books'; b: Books } | { t: 'task'; task: Task | null };
/** For one quarrel, ms. */
export const ANSWER = 12_000;
export const ANSWERS = ['Разбирам, ќе го средам', 'На сметка на куќата', 'Не, ова е во ред', 'Најди друго место'];
