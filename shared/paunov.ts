/**
 * ул. Тодосија Паунов past the police station: a piece of street that sticks out of the edge of the town.
 * Outlines and lines: OpenStreetMap (© OpenStreetMap contributors, ODbL), metres from Prolet. What was seen, listed or
 * guessed about every house is in art/town-notes.md; looks.ts describes them under the same names.
 */
import { EDGE, OX, OY } from './size.js';
import type { Pt, Prop } from './world.js';

/** The middle of the northbound carriageway leaves (106, 96) in this direction; o: metres to its right, towards the shops. */
const U: Pt = [0.685, 0.7285];
export const spot = (s: number, o: number): Pt => [106 + U[0] * s + U[1] * o, 96 + U[1] * s - U[0] * o];
/** On the street or in one of its houses, with room for a crown. */
export const onStreet = (x: number, y: number) => { const s = (x - 106) * U[0] + (y - 96) * U[1], o = (x - 106) * U[1] - (y - 96) * U[0]; return s > 0 && s < 175 && o > -46 && o < 30; };
/** Can one walk here? The town, and the street with the police station; the rest is only there to be seen. */
export const open = (x: number, y: number) => { if (x < EDGE.x && y < EDGE.y) return true; const s = (x - 106) * U[0] + (y - 96) * U[1], o = (x - 106) * U[1] - (y - 96) * U[0]; return s > -12 && s < 82 && o > -47 && o < 12; };
/** The carriageways with their rows of parked cars, and the pavements: from, to (metres to the right), how wide. */
export const LANES: [number, number][] = [[-7.65, 7.5], [0.9, 6.8]], SIDES: [number, number][] = [[-14.6, 7], [7.8, 7]];
/** The cars that are always parked there: along the street, to the right. The first one, in front of the station, belongs to the police. */
export const ROWS: [number, number][] = [...[34, 39.5, 45, 51, 62].map((s): [number, number] => [s, -10.2]), ...[17, 22.3, 27.5, 33, 38.6, 44, 49.6, 55, 60.5, 66].map((s): [number, number] => [s, 3.1])];
export const POSTS = [14, 45, 78, 108];
/** Between the carriageways: a raised bed behind a low wall of stacked concrete. */
export const BED = { from: -4.5, to: 121, mid: -3.2, half: 0.75 };

export const BEYOND: [string, Pt[]][] = [
  // East side, from the roundabout on
  ['w853817511', [[125, 101.9], [137.6, 92.1], [129.4, 83.9], [117.2, 93.2]]],
  ['w853817515', [[134.2, 112.4], [146.7, 102.1], [137.6, 92.1], [125, 101.9]]],
  ['w853817509', [[135.6, 114.6], [145.4, 124], [153, 116.7], [144, 106.9]]],
  ['w853817510', [[153, 116.7], [164.9, 128.3], [156.1, 136], [145.4, 124]]],
  ['w853817507', [[163.3, 142.2], [170.9, 135.4], [164.9, 128.3], [156.1, 136]]],
  ['w853817508', [[163.3, 142.2], [168.9, 147.6], [175.9, 140.8], [170.9, 135.4]]],
  ['w853817506', [[186.4, 146.6], [177.5, 155.1], [168.9, 147.6], [175.9, 140.8], [178, 138.9]]],
  ['w853817505', [[195.9, 161.7], [192, 165.2], [188.5, 162.5], [185.7, 166], [179, 159.1], [186, 152.2]]],
  ['idnina', [[185.9, 166.2], [191.7, 172.4], [196.5, 168], [192.2, 165.4], [188.6, 162.8]]], // seen on photos, not in OpenStreetMap
  // West side, behind the car park and the maples
  ['w849618792', [[143.7, 160.8], [133.2, 150.5], [125.4, 157.1], [136.2, 168.2]]],
  ['w849618790', [[152.9, 184.5], [160.6, 177.7], [147.1, 164], [139.4, 171.4]]],
  ['w849618791', [[178.1, 196.4], [165.5, 183.1], [157.4, 190.4], [170.7, 203.5]]],
];

const at = (kind: 'tree' | 'bush', s: number, o: number, v: number): Prop => { const [x, y] = spot(s, o); return { kind, x: x + OX, y: y + OY + 0.45, v }; };
/** Lindens and maples along the shops, maples in front of the police and behind the parked cars, shrubs in the bed. */
export const GREEN: Prop[] = [
  ...[12, 20, 29, 37, 47, 56, 72, 82, 97, 106].map((s, i) => at('tree', s, 5.6, i % 3 === 1 ? 2 : i === 6 ? 3 : 0)),
  ...[36.6, 54, 62, 71, 79, 88].map((s, i) => at('tree', s, -14.4, i % 2 ? 0 : 2)),
  ...[-2, 0.5, 3, 11, 12.6, 24, 26, 41, 43, 44.6, 46.2, 48, 58, 60].map((s, i) => at('bush', s, BED.mid, i % 4)),
];
