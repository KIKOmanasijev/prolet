/** Night races on the open street: where they go, what one can win and lose, who is noticed, and how one gets away. Pure rules; server/streetrace.ts applies them. */
import { beside, B, C, D, E1, RINGS, lengthOf, part } from './south.js';
import { DAY, dayOf, skopje } from './clock.js';
import { OX, OY } from './size.js';
import { ways } from './traffic.js';
import type { Pt } from './world.js';

// Proved by the simulation: do not tune by hand
/** Level, stake, prize on top of it, fine, repairs. */
export const CLASSES = [[10, 600, 4500, 1200, 80], [20, 900, 6500, 1800, 120], [35, 1200, 8500, 2400, 160], [50, 1600, 11_000, 3200, 220], [70, 2000, 13_500, 4000, 280]] as const;
export const LETTERS = ['E', 'D', 'C', 'B', 'A'];
/** So many races a night pay in full, later ones this much. */
export const NIGHT = { full: 3, more: 0.25 };
export const SEEN = { base: 0.2, crash: 0.15, lately: 0.03, latelyMost: 0.45, most: 0.9, officer: 1.25 };
/** Level and price of the steps for the car. */
export const GEAR = [[12, 4000], [25, 10_000], [40, 25_000]] as const;
// Careful guesses, may be tuned
export const HOURS = { from: 20, to: 4, early: 22, earlyTimes: 1.25, slot: 30 }, STATION = 1.6;
/**
 * The chase, metres and ms. It begins `start` behind; `away` metres ahead for `awayFor` in all, but not before `least`, is gone, and so is whoever holds out for `most`. Within `near` for `hold` in all is caught,
 * and so is whoever stands for `stands` within `foot`. `hide`: so long in a hiding place with the engine off, while they are further than `hideFar`. `top`, `lat`: how fast the town's car goes, and in bends.
 */
export const CHASE = { away: 88, awayFor: 3000, near: 13, hold: 3000, most: 60_000, hot: 90_000, hide: 8000, hideFar: 40, warn: 150, start: 60, top: 22, lat: 4.05, stands: 2000, foot: 22, least: 8000, accept: 6000, sight: 600 };
export const FAIR = { pushed: 5000, extra: 10_000, wait: 60_000, voids: 7 };
export const NAME = { win: 3, finish: 1, caught: -2, day: -1, most: 100, choose: 50 };
export const BETS = [50, 100, 200, 500], BET = { near: 60, night: 3 }, ODDS = (wins: number, races: number) => Math.max(1.2, Math.min(4, 0.85 / ((wins + 6) / (races + 10)))); // somebody new counts as a good driver
export const TRANSFER = 1000, HOUSE_CUT = 0.05, OFFICER = { min: 3, part: 0.1 };
/** How many race, how close to the line one waits, how long for others, and how long the count takes. */
export const FIELD = 4, NEAR_START = 25, WAITS = { alone: 15_000, more: 25_000 }, COUNT = 4500;
/** A gate: how close counts, how far apart they are; nobody is faster than `most` between two. */
export const GATES = { near: 14, apart: 80, most: 45 };
/** The invented drivers by class: how fast on the straight, and how hard into a bend. They drive a little harder when they are behind the best real one, and easier when ahead: by `elastic`, for so many metres. */
export const GHOST: readonly (readonly [number, number])[] = [[15, 3.2], [17, 3.8], [19, 4.5], [21.5, 5.2], [24, 6]], SPREAD = 0.06, ELASTIC = { by: 0.12, over: 60 };
export const GHOSTS = ['Шумахер од Оризари', 'Тетка Мица', 'Двоен Гас', 'Дрифт Дедо', 'Турбо Ленче', 'Лудиот Голф', 'Тивката Вера', 'Без Кочница'];
/** The part of the noticed ones that is caught, somewhat more than with an average driver at the wheel: only for what the page says. */
export const CATCH = 0.35;

/* ---------- where ---------- */
const smooth = (p: Pt[]) => { let q = p; for (let k = 0; k < 3; k++) q = [q[0], ...q.slice(1).flatMap((b, i): Pt[] => { const a = q[i]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; }), q[q.length - 1]]; return q; };
/** A point every metre, in map tiles, and which way it goes there. */
export interface Line { x: number[]; y: number[]; a: number[]; n: number }
function line(p: Pt[]): Line {
  const n = Math.floor(lengthOf(p)), x: number[] = [], y: number[] = []; let i = 1, run = 0; for (let m = 0; m <= n; m++) { let l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); while (m - run > l && i < p.length - 1) { run += l; i++; l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); } const f = Math.min(1, (m - run) / (l || 1)); x.push(OX + p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f); y.push(OY + p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f); }
  return { x, y, n: x.length, a: x.map((_, k) => { const b = Math.min(x.length - 1, k + 2), c = Math.max(0, k - 2); return (Math.atan2(x[b] - x[c], -(y[b] - y[c])) + 2 * Math.PI) % (2 * Math.PI); }) };
}
/** Along a way of the town's own traffic, which is certainly a street. */
const loop = (way: number, from: number, metres: number): Pt[] => { const w = ways[way]; return Array.from({ length: Math.floor(metres / 3) + 1 }, (_, i): Pt => { const k = (from + i * 3) % w.n; return [w.x[k] - OX, w.y[k] - OY]; }); };
/** Streets one after the other on the right-hand lane, and round the roundabouts between them against the clock. */
function lanes(streets: Pt[][], rings: number[]): Pt[] {
  return smooth(streets.flatMap((s, i) => {
    const lane = beside(s, 4.6), next = streets[i + 1]; if (!next) return lane; const [x, y, lawn, edge] = RINGS[rings[i]], r = (lawn + edge) / 2 + 0.4, to = beside(next, 4.6)[0], at = (q: Pt) => (Math.atan2(q[0] - x, -(q[1] - y)) * 180) / Math.PI;
    const from = at(lane[lane.length - 1]) - 14, by = ((from - at(to) - 14) % 360 + 360) % 360, n = Math.ceil(by / 12); return [...lane, ...Array.from({ length: n + 1 }, (_, k): Pt => { const a = ((from - (by * k) / n) * Math.PI) / 180; return [x + Math.sin(a) * r, y - Math.cos(a) * r]; })];
  }));
}
export interface Route { /** the invented name of the place where one meets */ place: string; about: string; line: Line; /** the first is the start, the last the finish */ gates: Pt[]; /** metres along the line */ marks: number[]; metres: number; /** how many eyes there are */ street: number; /** metres to either side that are free, for the invented ones */ wide: number }
const STATION_AT = [OX + 107, OY + 122];
function route(place: string, about: string, street: number, wide: number, p: Pt[]): Route {
  const l = line(p), metres = l.n - 1, n = Math.round(metres / GATES.apart), marks = Array.from({ length: n + 1 }, (_, i) => Math.round((metres * i) / n)), near = l.x.some((x, i) => Math.hypot(x - STATION_AT[0], l.y[i] - STATION_AT[1]) < 120);
  return { place, about, wide, line: l, marks, metres, gates: marks.map((m): Pt => [Math.round(l.x[m] * 10) / 10, Math.round(l.y[m] * 10) / 10]), street: street * (near ? STATION : 1) };
}
const back = (p: Pt[]) => [...p].reverse();
export const ROUTES: Route[] = [
  route('Зад халите', 'Два круга на запад, со кружни раскрсници', 0.75, 0.5, loop(1, 528, 1797)),
  route('Кај старата вага', 'По големата улица, до салонот', 0.75, 0.9, lanes([part(B, 70, lengthOf(B)), C, D, part(E1, 0, lengthOf(E1) - 12)], [1, 2, 3])),
  route('Под мостот', 'Околу реката и низ центарот', 1, 0.2, loop(0, 900, 1500)),
  route('Крај салонот', 'Од салонот назад кон градот', 1, 0.9, lanes([back(part(E1, 0, lengthOf(E1) - 12)), back(D), back(C), back(part(B, 40, lengthOf(B)))], [3, 2, 1])),
];
/** Out of sight: here one waits with the engine off. Metres from Prolet. */
export const HIDES: Pt[] = [[-64, 107], [-158, 89], [-246, 51], [566, 354], [883, 130], [1062, 86], [-92, -166], [30, -17], [704, 204], [1351, 176]], HIDE_NEAR = 6;

/* ---------- when ---------- */
/** The night a moment belongs to: it begins in the evening and ends in the morning after. */
export const nightOf = (now: number) => dayOf(now - 12 * 3_600_000);
const hourOf = (now: number) => ((skopje(now) % DAY) + DAY) % DAY / 3_600_000;
export const isNight = (now: number) => { const h = hourOf(now); return h >= HOURS.from || h < HOURS.to; };
export const isEarly = (now: number) => { const h = hourOf(now); return h >= HOURS.from && h < HOURS.early; };
/** Where they meet right now; it moves on every half hour. */
export const venue = (now: number) => (((nightOf(now) * 3 + Math.floor((hourOf(now) * 60) / HOURS.slot)) % ROUTES.length) + ROUTES.length) % ROUTES.length;

/* ---------- risk ---------- */
/** How likely one is noticed in this race. */
export const noticed = (o: { street: number; crashes: number; lately: number; early: boolean; officer: boolean; gear: number }) => Math.min(SEEN.most, SEEN.base * (o.gear >= 3 ? 0.95 : 1) * (1 + SEEN.crash * o.crashes + Math.min(SEEN.latelyMost, SEEN.lately * o.lately)) * o.street * (o.early ? HOURS.earlyTimes : 1) * (o.officer ? SEEN.officer : 1));
export const riskOf = (p: number) => (p < 0.2 ? 'Мирна вечер' : p < 0.34 ? 'Има полиција наоколу' : 'Те бараат');
/** What the first one gets on top: real opponents bring their own money. */
export const prizeOf = (c: number, drivers: number, ghosts: number, paid: number) => Math.round(CLASSES[c][2] * (ghosts / Math.max(1, drivers + ghosts - 1)) * (paid >= NIGHT.full ? NIGHT.more : 1));
/** The best class for this level, -1 below the first. */
export const classFor = (level: number) => CLASSES.findLastIndex(([l]) => level >= l);

/* ---------- how the invented ones drive ---------- */
/** For every metre of a line how fast somebody goes there who takes bends with `lat` m/s², pulls away with 4.5 and brakes with 6. */
export function paceOf(l: Line, top: number, lat: number): number[] {
  const turn = (a: number) => ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI, v = l.x.map((_, i) => { const a = Math.max(0, i - 4), b = Math.min(l.n - 1, i + 4), bend = Math.abs(turn(l.a[b] - l.a[a])) / Math.max(1, b - a); return Math.min(top, Math.sqrt(lat / Math.max(0.0005, bend))); });
  v[0] = 0; for (let i = 1; i < v.length; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * 4.5)); for (let i = v.length - 2; i > 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 6)); return v;
}
/** Where on the line, in between the metres, `side` metres to the right of it. */
export function spotOn(l: Line, m: number, side = 0) { const i = Math.max(0, Math.min(l.n - 2, Math.floor(m))), f = Math.max(0, Math.min(1, m - i)), d = ((l.a[i + 1] - l.a[i] + Math.PI * 3) % (Math.PI * 2)) - Math.PI, a = (l.a[i] + d * f + 2 * Math.PI) % (2 * Math.PI); return { x: l.x[i] + (l.x[i + 1] - l.x[i]) * f + Math.cos(a) * side, y: l.y[i] + (l.y[i + 1] - l.y[i]) * f + Math.sin(a) * side, a }; }

/* ---------- what goes over the wire ---------- */
/** `in`, `try`: into the race of class `c` at place `i`, for money or just so; `v`: the hours of the sentence the page told me. `go`: I need not wait for others. `gear`: the next step for the car. `accept`: an officer takes the call. */
export type StreetAsk = { t: 'race2'; do: 'see' | 'in' | 'try' | 'out' | 'go' | 'bet' | 'gear' | 'accept'; c?: number; i?: number; v?: number; id?: string; den?: number };
export interface Offer { id: string; name: string; odds: number }
export type StreetTold = { t: 'race2' } & (
  /** everything one must know before: `chance` to be noticed, `hours` of the next sentence, `cool` until when the record counts; `paid`: races tonight; `no`: why not now */
  | { is: 'page'; now: number; night: boolean; i: number; all?: true; best: number; hours: number; cool?: number; chance: number; paid: number; name: number; gear: number; no?: string; far?: true }
  | { is: 'call'; i: number }
  /** the others at the start; `mine`: I drive; `offers`: on whom one can bet */
  | { is: 'wait'; i: number; c: number; left: number; names: string[]; mine: boolean; trial?: true; offers?: Offer[]; bet?: string }
  /** my car stands here; off we go in so many ms. Also after a new connection, with 0 */
  | { is: 'grid'; i: number; c: number; car: number; x: number; y: number; a: number; left: number; gate: number; ghosts: [string, number][]; names: string[]; trial?: true }
  /** where the invented ones are at that time: x, y, heading, speed; my place of so many */
  | { is: 'cars'; at: number; g: [number, number, number, number][]; ghosts?: [string, number][]; place?: number; of?: number }
  | { is: 'gate'; n: number }
  /** the police is so many metres behind; both parts from 0 to 1: how nearly they have me, how nearly I am gone or hidden; `free`: they had to stop because of somebody else */
  | { is: 'chase'; gap: number; hold: number; gone: number; left: number; hide?: number; by?: string; free?: true; began?: true }
  | { is: 'away'; den: number; hid?: true }
  | { is: 'over'; place: number; of: number; den: number; stake: number; repairs: number; ms: number; chased?: true; trial?: true; out?: string }
  /** no race: why, and that the stake is back */
  | { is: 'off'; why: string }
  /** for officers: loud engines around here */
  | { is: 'alarm'; x: number; y: number; left: number });
