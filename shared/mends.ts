/**
 * What was missing between the drawn streets: the earth road up the hill above the park, the lane between ул. Димитар Влахов and the
 * street below it, stairs and footpaths, a few sheds. Everything is measured (mends-data.ts) and only laid where there was grass.
 */
import { eastLook } from './east.js';
import { DIRT, FLIGHTS, LANES, OVER_RAILS, RAILSIDE, SHEDS, SWAPPED, WALKS, ZEBRAS } from './mends-data.js';
import { westLook } from './west.js';
import type { Look } from './looks.js';
import type { Pt } from './world.js';

const GRAVEL = 1, CONCRETE = 3;
/** Width, kind of ground, line: kerbs first, asphalt last. */
export const MENDS: [number, number, Pt[]][] = [
  ...LANES.map(([w, p]): [number, number, Pt[]] => [w + 1.8, CONCRETE, p]), ...WALKS.map(([w, p]): [number, number, Pt[]] => [w, CONCRETE, p]), ...FLIGHTS.map(([w, p]): [number, number, Pt[]] => [w, CONCRETE, p]), ...[...DIRT, RAILSIDE, OVER_RAILS].map(([w, p]): [number, number, Pt[]] => [w, GRAVEL, p]),
];
/** Asphalt goes over its own kerb, too. */
export const MEND_LANES: [number, Pt[]][] = LANES.map(([w, p]) => [w, p]);
/** Bare gravel, seen from above: the cleared building site beside Cacao Libre on ул. 22ри Октомври, and the strip between the street and the railway. Only over grass. */
export const YARDS: Pt[][] = [
  [[-134, -36.5], [-125.5, -33], [-124.8, -15], [-139, -3], [-153, -9.5], [-162.5, -0.8], [-168, 8], [-178, 3], [-168.5, -10.5], [-152, -26]],
  [[352, 308], [433, 319], [500, 332.5], [545, 343], [540, 357], [485, 349.5], [433, 340.5], [356, 327.5], [346, 320]],
];
/** Paved from wall to wall, only over grass: the block between ул. Скопска and ул. Пере Тошев, the strip in front of the fitness centre south of it, shop fronts on ул. Тодосија Паунов. */
export const PAVES: Pt[][] = [
  [[-686, 80], [-671.7, 74.2], [-648.3, 62.5], [-623.3, 55], [-591.7, 45], [-575, 85], [-567.5, 111.7], [-564.2, 134.2], [-565, 146.7], [-569.7, 155], [-677.5, 158.7]],
  [[-662, 176.5], [-660, 176.5], [-654.5, 237], [-659.5, 237]],
  [[503.5, 315.5], [545, 317], [545, 321], [503.5, 321]],
  [[350.5, 274], [365.5, 280], [379, 285], [377, 291.5], [362, 288], [347, 283.5]],
  // The shops in the bend where Димитар Влахов meets the quay, and the strip along the offices across
  [[-226, -348.2], [-216.6, -355.5], [-207.6, -362.2], [-201.5, -369.7], [-197.1, -377.2], [-195.2, -388.7], [-195.5, -396.8], [-197.9, -405.5], [-192, -407], [-190.5, -397], [-190, -388], [-191.5, -375], [-196.5, -366.5], [-203, -358.5], [-212, -349], [-222, -345]],
  [[-205.9, -349.8], [-187.7, -363.8], [-191, -368.5], [-210.5, -354]],
];
/** Made-up houses where measured ones stand. */
export const GONE = new Set(['e146', 'e568', 'e2722', 'e2723', 'e566', 'e2287', 'e3746', 'e1361', 'e1362', 'e1360', 'e1384', 'e2310', 'e208']);
export const MEND_HOUSES: [string, Pt[]][] = [...SHEDS, ...SWAPPED];

/** The low houses round the yard on 9ти Мај: crumbling plaster, brown wood, old tiles. Seen from the street. */
const OLD = (wall: string, front: number[], more: Partial<Look> = {}): Look => ({ floors: 1, low: 2.8, bay: 3.4, wall, plinth: '#8d8272', trim: '#a08f74', frame: '#5e4632', front, up: '.', ground: 'w.Dw', side: '.w', yard: '.w', roof: 'hip', tiles: '#a2553c', chimneys: 1, ac: 0, ...more });
const SEEN: Record<string, Look> = {
  'maj-n': OLD('#c9b793', [30], { ground: 'w.w', chimneys: 3 }), 'maj-w': OLD('#bfa884', [300], { ground: '.w', chimneys: 0 }), 'maj-e': OLD('#c4b08c', [120], { ground: 'w.', chimneys: 0 }),
  'maj-s': OLD('#e4dfd2', [270, 180], { ground: 'w', frame: '#6b5138', chimneys: 2 }), 'maj-t': OLD('#d6cbb4', [210], { chimneys: 2 }),
  // White and a little stained, dark brown windows below a wide wooden eave
  w850503172: { ...eastLook('e9002', SWAPPED[8][1]), floors: 2, wall: '#e6e2da', frame: '#4a372c', trim: '#f2f0ea', plinth: '#7d7a74', roof: 'hip', tiles: '#b0603f', ground: 'wDw' },
  // Beige, a long balcony with a brick-red parapet
  w852078201: { ...eastLook('e9006', SWAPPED[11][1]), floors: 2, wall: '#d6cdb8', frame: '#8a6a4c', trim: '#a5503f', up: 'BwB', rail: 'solid', railing: '#a5503f', roof: 'hip', tiles: '#a8583c' },
};
export const MEND_LOOKS: Record<string, Look> = {
  ...Object.fromEntries(SHEDS.map(([id, p], i) => [id, westLook(`r${5400 + i}`, p)])),
  ...Object.fromEntries(SWAPPED.map(([id, p], i) => [id, SEEN[id] ?? (i > 14 ? OLD('#b9b2a4', [120], { low: 2.4, ground: 'g', side: '.', yard: '.', roof: 'flat', tiles: '#8f8a80', chimneys: 0 }) : eastLook(`e${9010 + i}`, p))])),
};

/** The middle of each measured crossing: walkers head for them, and the kerb is low there. */
export const ZEBRA_AT = ZEBRAS.map(([a, b, c, d]): Pt => [(a + c) / 2, (b + d) / 2]);
/** The bars of those crossings: x0, y0, x1, y1 each, 3 m long, square to the way people walk. The drawn centre and what lies around it are painted by different hands. */
export const zebraBars = (centre: boolean) => ZEBRAS.filter(([a, b, c, d]) => { const x = (a + c) / 2, y = (b + d) / 2; return (x > -368 && x < 176 && y > -350 && y < 160) === centre; }).flatMap(([a, b, c, d]) => {
  const l = Math.hypot(c - a, d - b), u = (c - a) / l, v = (d - b) / l, n = Math.max(2, Math.floor((l - 0.5) / 0.95)); return Array.from({ length: n }, (_, i): [number, number, number, number] => { const s = l / 2 + (i - (n - 1) / 2) * 0.95, x = a + u * s, y = b + v * s; return [x + v * 1.5, y - u * 1.5, x - v * 1.5, y + u * 1.5]; });
});
