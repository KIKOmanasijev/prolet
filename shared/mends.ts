/**
 * What was missing between the drawn streets: the earth road up the hill above the park, the lane between ул. Димитар Влахов and the
 * street below it, stairs and footpaths, a few sheds. Everything is measured (mends-data.ts) and only laid where there was grass.
 */
import { DIRT, FLIGHTS, LANES, SHEDS, WALKS } from './mends-data.js';
import { westLook } from './west.js';
import type { Look } from './looks.js';
import type { Pt } from './world.js';

const GRAVEL = 1, CONCRETE = 3;
/** Width, kind of ground, line: kerbs first, asphalt last. */
export const MENDS: [number, number, Pt[]][] = [
  ...LANES.map(([w, p]): [number, number, Pt[]] => [w + 1.8, CONCRETE, p]), ...WALKS.map(([w, p]): [number, number, Pt[]] => [w, CONCRETE, p]), ...FLIGHTS.map(([w, p]): [number, number, Pt[]] => [w, CONCRETE, p]), ...DIRT.map(([w, p]): [number, number, Pt[]] => [w, GRAVEL, p]),
];
/** Asphalt goes over its own kerb, too. */
export const MEND_LANES: [number, Pt[]][] = LANES.map(([w, p]) => [w, p]);
export const MEND_HOUSES: [string, Pt[]][] = SHEDS;
export const MEND_LOOKS: Record<string, Look> = Object.fromEntries(SHEDS.map(([id, p], i) => [id, westLook(`r${5400 + i}`, p)]));
