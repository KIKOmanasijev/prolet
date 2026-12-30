/**
 * Полициска станица Кочани on ул. Тодосија Паунов: the wing along the street, which one can walk into.
 * It stands at 45 degrees to the map, so everything here is in its own metres: u along the front from the northern corner,
 * v from the front into the house. The outside is from photos; nobody has published the inside, so the rooms are a guess (art/town-notes.md).
 */
import { OX, OY } from './size.js';
import type { Pt, Table } from './world.js';

export const STATION_ID = 'w849618789';
export const FRONT = 31, DEEP = 10.5;
/** Its floor, in metres above the floor of Prolet; heights.ts makes the plot level. */
export const FLOOR = -0.42;
const X = 107, Y = 122, K = Math.SQRT1_2;
/** From the station's metres to metres from Prolet, and back. */
export const out = (u: number, v: number): Pt => [X + (u - v) * K, Y + (u + v) * K];
export const into = (x: number, y: number): Pt => [(x - X + y - Y) * K, (y - Y - x + X) * K];
/** The wing along the street, and the closed one behind it. */
export const WING: Pt[] = [out(0, 0), out(0, DEEP), out(FRONT, DEEP), out(FRONT, 0)];
export const REAR: Pt[] = [out(12.7, DEEP), out(12, 34.8), out(28.3, 34.8), out(29, DEEP)];

type Box = [number, number, number, number]; // u0, v0, u1, v1
/** Seen on Street View (June 2026): the ground floor lies this high; steps lead up behind the booth, a ramp with rails at the southern end. */
export const RISE = 0.95, STEPS: Box = [20.5, -2.4, 22.3, 0], RAMP: Box = [27, -3.6, 28.6, 0];
/** Doors: at the steps, at the back of the southern porch, and in the two inner walls. */
export const DOOR: Pt = [20.6, 22.2], SIDE_DOOR: Pt = [27.4, 28.6], INNER: Pt = [1.7, 3.1];
/** The two porches (balconies upstairs), sunk this deep into the front. */
export const PORCHES: Pt[] = [[12.8, 15.4], [26.6, 28.9]], SUNK = 1.3;
export const ROOMS = [11.2, 22.7], COUNTER_AT: Pt = [5.2, 5.9], BARS = 5;
/** Two cells: from, to, and the door in the bars. */
export const CELLS = [{ from: 0.3, to: 5.6, door: [2.3, 3.7] }, { from: 5.8, to: 11.1, door: [7.7, 9.1] }];
export const BOOTH: Box = [22.9, -4, 24.6, -2.3], POLES: Pt[] = [[5.9, -3.1], [4.2, -3.1], [2.5, -3.1]], GLOBES: Pt[] = [[25.5, -1.3], [16.2, -1.6]];
/** What grows in front: from, into, how high; the spruce is the big one. */
export const CONIFERS: [number, number, number][] = [[25.9, -3, 11], [19.4, -2.7, 4.2], [14.4, -1.6, 2.6]];
export const CHAIRS: Box[] = [[16, 0.35, 19.6, 0.95]], BUNKS: Box[] = [[0.35, 9.3, 3.8, 10.2], [7.6, 9.3, 11.05, 10.2]];
export const DESK: Box = [22.9, 6, 30.6, 6.8], TICKETS: Box = [22.85, 3.5, 23.3, 4];
/** Where prisoners and their visitors sit, in front of the bars. */
export const DINNER: Box = [7.7, 2, 9.1, 2.7], STOOLS = [[8.05, 1.62, 0], [8.75, 1.62, 0], [8.05, 3.08, 3], [8.75, 3.08, 3]] as const;
export const WALLS: Box[] = [
  [0, 0, PORCHES[0][0], 0.3], [PORCHES[0][1], 0, DOOR[0], 0.3], [DOOR[1], 0, PORCHES[1][0], 0.3], [PORCHES[1][1], 0, FRONT, 0.3],
  [0, DEEP - 0.3, FRONT, DEEP], [0, 0, 0.3, DEEP], [FRONT - 0.3, 0, FRONT, DEEP],
  ...PORCHES.flatMap(([a, b]): Box[] => [[a - 0.15, 0, a, SUNK + 0.15], [b, 0, b + 0.15, SUNK + 0.15]]),
  [PORCHES[0][0], SUNK, PORCHES[0][1], SUNK + 0.15], [PORCHES[1][0], SUNK, SIDE_DOOR[0], SUNK + 0.15], [SIDE_DOOR[1], SUNK, PORCHES[1][1], SUNK + 0.15],
  ...ROOMS.flatMap((u): Box[] => [[u - 0.1, 0.3, u + 0.1, INNER[0]], [u - 0.1, INNER[1], u + 0.1, DEEP]]), [5.6, BARS, 5.8, DEEP],
];
const FULL: Box[] = [
  ...WALLS, ...CHAIRS, ...BUNKS, DINNER, DESK, TICKETS, BOOTH, [ROOMS[0], COUNTER_AT[0], ROOMS[1], COUNTER_AT[1]],
  [PORCHES[0][0], -0.35, PORCHES[0][1], SUNK], [STEPS[0] - 0.25, STEPS[1], STEPS[0], 0], [STEPS[2], STEPS[1], STEPS[2] + 0.2, 0], [RAMP[0] - 0.1, RAMP[1], RAMP[0], 0.1], [RAMP[2], RAMP[1], RAMP[2] + 0.1, 0.1],
  ...CELLS.flatMap(({ from, to, door }): Box[] => [[from, BARS - 0.05, door[0], BARS + 0.05], [door[1], BARS - 0.05, to, BARS + 0.05]]),
  ...[...POLES, ...GLOBES, ...CONIFERS].map(([u, v]): Box => [u - 0.12, v - 0.12, u + 0.12, v + 0.12]),
];
/** How far above the ground one stands here: on the steps, on the ramp, or inside. */
export function rise(x: number, y: number) {
  const [u, v] = into(x - OX, y - OY); if (v > DEEP || v < -4 || u < 0 || u > FRONT) return 0; if (v >= 0) return RISE;
  for (const [a, b, c] of [STEPS, RAMP]) if (u > a - 0.05 && u < c + 0.05) return RISE * Math.max(0, Math.min(1, (v - b) / (-b - 0.4)));
  return 0;
}
/** Cells somebody has shut behind themselves. Only on their own screen: nobody can lock up anybody else. */
export const shut = new Set<number>();

/** Where the police puts people: the second cell; the first one stays free for whoever wants to look. */
export const JAIL = 1;
/** A spot in there; n: the how many-th. */
export const jailSpot = (n: number) => { const [x, y] = out(7 + (n % 4) * 0.95, 7 + (n % 3) * 0.6); return { x: x + OX, y: y + OY }; };
export const inJail = (x: number, y: number) => { const [u, v] = into(x - OX, y - OY); return u > CELLS[JAIL].from - 0.1 && u < CELLS[JAIL].to + 0.1 && v > BARS && v < DEEP; };

/** The room with the two cells, where a sentence is served; only its way out is closed, and only for prisoners. In `shut` that way is the one after the cells. */
export const PRISON = 'Затвор', GATE = CELLS.length;
export const inPrison = (x: number, y: number) => { const [u, v] = into(x - OX, y - OY); return u > 0.2 && u < ROOMS[0] - 0.1 && v > 0.2 && v < DEEP - 0.2; };
export const prisonSpot = (n: number) => { const [x, y] = out(2.4 + (n % 4) * 0.95, 1.6 + (n % 3) * 0.8); return { x: x + OX, y: y + OY }; };
/** In front of the station, for whoever is free again. */
export const freeSpot = () => { const [x, y] = out(21.4, -4.6); return { x: x + OX, y: y + OY }; };
/** One table with four chairs; it gets this number in the world. */
export function prisonTable(id: number): Table {
  const [u0, v0, u1, v1] = DINNER, [x, y] = out((u0 + u1) / 2, (v0 + v1) / 2), w = (u1 - u0 + v1 - v0) * K, turn = -Math.PI / 4;
  return { id, name: 'Маса во затворот', x: x + OX - w / 2, y: y + OY - w / 2, w, h: w, tall: false, smoke: false, look: 'plain', cafe: PRISON, turn, top: 0.756, seats: STOOLS.map(([u, v, dir]) => { const [a, b] = out(u, v); return { x: a + OX, y: b + OY, dir, a: (dir ? Math.PI : 0) + turn }; }) };
}

const within = (u: number, v: number, [a, b, c, d]: Box, r = 0) => u > a - r && u < c + r && v > b - r && v < d + r;
/** x and y on the map from here on. */
export const inStation = (x: number, y: number) => { const [u, v] = into(x - OX, y - OY); return u > 0 && u < FRONT && v > 0 && v < DEEP; };
/** Does somebody r metres around bump into something here? */
export function bumps(x: number, y: number, r = 0.27) {
  const [u, v] = into(x - OX, y - OY); if (u < -1 || u > FRONT + 1 || v < -5 || v > DEEP + 1) return false;
  return FULL.some((b) => within(u, v, b, r)) || [...shut].some((i) => within(u, v, i === GATE ? [ROOMS[0] - 0.1, INNER[0], ROOMS[0] + 0.1, INNER[1]] : [CELLS[i].door[0], BARS - 0.05, CELLS[i].door[1], BARS + 0.05], r));
}
/** A wall up to the ceiling: the camera and the names stop there. */
export const walled = (x: number, y: number) => { const [u, v] = into(x - OX, y - OY); return u > -1 && u < FRONT + 1 && v > -1 && v < DEEP + 1 && WALLS.some((b) => within(u, v, b)); };

export type Spot = 'booth' | 'bell' | 'board' | 'ticket' | 'cell';
/** What one can use here with E, where its hint floats, and which cell it is. */
export function spotAt(x: number, y: number): { what: Spot; x: number; y: number; cell: number } | null {
  const [u, v] = into(x - OX, y - OY), at = (what: Spot, a: number, b: number, cell = -1) => { const [p, q] = out(a, b); return { what, x: p + OX, y: q + OY, cell }; };
  const cell = CELLS.findIndex((c) => u > c.from && u < c.to && v > BARS + 0.4 && v < DEEP);
  if (cell >= 0) return at('cell', (CELLS[cell].door[0] + CELLS[cell].door[1]) / 2, BARS, cell);
  if (within(u, v, [11.3, 3.2, 13.2, 5.2])) return at('board', 11.5, 4.2);
  if (within(u, v, [14.5, 3.4, 19.5, 5.2])) return at('bell', 17, 5.5);
  if (within(u, v, [22.8, 2.6, 25, 5])) return at('ticket', 23.1, 3.7);
  if (within(u, v, [22.4, -5.4, 25, -4])) return at('booth', 23.75, -4);
  return null;
}
