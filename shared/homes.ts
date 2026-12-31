/**
 * Homes: rented rooms, flats, houses and the penthouse. The town is flat, so a home is a room of its own in a corner of the map where nothing else is;
 * the door in the street brings one there. Pure rules: server/homes.ts applies them, the page looks ahead with them.
 */
import { OX, OY } from './size.js';
import type { Dir, Pt, Seat, Table, World } from './world.js';

// Proved by the simulation: do not tune by hand
export const FLAT = { level: 24, price: 60_000, rent: 0.0045, costs: 0.0015 }, LOAN = { level: 30, part: 0.5, interest: 0.0015, days: 60 }, HOME_REST = 0.05;
export const ROOM = { level: 22, rent: 100 }, HOUSE = { level: 71, stages: [90_000, 60_000, 60_000] }, PENTHOUSE = { level: 76, price: 400_000 }, GUESTS = { level: 25, most: 8 }, LET = { level: 27, away: 7 };
// Careful guesses, may be tuned
/** How far the value of a street can move, and how much in a day (where it is drawn to lies closer together, so that buying low and selling to the town never pays); what the town pays for a home; what a player may ask. */
export const VALUE = { least: 0.85, most: 1.25, move: 0.01 }, SELL = 0.8, DEAL = [0.7, 1.3];
export const AUCTION = { hours: 24, more: 0.05, last: 5 }, /** parts of a loan, or days of rent, one may miss in a row */ MISSED = 3, MOST_THINGS = 40, WALLS_FROM = 48;
/** So many homes of one's own at a time; the rented room does not count. */
export const HOMES_MOST = [[24, 1], [30, 2], [45, 3], [60, 4]] as const;
export const mostOf = (level: number) => HOMES_MOST.findLast(([l]) => level >= l)?.[1] ?? 0;

export type HomeKind = 0 | 1 | 2 | 3;
export const KIND_NAMES = ['Соба под кирија', 'Стан', 'Куќа', 'Пентхаус'], KIND_LEVEL = [ROOM.level, FLAT.level, HOUSE.level, PENTHOUSE.level];
/** What it costs new, before the street has its say. */
export const baseOf = (kind: number, stage = 1) => (kind === 1 ? FLAT.price : kind === 2 ? HOUSE.stages.slice(0, stage).reduce((a, b) => a + b, 0) : kind === 3 ? PENTHOUSE.price : 0);
export const worthOf = (kind: number, stage: number, street: number) => Math.round((baseOf(kind, stage) * street) / 100) * 100;
export const rentOf = (value: number) => Math.round(value * FLAT.rent), costsOf = (value: number) => Math.round(value * FLAT.costs);
/** One step of the street towards where it belongs. `taken`: part of the homes that have somebody, `lively`: people in town that day. */
export function drift(now: number, taken: number, lively: number, luck: number) {
  const to = 0.95 + 0.1 * taken + 0.06 * Math.min(1, lively / 15) + 0.06 * (luck - 0.5), by = Math.max(-VALUE.move, Math.min(VALUE.move, to - now)); return Math.max(VALUE.least, Math.min(VALUE.most, now + by));
}

/* ---------- a loan ---------- */
/** What is left, and the part that goes back every day. */
export interface Loan { left: number; part: number; missed: number; /** the day it was signed */ from: number }
export const lend = (price: number) => Math.floor(price * LOAN.part);
export const newLoan = (den: number, day: number): Loan => ({ left: den, part: Math.ceil(den / LOAN.days), missed: 0, from: day });
/** Today's part: something back, and the interest on what is left. */
export function dueOf(l: Pick<Loan, 'left' | 'part'>) { const back = Math.min(l.left, l.part), interest = Math.round(l.left * LOAN.interest); return { back, interest, all: back + interest }; }
/** Everything one pays when no part is missed. */
export function planOf(den: number) { const l = newLoan(den, 0), first = dueOf(l).all; let sum = 0, days = 0; while (l.left > 0 && days < 1000) { const d = dueOf(l); l.left -= d.back; sum += d.all; days++; } return { first, sum, days, interest: sum - den }; }

/* ---------- the doors in town ---------- */
/** x, y: the middle of the door in the wall, metres from Prolet; `a`: which way it looks, 0 south, π/2 east. */
export interface Place { name: string; where: string; kind: 0 | 1 | 2; /** homes behind it */ n: number; penthouse?: true; x: number; y: number; a: number; /** cloth of the door */ col: string }
const D = (name: string, where: string, kind: 0 | 1 | 2, n: number, x: number, y: number, nx: number, ny: number, col: string, more: Partial<Place> = {}): Place => ({ name, where, kind, n, x, y, a: Math.atan2(nx, ny), col, ...more });
export const PLACES: Place[] = [
  D('Станови над Сетек', 'ул. Маршал Тито', 1, 12, -53.36, 28, 0.9905, 0.1376, '#2f6a58', { penthouse: true }),
  D('Станови на булеварот', 'бул. Стево Теодосиевски', 1, 10, 26, 57, 0, 1, '#7a2f2a'),
  D('Станови кај Војни Отсек', 'бул. Стево Теодосиевски', 1, 10, 30, 87, 0, -1, '#2f5488'),
  D('Соби кај тетка Стојна', 'зад Пролет', 0, 0, 1.5, 19.5, 0.0767, -0.997, '#a8662c'),
  D('Куќи кај паркот', 'кај ул. Тодосија Паунов', 2, 8, 79, -37.5, -1, 0, '#6b4a2c'),
];
/** Where one stands in front of the door, in metres of the world; n: the how many-th, so that nobody stands on anybody. */
export function doorSpot(place: number, n = 0) { const d = PLACES[place] ?? PLACES[0], side = [0, -0.7, 0.7, -1.4, 1.4][n % 5], o = 1.3; return { x: Math.round((d.x + OX + Math.sin(d.a) * o + Math.cos(d.a) * side) * 100) / 100, y: Math.round((d.y + OY + Math.cos(d.a) * o - Math.sin(d.a) * side) * 100) / 100 }; }
export const DOOR_NEAR = 1.7;
export const atDoor = (place: number, x: number, y: number, more = 0) => { const s = doorSpot(place); return Math.hypot(s.x - x, s.y - y) < DOOR_NEAR + more; };
export const isPlace = (v: unknown): v is number => Number.isInteger(v) && !!PLACES[v as number];

/* ---------- the rooms ---------- */
/** Inside, in whole metres; `door`: the middle of the door in the southern wall. */
export interface Plan { w: number; h: number; door: number; /** windows in the northern wall: from, to; and one in the eastern wall */ north: Pt[]; east: Pt }
export const PLANS: Plan[] = [
  { w: 5, h: 4, door: 1.5, north: [[1.6, 3.6]], east: [1.2, 2.4] },
  { w: 8, h: 6, door: 1.5, north: [[1, 3.4], [4.6, 7]], east: [2, 4] },
  { w: 11, h: 8, door: 1.5, north: [[1, 4], [5.4, 9.6]], east: [2.4, 5.4] },
];
export const planFor = (kind: number) => (kind === 0 ? 0 : kind === 1 ? 1 : 2);
/** Their floor above the floor of Prolet: higher than any ground around there. */
export const HOME_FLOOR = 8, HOME = 'Дома', GRID = 0.5;
export interface Slot { plan: number; x: number; y: number }
const STEP = 40, X0 = OX + 2084, ROWS: [number, number][] = [[OY + 1120, 10], [OY + 1160, 10], [OY + 1200, 10], [OY + 1240, 10]];
/** So far apart that nobody sees or hears the neighbours. A room belongs to a home only while somebody is in it. */
export const SLOTS: Slot[] = ROWS.flatMap(([y, n]) => Array.from({ length: n }, (_, i) => ({ x: X0 + i * STEP, y }))).map((s, i) => ({ ...s, plan: [0, 1, 0, 1, 2][i % 5] }));
const starts = ROWS.map((_, r) => ROWS.slice(0, r).reduce((s, q) => s + q[1], 0));
/** Which room this spot is in, or -1: out in the town. Asked very often. */
export function homeAt(x: number, y: number, slack = 0): number {
  if (!(y >= ROWS[0][0] - 1 && x >= X0 - 1)) return -1; const r = Math.floor((y - ROWS[0][0] + 1) / STEP), c = Math.floor((x - X0 + 1) / STEP); if (!ROWS[r] || c >= ROWS[r][1]) return -1;
  const i = starts[r] + c, s = SLOTS[i], p = PLANS[s.plan]; return x > s.x - slack && x < s.x + p.w + slack && y > s.y - slack && y < s.y + p.h + slack ? i : -1;
}
export const inHome = (x: number, y: number) => homeAt(x, y) >= 0;
/** Is there a wall of a home between two spots? */
export const homesApart = (a: { x: number; y: number }, b: { x: number; y: number }) => homeAt(a.x, a.y) !== homeAt(b.x, b.y);
export const homeFloor = (x: number, y: number) => (homeAt(x, y, 0.9) >= 0 ? HOME_FLOOR : null);
/** Just inside the door. */
export function entry(slot: number, n = 0) { const s = SLOTS[slot], p = PLANS[s.plan]; return { x: s.x + p.door + [0, 0.6, -0.6][n % 3], y: s.y + p.h - 0.55 }; }
/** For the map of the world: every tile of the rooms, and whether it is their wall. */
export function* homeTiles(): Generator<[number, number, boolean]> { for (const s of SLOTS) { const p = PLANS[s.plan]; for (let y = -1; y <= p.h; y++) for (let x = -1; x <= p.w; x++) yield [s.x + x, s.y + y, x < 0 || y < 0 || x === p.w || y === p.h]; } }
/** One table for each room, without a chair until somebody lives there: see furnish(). It is nowhere, so that nobody finds it by walking. */
export const homeTables = (first: number): Table[] => SLOTS.map((_, i) => ({ id: first + i, name: HOME, x: -99, y: -99, w: 0, h: 0, tall: false, smoke: false, look: 'plain', cafe: HOME, turn: 0, top: 0.756, seats: [] }));
export const firstTable = (w: World) => w.tables.findIndex((t) => t.cafe === HOME);

/* ---------- furniture ---------- */
type Box = readonly [number, number, number, number];
/** `w`, `d`: squares of half a metre, seen from its front, which looks south. */
export interface Thing { name: string; price: number; level: number; w: number; d: number; /** metres: what one bumps into, when that is not all of it; null: nothing */ hard?: Box | null; /** u, v in metres, and where one looks: 0 out of the front, 1 left, 2 back, 3 right */ seats?: [number, number, 0 | 1 | 2 | 3][]; /** one can work there */ desk?: true; bed?: true; /** looks right with its back to a wall */ wall?: true }
export const THINGS: Thing[] = [
  { name: 'Кревет', price: 1400, level: 23, w: 3, d: 4, bed: true, wall: true },
  { name: 'Троседот', price: 1800, level: 23, w: 4, d: 2, seats: [[0.5, 0.62, 0], [1, 0.62, 0], [1.5, 0.62, 0]], wall: true },
  { name: 'Фотелја', price: 800, level: 23, w: 2, d: 2, seats: [[0.5, 0.6, 0]] },
  { name: 'Масичка за кафе', price: 400, level: 23, w: 2, d: 1 },
  { name: 'Маса со столчиња', price: 1500, level: 23, w: 4, d: 4, hard: [0.45, 0.6, 1.55, 1.4], seats: [[0.72, 0.36, 0], [1.28, 0.36, 0], [0.72, 1.64, 2], [1.28, 1.64, 2]], desk: true },
  { name: 'Работно биро', price: 1100, level: 23, w: 3, d: 3, hard: [0.1, 0.05, 1.4, 0.7], seats: [[0.75, 1, 2]], desk: true, wall: true },
  { name: 'Плакар', price: 1200, level: 23, w: 3, d: 1, wall: true },
  { name: 'Полица со книги', price: 700, level: 23, w: 2, d: 1, wall: true },
  { name: 'Килим', price: 600, level: 23, w: 4, d: 3, hard: null },
  { name: 'Стоечка ламба', price: 350, level: 23, w: 1, d: 1 },
  { name: 'Фикус', price: 250, level: 23, w: 1, d: 1 },
  { name: 'Телевизор', price: 2200, level: 23, w: 3, d: 1, wall: true },
  { name: 'Пијано', price: 9000, level: 48, w: 3, d: 3, hard: [0.05, 0.05, 1.45, 0.65], seats: [[0.75, 1, 2]], wall: true },
  { name: 'Аквариум', price: 4500, level: 48, w: 2, d: 1, wall: true },
  { name: 'Голем кревет', price: 5200, level: 48, w: 4, d: 4, bed: true, wall: true },
  { name: 'Тркалезен килим', price: 1600, level: 48, w: 4, d: 4, hard: null },
  { name: 'Камин', price: 14_000, level: 54, w: 3, d: 1, wall: true },
  { name: 'Билијард', price: 18_000, level: 54, w: 5, d: 3 },
  { name: 'Грамофон', price: 6500, level: 54, w: 2, d: 1, wall: true },
  { name: 'Златна статуа', price: 25_000, level: 54, w: 1, d: 1 },
];
/** What stands there: which thing, its corner in squares from the north-west, and how often it is turned to the right. */
export type Item = [number, number, number, number];
/** What belongs to the landlady of a rented room, and what somebody finds in their very first own home. */
export const BASE: Item[][] = [[[0, 7, 0, 0], [5, 0, 0, 0], [10, 4, 0, 0]], [], []], WELCOME: Item[] = [[0, 13, 0, 0], [4, 8, 6, 0], [9, 12, 0, 0]];
export const sizeOf = ([k, , , turn]: Item): [number, number] => { const t = THINGS[k]; return turn % 2 ? [t.d, t.w] : [t.w, t.d]; };
/** A spot of the thing, in metres of the room. */
export function local([k, x, y, turn]: Item, u: number, v: number): Pt { const t = THINGS[k], w = t.w * GRID, d = t.d * GRID, [a, b] = turn === 1 ? [d - v, u] : turn === 2 ? [w - u, d - v] : turn === 3 ? [v, w - u] : [u, v]; return [x * GRID + a, y * GRID + b]; }
/** South, west, north, east: a turn to the right each. */
const AROUND: Dir[] = [0, 1, 3, 2], FACE = [0, -Math.PI / 2, Math.PI / 2, Math.PI];
export const seatsOf = (list: Item[], at: { x: number; y: number }) => list.flatMap((i) => (THINGS[i[0]].seats ?? []).map(([u, v, d]): Seat => { const [x, y] = local(i, u, v), dir = AROUND[(d + i[3]) % 4]; return { x: at.x + x, y: at.y + y, dir, a: FACE[dir] }; }));
/** Which of the things a seat belongs to. */
export function thingOf(list: Item[], seat: number) { let n = 0; for (let i = 0; i < list.length; i++) { n += THINGS[list[i][0]].seats?.length ?? 0; if (seat < n) return i; } return -1; }
/** What one bumps into: the middle in world metres, the turn, half the width and half the depth. A little smaller than it looks, so that one gets through between two things. */
export const blocksOf = (list: Item[], at: { x: number; y: number }) => list.flatMap((i): [number, number, number, number, number][] => {
  const t = THINGS[i[0]]; if (t.hard === null) return []; const h = t.hard ?? [0.1, 0.1, t.w * GRID - 0.1, t.d * GRID - 0.1], [a, b] = local(i, h[0], h[1]), [c, d] = local(i, h[2], h[3]); return [[at.x + (a + c) / 2, at.y + (b + d) / 2, 0, Math.abs(c - a) / 2, Math.abs(d - b) / 2]];
});
/** Puts these things into a room, for everybody who asks the world. An empty list clears it. */
export function furnish(w: World, slot: number, list: Item[], first = firstTable(w)) { w.tables[first + slot].seats = seatsOf(list, SLOTS[slot]); w.footprints.furnish(slot, blocksOf(list, SLOTS[slot])); }

const isThing = (v: unknown): v is number => Number.isInteger(v) && !!THINGS[v as number];
export const isItem = (v: unknown): v is Item => Array.isArray(v) && v.length === 4 && v.every(Number.isInteger) && isThing(v[0]) && v[3] >= 0 && v[3] < 4;
/** Does it fit there? Never in front of the door, never in something else; only carpets lie below. */
export function fits(plan: number, others: Item[], it: Item): boolean {
  if (!isItem(it)) return false; const p = PLANS[plan], [, x, y] = it, [w, d] = sizeOf(it), flat = THINGS[it[0]].hard === null; if (x < 0 || y < 0 || x + w > p.w / GRID || y + d > p.h / GRID) return false;
  const hits = (a: number, b: number, c: number, e: number) => x < a + c && a < x + w && y < b + e && b < y + d;
  if (!flat && hits(p.door / GRID - 2, p.h / GRID - 3, 4, 3)) return false;
  return others.every((o) => { if ((THINGS[o[0]].hard === null) !== flat) return true; const [a, b] = sizeOf(o); return !hits(o[1], o[2], a, b); });
}
/** A good free spot for something new, close to where one looks; big things with their back to a wall. */
export function freeSpot(plan: number, others: Item[], k: number, near: Pt): Item | null {
  const p = PLANS[plan]; let best: Item | null = null, least = Infinity;
  for (const turn of [0, 1, 2, 3]) for (let y = 0; y < p.h / GRID; y++) for (let x = 0; x < p.w / GRID; x++) { const it: Item = [k, x, y, turn]; if (!fits(plan, others, it)) continue; const [w, d] = sizeOf(it), e = Math.hypot((x + w / 2) * GRID - near[0], (y + d / 2) * GRID - near[1]) + turn * 0.1 + (!THINGS[k].wall || [y === 0, x + w === p.w / GRID, y + d === p.h / GRID, x === 0][turn] ? 0 : 20); if (e < least) { least = e; best = it; } }
  return best;
}
/** Colours of the walls: the walls, and what is painted darker. Every home begins with one of the first six. */
export const WALLS: [string, string, string][] = [['Крем', '#f1e6d0', '#c98d5a'], ['Жалфија', '#c9d6bf', '#5f7f63'], ['Праска', '#f3cfb6', '#b5634a'], ['Небо', '#c5d9e6', '#41698c'], ['Јоргован', '#d8cbe4', '#6d5591'], ['Песок', '#e4d2ae', '#8a6a3c'], ['Вишна', '#a94a50', '#5a2228'], ['Ноќ', '#3c4a6b', '#e0b85a'], ['Маслинка', '#7d8451', '#3f4527'], ['Снег', '#fafafa', '#4a4d55']];

/* ---------- what goes over the wire ---------- */
export type HomeAsk = { t: 'home'; do: 'see' | 'in' | 'out' | 'rent' | 'quit' | 'buy' | 'sell' | 'offer' | 'let' | 'till' | 'repay' | 'grow' | 'bid' | 'put' | 'take' | 'wall' | 'guest' | 'unguest' | 'ring' | 'sleep'; /** a home, or for a new one the number of its door */ id?: string | number; v?: number | number[]; /** a player */ to?: string };
export interface LoanTold { left: number; part: number; /** the next part with its interest */ due: number; missed: number; days: number }
export interface Mine { id: string; kind: HomeKind; place: number; unit: number; stage: number; value: number; wall: number; let: boolean; /** the first whole day is not over yet */ soon?: true; till: number; guests: string[]; sale?: number; loan?: LoanTold; late?: number }
export interface Offer { id: string; kind: HomeKind; place: number; unit: number; price: number; who: string; stage: number }
export interface Lot { place: number; /** what one has to offer now */ next: number; top?: { name: string; den: number; me?: true }; /** ms */ left: number }
export interface RoomTold { id: string; slot: number; kind: HomeKind; place: number; unit: number; wall: number; who: string; me: boolean; things: Item[]; rested: boolean }
export type HomesTold =
  | { t: 'homes'; /** the value of every street, and how many are free */ places: { v: number; free: number }[]; offers: Offer[]; mine: Mine[]; /** where I may come in */ asked: { id: string; place: number; name: string }[]; /** furniture that stands nowhere now, by its number */ box: number[]; lots: Lot[] }
  | { t: 'room'; room: RoomTold | null; /** I am here now */ at?: { x: number; y: number } }
  | { t: 'ring'; id: string; place: number; name: string };
