/**
 * The bus station, at the last corner of ул. Тодосија Паунов one can walk to: the real one stands about 80 metres further on, past the edge
 * of the map. A taxi full of stickers waits in front of it, and its driver smokes in front of the taxi. Neither ever leaves.
 */
import { spot } from './paunov.js';
import { OX, OY } from './size.js';

const at = (s: number, o: number) => { const [x, y] = spot(s, o); return { x: x + OX, y: y + OY }; };
/** The way the street runs there, seen from above: 0 north, π/2 east. */
const ALONG = Math.PI - Math.atan2(0.685, 0.7285);
export const TAXI_AT = { ...at(70, -10.2), a: ALONG };
/** angle: the way he looks, 0 south, π/2 east. */
export const DRIVER_AT = { ...at(73, -10.6), angle: Math.PI - ALONG };
/** Where the shelter stands: along the street, and to its right. */
export const SHELTER = { from: 75, to: 78.3, front: -12.7, back: -14.1 };
/** Spots nobody can walk or drive through. */
export const STANDS = [
  ...[-1.8, -0.9, 0, 0.9, 1.8].flatMap((s) => [-0.6, 0.6].map((o) => at(70 + s, -10.2 + o))), at(73, -10.6),
  ...[75, 76, 77, 78].flatMap((s) => [-12.9, -13.6].map((o) => at(s, o))),
];
