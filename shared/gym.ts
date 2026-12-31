/**
 * Premium Gym & Fitness on ул. Тодосија Паунов, right beside Лукоил: the gym is upstairs, above Blagica Kitchen and the pharmacy.
 * It stands a little askew, so everything here is in its own metres: u along the front from the western corner of the hall, v from the front into the house.
 * One gets up from the passage along its eastern wall. The rooms are from its own photos; the stairs, the sizes and the exact places are estimates (art/town-notes.md).
 * There is one floor for every spot: over the stairs and over the part of the kitchen where one can stand, nobody walks upstairs.
 */
import { OX, OY } from './size.js';
import type { Pt } from './world.js';

/** How far it is turned, and the ground it stands on, in metres above the floor of Prolet. */
export const TILT = (-1 * Math.PI) / 180, BASE = 5.3;
const X = 983, Y = 141.6, C = Math.cos(TILT), S = Math.sin(TILT);
/** From the gym's metres to metres from Prolet, and back. */
export const out = (u: number, v: number): Pt => [X + u * C - v * S, Y + u * S + v * C];
export const into = (x: number, y: number): Pt => [(x - X) * C + (y - Y) * S, (y - Y) * C - (x - X) * S];

/** The front hall ends at MID, where the floor drops by a metre to the hall behind it. */
export const FRONT = 19.1, MID = 14.6, DEEP = 25;
/** The front goes on this far west of the hall: the pharmacy, and somebody else's rooms above it. */
export const WEST = -5.6;
/** The staircase along the eastern wall: its western wall and where it begins, the first and the last step, and the door from the passage; it opens into the lower hall at MID. */
export const WELL = { u: 17.25, v: 3.75 }, FOOT = 5.8, HEAD = 12.6, DOOR: Pt = [3.9, 5.4];
/** Blagica Kitchen on the ground floor, as far as one can walk in: its western wall, how deep, the counter in it, and the door in the front. */
export const KITCHEN = { u: 13.3, v: 3.5, counter: 2.85, door: [13.6, 14.8] as Pt };
/** Floors and ceiling, above BASE. */
export const LOW = 3.45, HIGH = 4.55, CEILING = 7.6;
/** The black steps between both halls. */
export const STEPS = [9, MID, 11.4, 16.3] as const;
export const OUTLINE: Pt[] = [out(WEST, 0), out(FRONT, 0), out(FRONT, DEEP), out(0, DEEP), out(0, MID), out(WEST, MID)];
/** The tiles one may stand on; a little more than the house, the walls below do the rest. */
export const FLOORS: Pt[][] = [[out(-0.9, 13), out(FRONT + 0.9, 13), out(FRONT + 0.9, DEEP + 0.9), out(-0.9, DEEP + 0.9)], [out(-0.9, -0.9), out(FRONT + 0.9, -0.9), out(FRONT + 0.9, 14), out(-0.9, 14)]];

type Box = readonly [number, number, number, number]; // u0, v0, u1, v1
const T = 0.3, R = 3.2;
/** The round corner at the front, as three straight pieces: from, to. The other one is at the far end of the pharmacy. */
const arc = (n: number): Pt => { const a = (n / 3) * (Math.PI / 2); return [T / 2 + R * (1 - Math.cos(a)), T / 2 + R * (1 - Math.sin(a))]; };
export const CORNERS: [Pt, Pt][] = [0, 1, 2].flatMap((i): [Pt, Pt][] => { const [a, b] = [arc(i), arc(i + 1)]; return [[[FRONT - a[0], a[1]], [FRONT - b[0], b[1]]], [[WEST + a[0], a[1]], [WEST + b[0], b[1]]]]; });
export const WALLS: Box[] = [
  [WEST + R, 0, KITCHEN.door[0], T], [KITCHEN.door[1], 0, FRONT - R, T], [0, 0, T, DEEP], [WEST, R, WEST + T, MID], [WEST, MID - T, 0, MID], [FRONT - T, R, FRONT, DOOR[0]], [FRONT - T, DOOR[1], FRONT, DEEP], [0, DEEP - T, FRONT, DEEP],
  [WELL.u - 0.15, KITCHEN.v, WELL.u, MID + 0.05], [WELL.u - 0.15, WELL.v - 0.15, FRONT, WELL.v], // around the stairs
  [KITCHEN.u - 0.2, 0, KITCHEN.u, KITCHEN.v], [KITCHEN.u - 0.2, KITCHEN.counter, FRONT, KITCHEN.v], // a wall and the counter below, a railing upstairs
];
export const COLUMNS: Pt[] = [[5.6, 7.4], [12.6, 7.4]], COUNTER: Box = [2.4, 22, 6.6, 22.6], SCREEN: Box = [7.35, 19, 7.5, DEEP - T], RACK: Box = [8, 24.1, 13.6, DEEP - T];
export const TABLES: Pt[] = [[1.5, 16], [3.7, 16], [5.9, 16]];
const THINGS: Box[] = [
  [T, MID - 0.08, STEPS[0], MID + 0.08], [STEPS[2], MID - 0.08, WELL.u, MID + 0.08], // the railing along the edge
  [STEPS[0] - 0.08, MID, STEPS[0], STEPS[3]], [STEPS[2], MID, STEPS[2] + 0.08, STEPS[3]],
  ...COLUMNS.map(([u, v]): Box => [u - 0.25, v - 0.25, u + 0.25, v + 0.25]), ...TABLES.map(([u, v]): Box => [u - 0.75, v - 0.35, u + 0.75, v + 0.35]),
  COUNTER, SCREEN, RACK, [COUNTER[0], 22, COUNTER[0] + 0.5, DEEP - T], [WELL.u - 0.25, 14.75, WELL.u, 15.15], // the counter goes round its corner; the turnstile
];

/** The tables of the kitchen in front of the house. */
export const OUTSIDE: Pt[] = [[13.1, -2.6], [11.2, -2.4], [9.1, -2.6], [7, -2.4], [5, -2.6]];
/** The passage to the door of the gym: two concrete posts with an iron gate that stands open, and a green fence. */
export const PASSAGE = { posts: [[19.1, -0.8], [22, -0.8]] as Pt[], fence: 22, to: 16 };
export const gymTables = (): Pt[] => OUTSIDE.map(([u, v]) => out(u, v));

/* ---------- the machines ---------- */

/** Every kind has one movement. */
export const KINDS = {
  run: 'Трчај', bike: 'Вози велосипед', step: 'Вежбај на степер', row: 'Веслај', ski: 'Вежбај на скијачот', bench: 'Крени од клупа', squat: 'Направи чучњеви', pull: 'Повлечи', push: 'Истурни', legs: 'Вежбај нозе', curl: 'Вежбај со тегови', fly: 'Вежбај на сајла', chin: 'Направи згибови', bar: 'Крени тегови',
} as const;
export type Kind = keyof typeof KINDS;
/** What stands around whoever trains: half the width, how far behind and in front of them. The dumbbells have a rack of their own. */
export const SIZE: Record<Kind, [number, number, number]> = {
  run: [0.42, -1, 1.05], bike: [0.3, -0.45, 0.85], step: [0.36, -0.7, 0.8], row: [0.28, -0.9, 1.5], ski: [0.35, 0.3, 0.75], bench: [0.75, -1, 0.75], squat: [0.95, -0.7, 0.75], pull: [0.5, -0.35, 1], push: [0.55, -0.6, 0.65], legs: [0.5, -0.8, 1.15], curl: [0, 0, 0], fly: [1.5, 0.35, 0.75], chin: [0.6, -0.25, 0.6], bar: [0.45, -0.6, 1.1],
};
/** Kind, u, v and where one looks: 0 into the house, 90 east, 180 to the street, 270 west. `look` is how it is built, where one movement has several machines. */
export interface Machine { k: Kind; u: number; v: number; a: number; look?: string }
const m = (k: Kind, u: number, v: number, a: number, look?: string): Machine => ({ k, u, v, a, look });
export const MACHINES: Machine[] = [
  // upstairs, along the windows
  ...[4, 5.4, 6.8, 8.2, 9.6].map((u) => m('run', u, 1.75, 180)), m('bike', 11, 1.6, 180, 'air'), m('bike', 12.3, 1.6, 180, 'air'),
  m('bike', 1.5, 4.9, 270), m('bike', 1.5, 6.1, 270), m('step', 1.5, 7.6, 270, 'cross'), m('step', 1.5, 9, 270, 'cross'), m('step', 16.2, 5, 90, 'climb'),
  // the tower with cables around the green column, and what stands behind it
  m('pull', 14, 7.4, 270), m('pull', 11.2, 7.4, 90, 'low'), m('push', 16.4, 7.6, 270, 'yellow'), m('legs', 16.2, 10, 270, 'yellow'),
  m('fly', 15.4, 12.9, 0), m('push', 2.2, 12.6, 0, 'pec'), m('bar', 4.6, 12.4, 0), m('curl', 6.8, 12.8, 0, 'preacher'), m('bench', 5.6, 10.1, 90, 'dumbbell'),
  // the lower hall
  ...[8.8, 10.7, 12.6].map((u) => m('curl', u, 23.3, 0)), m('bench', 9, 20.4, 180, 'dumbbell'), m('bench', 11, 20.4, 180), m('bench', 13.2, 20.4, 180),
  m('squat', 15.1, 23.6, 180), m('squat', 17.5, 23.6, 180, 'smith'), m('legs', 17.4, 21, 270), m('legs', 17.4, 19.1, 270, 'extension'), m('push', 17.9, 17.2, 270),
  m('row', 13, 15.4, 90), m('row', 13, 16.6, 90), m('ski', 15.7, 15.6, 180), m('chin', 15.2, 18.6, 180),
];
/** How high the feet or the seat of a machine lie above the floor. */
export const DECK: Partial<Record<Kind, number>> = { run: 0.2, step: 0.3 };
/** Up and down again, 0 to 1 to 0, after t seconds; it begins at 0, and every kind has its own pace. */
const EVERY: Partial<Record<Kind, number>> = { squat: 3, bench: 2.8, chin: 2.6, row: 2.3, ski: 1.9, legs: 2.8 };
export const repOf = (k: Kind, t: number) => 0.5 - 0.5 * Math.cos((Math.PI * 2 * t) / (EVERY[k] ?? 2.5));
/** How high the feet are above the floor. */
export const upAt = (n: number, t: number) => { const { k } = MACHINES[n]; return k === 'chin' ? 0.37 + 0.4 * repOf(k, t) : DECK[k] ?? 0; };
/** What a minute of training does to the needs, see needs.ts: food, drink, toilet, rest. It heals like a chair. */
export const SWEAT: [number, number, number, number] = [-2, -4, 0, -3];
/** Where somebody on machine `n` is, in world metres, and where they look (0 is south, a quarter is east). */
export function spotOf(n: number) { const { u, v, a } = MACHINES[n], [x, y] = out(u, v); return { x: x + OX, y: y + OY, angle: (a * Math.PI) / 180 - TILT }; }
/** How close one has to be, measured from the edge of the machine. */
export const REACH = 0.95;
/** The closest machine within reach that `free` allows, or -1. */
export function machineAt(x: number, y: number, free: (n: number) => boolean = () => true, more = 0) {
  if (!inGym(x, y)) return -1; let best = -1, d = REACH + more; const [iu, iv] = into(x - OX, y - OY), floor = floorAt(iu, iv);
  MACHINES.forEach(({ k, u, v }, n) => { if (Math.abs(floorAt(u, v) - floor) > 0.6) return; const q = spotOf(n), a = x - q.x, b = y - q.y, s = Math.sin(q.angle), c = Math.cos(q.angle), [w, z0, z1] = SIZE[k], side = Math.abs(a * c - b * s), on = a * s + b * c, e = Math.hypot(Math.max(0, side - w), Math.max(0, z0 - on, on - z1)); if (e < d && free(n)) { d = e; best = n; } });
  return best;
}

/* ---------- where one can go ---------- */

/** Is this inside, the staircase and the kitchen too? World metres. */
export function inGym(x: number, y: number) { const [u, v] = into(x - OX, y - OY); return u > 0 && u < FRONT && v > 0 && v < DEEP && !(v < R + T / 2 && Math.hypot(Math.max(0, R + T / 2 - (FRONT - u)), R + T / 2 - v) > R); }
const below = (u: number, v: number) => u > KITCHEN.u - 0.1 && v < KITCHEN.v;
/** Standing in the kitchen, in front of its counter. */
export function inKitchen(x: number, y: number) { const [u, v] = into(x - OX, y - OY); return inGym(x, y) && below(u, v); }
/** The floor here, above BASE. */
export function floorAt(u: number, v: number) {
  const part = (a: number, b: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
  if (below(u, v)) return 0;
  if (u > WELL.u - 0.1 && v < MID) return LOW * part(FOOT, HEAD);
  if (v < MID) return HIGH;
  return u > STEPS[0] && u < STEPS[2] ? HIGH + (LOW - HIGH) * part(MID, STEPS[3]) : LOW;
}
/** Metres above the floor of Prolet in here, or null outside. */
export function gymFloor(x: number, y: number) { if (!inGym(x, y)) return null; const [u, v] = into(x - OX, y - OY); return BASE + floorAt(u, v); }
/** Everything one bumps into, for footprints.ts: the middle in world metres, the turn, half the width and half the depth. */
export function gymBlocks(): [number, number, number, number, number][] {
  const at = (u: number, v: number, a: number, w: number, d: number): [number, number, number, number, number] => { const [x, y] = out(u, v); return [x + OX, y + OY, a - TILT, w, d]; };
  return [
    ...[...WALLS, ...THINGS].map(([a, b, c, d]) => at((a + c) / 2, (b + d) / 2, 0, (c - a) / 2, (d - b) / 2)),
    ...CORNERS.map(([[a, b], [c, d]]) => at((a + c) / 2, (b + d) / 2, Math.atan2(b - d, c - a), Math.hypot(c - a, d - b) / 2, T / 2)),
    ...MACHINES.filter(({ k }) => SIZE[k][0]).map(({ k, u, v, a, look }) => { const [w, z0, z1] = SIZE[k], r = (a * Math.PI) / 180, z = (z0 + z1) / 2; return at(u + Math.sin(r) * z, v + Math.cos(r) * z, r, look === 'dumbbell' ? 0.35 : w, (z1 - z0) / 2); }),
    at(6.8, 13.45, 0, 0.35, 0.2), // the preacher bench
    ...PASSAGE.posts.map(([u, v]) => at(u, v, 0, 0.2, 0.2)), at(PASSAGE.fence, PASSAGE.to / 2 - 0.4, 0, 0.06, PASSAGE.to / 2 + 0.4),
  ];
}
