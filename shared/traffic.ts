/**
 * Cars that drive around town by themselves. Their ways are closed loops along the real streets, on the right-hand side;
 * the server moves them (server/traffic.ts), browsers only show them. Metres from Prolet, turned into map tiles at the end.
 */
import { spot } from './paunov.js';
import { colorOf, MODEL_IDS, PAINTS, parkedCars, PATROL, POLICE, type Car } from './cars.js';
import { OX, OY } from './size.js';
import { RING, ROUND } from './walk.js';
import type { Pt } from './world.js';

/** Points on a roundabout, the way traffic goes round: against the clock. Degrees as on a compass. */
const round = (c: { x: number; y: number }, r: number, from: number, by: number): Pt[] => Array.from({ length: Math.ceil(by / 15) + 1 }, (_, i, ) => { const a = ((from - Math.min(by, i * 15)) * Math.PI) / 180; return [c.x + Math.sin(a) * r, c.y - Math.cos(a) * r]; });
/** The same way, o metres further to the right of whoever drives along it. */
const right = (p: Pt[], o: number): Pt[] => p.map(([x, y], i) => { const [ax, ay] = p[Math.max(0, i - 1)], [bx, by] = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1; return [x - ((by - ay) / l) * o, y + ((bx - ax) / l) * o]; });
const back = (p: Pt[]) => [...p].reverse();

const KEJ: Pt[] = [[62, 61], [66, 57], [67, 40], [64, 28], [53, -9], [46, -41], [38, -75], [32, -105], [30, -116], [7, -155], [-12, -186], [-70, -284]];
const TITO: Pt[] = [[-112, -282], [-105, -270], [-98, -255], [-92, -240], [-89, -230], [-79.5, -190], [-73.5, -161], [-63.5, -114]], DOWN: Pt[] = [[-51.5, -62], [-46.5, -41], [-43.5, -23], [-41.5, -4], [-41.5, 12], [-42.5, 26], [-45.5, 44], [-48.5, 61]];
const EAST: Pt[] = [[-45, 78], [-23, 78], [-2, 79], [15, 79], [43, 78], [50, 79]], WEST: Pt[] = [[52, 69], [44, 70], [-2, 70], [-9, 70], [-21, 69], [-43, 69]];
const R1 = 13.2, R2 = 10;
/** Around the centre; along the river there and back; and out to the west and back. */
export const WAYS: Pt[][] = [
  [...right(TITO.slice(0, 5), 1.8), ...right(TITO.slice(5), -1.2), ...DOWN, ...round(ROUND, R2, 20, 250), ...EAST, ...round(RING, R1, 245, 215), ...right(KEJ, 1.05), [-80, -293.5], [-100, -293], [-114, -291.5]],
  [...round(RING, R1, 330, 300), ...right(KEJ, 1.05), [-78, -300], [-86.5, -309], [-88, -313], [-90.5, -314.5], [-92, -312], [-87, -305], [-77.5, -293], ...right(back(KEJ), 1.5)],
  [...round(ROUND, R2, 235, 105), ...EAST, ...round(RING, R1, 245, 310), ...WEST, ...round(ROUND, R2, 70, 110), [-85, 70], [-103, 70], [-246, 70], [-258, 69.5], [-262, 72], [-258, 74.2], [-246, 75], [-104, 76], [-94, 77], [-85, 80]],
];
/** How many drive on each. */
export const HOW_MANY = [7, 3, 4];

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
export const isTraffic = (id: number) => id >= FIRST;
/** Which way each of them takes, and where on it it begins. */
export const DRIVERS = HOW_MANY.flatMap((n, way) => Array.from({ length: n }, (_, i) => ({ way, at: Math.floor((i * ways[way].n) / n) })));
/** The town's second patrol car, next to the first one until somebody speeds: see server/patrol.ts. Nobody else drives it. */
export const CHASER = FIRST + DRIVERS.length;
const [HX, HY] = spot(24, -10.2);
export const townCars = (): Car[] => [...parkedCars(), ...DRIVERS.map(({ way, at }, i) => ({ id: FIRST + i, x: ways[way].x[at], y: ways[way].y[at], a: ways[way].a[at], v: 0, color: colorOf(MODEL_IDS[(i * 3) % MODEL_IDS.length], (i * 4 + 1) % PAINTS.length), at: 0 })), { id: CHASER, x: OX + HX, y: OY + HY, a: PATROL.a, v: 0, color: POLICE, at: 0 }];
/** Is this spot in the way of the traffic? */
export const inTheWay = (x: number, y: number) => ways.some((w) => w.x.some((px, i) => Math.abs(px - x) < 1.7 && Math.hypot(px - x, w.y[i] - y) < 1.7));
