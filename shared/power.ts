/** Trust, inspections, the envelope, two sets of books, town jobs and influence. Pure rules and their words: server/power.ts throws the dice, src/power.ts shows the same numbers before every choice. */
import { TIERS, type Kind } from './economy.js';

// Proved by the simulation: do not tune by hand
export const CASE = { every: 6, fine: 6000, fix: 1200, ask: 1200, takes: 0.75, refuses: 0.20, reported: 3000, trace: 14, found: 0.02, police: 1.75, back: 3, extra: 4000, trust: 5 };
export const fixes = (trust: number) => 0.35 + trust / 200, fineOf = (trust: number) => CASE.fine * (1 - trust / 250);
/** What the small jobs of the town bring on average in 14 days. */
export const TENDER = (trust: number) => 900 * (trust / 100);
// Worked out alone, not in the simulated town
export const BOOKS = { saves: 0.05, found: 0.03, back: 5, days: 14 };
// Careful guesses, may be tuned
/** From which level on. */
export const OPENS_AT = { trust: 33, plik: 41, talk: 41, tender: 42, books: 45, influence: 61, meet: 63 };
/** Shops and bigger; days a new place is left alone; how often the inspector is wrong; hours to decide; minutes in town before anything can happen; what always stays in the pocket. */
export const RULES = { kind: 2, fresh: 7, wrong: 0.25, hours: 24, minutes: 10, keep: 300 };
/** Trust: the most; a kept contract, once a day; a sentence. */
export const TRUST = { most: 100, pact: 1, prison: -10 };
export const INFLUENCE = { most: 500, fades: 0.98, gift: 500, /** a day in town brings standing divided by this */ standing: 200, poster: 15 };
export const POSTER_TOWN = { like: 1.1, days: 3 };
/** Metres from the middle of the square; how close is close; minutes; days until the same person may call again; people it needs; influence at least, for each of them, at most; minutes between two meetings. */
export const MEET = { far: 20, near: 7, minutes: 5, rest: 7, least: 2, base: 5, each: 2, most: 15, pause: 20, level: 10 };
export const TOPICS: [string, string][] = [['клупи', 'дрвја'], ['музика', 'тишина'], ['сладолед', 'топла пченка'], ['велосипеди', 'пешачење']];
/** Three ways to ask for the same job: the less one asks for, the better the chance. None brings more than TENDER on average. */
export const BIDS = [{ name: 'Скромно', den: 600 }, { name: 'Чесно', den: 900 }, { name: 'Смело', den: 1800 }];
export const chanceOf = (trust: number, den: number) => Math.max(0, Math.min(1, TENDER(trust) / den));
export const TENDER_DAYS = 14;
export const JOBS = ['Клупи покрај кејот', 'Цвеќе пред училиштето', 'Песок за лизгавиот тротоар', 'Нова боја за оградата во паркот'];

/** How big the sums are for this place: by its price, and by the part of whoever runs it. Partners who only hold a part never pay. */
export const sizeOf = (kind: number, parts: number) => (TIERS[kind].price * parts) / 10 / TIERS[2].price;
export const sum = (den: number, x: number) => Math.round(den * x);
/** One throw between 0 and 1 for each way. */
export const fixed = (trust: number, r: number) => r < fixes(trust);
export const envelope = (r: number): 'taken' | 'refused' | 'reported' => (r < CASE.takes ? 'taken' : r < CASE.takes + CASE.refuses ? 'refused' : 'reported');
/** What it costs right away. */
export const envelopeCost = (how: ReturnType<typeof envelope>, x = 1) => sum(how === 'taken' ? CASE.ask : how === 'refused' ? CASE.fine : CASE.fine + CASE.reported, x);
/** What found envelopes cost together. */
export const foundCost = (dens: number[]) => (dens.length ? Math.round(CASE.back * dens.reduce((a, b) => a + b, 0) + (CASE.extra * Math.max(...dens)) / CASE.ask) : 0);
/** The chance for one day with so many traces. */
export const foundNow = (n: number, police: boolean) => CASE.found * n * (police ? CASE.police : 1);
/** The chance that it comes out before the last trace is gone. */
export const foundEver = (police = false, days = CASE.trace) => 1 - (1 - CASE.found * (police ? CASE.police : 1)) ** days;
export const meanHonest = (trust: number) => fixes(trust) * CASE.fix + (1 - fixes(trust)) * fineOf(trust);
export const meanEnvelope = (police = false) => CASE.takes * (CASE.ask + foundEver(police) * (CASE.back * CASE.ask + CASE.extra)) + CASE.refuses * CASE.fine + (1 - CASE.takes - CASE.refuses) * (CASE.fine + CASE.reported);
/** Two sets of books: the chance in 14 days, and what one hidden denar costs on average. */
export const booksEver = 1 - (1 - BOOKS.found) ** BOOKS.days, booksCost = BOOKS.back * booksEver;

/* ---------- words ---------- */
const den = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
/** Kept by number: never reorder, only add at the end. */
export const NEWS = { fixed: 0, failed: 1, won: 2, lost: 3, taken: 4, refused: 5, reported: 6, found: 7, books: 8, tender: 9, untender: 10 } as const;
const JOKES = ['Плик во кафе-апаратот! Апаратот одби да даде изјава.', 'Плик меѓу менијата! Инспекторот нарачал „исто како минатиот пат“.', 'Плик под тавата! Тавата е невина, вели готвачот.', 'Плик во саксијата! Фикусот молчи и вене.', 'Плик во кутијата за сугестии! Сугестијата не е прифатена.'];
export const newsOf = (code: number, n: number, day = 0): { title: string; text: string; good: boolean } => {
  const say = (good: boolean, title: string, text: string) => ({ good, title, text });
  switch (code) {
    case NEWS.fixed: return say(true, 'Сѐ е средено', `Контролата заврши чисто. Чинеше ${den(n)} ден, а довербата порасна за ${CASE.trust}.`);
    case NEWS.failed: return say(false, 'Не стигна за чиста оценка', `Казната е ${den(n)} ден. Постапи чесно, па довербата сепак порасна за ${CASE.trust}: следниот пат шансата е подобра.`);
    case NEWS.won: return say(true, 'Жалбата е прифатена', `Контролата згрешила и се извинува. Плаќаш 0 ден, а довербата порасна за ${CASE.trust}.`);
    case NEWS.lost: return say(false, 'Жалбата е одбиена', `Овој пат контролата беше во право. Казната е ${den(n)} ден.`);
    case NEWS.taken: return say(true, 'Пликот исчезна во џеб', `Чинеше ${den(n)} ден и никој ништо не видел. Трагата останува уште ${CASE.trace} дена во кои си во градот.`);
    case NEWS.refused: return say(false, '„Ова ви испаднало“', `Пликот е вратен, а казната е цела: ${den(n)} ден.`);
    case NEWS.reported: return say(false, 'Пликот е пријавен', `Казната и додатокот се ${den(n)} ден. Затвор нема: пликот не е земен.`);
    case NEWS.found: return say(false, JOKES[Math.abs(day) % JOKES.length], `Стар плик излезе на виделина: ${den(n)} ден казна, довербата е 0 и следува затвор. Фирмата, нивото и звањата остануваат твои.`);
    case NEWS.books: return say(false, 'Две тетратки, една фиока', `Двојните книги се најдени: ${den(n)} ден казна и затвор. Книгите пак се обични.`);
    case NEWS.tender: return say(true, 'Твојата понуда е избрана', `Работата за градот е завршена и платена: ${den(n)} ден.`);
    case NEWS.untender: return say(false, 'Избрана е друга понуда', 'Ништо не изгуби. Нова работа за градот има за две недели.');
  }
  return say(true, '', '');
};

/* ---------- what goes over the wire: only ever to whoever it is about ---------- */
export interface CaseTold {
  id: string; kind: Kind; name: number; who: string; say: string; facts: [string, string][]; /** by the clock of the server */ until: number; /** all sums are times this */ x: number; /** may I complain, may I offer an envelope */ talk: boolean; plik: boolean;
}
export interface PowerPlace { id: string; kind: Kind; name: number; /** days in town until the next inspection, about; missing while the place is new */ next?: number; /** with two sets of books; what a day like the last one hides */ two: boolean; hides: number; /** days left of the town poster */ poster?: number }
export type PowerTold = {
  t: 'power'; now: number; trust: number; places: PowerPlace[]; case?: CaseTold; /** hours of the next sentence, and until when the record makes it longer */ hours: number; cool?: number;
  /** envelopes that can still be found: days left, den */ traces: [number, number][]; /** hidden in the last days */ hidden: number;
  /** a job for the town: which one, or days until the next one, or my offer that waits */ tender?: { n: number; days?: number; bid?: number; p?: number };
  influence?: number; /** days until I may call a meeting */ meet?: number; /** the last thing that happened: a number of NEWS, den, days ago, the day */ last?: [number, number, number, number];
};
export type PowerAsk = {
  t: 'power'; do: 'see' | 'fix' | 'talk' | 'plik' | 'books' | 'tender' | 'poster' | 'meet'; /** a case or a place */ id?: string;
  /** talk: which fact; plik: the hours of the next sentence I saw; books: the same, or 0 to stop; tender: which offer; meet: which question */ v?: number;
};
