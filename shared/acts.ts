/**
 * What each rank of a career adds: one table, played with the same few small games. Pure rules; server/shifts.ts plays them, the answers are in server/act-tasks.ts.
 * Another career: ten rows here, and its questions there.
 */
import type { CareerId, Exam, Grade } from './careers.js';

/** carry and drive are the usual work with a twist, the others happen on a small panel between two pieces of it; choose has no wrong answer. */
export type Game = 'carry' | 'drive' | 'stop' | 'remember' | 'sort' | 'choose';
/** What a twist changes: less time; four stops; a heavy load; every bump twice; three places in one ride; somebody in a hurry; a round of the streets; leaves in the park. */
export type Twist = 'express' | 'route' | 'load' | 'sleeper' | 'legs' | 'hurry' | 'beat' | 'leaves';
export interface Act {
  game: Game; /** new at this rank, in a few words */ news: string; /** how to get here from the rank below; the first three are in careers.ts */ exam?: Exam;
  /** the usual work changes like this */ twist?: Twist;
  /** a panel: its name, what to do, and its worth in minutes */ name?: string; about?: string; min?: number;
  /** to remember: how many, and out of which; shown for so many ms each */ len?: number; signs?: string[]; each?: number;
  /** to sort: the list is shown first, for so many ms */ shows?: number;
  /** to stop: how often, and the words on the button */ rounds?: number; go?: string; halt?: string; /** the colour that rises */ tint?: string;
}
/** One twist or panel after so many usual pieces. The newest one comes in half of the cases. */
export const EVERY = 3, NEWEST = 0.5;
const act = (n: number, text: string, more: Partial<Exam> = {}): Exam => ({ n, mode: 'act', text, ...more }), work = (n: number, text: string, more: Partial<Exam> = {}): Exam => ({ n, text, ...more });

export const ACTS: Partial<Record<CareerId, Act[]>> = {
  prolet: [
    { game: 'carry', news: 'Носиш пијалак до маса' },
    { game: 'carry', news: 'Носиш две нарачки одеднаш' },
    { game: 'remember', news: 'Ја паметиш нарачката' },
    { game: 'stop', news: 'Сам свој шанк: запри го млекото навреме', name: 'Млеко за макијато', about: 'Сипувај и запри на линијата.', min: 0.5, rounds: 3, go: 'Сипувај', halt: 'Запри!', tint: '#fff3df', exam: act(3, 'Три добри макијата: запри го млекото на линијата.') },
    { game: 'sort', news: 'Служиш вистински гости и ги знаеш редовните', name: 'Редовни гости', about: 'Запомни кој што пие.', min: 0.5, shows: 6000, exam: act(3, 'Запомни што пијат редовните гости, три пати по ред.') },
    { game: 'remember', news: 'Црташ во пената', name: 'Цртеж во пена', about: 'Запомни ги потезите, па нацртај ги по ред.', min: 0.5, len: 5, each: 900, signs: ['Срце', 'Лист', 'Точка', 'Бран', 'Ѕвезда', 'Круг'], exam: act(1, 'Еден одличен цртеж во пената, без ниту една грешка.', { most: 0 }) },
    { game: 'sort', news: 'Ги сместуваш гостите на вистинската маса', name: 'Кој каде седи?', about: 'Избери маса за секого.', min: 0.6, exam: act(3, 'Смести полна сала три пати по ред, барем добро.') },
    { game: 'sort', news: 'Ја правиш набавката за утре', name: 'Набавка за утре', about: 'Премалку е срам, премногу се фрла.', min: 0.6, exam: act(3, 'Три добри набавки по ред, без многу фрлање.') },
    { game: 'sort', news: 'Спремаш вечери во Пролет', name: 'Вечер во Пролет', about: 'За секои гости вистинска вечер.', min: 0.6, exam: act(4, 'Спреми четири добри вечери по ред. Гледа и судија.') },
    { game: 'sort', news: 'Учиш нови келнери и судиш на испити', name: 'Нов келнер на обука', about: 'Што ќе му кажеш?', min: 0.7, exam: act(5, 'Научи нов келнер: пет добри лекции по ред. Гледа и судија.') },
  ],
  kitchen: [
    { game: 'stop', news: 'Правиш тост и помфрит' },
    { game: 'stop', news: 'Печеш скара од двете страни' },
    { game: 'stop', news: 'Печеш пиде и готвиш во две тави одеднаш' },
    { game: 'stop', news: 'Печеш пица и ја вртиш на половина', exam: work(3, 'Три јадења по ред, барем добри.') },
    { game: 'stop', news: 'Готвиш за вистински гости, и пилешко со ориз' },
    { game: 'choose', news: 'Го избираш јадењето на денот, готвиш и тавче гравче', name: 'Јадење на денот', about: 'Него ќе го бараат почесто, а секое добро носи 5 % повеќе.', exam: work(4, 'Четири јадења по ред, барем добри.') },
    { game: 'sort', news: 'Водиш смена во кујната, готвиш и сарма', name: 'Водиш смена', about: 'Дај му на секого работа што ја знае.', min: 0.6, exam: act(3, 'Подели ја работата во кујната три пати по ред, барем добро.') },
    { game: 'sort', news: 'Го правиш менито и ја сметаш набавката', name: 'Мени со сметка', about: 'Набавката да не е поскапа од половина цена.', min: 0.6, exam: act(3, 'Три добри менија по ред: набавката под половина од цената.') },
    { game: 'sort', news: 'Смислуваш свои јадења', name: 'Твое јадење', about: 'Што му недостига?', min: 0.6, exam: act(4, 'Четири добри рецепти по ред. Гледа и судија.') },
    { game: 'stop', news: 'Готвиш вечера за дванаесет и судиш на испити', name: 'Вечера за дванаесет', about: 'Четири тенџериња, секое тргни го на линијата.', min: 0.7, rounds: 4, go: 'На оган', halt: 'Тргни!', tint: '#e8893c', exam: act(4, 'Четири добри вечери за дванаесет, по ред. Гледа и судија.') },
  ],
  courier: [
    { game: 'carry', news: 'Носиш храна до врата' },
    { game: 'carry', news: 'Носиш две нарачки и смееш да земеш мопед пред Пролет' },
    { game: 'carry', news: 'Носиш и торти, чувај ги од удари' },
    { game: 'carry', twist: 'express', news: 'Експрес: помалку време, поголема плата', exam: act(3, 'Три експрес пратки по ред, навреме.') },
    { game: 'carry', news: 'Им носиш на вистински луѓе што нарачале по телефон', exam: work(5, 'Пет нарачки по ред до врата, барем добри.') },
    { game: 'drive', twist: 'route', news: 'Тура со четири нарачки: ти го планираш патот', exam: act(4, 'Една тура со четири нарачки, сите навреме.') },
    { game: 'drive', twist: 'load', news: 'Носиш стока за дуќаните: тешка и кршлива', exam: act(3, 'Три товари по ред, барем добри. Чувај ги од удари.') },
    { game: 'sort', news: 'Ги делиш пратките меѓу куририте', name: 'Шеф на смена', about: 'Кој курир за која пратка?', min: 0.6, exam: act(3, 'Подели ги пратките три пати по ред, барем добро.') },
    { game: 'choose', news: 'Склучуваш договори: без грешка носат повеќе', name: 'Договор со дуќан', about: 'Една слаба работа и договорот паѓа.', exam: work(6, 'Шест нарачки по ред, барем добри. Гледа и судија.') },
    { game: 'sort', news: 'Свој ценовник, и судиш на испити', name: 'Твој ценовник', about: 'Пресметај цена што ја плаќа и патот.', min: 0.6, exam: act(4, 'Четири добри ценовници по ред. Гледа и судија.') },
  ],
  taxi: [
    { game: 'drive', news: 'Возиш патници низ градот' },
    { game: 'drive', news: 'Возиш и подалеку, без удари' },
    { game: 'drive', news: 'Три возења без удар носат бонус' },
    { game: 'drive', twist: 'sleeper', news: 'Патници што дремат: секој удар се брои двојно', exam: act(3, 'Три возења со патник што дреме, барем добри.') },
    { game: 'remember', news: 'Го паметиш патот што ти го кажуваат', name: 'Како се стигнува?', about: 'Патникот го кажува патот само еднаш.', min: 0.4, len: 5, each: 900, signs: ['Лево', 'Право', 'Десно', 'Преку мост', 'Кружен тек', 'Назад'], exam: act(3, 'Запомни го патот три пати по ред, барем добро.') },
    { game: 'drive', twist: 'legs', news: 'Едно возење, три места', exam: act(2, 'Две возења со по три места, барем добри.') },
    { game: 'drive', twist: 'hurry', news: 'Патници што брзаат за автобус', exam: act(3, 'Три патници стигнуваат навреме на автобус, без многу удари.') },
    { game: 'sort', news: 'Диспечер: кое возило за кого', name: 'Диспечер', about: 'Кого ќе пратиш?', min: 0.6, exam: act(3, 'Прати го вистинското возило три пати по ред, барем добро.') },
    { game: 'choose', news: 'Договор со хотел: без грешка носи повеќе', name: 'Договор со хотел', about: 'Едно слабо возење и договорот паѓа.', exam: work(6, 'Шест возења по ред, барем добри. Гледа и судија.') },
    { game: 'sort', news: 'Своја тарифа, и судиш на испити', name: 'Твоја тарифа', about: 'Колку чини возењето?', min: 0.6, exam: act(4, 'Четири точни тарифи по ред, барем добро. Гледа и судија.') },
  ],
  town: [
    { game: 'carry', news: 'Го собираш отпадот во паркот' },
    { game: 'carry', news: 'Ги празниш и кантите' },
    { game: 'carry', news: 'Ги полеваш цвеќињата' },
    { game: 'carry', twist: 'leaves', news: 'Собираш купови лисја низ целиот парк', exam: act(2, 'Собери ги лисјата двапати, без одолговлекување.') },
    { game: 'stop', news: 'Поправаш клупи', name: 'Клупа на поправка', about: 'Затегни ја завртката до линијата, не повеќе.', min: 0.5, rounds: 3, go: 'Затегнувај', halt: 'Доста!', tint: '#8fb7d8', exam: act(2, 'Две добро поправени клупи по ред.') },
    { game: 'remember', news: 'Ги средуваш уличните светилки', name: 'Улична светилка', about: 'Запомни го редот на жиците, па врзи ги.', min: 0.5, len: 5, each: 900, signs: ['Црвена', 'Жолта', 'Сина', 'Зелена', 'Бела', 'Кафена'], exam: act(2, 'Две светилки по ред што светат од прва.') },
    { game: 'sort', news: 'Планираш катче од паркот', name: 'Катче од паркот', about: 'Што каде ќе засадиш?', min: 0.6, exam: act(3, 'Три убави катчиња по ред, барем добри.') },
    { game: 'sort', news: 'Водиш екипа', name: 'Водиш екипа', about: 'Кој за која работа?', min: 0.6, exam: act(3, 'Подели ѝ работа на екипата три пати по ред, барем добро.') },
    { game: 'sort', news: 'Планираш цела улица', name: 'План за улица', about: 'Колку треба? Премногу чини, премалку не стига.', min: 0.6, exam: act(3, 'Три добри плана по ред. Гледа и судија.') },
    { game: 'sort', news: 'Водиш големи поправки и судиш на испити', name: 'Голема поправка', about: 'Што доаѓа прво, што потоа?', min: 0.6, exam: act(4, 'Четири поправки по вистинскиот ред. Гледа и судија.') },
  ],
  police: [
    { game: 'drive', news: 'Одговараш на повици' },
    { game: 'drive', news: 'Бркаш брзи возачи' },
    { game: 'carry', news: 'Опоменуваш за погрешно паркирање' },
    { game: 'sort', news: 'Го средуваш патот по судир', name: 'Судир на патот', about: 'Што прво, што потоа?', min: 0.5, exam: act(3, 'Среди три судири по ред, по вистинскиот ред.') },
    { game: 'drive', twist: 'beat', news: 'Патрола низ три улици, без удар', exam: act(2, 'Две патроли низ градот, со најмногу еден удар секоја.') },
    { game: 'sort', news: 'Ги враќаш изгубените работи', name: 'Изгубено и најдено', about: 'Чие е ова?', min: 0.6, exam: act(3, 'Врати ги изгубените работи три пати по ред, барем добро.') },
    { game: 'stop', news: 'Го пушташ сообраќајот на настани', name: 'Ред на крстосница', about: 'Пушти ја колоната и запри ја на линијата.', min: 0.5, rounds: 3, go: 'Пушти', halt: 'Стоп!', tint: '#6f9fe8', exam: act(3, 'Три пати по ред запри ја колоната навреме.') },
    { game: 'sort', news: 'Паметиш што виделе сведоците', name: 'Сведоци', about: 'Запомни кој што видел.', min: 0.6, shows: 7000, exam: act(3, 'Запомни ги сведоците три пати по ред, барем добро.') },
    { game: 'sort', news: 'Водиш истрага', name: 'Истрага', about: 'Која трага ја открива вистината?', min: 0.6, exam: act(4, 'Четири добри истраги по ред. Гледа и судија.') },
    { game: 'sort', news: 'Командуваш со станицата и судиш на испити', name: 'Командир', about: 'Кој оди каде?', min: 0.6, exam: act(4, 'Прати ги патролите четири пати по ред, барем добро. Гледа и судија.') },
  ],
};
export const actOf = (c: CareerId, rank: number): Act | undefined => ACTS[c]?.[rank - 1];
/** Has it something of its own between the usual pieces? */
export const special = (a: Act | undefined) => !!a && (!!a.twist || !!a.name);
export const newsOf = (c: CareerId): Record<number, string> => Object.fromEntries((ACTS[c] ?? []).flatMap((a, i) => (i ? [[i + 1, a.news]] : [])));

/* ---------- two careers in one ---------- */
/** Both at this rank open a mixed job; it brings so much more, inside the cap of all bonuses. */
export const MIX = { rank: 5, bonus: 0.05 };
export interface Mixed { a: CareerId; b: CareerId; name: string; about: string; /** a panel between the usual pieces of `a`; without it the work itself is both */ act?: Act }
export const MIXED: Mixed[] = [
  { a: 'kitchen', b: 'courier', name: 'Готвиш и носиш', about: 'Нарачките по телефон ги готвиш во кујната, па ги носиш до врата.' },
  { a: 'police', b: 'photo', name: 'Слики за осигурување', about: 'Во патрола сликаш што се случило.', act: { game: 'sort', news: '', name: 'Слики за осигурување', about: 'Што ќе сликаш?', min: 0.6 } },
];

/* ---------- how good was it ---------- */
/** Grade for so many wrong answers. */
export const missed = (wrong: number): Grade => Math.min(3, Math.max(0, wrong)) as Grade;
/** Seconds beside the line: great, good, poor. */
export const LINE = [0.13, 0.3, 0.7] as const;
export const stopped = (off: number): Grade => { const d = Math.abs(off) - 1e-9; return d <= LINE[0] ? 0 : d <= LINE[1] ? 1 : d <= LINE[2] ? 2 : 3; };
/** Some rounds together. One that went wrong can be made good again, but not to a great one. */
export const together = (l: Grade[]): Grade => { const g = Math.round(l.reduce<number>((s, q) => s + q, 0) / Math.max(1, l.length)); return Math.max(g, Math.max(0, ...l) > 1 ? 1 : 0) as Grade; };
/** ms for one panel, and how far the clock of a browser may be from ours. */
export const TIME = 45_000, SLACK = 600;

/* ---------- contracts ---------- */
/** Without one poor piece until the end. `bonus` goes into the same cap as everything else. */
export const DEALS = [{ n: 3, bonus: 0.05, text: 'Мал договор' }, { n: 6, bonus: 0.1, text: 'Голем договор' }] as const;
/** The dish of the day brings so much more. */
export const DAILY = 0.05;

/* ---------- a shift together ---------- */
/** Who opens one, how many, how long a piece of the others counts, and what it brings: with a resident, with one real person, with more. */
export const JOINT = { from: 28, most: 4, lately: 180_000, waits: 20_000, bonus: [0.03, 0.05, 0.1] } as const;
/** Work clothes in one's own colour. */
export const CLOTHES = { from: 39, colours: ['#c0392b', '#d9822b', '#e3c23c', '#3f9b57', '#2f7fc4', '#6b4fc0', '#d25a8e', '#23262e'], names: ['Црвена', 'Портокалова', 'Жолта', 'Зелена', 'Сина', 'Виолетова', 'Розова', 'Црна'] } as const;

/* ---------- judges ---------- */
/** At an exam for this rank and above. A judge only watches and says what they think: the grades of the server decide. */
export const JUDGE = { from: 9, waits: 30_000, den: 100, aDay: 3, says: ['Браво! Вака се работи.', 'Добро беше, има и подобро.', 'Дојди некогаш и мене да ме научиш!'] } as const;

/* ---------- food by phone ---------- */
/** For the courier; how long a real cook and a real courier have the first word; how long it takes residents to cook; how long it waits at the door; after that long the money goes back. */
export const CALLED = { fee: 40, cook: 20_000, courier: 20_000, asks: 25_000, stove: 12_000, door: 120_000, late: 420_000, near: 40, take: 8, /** a resident calls the kitchen that also delivers */ every: 90_000 } as const;
export type MealStage = 'cook' | 'cooking' | 'courier' | 'way' | 'door';

/* ---------- what goes over the wire ---------- */
export type ActView = { n: number; name: string; about: string; /** ms until it is over, of how many */ left: number; of: number; /** which one, of how many */ k: [number, number]; exam?: true } & (
  | { is: 'ask'; ask: string; opts: string[]; off: number[]; wrong: number; /** first to be remembered */ show?: [string, string][]; ms?: number }
  | { is: 'signs'; signs: string[]; got: number[]; wrong: number; /** only while it is shown */ seq?: number[]; ms?: number }
  | { is: 'cup'; /** how high the line is, 0 to 1, and seconds until it is reached */ line: number; s: number; /** ms since it began to rise */ at?: number; marks: Grade[]; go: string; halt: string; tint: string }
  | { is: 'pick'; opts: string[]; notes: string[] });
export interface Joint { id: string; names: string[]; mine?: true }
export type ActAsk = { t: 'shift'; /** press something; give up; begin or join a shift together, leave it; judge; what to wear at work */ do: 'tap' | 'quit' | 'see' | 'open' | 'join' | 'leave' | 'judge' | 'say' | 'wear'; n?: number; v?: number; s?: number; id?: string };
export type ActTold =
  | { t: 'shift'; on: ActView | null }
  | { t: 'joint'; l: Joint[]; /** with a resident as company */ alone?: string; deal?: { c: number; left: number; bonus: number } }
  | { t: 'judge'; name: string; what: string; /** it is over: say something */ over?: true };
export type FoodAsk = { t: 'food'; do: 'see' | 'order' | 'carry' | 'no'; food?: number };
export type FoodTold =
  /** my order, or that there is none; `who`: whose hands it is in; `ms`: about how long this takes */
  | { t: 'food'; on: { food: number; stage: MealStage; who?: string; real?: true; ms?: number; place: string } | null }
  /** I cooked it: do I bring it, too? */
  | { t: 'food'; carry: { name: string; place: string; food: number; ms: number } };
