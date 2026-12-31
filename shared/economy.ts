/** What a place of one's own earns: customers who choose, prices, quality and a good name. Pure rules: the server counts with them, the page looks ahead with them. */
// Proved by the simulation: do not tune by hand
export const TIERS = [ // level, price, profit a day as part of the price, places at the start, bought in shares
  { id: 'cart', level: 12, price: 12_000, yield: 0.032, n: 12, shares: false }, { id: 'kiosk', level: 20, price: 45_000, yield: 0.027, n: 10, shares: false },
  { id: 'shop', level: 32, price: 140_000, yield: 0.022, n: 14, shares: false }, { id: 'cafe', level: 45, price: 360_000, yield: 0.016, n: 14, shares: true },
  { id: 'house', level: 65, price: 1_000_000, yield: 0.0125, n: 6, shares: true }, { id: 'factory', level: 85, price: 2_400_000, yield: 0.011, n: 3, shares: true },
] as const;
export const FREE = 2, SETS = 5, SEATS = 1.25;
export const SUPPLY = 0.42, FIXED = 0.35, PROFIT_TAX = 0.10, UPKEEP = 0.002, RESALE = 0.7;
export const SLOTS = [[12, 1], [30, 2], [45, 3], [60, 4], [75, 5], [90, 6], [100, 7]] as const, CROWDED = { people: 60, most: 3 };
export const ROUND = 6, ATTENTION = { none: 0.35, manager: 0.7 }, MANAGER = 0.2;
export const AWAY = { part: 0.4, days: 1, withManager: 2, care: 3 }, IDLE = (level: number) => 3000 + 100 * level;
export const LIKE = { a: 1.6, b: 1.8, c: 0.8, stay: 0.25 }, NOTICE = 0.35;
export const REP = { move: 0.12, good: 1.2, dear: 0.9, least: 0.4, most: 1.3, quarrel: 0.03 };
export const QUALITY = { move: 0.15, base: 0.72, care: 0.33, rival: 0.92, rivalMove: 0.05 };
export const WEALTH = [[300_000, 0.001], [2_000_000, 0.0025], [5_000_000, 0.005]] as const;
// Careful guesses, may be tuned
export const TICKET = [40, 60, 124, 120, 400, 2000]; // what a customer spends, only to show guests instead of money
export const HOURS = [0, 0, 0, 0, 0, 0, 2, 7, 9, 6, 5, 5, 8, 8, 5, 4, 4, 5, 8, 9, 7, 5, 2, 1]; // out of 100, by the hour in Kočani
export const POSTER = { like: 1.15, cost: 0.03 }, OPENING = { like: 1.5, days: 3 };
export const UPGRADE = { steps: 3, cost: 0.08, quality: 0.04 }, SKILL = (rank: number) => 0.93 + 0.01 * rank;
export const PRICE = { least: 0.7, most: 1.6, warn: 1.05 };
/** Cheap, normal and good things to sell: what they cost against the normal ones, and what they do to the quality. */
export const GOODS = [{ cost: 0.9, quality: -0.05 }, { cost: 1, quality: 0 }, { cost: 1.08, quality: 0.04 }];
/** From which level on what is there. */
export const FROM = { poster: 13, sign: 19, goods: 29, manager: 30, up: [12, 37, 50] };
/** Bills: nights unpaid until others have to help, and days in care until it is sold. Nobody's own money goes below `keep` for a place. */
export const DEBT = { late: 3, care: 14, keep: 300 };
/** Days between the letter about the wealth tax and the first time it is taken; longer for whoever is rich when all this begins. */
export const LETTER = { days: 7, first: 14 };
/** A place may change hands for so much of its value. */
export const DEAL = [0.7, 1.3];
/** How much the choice between the things of one place follows their prices. */
const MIX = 0.5;

export type Kind = 0 | 1 | 2 | 3 | 4 | 5;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const normals = TIERS.map((t) => (t.price * t.yield) / ((1 - SUPPLY - FIXED) * (1 - PROFIT_TAX)));
/** What is sold on a normal day, in denars at normal prices. */
export const normalOf = (kind: number) => normals[kind];
export const slotsOf = (level: number, people = 0) => Math.min(people > CROWDED.people ? CROWDED.most : 7, SLOTS.findLast(([l]) => level >= l)?.[1] ?? 0);
export const valueOf = (kind: number, ups: number) => TIERS[kind].price * (1 + (UPGRADE.cost / 2) * ups);
export const upCost = (kind: number) => Math.round(TIERS[kind].price * UPGRADE.cost);
export const starsOf = (rep: number) => 1 + (4 * (rep - REP.least)) / (REP.most - REP.least);

/** The same number between 0 and 1 for the same day and place, however often one asks. */
export function hash(...n: number[]) { let h = 2166136261; for (const v of n) { h = Math.imul(h ^ (v | 0), 16777619); h = Math.imul(h ^ (h >>> 13), 1540483477); h ^= h >>> 15; } return (h >>> 0) / 2 ** 32; }

/** How a place stands: what it asks, what people think it asks, how good it is, and its name. */
export interface Stand { p: number; seen: number; q: number; rep: number }
export const likes = (s: { q: number; seen: number; rep: number }, near = 1, ad = 1) => s.q ** LIKE.a * (1 / s.seen) ** LIKE.b * s.rep ** LIKE.c * near * ad;
/** What a night does to what people think: prices are noticed, the name follows. */
export function noticed(s: Stand) { s.seen += (s.p - s.seen) * NOTICE; s.rep += (clamp(1 + REP.good * (s.q - 0.95) - REP.dear * Math.max(0, s.p - PRICE.warn), REP.least, REP.most) - s.rep) * REP.move; }
export interface Care { att: number; rank: number; ups: number; /** what better or cheaper goods add */ quality: number }
/** The whole night of somebody's place. */
export function night(s: Stand, c: Care) { s.q += (QUALITY.base + QUALITY.care * c.att * SKILL(c.rank) + UPGRADE.quality * c.ups + c.quality - s.q) * QUALITY.move; noticed(s); }
export const attention = (minutes: number, manager: boolean) => Math.max(Math.min(1, minutes / ROUND), manager ? ATTENTION.manager : ATTENTION.none);
/** What a place sells in a day, at normal prices. `others`: how much people like all the other places together; `places`: how many are open, this one too. */
export const servedOf = (kind: number, like: number, others: number, places: number, more = 1) => { const n = normals[kind]; return Math.min(SEATS * n, (n * places * (1 + LIKE.stay) * more * like) / (LIKE.stay * places + like + others)); };

export interface Cash { takings: number; goods: number; fixed: number; upkeep: number; poster: number; tax: number; man: number; profit: number }
/** What is left of it. `cost`: the goods, against the normal ones. `part`: of a day. */
export function cashOf(kind: number, served: number, p: number, o: { cost?: number; poster?: boolean; man?: boolean; part?: number; /** card and dues, as part of a normal day */ fee?: number; /** on the profit, as the mayor set it */ tax?: number } = {}): Cash {
  const part = o.part ?? 1, n = normals[kind] * part, takings = served * part * p, goods = served * part * SUPPLY * (o.cost ?? 1), fixed = n * FIXED, upkeep = TIERS[kind].price * UPKEEP * part, poster = n * ((o.poster ? POSTER.cost : 0) + (o.fee ?? 0));
  const left = takings - goods - fixed - upkeep - poster, tax = left > 0 ? left * (o.tax ?? PROFIT_TAX) : 0, man = o.man && left > 0 ? (left - tax) * MANAGER : 0; return { takings, goods, fixed, upkeep, poster, tax, man, profit: left - tax - man };
}
/** A small part of what lies above each step, a day. */
export const wealthTax = (worth: number) => WEALTH.reduce((s, [from, part], i) => s + Math.max(0, Math.min(worth, WEALTH[i + 1]?.[0] ?? Infinity) - from) * part, 0);

/* ---------- the things a place sells ---------- */
/** price, what the goods cost, and how many of so many things sold are this one. The goods are 42 parts of 100 of the takings, exactly. */
export interface Product { name: string; price: number; cost: number; often: number; /** what somebody says who wants it */ wish: string }
export const PRODUCTS: Product[][] = [
  [
    { name: 'Ѓеврек', price: 20, cost: 9, often: 25, wish: 'Нешто со сусам, да се грицка по пат.' }, { name: 'Пуканки', price: 40, cost: 15, often: 20, wish: 'Нешто што пука, за пред телевизор.' },
    { name: 'Чај', price: 30, cost: 11, often: 15, wish: 'Настинка ме фаќа. Нешто топло, без кофеин.' }, { name: 'Кафе за носење', price: 40, cost: 15, often: 20, wish: 'Спијам на нозе. Разбуди ме!' },
    { name: 'Топла пченка', price: 50, cost: 23, often: 15, wish: 'Нешто жолто, со сол и на кочан.' }, { name: 'Медењак', price: 45, cost: 24, often: 10, wish: 'Нешто слатко, со мед, за внучето.' },
  ],
  [
    { name: 'Сендвич', price: 90, cost: 40, often: 20, wish: 'Леб, кашкавал, сѐ внатре. И ладно може.' }, { name: 'Тост', price: 80, cost: 33, often: 15, wish: 'Нешто крцкаво и стоплено, со растопен кашкавал.' },
    { name: 'Кафе', price: 40, cost: 14, often: 20, wish: 'Првиот час е во осум. Спаси ме!' }, { name: 'Сок', price: 50, cost: 24, often: 15, wish: 'Нешто од овошје, со сламка.' },
    { name: 'Вода', price: 30, cost: 12, often: 10, wish: 'Трчав сѐ до тука. Само да не е слатко.' }, { name: 'Грицки', price: 40, cost: 18, often: 10, wish: 'Нешто солено што шушка на час.' }, { name: 'Чоколадо', price: 50, cost: 18, often: 10, wish: 'Лош ден. Нешто кафено и слатко.' },
  ],
  [
    { name: 'Макијато', price: 40, cost: 14, often: 30, wish: 'Кафе, ама со малку млеко.' }, { name: 'Еспресо', price: 30, cost: 9, often: 10, wish: 'Кусо, црно и силно.' }, { name: 'Турско кафе', price: 30, cost: 10, often: 10, wish: 'Од џезве, па после ќе ми гледаш во шолја.' },
    { name: 'Капучино', price: 50, cost: 18, often: 8, wish: 'Кафе со пена до врвот.' }, { name: 'Чај', price: 30, cost: 9, often: 6, wish: 'Докторот ми забрани кафе. Нешто топло.' }, { name: 'Сок од портокал', price: 60, cost: 30, often: 10, wish: 'Витамини, свежо исцедени.' },
    { name: 'Кисела вода', price: 30, cost: 13, often: 6, wish: 'Меурчиња, без шеќер.' }, { name: 'Пиво', price: 70, cost: 36, often: 10, wish: 'Ладно, со пена, и мирна глава.' }, { name: 'Пиде', price: 90, cost: 45, often: 5, wish: 'Од фурна, долго и со јајце.' },
    { name: 'Пица', price: 130, cost: 63, often: 3, wish: 'Тркалезно, за тројца. Добро, за мене.' }, { name: 'Пилешко со ориз', price: 150, cost: 70, often: 2, wish: 'Вистински ручек, со кочански ориз.' },
  ],
];
// A café sells what a small one does; a big house rents, sells and repairs
PRODUCTS.push(PRODUCTS[2].map((x) => ({ ...x })), [
  { name: 'Продажба', price: 300, cost: 150, often: 40, wish: 'Сакам да земам нешто веднаш, за дома.' }, { name: 'Голема нарачка', price: 900, cost: 400, often: 15, wish: 'За цела фирма ми треба, и со фактура.' }, { name: 'Достава', price: 200, cost: 90, often: 20, wish: 'Купив, ама ова во рацете не се носи!' },
  { name: 'Сервис', price: 500, cost: 140, often: 15, wish: 'Работеше до вчера, па крцна нешто.' }, { name: 'Издаден простор', price: 800, cost: 300, often: 10, wish: 'Барам сала за свадба, за триста души.' },
], [ // a factory sells to other places
  { name: 'Палета за продавници', price: 4000, cost: 1700, often: 30, wish: 'Полиците ни се празни. Ќе пратам камион.' }, { name: 'Нарачка за кујни', price: 1200, cost: 500, often: 25, wish: 'За кујна ми треба, и тоа до пладне.' }, { name: 'Вреќи на парче', price: 600, cost: 260, often: 20, wish: 'Само неколку вреќи, за во подрум.' },
  { name: 'Гајби за прослава', price: 1500, cost: 600, often: 15, wish: 'Крштевка, двесте гости, сите жедни.' }, { name: 'Кутии за подарок', price: 900, cost: 357, often: 10, wish: 'Нешто со машничка, за роднините од странство.' },
]);
const spent = PRODUCTS.map((l) => l.reduce((s, x) => s + x.price * x.often, 0));
/** The price of the whole place, 1 is normal, when every thing has its own. */
export const priceOf = (kind: number, each: number[]) => PRODUCTS[kind].reduce((s, x, i) => s + x.price * x.often * (each[i] ?? 1), 0) / spent[kind];
/** How many of each are sold for one denar of `served`, and what the goods for them cost against the normal mix. */
export function mixOf(kind: number, p: number, each?: number[]) {
  const l = PRODUCTS[kind], part = l.map((x, i) => x.often * ((each?.[i] ?? p) / p) ** -MIX), k = p / l.reduce((s, x, i) => s + part[i] * x.price * (each?.[i] ?? p), 0), units = part.map((v) => v * k);
  return { units, cost: l.reduce((s, x, i) => s + units[i] * x.cost, 0) / SUPPLY };
}

/* ---------- looking ahead ---------- */
/** Around a place: what the others are liked, how many are open, how good its spot is. */
export interface Street { kind: number; others: number; places: number; near: number; more: number }
export interface Plan { p: number; each?: number[]; att: number; rank: number; ups: number; goods: number; poster: boolean; man: boolean; /** what card, dues, contracts and people who help change, see partners.ts */ like?: number; cost?: number; fee?: number; /** on the profit */ tax?: number }
/** Guests and profit of the next days when everything is done like this. */
export function forecast(now: Stand, st: Street, plan: Plan, days: number) {
  const s = { ...now, p: plan.p }, cost = mixOf(st.kind, plan.p, plan.each).cost * GOODS[plan.goods].cost * (plan.cost ?? 1);
  return Array.from({ length: days }, () => { const served = servedOf(st.kind, likes(s, st.near, (plan.poster ? POSTER.like : 1) * (plan.like ?? 1)), st.others, st.places, st.more), out = { guests: served / TICKET[st.kind], profit: cashOf(st.kind, served, plan.p, { cost, poster: plan.poster, man: plan.man, fee: plan.fee, tax: plan.tax }).profit }; night(s, { ...plan, quality: GOODS[plan.goods].quality }); return out; });
}
export type Tip = { what: 'care' | 'owe' | 'dear' | 'cheap' | 'round' | 'poster' | 'up' | 'goods' | 'fine'; /** den more a day in two weeks */ more: number; /** the best price for the whole place */ p?: number };
/** The one thing that helps most now. */
export function tipOf(now: Stand, st: Street, plan: Plan, o: { level: number; owe: number; care: boolean }): Tip {
  if (o.care || o.owe >= 1) return { what: o.care ? 'care' : 'owe', more: 0 };
  const later = (x: Partial<Plan>) => { const l = forecast(now, st, { ...plan, ...x }, 21).slice(14); return l.reduce((s, d) => s + d.profit, 0) / l.length; }, was = later({}), best: Tip = { what: 'fine', more: normals[st.kind] * 0.012 };
  const may = (what: Tip['what'], x: Partial<Plan>, off = 0) => { const more = later(x) - was - off; if (more > best.more) { best.what = what; best.more = more; delete best.p; } };
  for (let i = 18; i <= 26; i++) { const p = i / 20; if (Math.abs(plan.p - p) < 0.02) continue; const had = best.more; may(p < plan.p ? 'dear' : 'cheap', { p, each: undefined }); if (best.more > had) best.p = p; }
  if (plan.att < 1) may('round', { att: 1 });
  if (!plan.poster && o.level >= FROM.poster) may('poster', { poster: true });
  if (plan.ups < UPGRADE.steps && o.level >= FROM.up[plan.ups]) may('up', { ups: plan.ups + 1 }, upCost(st.kind) / 60); // it has to pay for itself in two months
  if (plan.goods < 2 && o.level >= FROM.goods) may('goods', { goods: plan.goods + 1 });
  if (best.what === 'fine') best.more = 0; return best;
}
