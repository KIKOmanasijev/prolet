/**
 * Cars that drive around town by themselves. Their ways are closed loops along the real streets, on the right-hand side;
 * the server moves them (server/traffic.ts), browsers only show them. Metres from Prolet, turned into map tiles at the end.
 */
import { spot } from './paunov.js';
import { colorOf, EVERYDAY, PAINTS, parkedCars, PATROL, POLICE, type Car } from './cars.js';
import { STANDS, WORK_MOPED } from './moped.js';
import { OX, OY } from './size.js';
import { RING, ROUND } from './walk.js';
import { VLAHOV } from './innoverse.js';
import { FROM_RING, TO_RING, WEST_RING } from './vlahov.js';
import type { Pt } from './world.js';

/** Points on a roundabout, the way traffic goes round: against the clock. Degrees as on a compass. */
const round = (c: { x: number; y: number }, r: number, from: number, by: number): Pt[] => Array.from({ length: Math.ceil(by / 15) + 1 }, (_, i, ) => { const a = ((from - Math.min(by, i * 15)) * Math.PI) / 180; return [c.x + Math.sin(a) * r, c.y - Math.cos(a) * r]; });
/** The same way, o metres further to the right of whoever drives along it. */
const right = (p: Pt[], o: number): Pt[] => p.map(([x, y], i) => { const [ax, ay] = p[Math.max(0, i - 1)], [bx, by] = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1; return [x - ((by - ay) / l) * o, y + ((bx - ax) / l) * o]; });

// Out of the roundabout by its eastern branch: the western one is only for those who come in
const KEJ: Pt[] = [[75.2, 57], [71, 51], [68.6, 46.5], [66.8, 41], [64, 28], [53, -9], [46, -41], [38, -75], [32, -105], [30, -116], [7, -155], [-12, -186], [-70, -284]];
const TITO: Pt[] = [[-112, -282], [-105, -270], [-96.4, -255], [-89.8, -240], [-86.4, -229], [-77.6, -190], [-73.5, -161], [-63.5, -114]], DOWN: Pt[] = [[-51.5, -62], [-46.5, -41], [-43.5, -23], [-41.5, -4], [-41.5, 12], [-42.5, 26], [-45.5, 44], [-48.5, 61]];
const EAST: Pt[] = [[-45, 78], [-23, 78], [-2, 79], [15, 79], [43, 78], [50, 79]], WEST: Pt[] = [[52, 69], [44, 70], [-2, 70], [-9, 70], [-21, 69], [-43, 69]];
const R1 = 13.2, R2 = 10, R3 = 9.4;
/** Around the centre: up along the park and the river, where the street is one-way, and down on the other bank; and out to the west and back. */
export const WAYS: Pt[][] = [
  [...right(TITO.slice(0, 5), 1.8), ...right(TITO.slice(5), -1.2), ...DOWN, ...round(ROUND, R2, 20, 250), ...EAST, ...round(RING, R1, 245, 215), ...right(KEJ, 1.05), [-80, -293.5], [-100, -293], [-114, -291.5]],
  [...round(ROUND, R2, 235, 105), ...EAST, ...round(RING, R1, 245, 310), ...WEST, ...round(ROUND, R2, 70, 110), [-85, 70.4], [-103, 70.9], [-236, 70.9], ...TO_RING, ...round(WEST_RING, R3, 50, 300), ...FROM_RING, [-236, 75.9], [-118, 75.9], [-104, 76.2], [-94, 77.2], [-85, 80]],
  // Over the bridge at Стоковната and down ул. Димитар Влахов, which is one-way, around its roundabout and back along the boulevard
  [...VLAHOV.slice(0, -1), ...round(WEST_RING, R3, 350, 240), ...FROM_RING, [-236, 75.9], [-118, 75.9], [-104, 76.2], [-94, 77.2], [-85, 80], ...round(ROUND, R2, 235, 105), ...EAST, ...round(RING, R1, 245, 215), ...right(KEJ, 1.05), [-80, -293.5], [-100, -293], [-121, -294.6], [-134, -296.7], [-167, -297.2], [-208, -297.2], [-226, -297.4], [-230, -290], [-232, -226], [-233, -172]],
];
/** How many drive on each. */
export const HOW_MANY = [9, 5, 6];

export interface Way { /** a point every metre, and which way the road goes there */ x: number[]; y: number[]; a: number[]; n: number }
function smooth(p: Pt[]): Way {
  let q = p;
  for (let k = 0; k < 3; k++) q = q.flatMap((a, i) => { const b = q[(i + 1) % q.length]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]] as Pt[]; });
  const x: number[] = [], y: number[] = []; let rest = 0;
  q.forEach((a, i) => { const b = q[(i + 1) % q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; rest < l; rest++) { x.push(OX + a[0] + ((b[0] - a[0]) * rest) / l); y.push(OY + a[1] + ((b[1] - a[1]) * rest) / l); } rest -= l; });
  const n = x.length, a = x.map((_, i) => { const b = (i + 2) % n, c = (i - 2 + n) % n; return (Math.atan2(x[b] - x[c], -(y[b] - y[c])) + 2 * Math.PI) % (2 * Math.PI); });
  return { x, y, a, n };
}
export const ways = WAYS.map(smooth);

/** The first number of a car that drives by itself. */
export const FIRST = parkedCars().length;
export const isTraffic = (id: number) => id >= FIRST && id <= CHASER;
/** Which way each of them takes, and where on it it begins; shifted so that nobody begins inside somebody else. */
export const DRIVERS = HOW_MANY.flatMap((n, way) => Array.from({ length: n }, (_, i) => ({ way, at: Math.floor((i * ways[way].n) / n) + [0, 30, 35][way] })));
/** The town's second patrol car, next to the first one until somebody speeds: see server/patrol.ts. Nobody else drives it. */
export const CHASER = FIRST + DRIVERS.length;
const [HX, HY] = spot(24, -10.2);
export const townCars = (): Car[] => [...parkedCars(), ...DRIVERS.map(({ way, at }, i) => ({ id: FIRST + i, x: ways[way].x[at], y: ways[way].y[at], a: ways[way].a[at], v: 0, color: colorOf(EVERYDAY[(i * 3) % EVERYDAY.length], (i * 4 + 1) % PAINTS.length), at: 0 })), { id: CHASER, x: OX + HX, y: OY + HY, a: PATROL.a, v: 0, color: POLICE, at: 0 }, ...STANDS.map((s, i) => ({ id: CHASER + 1 + i, ...s, v: 0, color: WORK_MOPED, at: 0 }))];
/** Is this spot in the way of the traffic? */
export const inTheWay = (x: number, y: number) => ways.some((w) => w.x.some((px, i) => Math.abs(px - x) < 1.7 && Math.hypot(px - x, w.y[i] - y) < 1.7));
