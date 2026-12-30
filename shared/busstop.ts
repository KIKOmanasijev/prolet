/**
 * What waits at the bus station: a taxi full of stickers on the street in front of the shops, its driver smoking beside it, neither ever
 * leaves; and the shelter with the timetable in the yard behind the shops. The yard itself is BUS_YARD in south.ts.
 */
import { spot } from './paunov.js';
import { OX, OY } from './size.js';

const at = (s: number, o: number) => { const [x, y] = spot(s, o); return { x: x + OX, y: y + OY }; };
/** The way the street runs there, seen from above: 0 north, π/2 east. */
const ALONG = Math.PI - Math.atan2(0.685, 0.7285);
export const TAXI_AT = { ...at(146, -10.2), a: ALONG };
/** angle: the way he looks, 0 south, π/2 east. */
export const DRIVER_AT = { ...at(149, -10.6), angle: Math.PI - ALONG };
/** Where the shelter stands: along the street, and to its right. */
export const SHELTER = { from: 144, to: 147.3, front: -45.5, back: -46.9 };
/** Spots nobody can walk or drive through. */
export const STANDS = [
  ...[-1.8, -0.9, 0, 0.9, 1.8].flatMap((s) => [-0.6, 0.6].map((o) => at(146 + s, -10.2 + o))), at(149, -10.6),
  ...[144, 145, 146, 147].flatMap((s) => [-45.7, -46.4].map((o) => at(s, o))),
];
