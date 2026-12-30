/**
 * Green Hub on ул. 22ри Октомври: a coworking space with a café on the second floor of the house (how the house looks: src/three/greenhub.ts).
 * Everything here is in the house's own metres: u along the front from its western corner, v from the front into the house.
 * The rooms are from a film its owner's guest made there; sizes and what lies between the rooms are estimates (art/town-notes.md).
 * Nobody can walk below: the only floor in this house is the second one, and the door in the street leads straight up.
 */
import { OX, OY } from './size.js';
import type { Pt, Seat, Table } from './world.js';

export const HOUSE_ID = 'w1046995284';
/** Front left, front right, back right, back left, in metres from Prolet. */
export const CORNERS: Pt[] = [[-111, -56], [-101, -57], [-102, -69], [-113, -67]];
/** How far the house is turned, in radians. */
export const TURN = Math.atan2(1, 10);
const C = Math.cos(TURN), S = Math.sin(TURN), [AX, AY] = CORNERS[0];
export const out = (u: number, v: number): Pt => [AX + u * C - v * S, AY - u * S - v * C];
export const into = (x: number, y: number): Pt => [(x - AX) * C - (y - AY) * S, -(x - AX) * S - (y - AY) * C];

/** The ground floor above the floor of Prolet, the second floor and its ceiling above that. */
export const BASE = 0.652, TWO = 6.4, CEILING = 9.12;
export const WIDE = 10.05, DEEP = 11.15;
/** The bay between S0 and S1 sticks out over the pavement; one can look into it, not walk there. */
export const S0 = 2.3, S1 = WIDE - 2.3, /** the balcony goes this far into the house */ LOGGIA = 2;
/** The door in the street, where one stands in front of it, and the one upstairs. */
export const DOOR = out(5.02, -0.55), HALL = out(5.75, 4.95), TOILET = out(5.5, 6.3);

type Box = readonly [number, number, number, number]; // u0, v0, u1, v1
/** Walls: also what src/three/greenhub-inside.ts draws, from the floor to the ceiling. Openings are gaps. */
export const WALLS: Box[] = [
  [0.02, 4.5, 5.2, 4.6], [5.1, 4.6, 5.2, 7], [0.02, 6.2, 5.1, 6.3], // behind the bar, the corridor, the yellow corner
  [6.7, 4.5, 6.8, 7], [6.8, 4.5, 7.65, 4.6], [6.7, 7, 9.9, 7.1], [7.65, 0.1, 7.8, 1.05], [7.65, 1.9, 7.8, 4.6], // the other side; the balcony door is between the last two
];
/** The dark glass: the wall at the end of the corridor and the one of the meeting room, each with an open door. */
export const GLASS: Box[] = [[6.25, 6.97, 6.7, 7.03], [6.75, 7.1, 6.81, 8], [6.75, 8.95, 6.81, 11]];
export const COLUMNS: Box[] = [[4.55, 7, 4.9, 7.35], [2.75, 10.3, 3.1, 11], [2.35, 1.35, 2.6, 1.6]];
export const COUNTER: Box = [1.9, 3, 4.9, 3.75], BACK: Box = [1.4, 4.1, 4.7, 4.5];
const OUTER: Box[] = [[0, 0, S0, 0.2], [S0, -0.25, S1, 0.1], [S1, 0, WIDE, 0.12], [9.9, 0, WIDE + 0.05, DEEP], [-0.1, 0, 0.1, DEEP], [-0.1, 11, WIDE, DEEP], [7.8, LOGGIA, WIDE, LOGGIA + 0.12]];
const THINGS: Box[] = [COUNTER, BACK, [6.95, 0.35, 7.6, 0.95], [6.4, 4.7, 6.7, 6.5], [0.9, 7.85, 1.75, 8.15], [7.2, 7.1, 9, 7.4]]; // the tree, the shelf with books, the planter, the stand below the screen

/* ---------- where one sits ---------- */
export type DeskLook = 'cup' | 'low' | 'shelf' | 'sofa' | 'black' | 'green' | 'white' | 'grey' | 'long';
/** What it is, its rectangle, how high its top is, and the seats: u, v and where they look (0 out to the street, 1 west, 2 east, 3 into the house). */
export interface Desk { name: string; look: DeskLook; box: Box; top: number; seats: [number, number, 0 | 1 | 2 | 3][] }
export const DESKS: Desk[] = [
  { name: 'До прозорците 1', look: 'cup', box: [3.35, 0.4, 4.05, 1.1], top: 0.74, seats: [[3.05, 0.75, 2], [4.35, 0.75, 1], [3.7, 1.42, 0]] },
  { name: 'До прозорците 2', look: 'cup', box: [5.2, 0.4, 5.9, 1.1], top: 0.74, seats: [[4.9, 0.75, 2], [6.2, 0.75, 1], [5.55, 1.42, 0]] },
  { name: 'Високи столчиња', look: 'shelf', box: [0.7, 0.2, 2.2, 0.55], top: 1.075, seats: [[1.05, 0.88, 0], [1.8, 0.88, 0]] },
  { name: 'Фотелји', look: 'low', box: [1.15, 2.4, 1.7, 2.95], top: 0.45, seats: [[0.62, 2.1, 2], [0.62, 3.25, 2]] },
  { name: 'Балконот', look: 'sofa', box: [8.4, 1.3, 9.85, 2], top: 0.44, seats: [[8.75, 1.55, 0], [9.45, 1.55, 0]] },
  { name: 'Работна маса кај прозорецот', look: 'black', box: [3.9, 8.9, 4.8, 10.9], top: 0.75, seats: [[3.6, 9.4, 2], [3.6, 10.4, 2], [5.1, 9.4, 1], [5.1, 10.4, 1]] },
  { name: 'Долга работна маса', look: 'green', box: [0.95, 8.2, 1.75, 10.3], top: 0.75, seats: [[0.62, 8.6, 2], [0.62, 9.25, 2], [0.62, 9.9, 2], [2.05, 8.9, 1], [2.05, 9.7, 1]] },
  { name: 'Жолтиот агол', look: 'white', box: [0.6, 6.3, 1.9, 6.95], top: 0.75, seats: [[1.25, 7.25, 0]] },
  { name: 'Работна маса кај столбот', look: 'grey', box: [3, 6.3, 4.2, 6.95], top: 0.75, seats: [[3.6, 7.25, 0]] },
  { name: 'Соба за состаноци', look: 'long', box: [7.9, 8.3, 9.05, 10.5], top: 0.75, seats: [[7.6, 8.65, 2], [7.6, 9.4, 2], [7.6, 10.15, 2], [9.35, 8.65, 1], [9.35, 9.4, 1], [9.35, 10.15, 1]] },
];
const FACES = [0, -Math.PI / 2, Math.PI / 2, Math.PI];
/** The same as tables of the world; the first gets this number. */
export function hubTables(first: number): Table[] {
  return DESKS.map(({ name, look, box: [a, b, c, d], top, seats }, i) => {
    const [x, y] = out((a + c) / 2, (b + d) / 2), w = (c - a) * C + (d - b) * S, h = (d - b) * C + (c - a) * S;
    return { id: first + i, name: `Green Hub: ${name}`, x: x + OX - w / 2, y: y + OY - h / 2, w, h, tall: look === 'shelf', smoke: false, look: 'plain', cafe: 'Green Hub', turn: TURN, top, ...(look === 'sofa' && { bench: true as const }), seats: seats.map(([u, v, dir]): Seat => { const [sx, sy] = out(u, v); return { x: sx + OX, y: sy + OY, dir, a: FACES[dir] + TURN }; }) };
  });
}

/* ---------- where one can go ---------- */
/** Is this inside, the balcony too? World metres. */
export function inHub(x: number, y: number) { const [u, v] = into(x - OX, y - OY); return u > 0 && u < WIDE && v > 0 && v < DEEP; }
/** Metres above the floor of Prolet in here, or null outside. */
export const hubFloor = (x: number, y: number) => (inHub(x, y) ? BASE + TWO : null);
/** Everything one bumps into, for footprints.ts: the middle in world metres, the turn, half the width and half the depth. */
export function hubBlocks(): [number, number, number, number, number][] {
  const box = ([a, b, c, d]: Box): [number, number, number, number, number] => { const [x, y] = out((a + c) / 2, (b + d) / 2); return [x + OX, y + OY, TURN, (c - a) / 2, (d - b) / 2]; };
  return [
    ...[...OUTER, ...WALLS, ...GLASS, ...COLUMNS, ...THINGS, ...DESKS.filter((d) => d.look !== 'sofa').map((d) => d.box)].map(box),
    // The real walls, which are not quite square to each other
    ...CORNERS.map(([ax, ay], i): [number, number, number, number, number] => { const [bx, by] = CORNERS[(i + 1) % 4]; return [(ax + bx) / 2 + OX, (ay + by) / 2 + OY, Math.atan2(ay - by, bx - ax), Math.hypot(bx - ax, by - ay) / 2, 0.04]; }),
  ];
}
