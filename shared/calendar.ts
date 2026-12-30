/** What goes on in town and when: evenings with something to do for everybody, and who may help with what. Pure rules by the clock of Kočani; server/events.ts applies them. */
import type { CareerId } from './careers.js';
import { dayOf, DAY, momentOf, skopje } from './clock.js';
import { NAMES } from './jobs.js';
import { BODIES, cleanLook, type Look } from './look.js';
import { showNow, SQUARE } from './newyear.js';
import { STOVE } from './kitchen.js';
import { OX, OY } from './size.js';

type Pt = [number, number];
const MIN = 60_000;

/* ---------- roles ---------- */
/**
 * `how`: round: walk from place to place and press; work: the usual work of that career counts, with a bonus; photo: with the camera.
 * `min`: worth in minutes, as for every piece of work. `goal`: how many of them everybody makes together. `n`: places in one round.
 */
export interface Role {
  /** a bit in what somebody did today: never use one again for something else */ id: number; c: CareerId; how: 'round' | 'work' | 'photo'; name: string; about: string; where: string; /** level */ need: number; min: number; goal: number; unit: string;
  n?: number; take?: { at: Pt; act: string; text: string }; /** where; without it, to people on the square */ at?: Pt[]; act?: string; text?: string; /** what lies around, see LITTER */ litter?: true; /** on the tray */ drink?: number; bonus?: number; says?: string[]; /** shown on the map for the ones without a round */ spot?: Pt; news: string;
}
const LAMPS: Pt[] = [[10.5, -63.5], [-16.5, -74.5], [25, -77.2], [2.5, -83.2], [26.8, -62.3], [-7, -81.2], [13.8, -81.5], [-9.3, -70.2]];
const CABLES: Pt[] = [[-2, -62.4], [14.5, -62.5], [8, -75.5], [-5, -79]];
const CORNERS: Pt[] = [[25.5, -90], [27.5, -82], [34.5, -73], [31.5, -65]];
const MESS: Pt[] = [[12.5, -65.5], [-1.5, -67], [7.5, -73], [-7.5, -66.5], [17, -68], [1.5, -70.5], [20.5, -73.5], [-5, -72.5], [10, -80], [15.5, -78], [-10.5, -81.5], [4.5, -65]];
const BAR: Pt = [7.5, 2.5], WINE: Pt = [22.5, -77], GIFTS: Pt = [6.5, -81.6], MIDDLE: Pt = SQUARE;
const R = {
  lamps: { id: 0, c: 'town', how: 'round', name: 'Светилки', about: 'Провери дали светат сите', where: 'Плоштад', need: 1, min: 0.6, goal: 24, unit: 'светилки', n: 4, at: LAMPS, act: 'Провери ја светилката', text: 'Провери ги светилките', says: ['Свети!', 'Оваа трепка, ама свети.', 'Ете, да се гледаме!'], news: 'На плоштадот се палат светилките. Помогни да светат сите!' },
  dinner: { id: 1, c: 'kitchen', how: 'work', name: 'Празнична вечера', about: 'Готви за полна сала', where: 'Кујната во Пролет', need: 1, min: 0.4, goal: 24, unit: 'чинии', bonus: 0.2, spot: [STOVE.x - OX, STOVE.y - OY], news: 'Салата во Пролет е полна: кујната треба да извади 24 чинии!' },
  cakes: { id: 2, c: 'courier', how: 'round', name: 'Торти за плоштадот', about: 'Однеси ги пешки, полека', where: 'Од Пролет до плоштадот', need: 1, min: 0.9, goal: 12, unit: 'торти', n: 2, take: { at: BAR, act: 'Земи ги тортите', text: 'Земи две торти од шанкот' }, act: 'Дај торта на', text: 'Однеси торта на', says: ['Торта! Кој има нож?', 'Цела е, проверено!', 'Повелете, без свеќички.'], news: 'Тортите се готови на шанкот во Пролет. Кој ќе ги однесе на плоштадот?' },
  rides: { id: 3, c: 'taxi', how: 'work', name: 'Празнично такси', about: 'Сите бараат превоз: плата +20 %', where: 'Во секое такси', need: 5, min: 0.8, goal: 8, unit: 'возења', bonus: 0.2, news: 'Нема доволно таксија! Возачите вечерва добиваат 20 % повеќе.' },
  cables: { id: 4, c: 'town', how: 'round', name: 'Проба на звукот', about: 'Провери ги каблите', where: 'Плоштад', need: 1, min: 0.6, goal: 16, unit: 'кабли', n: 4, at: CABLES, act: 'Провери го кабелот', text: 'Провери ги каблите', says: ['Еден, два… еден, два…', 'Алоо, се слуша ли?', 'Овој беше исклучен. Класика.'], news: 'Проба на звукот: некој треба да ги провери каблите на плоштадот.' },
  sparks: { id: 5, c: 'prolet', how: 'round', name: 'Прскалки за сите', about: 'Подели ги на плоштадот', where: 'Кај тезгата со подароци', need: 1, min: 0.7, goal: 24, unit: 'прскалки', n: 3, take: { at: GIFTS, act: 'Земи прскалки', text: 'Земи прскалки од тезгата' }, act: 'Дај прскалка на', text: 'Дај прскалка на', says: ['Повели, ама не до косата!', 'Чувај ја за полноќ!', 'Една за тебе, да светиш!'], news: 'Се делат прскалки на плоштадот. Помогни да има за сите!' },
  group: { id: 6, c: 'photo', how: 'photo', name: 'Заедничка слика', about: 'Сликај кога сите ќе се насмеат', where: 'Пред фонтаната', need: 1, min: 1.5, goal: 0, unit: 'слики', spot: [1.5, -66], news: 'Заедничка слика пред фонтаната! Кој има рака за фотоапарат?' },
  roads: { id: 7, c: 'police', how: 'round', name: 'Мирни улици', about: 'Насочи ги колите околу плоштадот', where: 'Улицата до плоштадот', need: 3, min: 0.8, goal: 8, unit: 'места', n: 4, at: CORNERS, act: 'Насочи ги колите', text: 'Насочи ги колите', says: ['Лево, лево! Тука се слави!', 'Полека, има деца!', 'Паркирај, па дојди и ти!'], news: 'Полицијата ги насочува колите околу плоштадот. Помогни до полноќ!' },
  drinks: { id: 8, c: 'prolet', how: 'round', name: 'Топли пијалаци', about: 'Сите да имаат со што да наздрават', where: 'Кај тезгата со греено вино', need: 1, min: 0.7, goal: 20, unit: 'пијалаци', n: 4, drink: 4, take: { at: WINE, act: 'Земи топли пијалаци', text: 'Земи топли пијалаци од тезгата' }, act: 'Почасти:', text: 'Однеси топол пијалак на', says: ['Повели, да се стоплиш!', 'Жешко е, полека!', 'На здравје!'], news: 'Топол пијалак за сите пред полноќ! Земи ги од тезгата и подели ги.' },
  sky: { id: 9, c: 'photo', how: 'photo', name: 'Слика од огнометот', about: 'Една слика за секој огномет', where: 'На плоштадот, кон фонтаната', need: 1, min: 1.5, goal: 0, unit: 'слики', spot: [1.5, -64.8], news: '' },
  sweep: { id: 10, c: 'town', how: 'round', name: 'Чист плоштад', about: 'Собери што остана од славењето', where: 'Плоштад', need: 1, min: 0.8, goal: 36, unit: 'парчиња', n: 6, at: MESS, litter: true, act: 'Собери', text: 'Собери што остана', says: ['Ова беше добра забава.', 'Кој јаде толку банани?', 'Ајде, и ова.'], news: 'Славењето остави трага. Помогни плоштадот да осамне чист!' },
  brunch: { id: 11, c: 'kitchen', how: 'work', name: 'Прв појадок', about: 'Нешто топло по славењето', where: 'Кујната во Пролет', need: 1, min: 0.4, goal: 12, unit: 'чинии', bonus: 0.2, spot: [STOVE.x - OX, STOVE.y - OY], news: 'Сите огладнеа! Кујната во Пролет го спрема првиот појадок во годината.' },
  scene: { id: 12, c: 'photo', how: 'photo', name: 'Слика од вечерта', about: 'Сликај ја фонтаната со луѓето', where: 'На плоштадот', need: 1, min: 1.5, goal: 0, unit: 'слики', spot: [1.5, -64.8], news: '' },
  stalls: { id: 13, c: 'courier', how: 'round', name: 'Храна за пазарот', about: 'Однеси им ручек на плоштадот', where: 'Од Пролет до плоштадот', need: 1, min: 0.9, goal: 12, unit: 'порции', n: 2, take: { at: BAR, act: 'Земи ги порциите', text: 'Земи две порции од шанкот' }, act: 'Дај ручек на', text: 'Однеси ручек на', says: ['Повели, уште е топло!', 'Со многу кромид, како што сакаш.'], news: 'На пазарот огладнеа. Во Пролет чекаат порции за плоштадот!' },
} satisfies Record<string, Role>;
export type RoleId = keyof typeof R;
export const ROLES: Role[] = Object.values(R).sort((a, b) => a.id - b.id);

/* ---------- happenings ---------- */
/** From and to: minutes after the beginning. */
export interface Slot { role: Role; from: number; to: number }
/** `begins`: the hour, on this day of the town, or null. `midnight`: before it all work ends. */
export interface Happening { name: string; about: string; begins(day: number): number | null; long: number; slots: Slot[]; midnight?: number; /** minutes at which there is something to photograph, for a minute */ scenes?: number[]; hello: string }
const date = (day: number) => { const d = new Date(day * DAY); return { m: d.getUTCMonth() + 1, d: d.getUTCDate(), week: d.getUTCDay() }; };
/** Minutes after 17:00. */
const at = (clock: string) => { const [h, m] = clock.split(':').map(Number); return ((h + 24 - 17) % 24) * 60 + m; };
const slot = (role: Role, from: string, to: string): Slot => ({ role, from: at(from), to: at(to) });
/** All that asks for hands ends here, so that everybody can be on the square in time. */
export const LAST_CALL = 3 * MIN;
/** Kept by index. The first one that is on counts. */
export const HAPPENINGS: Happening[] = [
  {
    name: 'Новогодишна ноќ', about: 'Градот се спрема за полноќ', begins: (day) => { const { m, d } = date(day); return m === 12 && d === 31 ? 17 : null; }, long: at('02:00'), midnight: at('00:00'), hello: 'Вечерва е Новогодишна ноќ! Има работа за секого, а во полноќ сите сме на плоштадот.',
    slots: [slot(R.lamps, '17:00', '20:00'), slot(R.sky, '17:00', '01:05'), slot(R.dinner, '19:00', '22:00'), slot(R.cakes, '20:00', '22:30'), slot(R.rides, '21:30', '23:30'), slot(R.cables, '22:30', '23:15'), slot(R.sparks, '23:00', '23:50'), slot(R.group, '23:20', '23:45'), slot(R.roads, '23:45', '23:57'), slot(R.drinks, '23:50', '23:57'), slot(R.sweep, '00:05', '02:00'), slot(R.rides, '00:30', '02:00'), slot(R.brunch, '01:00', '02:00')],
  },
  {
    name: 'Стара Нова година', about: 'Уште еднаш, по стариот календар', begins: (day) => { const { m, d } = date(day); return m === 1 && d === 13 ? 17 : null; }, long: at('01:05'), midnight: at('00:00'), hello: 'Вечерва е Стара Нова година! Има работа за секого, а во полноќ сите сме на плоштадот.',
    slots: [slot(R.lamps, '17:00', '20:00'), slot(R.sky, '17:00', '01:05'), slot(R.dinner, '19:00', '22:00'), slot(R.cakes, '20:00', '23:00'), slot(R.sparks, '23:00', '23:50'), slot(R.group, '23:20', '23:45'), slot(R.drinks, '23:50', '23:57'), slot(R.sweep, '00:05', '01:05')],
  },
  { name: 'Вечер на плоштадот', about: 'Секоја вечер, десет минути', begins: () => 20, long: 10, scenes: [2, 5, 8], hello: 'Вечер на плоштадот! До 20:10 има топли пијалаци и убави слики.', slots: [{ role: R.drinks, from: 0, to: 10 }, { role: R.scene, from: 0, to: 10 }] },
  { name: 'Пазарен ден', about: 'Сабота на плоштадот', begins: (day) => (date(day).week === 6 ? 11 : null), long: 120, hello: 'Пазарен ден на плоштадот! Продавачите чекаат ручек од Пролет.', slots: [{ role: R.stalls, from: 0, to: 120 }] },
];
export interface On { k: number; h: Happening; at: number; end: number; midnight?: number }
/** What is on right now. */
export function eventAt(ms: number): On | null {
  const day = dayOf(ms);
  for (let k = 0; k < HAPPENINGS.length; k++) for (const d of [day, day - 1]) { const h = HAPPENINGS[k], hour = h.begins(d); if (hour === null) continue; const from = momentOf(d, hour), end = from + h.long * MIN; if (ms >= from && ms < end) return { k, h, at: from, end, ...(h.midnight !== undefined && { midnight: from + h.midnight * MIN }) }; }
  return null;
}
export const startsAt = (e: On, s: Slot) => e.at + s.from * MIN, endsAt = (e: On, s: Slot) => e.at + s.to * MIN;
/** What one can do now. */
export const openAt = (e: On, ms: number) => e.h.slots.filter((s) => ms >= startsAt(e, s) && ms < endsAt(e, s));
export const nextAt = (e: On, ms: number) => e.h.slots.filter((s) => startsAt(e, s) > ms).sort((a, b) => a.from - b.from);
export const roleOpen = (e: On, id: number, ms: number) => openAt(e, ms).find((s) => s.role.id === id);
/** Shortly before midnight and a little after it: no work may keep anybody, and nothing that goes wrong counts. */
export const calmAt = (ms: number) => { const m = eventAt(ms)?.midnight; return m !== undefined && ms >= m - LAST_CALL && ms < m + 4 * MIN; };
/** While this is so, the town brings everybody who wants to the square. */
export const liftAt = (ms: number) => { const m = eventAt(ms)?.midnight; return m !== undefined && ms >= m - LAST_CALL && ms < m + 60_000; };
/** Something worth a picture on the square: a show, or a minute of an evening. The key is the same for as long as it lasts. */
export function sceneAt(ms: number): { key: number; until: number; role: Role } | null {
  const s = showNow(ms); if (s) return { key: s.at, until: s.at + s.long, role: R.sky };
  const e = eventAt(ms); for (const m of e?.h.scenes ?? []) { const from = e!.at + m * MIN; if (ms >= from && ms < from + MIN) return { key: from, until: from + MIN, role: R.scene }; } return null;
}
export const hourOf = (ms: number) => new Date(skopje(ms)).toISOString().slice(11, 16);

/* ---------- the people of the town on the square ---------- */
export interface Resident { id: string; name: string; look: Look; x: number; y: number; /** 0 south, 1 west, 2 east, 3 north */ dir: 0 | 1 | 2 | 3; /** on the way */ walks?: boolean }
const HOME: Pt[] = [[-3.5, -65.5], [-6.5, -69.5], [14.5, -66.5], [15.5, -70.5], [9, -77.5], [-6.5, -76.5], [2.5, -63], [8.5, -80.5], [-5.5, -80.5], [17.5, -80], [16, -73.5], [-9, -74.5]];
/** The last five of them stand in a row for the picture. */
const ROW: Pt[] = [[-1.5, -73.8], [0, -73.8], [1.5, -73.8], [3, -73.8], [4.5, -73.8]], FIRST = HOME.length - ROW.length, STEP = 6000;
/** These never leave their place, so they are the ones who get something. */
export const STAY = FIRST;
export const lookOfNo = (i: number, seed = 0): Look => cleanLook([(i * 5 + seed) % 5, [0, 1, 6, 5, 2, 7, 4][(i + seed) % 7], (i * 3 + seed) % 7, (i * 7 + 2 + seed) % 10, (i * 2 + seed) % 6, i % 4 === 0 ? 1 : 0, i % 5 === 2 ? 1 : 0, i % 2 ? 1 + ((i + seed) % (BODIES.length - 1)) : 0]);
const face = ([x, y]: Pt): 0 | 1 | 2 | 3 => { const dx = MIDDLE[0] - x, dy = MIDDLE[1] - y; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 1) : dy > 0 ? 0 : 3; };
/** Everybody on the square now, in world metres. The same for everybody who asks at the same moment. */
export function crowdAt(ms: number): Resident[] {
  const e = eventAt(ms); if (!e) return []; const g = e.h.slots.find((s) => s.role === R.group), n = e.midnight === undefined ? STAY : HOME.length;
  // Into the row before the picture, and back afterwards
  const k = g ? Math.max(0, Math.min(1, (ms - startsAt(e, g)) / STEP, (endsAt(e, g) - ms) / STEP)) : 0;
  return HOME.slice(0, n).map((home, i) => {
    const row = k > 0 && i >= FIRST ? ROW[i - FIRST] : undefined, [x, y] = row ? [home[0] + (row[0] - home[0]) * k, home[1] + (row[1] - home[1]) * k] : home;
    return { id: `crowd${i}`, name: NAMES[(i * 5 + 3) % NAMES.length], look: lookOfNo(i), x: x + OX, y: y + OY, dir: row ? 0 : face(home), ...(row && k < 1 && { walks: true }) };
  });
}
/** Where the row stands, in the middle, and from where one photographs it. */
export const GROUP: Pt = [1.5, -73.8];
/** Where the lift lets people out, around the middle of the square. */
export const ARRIVE: Pt[] = [[5.5, -62.5], [1.5, -64.5], [9.5, -64.5], [12.5, -69.5], [-1.5, -69.5], [11, -73.5], [0, -71.5], [7.5, -65.5]];

/* ---------- how good was a round ---------- */
/** Metres a second at an easy run, and what one needs at each place, in ms. */
const PACE = 3, HANDS = 2500;
export const parOf = (metres: number, stops: number) => (metres / PACE) * 1000 + stops * HANDS;
export const roundGrade = (ms: number, par: number): 0 | 1 | 2 => (ms <= par * 1.6 ? 0 : ms <= par * 3 ? 1 : 2);
/** The way through all of these, always to the closest one. */
export function wayOf(from: Pt, stops: Pt[]) { let [x, y] = from, d = 0; const left = [...stops]; while (left.length) { left.sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y)); const q = left.shift()!; d += Math.hypot(q[0] - x, q[1] - y); [x, y] = q; } return d; }
/** More for everybody who helps with the same thing at the same time. */
export const TOGETHER = { each: 0.1, most: 0.3, lately: 180_000 };
export const togetherBonus = (others: number) => Math.min(TOGETHER.most, TOGETHER.each * others);
/** The neighbours do it slowly by themselves; players only make it earlier. */
export const progress = (goal: number, done: number, part: number) => Math.min(goal, done + Math.floor(goal * Math.max(0, Math.min(1, part))));

/* ---------- what goes over the wire ---------- */
/** help with this one; bring me to the square */
export type EventAsk = { t: 'event'; do: 'take'; r: number } | { t: 'event'; do: 'lift' };
/** `k`: what is on, by its place in HAPPENINGS, -1 for nothing; `at`: the clock of the town; roles: which, how many done by players, how many people lately; `mine`: what I did today, in bits; `put`: I stand here now; `did`: somebody did a bit of it here */
export type EventTold = { t: 'event'; k: number; at: number; roles: [number, number, number][]; mine?: number } | { t: 'event'; put: [number, number] } | { t: 'event'; did: [string, number, number, number, number] };
