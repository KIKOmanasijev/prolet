/**
 * ул. Тодосија Паунов behind the police station: past the bus station and the railway station, Лукоил, the gym and
 * Autowelt to the school at its end, and the way to the rice factory. Streets, pavements, car parks, fences, trees.
 * Middles of the streets and outlines: OpenStreetMap (© OpenStreetMap contributors, ODbL), metres from Prolet.
 * What was seen in the street pictures of June 2026, and what is a guess, is in art/town-notes.md.
 * Everything here is lines and shapes: the walls of the game, the 3D view and the view from above are all made from them.
 */
import { AROUND } from './around-data.js';
import { gymTables, OUTLINE } from './gym.js';
import { DOWN2, KAREV_SOUTH_CABINS, KAREV_SOUTH_CROSSINGS, KAREV_SOUTH_HOUSES, KAREV_SOUTH_LAWNS, KAREV_SOUTH_PINS, KAREV_SOUTH_PLACES, karevSouthFences, karevSouthLamps, karevSouthTrees, layKarevSouth, MAK_CANOPY, RAILS_WEST, UP2 } from './karev-south.js';
import { KAREV_CABINS, KAREV_CROSSINGS, KAREV_HOUSES, KAREV_LAWNS, KAREV_PINS, KAREV_PLACES, karevFences, karevLamps, karevTrees, layKarev, openKarev } from './karev.js';
import { E1, EAST, MAK, makLocal, PEACH, APPROACH, TRACK, ORCHARD } from './paunov-east.js';
import { MARKET_LOT } from './market.js';
import { inSeam, laySeams, openSeam, SEAM_CARS, SEAM_HOUSES, SEAM_LAMP_POSTS, SEAM_LAWNS, SEAM_PINS, SEAM_PLACES, SEAM_PLANTS, seamFences } from './seams.js';
import { FIELD_CABINS, FIELD_CARS, FIELD_FENCES, FIELD_HOUSES, FIELD_LAWNS, FIELD_PINS, FIELD_PLACES, FIELD_ROAD, FIELD_TREES, fieldSolid, inFields, layFields } from './fields.js';
import { UPPER_CABINS, UPPER_CARS, UPPER_FENCES, UPPER_HOUSES, UPPER_LAMP_POSTS, UPPER_LAWNS, UPPER_PINS, UPPER_PLACES, UPPER_ROAD, UPPER_TREES, upperLines, upperSolid } from './upper.js';
import { inWest, layWest, layWestMouths, RAIL_WEST, WEST_CABINS, WEST_CANOPIES, WEST_CARS, WEST_HOUSES, WEST_LAMP_POSTS, WEST_LAWNS, WEST_PINS, WEST_PLACES, WEST_TREES, westFences, westLines, westSolid } from './west.js';
import { EAST_CARS, EAST_HOUSES, EAST_LAMP_POSTS, EAST_PINS, EAST_PLACES, EAST_TREES, eastFences, eastLawns, gates, inEast, layEast, layEastMouths, offEast } from './east.js';
import { inNorth, layNorth, NORTH_BOX, NORTH_CABINS, NORTH_CROSSINGS, NORTH_DASHES, NORTH_FLAGS, NORTH_HOUSES, NORTH_LAWNS, NORTH_PINS, NORTH_PLACES, northBenches, northCars, northFences, northLamps, northTrees, stallTops } from './north.js';
import { spot } from './paunov.js';
import { pitSpot, STEP } from './pit.js';
import { H, OX, OY, TOWN, TX, TY, W } from './size.js';
import { SURVEYED } from './south-houses.js';
import type { PropKind, Pt } from './world.js';

/* The kinds of ground, by their number in T of world.ts: that file needs this one before its own list is there. */
const GRASS = 0, GRAVEL = 1, PAVER = 2, CONCRETE = 3, ROAD = 4, SAND = 8, PLAZA = 15, COURT = 16, BUILDING = 12, FLOOR = 10;

/* ---------- lines ---------- */

/** A line beside this one, o metres to the right of it. */
export function beside(p: Pt[], o: number): Pt[] {
  return p.map(([x, y], i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], n = (q: Pt, r: Pt) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; };
    const u = i ? n(a, [x, y]) : n([x, y], b), v = i < p.length - 1 ? n([x, y], b) : n(a, [x, y]), m = [u[0] + v[0], u[1] + v[1]], k = o / Math.max(0.5, (m[0] * u[0] + m[1] * u[1])); return [x + m[0] * k, y + m[1] * k];
  });
}
const long = (p: Pt[]) => p.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
export { long as lengthOf };
/** The spot s metres along a line and o to the right of it, and the direction there. */
export function along(p: Pt[], s: number, o = 0): { x: number; y: number; ux: number; uy: number } {
  for (let i = 1; ; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], l = Math.hypot(bx - ax, by - ay); if (s <= l || i === p.length - 1) { const ux = (bx - ax) / l, uy = (by - ay) / l; return { x: ax + ux * s - uy * o, y: ay + uy * s + ux * o, ux, uy }; } s -= l; }
}
const at = (p: Pt[], s: number, o = 0): Pt => { const q = along(p, s, o); return [q.x, q.y]; };
/** The part of a line between two lengths. */
export function part(p: Pt[], s0: number, s1: number): Pt[] { const out: Pt[] = [at(p, s0)]; let run = 0; for (let i = 1; i < p.length; i++) { run += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (run > s0 + 0.5 && run < s1 - 0.5) out.push(p[i]); } out.push(at(p, s1)); return out; }
/** A plot beside a street, from s0 to s1 and from o0 to o1. */
export const plot = (p: Pt[], s0: number, s1: number, o0: number, o1: number): Pt[] => { const a = at(p, s0, o0), b = at(p, s1, o0), c = at(p, s1, o1), d = at(p, s0, o1); return o1 > o0 ? [a, b, c, d] : [d, c, b, a]; };

/** The street between its roundabouts, along the middle, from the town outwards; the carriageways are MID to either side. */
export const B: Pt[] = [[264, 261], [294, 277], [320, 287], [351, 294], [408, 307], [512.5, 330.5], [528, 332], [547, 330]];
export const C: Pt[] = [[567, 327], [579, 317.5], [596, 305], [650, 266.5], [689, 239.5], [770, 182], [854, 121.5], [888, 106.5], [899, 100.5]];
export const D: Pt[] = [[926, 96.8], [937, 98.5], [957, 101], [980, 103.6], [986, 104.2]];
export { E1 };
export const E2: Pt[] = [[1404, 159.6], [1500, 170.5], [1741, 199], [1834, 211], [1914, 221]];
/** Behind the last fork: the two carriageways lie apart, then one street up to the end of the map. */
export const SOUTHWARD: Pt[] = [[1910, 224], [1954, 230.5], [1985, 234], [2011, 234], [2039, 231], [2065, 224], [2092, 213], EAST[0]], NORTHWARD: Pt[] = [EAST[0], [2092, 197], [2035, 215], [2016, 219], [1999, 221], [1972, 221.5], [1910, 218]];
export const F = EAST;
export const frontage = (u: number, o: number) => at(F, PEACH+u,o);
export const peachCar = along(F, PEACH-11, -10.7);
export const approach: Pt[] = [[2092,205],EAST[0]];
const end = long(F);
export const vineRows = Array.from({length:7},(_,i)=>TRACK+3.1+i*2.85);
export const farmGate = [at(F,TRACK-15,-7),at(F,TRACK-10.4,-7)];
export const orchardPoles = [APPROACH+4,TRACK+4,PEACH,232,264,298,end-1].map(s=>at(F,s,6.3));
export const stationParking = [[230,-19],[287.3,14.1]].map(([s,o])=>{
  const {x,y,ux,uy}=along(E1,s,o);
  return {x,y,a:o>0 ? Math.atan2(uy,ux) : Math.atan2(ux,-uy)};
});
const forecourt = plot(E1, 284, 325, 8, 17);
export const PEACH_FENCE: Pt[] = [frontage(-8,-7),frontage(6,-7)];
const MID = 4, WIDE = 6.7;
/** x, y, radius of the lawn, outer edge of the road. */
export const RINGS: [number, number, number, number][] = [[249.5, 254, 8.4, 15.6], [557.5, 328.3, 5.6, 12.6], [911.5, 95, 11.8, 19.2], [995, 104.6, 5.8, 13], [1396, 158.4, 4.8, 11.6]];
/** From the edge of the drawn town to the first roundabout. */
const A: Pt[] = [spot(80, -3.25), spot(118, -3.25), [197.5, 197.2], [225, 227.4], [240, 243.6]], SOUTH0 = beside(A, 4.35), NORTH0 = beside(A, -4.25);

/** Streets that begin here: width, line. */
export const SIDE_STREETS: [number, Pt[]][] = [
  // Junction at the east end of the school fence, OSM way 183877793.
  [4.8, [[2243.9,119.9],[2241.4,116.4],[2238,111.9],[2238.6,109.6]]],
  [6, [[193, 187], [196, 179], [217, 122], [228, 95], [236, 72]]], // 9ти Мај
  [5, [[213, 181], [255, 215.5], [297, 246], [330, 271], [325, 280]]], [4, [[206, 190], [213, 181]]],
  [6, [[242, 262], [239, 268], [225, 272], [193, 267], [170, 261]]], [6, [[239, 268], [257, 277], [278, 289], [298, 300], [326, 307]]], // to the railway station
  [6, [[410, 304], [411, 295], [405, 269], [395, 250], [380, 237], [330, 205]]], [5, [[380, 237], [401, 207], [444, 148]]], // Плачковица, Гошо Викентиев
  [5, [[546, 322], [534, 296], [512, 284], [512, 251]]], [5, [[609, 293], [587, 263], [566, 273]]],
  [6, [[689, 237], [651, 185], [630, 154], [613, 133], [590, 107]]], [5, [[719, 141], [651, 185], [598, 219], [554, 242]]], // Крсте Мисирков, Пролетерски Бригади
  [5.5, [[852, 119], [850, 117], [831, 101], [796, 71], [774, 51]]], // Евлија Челебија
  [6, [[902, 82], [897, 68], [882, 56], [859, 41]]], [5, [[915, 78], [897, 68]]], // Киро Кикенски
  [6, [[995, 94], [1000, 75], [1015, 58], [1027, 47], [1048, 28]]], // Македонска
  [6, [[954.8, 108], [959.5, 117], [966.5, 126], [970.4, 137], [972, 147], [973.2, 161], [967, 188], [964.5, 215]]], // to Стокомак: past the wall of the fuel station, then along the halls
  [6, [[1087, 118], [1087, 126], [1088.5, 200]]], [5, [[1167, 127], [1168, 119], [1172, 92]]], [5, [[1122, 87], [1157, 92], [1172, 92], [1303, 108], [1357, 114], [1406, 122]]],
  [7, [[1397, 157], [1402, 141], [1406, 122], [1409, 102], [1412, 72]]], [5, [[1406, 122], [1420, 123], [1433, 122], [1458, 110], [1487, 97]]], // Солунска, Кирил З'мбов
  [5, [[1334, 150], [1339, 166], [1346, 178], [1364, 183], [1397, 181], [1419, 181.5], [1452, 185.5], [1484, 191.5]]], [5, [[1417, 182], [1416, 201], [1411.5, 240]]],
  [5, [[1741, 199], [1740, 178], [1737, 172], [1682, 156]]], [5, [[1807, 207], [1811, 189], [1816, 163], [1812, 150], [1763, 137], [1757, 142], [1753, 172], [1740, 173]]], [4.5, [[1834, 211], [1837, 194], [1844, 191], [1896, 197], [1933, 201], [1947, 200]]],
  [6, [[2135, 183], [2135, 159], [2134.5, 149], [2137, 122], [2143, 118], [2154, 117], [2233, 112], [2241, 113], [2244, 119]]], [5, [[2135, 149], [2077, 152]]], [5, [[2154, 117], [2170, 103], [2184, 97]]], // the drive of the school
  [4, [[1080, 139], [1088, 140]]], [4, [[1150, 126], [1149, 140]]], [3, [[842, 109], [858, 98]]],
];
/** The bus station behind Нова Трговија, from satellite pictures: a passage through the row of shops, a long roof on posts, buses. Buses and vans: x, y, heading in degrees, length. */
const behind = (t: number, n: number): Pt => [169.9 + 0.702 * t - 0.712 * n, 204.8 + 0.712 * t + 0.702 * n];
export const BUS_YARD: { passage: Pt[]; roof: Pt[]; posts: Pt[]; buses: [number, number, number, number][] } = {
  passage: [[188.85, 224.02], [191.1, 226.3], [198.5, 219], [196.37, 216.62]], roof: [[141, 211.6], [151, 212.4], [150, 236.6], [141, 236.6]],
  posts: [213.5, 219, 224.5, 230, 235.5].flatMap((y): Pt[] => [[142.4, y], [147.6, y]]),
  buses: [[154.6, 221, 90, 10.5], [154.6, 227, 90, 10.5], [154.6, 233, 90, 10.5], ...[6, 9.7, 13.4, 17.1, 20.8].map((t): [number, number, number, number] => [...behind(t, 5.2), 225, 8]), [155, 212.4, 0, 5.6], [160.4, 212.4, 0, 5.6]],
};
/** Car parks and drives of asphalt, forecourts of paving stones, gravel. */
const LUKOIL_YARD: Pt[] = [[892.7, 119.5], [894, 113], [905, 111], [907.6, 114.6], [927.8, 110.3], [948.6, 110.6], [950, 107], [958, 107], [959, 113], [952.5, 120.1], [961.9, 139.7], [951.1, 143.5], [945.3, 149.1], [939.9, 156.8], [901.9, 147.9], [898.7, 139.1]];
const MAK_REAR: Pt[] = [[1222,162],[1258,172]];
const LOTS: [number, Pt[]][] = [
  [PAVER, MARKET_LOT], // the green market
  [CONCRETE, [[196, 206], [203, 212], [238, 250], [236, 262], [226, 268], [200, 264], [200, 246]]], // in front of Жито and Admiral: all paving stones, as far as the kerb
  [ROAD, [[150, 209], [163, 204.6], [170.5, 204.6], [191, 226.4], [189.4, 244], [177, 242.4], [175.4, 257.6], [172, 264], [163, 262], [158, 250], [150, 240]]], [CONCRETE, [[139.4, 210], [151.4, 210], [151.4, 238.4], [139.4, 238.4]]], [CONCRETE, BUS_YARD.passage], // the bus station
  [CONCRETE, plot(B, 60, 176, -8, -13)], [CONCRETE, plot(B, 184, 292, -8, -12.5)], // shops up to the second roundabout
  [CONCRETE, plot(C, 14, 42, -7, -13.2)], [GRAVEL, plot(C, 52, 70, -11, -26)], [CONCRETE, plot(C, 70, 140, -8, -12.2)],
  [CONCRETE, [[692, 233], [718, 214.5], [745, 195.5], [768, 179], [764, 168], [752, 166], [745, 181], [728, 192], [714, 202.5], [702, 211], [690, 219]]], [ROAD, [[716, 205], [749, 182.5], [762, 171], [765, 177.5], [738, 197], [719, 210]]], // in front of the shops beside ТехноМаркет
  [CONCRETE, plot(C, 354, 392, -8, -12.4)], [GRAVEL, [[854, 107], [880, 95], [884, 78], [866, 70], [846, 92]]],
  [ROAD, LUKOIL_YARD], [CONCRETE, [[961, 113], [975.5, 115.3], [982, 115.6], [992.1, 121.6], [998.5, 121.5], [1007.8, 117.3], [1007.8, 141.7], [1006.4, 172], [1001, 167], [976, 167], [969, 164], [964.7, 140.3], [954.5, 119.9]]], // Лукоил; the gym and its car park, all of paving stones
  [GRAVEL, [[1010.5, 121.5], [1022, 123], [1023, 139.6], [1010.5, 139.4]]], [ROAD, [[1022, 123], [1082, 130], [1081, 140], [1023, 139.6]]], [CONCRETE, [[1122, 135], [1206, 145.5], [1202, 163], [1120, 152]]], // РУЕН
  [PAVER, forecourt],
  [GRAVEL, plot(E1,325,335,7.35,15)],
  [ROAD, [[1211, 134], [1246, 138.5], [1292, 145], [1287, 170], MAK_REAR[1], MAK_REAR[0]]], // Макпетрол
  [ROAD, [[1425, 171], [1488, 178.5], [1486, 213], [1455, 214.5], [1419, 211.5], [1420, 182]]], // Autowelt: the cars stand here
  [ROAD, [[1411, 128.5], [1435, 127.5], [1458, 117], [1502, 121.5], [1503, 156.5], [1412, 146]]], [CONCRETE, [[1376, 188], [1416, 194], [1415, 201], [1377, 199]]],
  [CONCRETE, [[1617, 160], [1662, 165], [1660, 180], [1615, 175]]], [ROAD, [[1687, 145], [1737, 151], [1736, 176], [1684, 170]]],
  [ROAD, [[2183, 79], [2184, 97], [2230, 96], [2229, 72]]], [CONCRETE, [[2121, 100], [2140, 100], [2138, 146], [2121, 147]]], [CONCRETE, [[2100, 208], [2118, 197.5], [2124, 212], [2108, 220]]], [CONCRETE, [[2153, 176], [2214, 142], [2215, 172], [2180, 173], [2163, 190]]], // the school; the shops across from it
  [CONCRETE, [[646, 425], [716, 428], [700, 470], [650, 466]]], [ROAD, [[505, 408.5], [655, 425.5], [655, 432], [586, 429], [576, 419.5], [505, 413]]], // Жито Ориз: the street is in fields.ts
  [GRAVEL, [[215, 303], [262, 316], [262, 321], [214, 309]]], // the platform
];
// Reuse the pylon island outline. Keep the sign on paving and the eastern shoulder grassed.
export const MAK_ISLAND: Pt[] = [[1256,146.4],[1276,149.1],[1275.8,150.6],[1255.8,147.9]];
export const COURTS: [number, Pt[]][] = [[CONCRETE, [spot(142.6, -44.6), spot(148.7, -44.6), spot(148.7, -47.8), spot(142.6, -47.8)]], [COURT, [[1983, 147], [1984, 161], [2009, 161], [2009, 147]]], [COURT, [[1989, 75], [1987, 132], [2011, 133], [2013, 75]]], [COURT, [[777, 98.5], [788, 116], [797, 110], [799, 108.5], [787, 91]]],
  [PAVER, MAK_ISLAND]]; // the strip with the sign of Макпетрол, between the road and the pumps
/** Lawns one can walk on. */
export const LAWNS: Pt[][] = [plot(F,139,244,-30,-57), ...NORTH_LAWNS, ...KAREV_LAWNS, ...KAREV_SOUTH_LAWNS, [[1979, 72], [2226, 66], [2236, 108], [2152, 160], [2098, 186], [2000, 211], [1978, 212]], ...WEST_LAWNS, ...FIELD_LAWNS, ...UPPER_LAWNS, ...SEAM_LAWNS, ...eastLawns([B, C, D, E1, E2, F].flatMap((p) => beside(p, -24))), [...beside(E2, -15), ...beside(E2, 15).reverse()], [[1905, 212], [2000, 214], [2040, 208], [2130, 178], [2136, 188], [2070, 230], [2000, 240], [1905, 230]], [...beside(F, -13), ...beside(F, 13).reverse()], [[700, 88], [752, 170], [778, 157], [828, 120], [850, 108], [800, 75]],
  // The grass on both sides of every street: nobody bumps into the end of a pavement
  ...[A, B, C, D, E1, E2, F, SOUTHWARD, NORTHWARD].flatMap((p) => strips(p, 42)), ...SIDE_STREETS.flatMap(([, p]) => strips(p, 26)), ...RINGS.map(([x, y]): Pt[] => [[x - 45, y - 45], [x + 45, y - 45], [x + 45, y + 45], [x - 45, y + 45]])].map((p) => p.map(([x, y]): Pt => [Math.min(x, W - OX - 4), Math.min(y, H - OY - 4)])); // and nobody reaches the edge of the map
function strips(p: Pt[], r: number) {
  return p.slice(1).map((b, i): Pt[] => { const a = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = ((b[0] - a[0]) / l) * r, v = ((b[1] - a[1]) / l) * r; return [[a[0] - u * 0.5 - v, a[1] - v * 0.5 + u], [a[0] - u * 0.5 + v, a[1] - v * 0.5 - u], [b[0] + u * 0.5 + v, b[1] + v * 0.5 - u], [b[0] + u * 0.5 - v, b[1] + v * 0.5 + u]]; });
}

/* ---------- the ground ---------- */

export interface Pen { /** fills a shape */ poly: (p: Pt[], t: number) => void; line: (p: Pt[], width: number, t: number) => void; disc: (x: number, y: number, r: number, t: number) => void }
/** Draws the ground from below upwards, whoever holds the pen. */
export function laySouth(pen: Pen, north = true) {
  const e = TOWN.w - TX, s = TOWN.h - TY; pen.poly([[-OX - 9, -OY - 9], [e + 1, -OY - 9], [e + 1, -TY], [-OX - 9, -TY]], GRASS); pen.poly([[-OX - 9, -TY - 1], [-TX, -TY - 1], [-TX, s + 1], [-OX - 9, s + 1]], GRASS); pen.poly([[e, -OY - 9], [e + 9999, -OY - 9], [e + 9999, 9999], [e, 9999]], GRASS); pen.poly([[-OX - 9, s], [e + 1, s], [e + 1, 9999], [-OX - 9, 9999]], GRASS);
  layEast(pen); layWest(pen); layFields(pen); laySeams(pen);
  // Pavements first, then what is made of asphalt
  for (const [w, p] of SIDE_STREETS) pen.line(p, w + 3, CONCRETE);
  pen.line(beside(A, 11.2), 7, CONCRETE); pen.line(beside(A, -11), 7, CONCRETE); pen.line(A, 8, CONCRETE);
  for (const p of [B, C, D]) { pen.line(beside(p, -9.2), 4.4, CONCRETE); pen.line(beside(p, 9.4), 4.6, CONCRETE); pen.line(p, 8, CONCRETE); }
  pen.line(beside(E1, -9.4), 3.6, CONCRETE); pen.line(beside(E1, 9.4), 3.6, CONCRETE); pen.line(E1, 8, CONCRETE);
  pen.line(beside(part(E2,111,505),-8.3),3.4,CONCRETE);
  pen.line(beside(F, 4.6), 2.4, GRAVEL);
  pen.line(beside(E2, 7), 3, GRAVEL); pen.line(beside(E2, -7), 3, GRAVEL); pen.line([...NORTHWARD].reverse(), 9, GRAVEL); pen.line(SOUTHWARD, 9, GRAVEL); pen.line(beside(F, -4.6), 4, CONCRETE);
  for (const [x, y, , r] of RINGS) pen.disc(x, y, r + 3.6, CONCRETE);
  for (const [t, p] of LOTS) if (t !== ROAD) pen.poly(p, t);
  for (const [t, p] of LOTS) if (t === ROAD) pen.poly(p, t);
  for (const [t, p] of COURTS) pen.poly(p, t);
  pen.poly(plot(E1,284,301,7.4,8.85),GRASS);
  pen.poly([at(MAK_ISLAND.slice(0,2),6), MAK_ISLAND[1], MAK_ISLAND[2], at([MAK_ISLAND[3],MAK_ISLAND[2]],6)], GRASS);
  for (const [w, p] of SIDE_STREETS) pen.line(p, w, ROAD);
  pen.line(SOUTH0, 7.4, ROAD); pen.line(NORTH0, 6.8, ROAD);
  for (const p of [B, C, D, E1]) { pen.line(beside(p, -MID), WIDE, ROAD); pen.line(beside(p, MID), WIDE, ROAD); }
  // The station polygon overlaps the central strip. Restore the 1.30 m gap between carriageways.
  pen.poly([...beside(MAK_MEDIAN, MID-WIDE/2), ...beside(MAK_MEDIAN, WIDE/2-MID).reverse()], CONCRETE);
  // Solid painted gore between the converging lanes, no work-zone barriers.
  pen.poly([...beside(approach,-4.5), ...beside(approach,4.5).reverse()], ROAD);
  pen.line(E2, 13.4, ROAD); pen.line(SOUTHWARD, 7, ROAD); pen.line(NORTHWARD, 7, ROAD); pen.line(F, 7.4, ROAD);
  pen.poly(plot(E2,4,106,-.48,.48),CONCRETE);
  for (const [x, y, r, R] of RINGS) { pen.disc(x, y, R, ROAD); pen.disc(x, y, r, GRASS); }
  for (const [p, a, b] of BEDS) pen.line(part(p, a, b), 1.2, GRASS);
  // Twin gravel tracks have a grassy centre, with a wider apron on the pavement.
  pen.poly(plot(F,TRACK-2.45,TRACK+2.45,-3.75,-9),GRAVEL);
  for (const offset of [-.91,.91]) pen.poly(plot(F,TRACK+offset-.49,TRACK+offset+.49,-8,-39),GRAVEL);
  pen.poly(plot(F,TRACK-7,TRACK+7,-30,-33),GRAVEL);
  pen.poly(plot(F,TRACK-15,TRACK-10.4,-4,-14),CONCRETE);
  pen.poly(plot(F,145,188,3.7,8.1),GRAVEL);
  pen.poly(plot(F,176,181,7,18),PAVER);
  pen.poly(plot(F,PEACH-14,PEACH-8,-3.6,-16),CONCRETE);
  pen.poly(plot(F,PEACH+6,PEACH+9,-6,-16),PAVER);
  pen.poly(plot(F,end-65,end-9,3.7,13),GRAVEL);
  pen.poly(plot(F,end-59,end-40,5,14),CONCRETE);
  layKarevSouth(pen, beside); layKarev(pen, beside); if (north) layNorth(pen, beside); layEastMouths(pen); layWestMouths(pen);
}
/** Beds with a low hedge between the carriageways: line, from, to. */
export const BEDS: [Pt[], number, number][] = [[A, 70, 110], [B, 9, long(B) - 9], [C, 9, long(C) - 11], [D, 8, long(D) - 7]];

/* ---------- walls, fences ---------- */

export type FenceKind = 'parapet' | 'mesh' | 'pipe' | 'iron' | 'white' | 'mural' | 'glass' | 'wood' | 'wall' | 'rail' | 'frames' | 'posters' | 'low' | 'tools';
export const MAK_MEDIAN = part(E1, MAK.from, 381);
export const MAK_EXTENSION = beside(part(E1, MAK.from, 238), MAK.wall);
export const PAINTED = beside(part(E1, 238, 376), MAK.wall);
export const SOUTH_FENCES: [FenceKind, Pt[]][] = [
  ...karevFences(beside), ...karevSouthFences(beside), ...northFences(beside), ...eastFences(), ...westFences(), ...seamFences(), ...FIELD_FENCES, ...UPPER_FENCES,
  ['parapet', beside(part(B, 26, 283), 12)], ['mesh', beside(part(C, 44, 344), 12.2)],
  ['pipe', beside(part(C, 252, 344), -8.6)], ['white', beside(part(C, 236, 342), -12.6)],
  ['iron', beside(part(B, 106, 126), -13.2)], 
  // Лукоил: red frames towards the street, a red and white kerb with a railing around the yard, posters on the wall that holds it up; the gym: a low wall round its car park, iron bars to the east
  ['frames', [[907.6, 117.2], [907.6, 114.6], [909, 113.6], [927.8, 109.8], [938.6, 109.9], [948.4, 110.2]]], ['rail', [[893.6, 121], [898.7, 139.1], [901.9, 147.6], [918.8, 151.3], [927.4, 152.8]]], ['rail', [[939.5, 156.5], [944, 151.7], [945.3, 149.1], [951.1, 143.5], [961.6, 139.6]]],
  ['posters', [[952.4, 120.1], [956.5, 128.7], [961.9, 139.7]]], ['wall', [[961.9, 139.7], [965.5, 147.7], [969.2, 165]]], ['mesh', [[969.2, 165], [953.4, 174.2]]],
  ['low', [[965, 113.4], [975, 114.2], [981.8, 115.3], [985.8, 118.5], [992.1, 121.4], [998.5, 121.3], [1004.1, 118.5], [1007.8, 117.1]]], ['iron', [[1007.8, 117.1], [1007.8, 141], [1006.7, 156.5], [1006.4, 172]]], ['iron', [[1005.2, 140.4], [1007.8, 140.4]]],
  ['mesh', beside(part(E1, 20, 80), 11.8)], ['mesh', beside(part(E1, 90, 118), 11.8)],
  ['mural', MAK_EXTENSION], ['mural', PAINTED], ['wall', beside(part(E1, 112, 156), -11.8)],
  ['pipe', beside(part(E2, STEP.from, STEP.to), STEP.o - 0.4)], ['glass', beside(part(E2, 12, 98), -13.6)], ['glass', [[1411.5, 145], [1410.5, 128.5]]],
  ['iron', beside(part(E2, 112, 205), -11)], ['white', beside(part(E2, 262, 273), -11)], ['tools', beside(part(E2, 273, 314), -10.6)], ['white', beside(part(E2, 314, 330), -11)], ['white', beside(part(E2, 344, 398), -11)], ['mesh', beside(part(E2, 412, 426), -11)], ['white', beside(part(E2, 440, 505), -11)],
  ['white', [[1978, 212], [2000, 210.5], [2040, 203]]], ['iron', [[2040,203],[2092,187.5],[2110,181]]], ['iron', [[2110, 181], [2129.5, 173.5]]], ['iron', [[2141, 169.5], [2154, 163.5], [2232.4, 115.7]]],
  ['mesh', [[1980.5, 144.5], [1981, 163.5], [2011.5, 163.5]]], ['mesh', [[2015.5, 74], [2014, 134.5]]],
  ['mesh', beside(part(F,PEACH+17,end-65),7.5)],
  ['mesh', beside(part(F,end-9,end),7.5)],
  ['mesh', beside(part(F,PEACH+17,end-16),-7.3)],
  ['mesh', beside(part(F,end-14,end),-7.3)],
  ['iron', farmGate],
  ['mesh', [at(F,TRACK+2.25,-7.1),frontage(-14.25,-7.1)]],
  ['mesh', [at(F,TRACK+2.25,-7.1),at(F,TRACK+2.25,-29)]],
  ['mesh', [frontage(-14.25,-7.1),frontage(-14.25,-25)]],
  ['mesh', [frontage(-14.25,-25),frontage(-7.5,-25)]],
  ['mesh', [at(F,TRACK-2.4,-8),at(F,TRACK-2.4,-29)]],
  ['wood', [at(F,144,8.3),at(F,176,8.3)]],
  ['mesh', [at(F,181,8.3),at(F,195,8.3)]],
  ['mesh', [frontage(9.5,-7),frontage(17,-7.3)]],
  ['low', PEACH_FENCE],
  ['wood', [[648, 422.5], [661, 424]]], ['wood', [[671, 424.5], [712, 428]]],
].flatMap(([k, p]): [FenceKind, Pt[]][] => gates(p as Pt[]).map((q) => [k as FenceKind, q]));

/* ---------- houses ---------- */

/** Not in OpenStreetMap: where they were seen, sizes estimated. */
const SEEN: [string, Pt[]][] = [
  ['admiral', [[229, 247.1], [227.1, 259], [215.2, 257], [217.2, 245.1]]], // one floor, built onto the corner of the block
  ['bus-office', [[183.6, 229.4], [189, 230], [188, 239.6], [182.6, 239]]], ['smile', [[206.5, 192.6], [210.6, 196.2], [213, 193.4], [209, 189.8]]], ['kiosk-blue', plot(B, 44, 48, -9.4, -12.4)],
  ['dekordom', [[584, 331], [595.5, 322.8], [602, 331.5], [590.5, 340]]], ['strip-filipova', plot(C, 16, 38, -13.4, -19)],
  ['strip-beldona', plot(C, 72, 97, -12.4, -20.5)], ['urban-bakery', plot(C, 103, 120, -12.6, -21)], ['wood-shop', plot(C, 123, 131, -12.8, -19)],
  ['bobi', plot(C, 357, 366, -12.6, -17)], ['burek', plot(C, 369, 376, -12.8, -17)], ['hall-brown', [[868, 74], [886, 82], [881, 93], [863, 85]]],
  ['lukoil-shop', [[932.5, 126.7], [943.1, 126.3], [943.1, 140.6], [932.4, 140.9]]], ['lukoil-cafe', [[932.7, 124.4], [944, 124], [945.8, 124.8], [946.5, 126.6], [946.5, 132.4], [943.2, 132.5], [943.1, 126.2], [932.7, 126.6]]],
  ['premium', OUTLINE], ['red-hall', [[976, 167.4], [1002.3, 166.9], [998.4, 221], [972.8, 222]]],
  ['ruen', [[1099.5, 158.6], [1139, 158.3], [1139, 166.7], [1099.5, 166.8]]], ['ruen-gate', [[1103, 142], [1110, 143], [1109.2, 149], [1102.2, 148]]], ['ruen-works', [[1100, 167.2], [1181.5, 166.9], [1180.5, 244], [1099, 244]]], ['ruen-hall', [[1060.4, 157.5], [1076.3, 157.5], [1076, 205], [1060, 205]]],
  ['ruen-office', [[1139.2, 158.3], [1182, 158], [1182, 166.5], [1139.2, 166.7]]], ['pavilion', [[1184, 153], [1201, 155.2], [1199.8, 164], [1182.8, 161.8]]], ['tower', [[1191, 170], [1214, 173], [1211.6, 191], [1188.6, 188]]],
  ['post-blue', [[1012, 78], [1026, 80], [1024.5, 91], [1010.5, 89]]], ['mak-kiosk', [[1264.5, 160.5], [1271.5, 161.4], [1270.8, 166.8], [1263.8, 165.9]]], ['mak-hall', [[1244, 182], [1292, 188], [1290, 202], [1242, 196]]],
  ['shed-a', [[1322, 170], [1336, 172], [1334.6, 182], [1320.6, 180]]], ['green-office', [[1492, 205], [1512, 207.4], [1509.6, 226], [1489.6, 223.6]]], ['saw-hall', [[1492, 232], [1530, 236.6], [1526, 268], [1488, 263.4]]],
  ['kuze', [[1628, 146], [1652, 149], [1650, 164], [1626, 161]]], ['keramika', [[1656, 150], [1672, 152], [1670.4, 164], [1654.4, 162]]], ['hall-red-1', [[1688, 122], [1736, 128], [1733.6, 149], [1685.4, 143]]], ['office-blue', [[1721, 178], [1735, 180], [1734, 188], [1720, 186]]], ['shed-white', [[1850, 191], [1866, 193], [1865, 200], [1849, 198]]],
  ['old-factory', [[1700, 292], [1782, 302], [1779, 322], [1697, 312]]], ['old-tower', [[1734, 277], [1752, 279.2], [1750.4, 293], [1732.4, 290.8]]],
  ['alma', [[2097, 221], [2115, 211.5], [2123, 226.5], [2105, 236]]], ['brick-open', [[2080, 230], [2094, 223], [2101.5, 237.5], [2087.5, 244.8]]], ['white-three', [[2158, 187], [2175, 179.5], [2182, 196], [2165, 203.5]]], ['alma-hall', [[2186, 175], [2214, 176.6], [2212.6, 204], [2184.6, 202.4]]],
  ['tigar-metal', plot(F,end-59,end-41,13,27)],
  ['tigar-grey', plot(F,end-38,end-27,11,23)],
  ['tigar-shops', plot(F,end-24,end-11,12,25)],
  ['garden-shed', plot(F,end-28,end-20,-15,-22)],
  // Estimated extents from the two north views at TRACK. The field by
  // ORCHARD stays open, with houses at its edges and behind the vines.
  ['vine-white', plot(F,TRACK-17,TRACK-3,-33,-43)],
  ['vine-ochre', plot(F,TRACK+4,TRACK+17,-30,-40)],
  ['vine-annex', plot(F,TRACK-4,TRACK+3,-41,-47)],
  ['vine-cream', plot(F,157,173,16,28)],
  ['vine-shed', plot(F,146,155,19,26)],
  ['field-brick', plot(F,189,201,26,36)],
  ['field-cream', plot(F,247,259,21,33)],
  ['orchard-back', plot(F,ORCHARD+3,ORCHARD+14,-43,-53)],
  ['orchard-cottage', plot(F,ORCHARD+16,ORCHARD+28,-37,-46)],
  ['peach-front', plot(F,PEACH-7.5,PEACH+7.5,-15,-26)],
  ['mill-gate', [[651, 426.5], [657.5, 427.2], [657, 432], [650.5, 431.3]]],
];
/** Нова Трговија is one long roof, but the supermarket at its end has a front of its own, behind the passage to the buses. */
const ROW_ID = 'w849618793', ROW: [string, Pt[]][] = [[ROW_ID, [[169.9, 204.8], [188.85, 224.02], [196.37, 216.62], [178.7, 196.9]]], ['zhito', [[191.1, 226.3], [189.3, 243.9], [202.4, 245.9], [204.4, 225.6], [198.5, 219]]]];
export const SOUTH_BUILDINGS: [string, Pt[]][] = [...SURVEYED.filter(([id]) => id !== ROW_ID), ...ROW, ...SEEN, ...KAREV_HOUSES, ...KAREV_SOUTH_HOUSES, ...NORTH_HOUSES, ...EAST_HOUSES, ...WEST_HOUSES, ...SEAM_HOUSES, ...FIELD_HOUSES, ...UPPER_HOUSES];
/** Roofs on posts: one walks and drives below them. Outline, then where the posts stand. */
export const CANOPIES: Record<'lukoil' | 'makpetrol' | 'mak-karev' | 'mak-west' | 'lukoil-west', { roof: Pt[]; posts: Pt[]; pumps: Pt[] }> = {
  lukoil: { roof: [[910.9, 123.5], [922.1, 123.1], [921.7, 143.7], [910.4, 144.2]], posts: [126.6, 133.6, 140.6].flatMap((y): Pt[] => [[913.4, y], [919.2, y - 0.2]]), pumps: [126.5, 133.5, 140.5].map((y): Pt => [916.3, y]) },
  makpetrol: { roof: [[1260.6, 149], [1277, 151.2], [1276, 158.6], [1259.6, 156.4]], posts: [[1263, 153], [1273.6, 154.4]], pumps: [[1266, 153.4], [1270.6, 154]] },
  'mak-karev': MAK_CANOPY, ...WEST_CANOPIES,
};

/* ---------- things that stand around ---------- */

/** The cars for sale at Autowelt: x, y, heading in degrees (0 north), then model and paint, chosen by row. */
export const FOR_SALE: [number, number, number][] = [
  ...Array.from({ length: 19 }, (_, i): [number, number, number] => { const p = along(E2, 24 + i * 3.05, 14); return [p.x, p.y, 7]; }),
  ...Array.from({ length: 16 }, (_, i): [number, number, number] => [1429 + i * 3.1, 192.6 + i * 0.38, 187]), ...Array.from({ length: 15 }, (_, i): [number, number, number] => [1458 + i * 3 - (i > 8 ? 27 : 0), 201.4 + (i > 8 ? 6.6 : 0) + (i % 9) * 0.3, 7]),
  ...Array.from({ length: 22 }, (_, i): [number, number, number] => { const p = along(E2, 16 + i * 3.6, -17.4); return [p.x, p.y, 187]; }), ...Array.from({ length: 13 }, (_, i): [number, number, number] => { const p = along(E2, 22 + i * 3.6, -27.6); return [p.x, p.y, 7]; }),
];
const DEG = Math.PI / 180;
/** In front of Admiral: side by side, noses away from the street. i: from the bus station on. */
const nosed = (i: number): [number, number, number] => { const q = along(A, ADMIRAL_ROW + i * 2.85, 10.95 + (i % 3) * 0.14); return [q.x, q.y, Math.atan2(-q.uy, -q.ux) + (i === 5 ? 0 : 2 * Math.PI)]; };
const ADMIRAL_ROW = long(A) - 38;
export const ADMIRAL_CARS: [number, number, number][] = [0, 1].map(nosed);
/** Leaning posts along the kerb there, from the last car to the far side of the roundabout, with a gap for the zebra crossing. */
export const BOLLARDS: Pt[] = (() => {
  const end = long(A), out: Pt[] = []; for (let s = ADMIRAL_ROW + 17; s < end - 1; s += 1.9) if (Math.abs(s - 113) > 2.4) out.push(at(A, s, 8.65));
  const [x, y, , r] = RINGS[0]; for (let i = 0; i < 8; i++) { const t = Math.PI + 0.594 - i * 0.118; /* no further: there the street comes in */ out.push([x + Math.cos(t) * (r + 0.6), y - Math.sin(t) * (r + 0.6)]); } out.push(at(A, ADMIRAL_ROW + 16.6, 10.4), at(A, ADMIRAL_ROW + 16.6, 12.6)); return out;
})();
/** Cars that one can drive, on ordinary bays: x, y, heading in radians. */
export const SOUTH_CARS: [number, number, number][] = [
  ...[2, 3, 4, 5].map(nosed), [721.5, 206.5, 5.33], [731, 199.7, 5.33],
  [922.4, 115.6, 0.46], [928.2, 115, 0.46], [977.7, 118.4, 0.55], [988.4, 124.8, 0.55], [999.6, 125, 0.55], [982.9, 131.6, 3.14], [996, 131.4, 0], [952, 128.6, 1.15], [953.2, 131.3, 1.15], [954.5, 134, 4.3], [960, 128.4, 1.99], [961.3, 131.2, 1.99], [962.7, 134, 5.13], [964, 136.8, 1.99], [1030, 128, 0.12], [1041, 129.5, 0.12], [1056, 131.2, 0.12],
  [1421.5, 206, 1.7], [2190, 82, 1.57], [2190, 90, 1.57], [2212, 79, 0.05], [2221, 78, 0.05], [2128, 108, 0], [656, 440, 1.2],
];
const row = (kind: PropKind, v: number, p: Pt[], s0: number, s1: number, step: number, o: number): [PropKind, number, number, number][] => { const out: [PropKind, number, number, number][] = []; for (let s = s0, i = 0; s < s1; s += step, i++) { const [x, y] = at(p, s + Math.sin(i * 2.4 + s0) * step * 0.12, o); out.push([kind, x, y, v]); } return out; };
// Preserve the existing longitudinal spacing. The old -19 m pine row was inside
// the OSM flats and was discarded by world.ts. Keep roots between wall and facade.
function makTree(tree: [PropKind,number,number,number]): typeof tree {
  const [kind,x,y] = tree, {s} = makLocal(x,y);
  if (s < MAK.from || s > 376) return tree;
  return [kind,...at(E1,s,MAK.wall-1.35),kind === 'pine' ? 3 : 2];
}
function medianPines(): [PropKind,number,number,number][] {
  const atX = (p:Pt[],x:number) => {
    const i=p.findIndex(([a])=>a>=x), [a,b]=p[i-1], [u,v]=p[i];
    return b+(x-a)*(v-b)/(u-a);
  };
  const north=[...NORTHWARD].reverse(), out:[PropKind,number,number,number][]=[];
  for(let x=1960;x<2090;x+=9) {
    const a=atX(north,x), b=atX(SOUTHWARD,x);
    if(b-a>11) out.push(['pine',x,(a+b)/2,(x-1960)%27===0?3:1]);
  }
  return out;
}
/* Trees by the numbers of trees.ts: 0 linden, 2 plane, 3 young, 4 chestnut; 11 spruce, 13 black pine, 10 cedar */
export const SOUTH_TREES: [PropKind, number, number, number][] = ([
  ...karevTrees(row), ...karevSouthTrees(row), ...northTrees(row), ...EAST_TREES,
  ['tree', 182.6, 192.2, 0], ['pine', 214.6, 242.6, 1], ['pine', 210.4, 240.6, 1], ['pine', 207.4, 242.4, 1], ['tree', 231.5, 257, 0], ['tree', 206, 270, 0], ['tree', 213, 277, 2], ['tree', 261, 285, 0], ['tree', 270, 291, 0], ['tree', 209, 296, 2],
  ...row('tree', 2, B, 36, 90, 13, -11), ...row('tree', 3, B, 140, 176, 12, -9.6), ...row('tree', 2, B, 186, 285, 14, -9.6), ...row('tree', 0, B, 40, 270, 24, 17), ...row('bush', 1, B, 28, 280, 9, 14.6),
  ...row('tree', 3, C, 54, 142, 11, -9.6), ...row('tree', 2, C, 50, 340, 9.5, 16.5), ...row('bush', 2, C, 48, 340, 7, 14.2), ...row('pine', 1, C, 238, 340, 8.4, -18), ...row('pine', 3, C, 242, 336, 13, -24), ...row('pine', 0, C, 246, 330, 21, -30), ...row('bush', 0, C, 236, 342, 6, -14.8),
  ['tree', 838, 99, 0], ['pine', 860, 95, 1], ['tree', 890, 88, 4], ['pine', 875, 100, 3],
  ...row('tree', 0, E1, 16, 80, 9, 13.8), ['tree', 971.3, 130.3, 4], ['tree', 1006.7, 146, 2], ['tree', 1005.6, 159, 2], ...row('bush', 1, [[966, 111.9], [976, 113]], 0, 10, 2.2, 0), ['tree', 967, 111.6, 3], ...row('tree', 2, [[1010, 142.4], [1056, 142]], 0, 46, 5.4, 0), ...row('bush', 0, [[1010, 141.2], [1056, 140.8]], 2, 46, 4.6, 0),
  // behind the fuel station: dark cypresses in front of the bushes and trees
  ...row('bush', 0, [[892, 124], [896.5, 141], [900, 150.5], [925, 155.5]], 0, 60, 4.2, 0), ...row('tree', 0, [[889.5, 128], [895, 149], [922, 159]], 2, 52, 9, 0), ...row('tree', 2, [[896, 158], [934, 164]], 0, 40, 11, 0), ['tree', 1006, 74, 2], ['tree', 988, 78, 2], ['tree', 978, 84, 0], ['tree', 965, 82, 2], ['tree', 950, 80, 0],
  // Reuse the existing tree row positions. The western crowns are mature here.
  ...row('tree', 0, E1, 18, 104, 8.4, -14.5), ...row('tree', 3, E1, 116, 230, 11, -13.6).map(makTree), ...row('bush', 3, E1, 112, 232, 7, -12.8), ...row('tree', 2, E1, 240, 372, 9.6, -15).map(makTree), ...row('pine', 3, E1, 245, 372, 21, -19).map(makTree), ...row('bush', 1, E1, 240, 374, 6, -13.6), ...row('tree', 0, E1, 122, 196, 14, 12.6), ...row('tree', 0, E1, 292, 332, 9, 14),
  ...row('tree', 0, E1, 289, 322, 11, 18.4),
  ...row('tree', 0, MAK_ISLAND.slice(0,2), 10, 18, 7, .85),
  ...row('tree', 2, E2, 14, 98, 14, -10.4), ...row('tree', 0, E2, 112, 205, 10.4, -15), ...row('tree', 0, E2, 112, 262, 11.6, 12.6), ...row('tree', 0, E2, 332, 500, 17, 13.4), ...row('bush', 2, E2, 330, 505, 9, -12.8), ...row('pine', 0, E2, 116, 205, 23, -24),
  ...row('tree', 3, F, PEACH-5.7, PEACH+6, 9.4, -10.8),
  ...row('bush', 1, F, TRACK-10,TRACK-2,1.2,-7.6),
  ...row('tree', 3, F, 140,158,6.3,-26),
  ...row('tree', 3, F, 182,194,5.6,-27),
  ...row('tree', 0, F, 194,222,7.6,-34),
  ...row('bush', 1, F, PEACH-14,PEACH-7.6,.88,-24),
  ...row('bush', 0, F, PEACH-14,PEACH-8,1.15,-28),
  ...row('tree', 2, F, 175,218,9,-47),
  ...row('tree', 3, F, 141,158,7.5,-17),
  ...row('bush', 2, F, 180,187,1.1,-8.3),
  ...row('bush', 0, F, 146,175,1.85,9.2),
  ...row('tree', 3, F, 153,176,8.1,12),
  ...row('bush', 1, F, 183,203,2.3,14),
  ...row('bush', 2, F, 201,247,2.7,32),
  ...row('bush', 0, F, PEACH-7, PEACH+5, 1.5, -7.9),
  // Pines in the planted divide are halfway between the two carriageways at
  // each easting. The tapered painted area east of the planting stays clear.
  ...medianPines(),
  ...row('bush', 2, E2, 449, 507, 2.2, 8.7),
  ...row('tree', 0, E2, 455, 507, 11, 10.2),
  ...row('bush', 1, SOUTHWARD, 88, 174, 3.3, 7.5),
  ...row('pine', 1, F, 80, 132, 4.5, 9.8),
  ...row('pine', 1, F, end-37,end-3,8.5,-10),
  ...row('tree', 2, F, end-9,end,3.8,15),
  ...row('tree', 3, F, PEACH+12,end-35,8.4,-14),
  ...row('bush', 1, F, PEACH+10,end-18,3.5,-8.4),
  ...row('bush', 2, F, PEACH+20,end-66,4.3,8.4),
  ...row('pine', 3, [[1980, 208.5], [2000, 207.4], [2040, 200], [2092, 184.5], [2126, 171]], 2, 150, 4.2, 0), ...row('pine', 3, [[2146, 163.5], [2233, 111]], 4, 98, 5.4, -3),
  ...row('tree', 0, [[2016, 196], [2070, 178], [2122, 160]], 6, 110, 13, 0), ...row('tree', 2, [[2020, 150], [2070, 146]], 4, 50, 11, 0), ...row('pine', 1, [[2020, 102], [2066, 100]], 4, 46, 12, 0), ...row('tree', 4, [[2146, 104], [2178, 88]], 2, 36, 9, 0), ...row('tree', 0, [[1920, 244], [2010, 250], [2060, 240]], 4, 140, 12, 0),
  ['pine', 646, 416, 1], ['pine', 640, 415.5, 1], ['pine', 676, 430, 1], ['pine', 684, 431, 1], ['tree', 600, 353, 0], ['tree', 640, 370, 2], ['tree', 664, 376, 0], ['tree', 700, 388, 2], ['tree', 742, 400, 0], ['tree', 740, 414, 2], ['tree', 620, 404, 0], ['tree', 560, 397, 2], ['tree', 530, 393, 0],
] as [PropKind, number, number, number][]).filter(([, x, y]) => offEast(x, y, 0.5)).concat(WEST_TREES(), SEAM_PLANTS(), FIELD_TREES(), UPPER_TREES());
/** Tall lamps between the carriageways with two arms, or at the side with one. x, y, direction of the arms in radians, how many. */
export const SOUTH_LAMPS: [number, number, number, number][] = [
  ...[APPROACH+14,PEACH+4,PEACH+39,PEACH+74,PEACH+109,end-3].filter(s=>s<end).map((s): [number,number,number,number]=>{
    const q=along(F,s,-6.1); return [q.x,q.y,Math.atan2(q.ux,-q.uy),1];
  }),
  ...[[B, 22, long(B) - 14], [C, 20, long(C) - 14], [D, 14, 40], [E1, 16, long(E1) - 8], [A, 76, 110]].flatMap(([p, a, b]) => { const out: [number, number, number, number][] = []; for (let s = a as number; s < (b as number); s += 29) { const q = along(p as Pt[], s); out.push([q.x, q.y, Math.atan2(q.ux, -q.uy), 2]); } return out; }),
  ...Array.from({ length: 15 }, (_, i): [number, number, number, number] => { const q = along(E2, 14 + i * 35, -8.2); return [q.x, q.y, Math.atan2(q.ux, -q.uy), 1]; }), ...Array.from({ length: 6 }, (_, i): [number, number, number, number] => { const q = along(F, 14 + i * 32, 5); return [q.x, q.y, Math.atan2(-q.ux, q.uy), 1]; }),
  [249.5, 254, 0.4, 6], [1396, 158.4, 0.4, 6],
  [911, 114.2, -1.4, 1], [949.3, 109.4, -1.4, 1], [895.6, 131, 0.3, 1], [974, 112.6, -1.5, 1], [972.6, 139, 3.1, 1], // around Лукоил and the gym
  ...karevLamps(along), ...karevSouthLamps(along), ...northLamps(along), ...EAST_LAMP_POSTS,
  ...WEST_LAMP_POSTS, ...SEAM_LAMP_POSTS, ...UPPER_LAMP_POSTS,
].map(([x, y, a, n]): [number, number, number, number] => (Math.hypot(x - 1336.1, y - 149.3) < 1 ? [1338.2, 149.6, a, n] : Math.hypot(x - 1836, y - 203) < 1 ? [1832.2, 202.6, a, n] : [x, y, a, n])).filter(([x, y]) => offEast(x, y, 0.3)); // two of them would stand in the mouth of a side street
/** White bars across the street: x0, y0, x1, y1. */
export const southStripes = (() => {
  const out: [number, number, number, number][] = [], over = (p: Pt[], s: number, o0: number, o1: number) => { for (let o = o0; o <= o1; o += 0.95) { const a = at(p, s - 1.5, o), b = at(p, s + 1.5, o); out.push([...a, ...b]); } };
  for (const [p, s] of [...KAREV_CROSSINGS, ...KAREV_SOUTH_CROSSINGS, ...NORTH_CROSSINGS]) over(p, s, -2.8, 2.8);
  for (const s of [55, 113]) { over(A, s, -7.4, -1.1); over(A, s, 1.2, 7.6); } // 9ти Мај, the first roundabout
  for (const [p, s] of [[B, 6.4], [C, 11], [C, 382], [E1, 13]] as [Pt[], number][]) { over(p, s, -6.8, -1.2); over(p, s, 1.4, 6.9); }
  over(E2,10,-6.5,-.9); over(E2,10,.9,6.5);
  over([[995, 94], [1000, 75]], 7, -2.4, 2.4); for (let i = 0; i < 9; i++) { const x = 894.4 + i * 1.45, y = 117.4 - i * 0.32; out.push([x, y - 1.5, x + 0.5, y + 1.5]); } for (let i = 0; i < 9; i++) out.push([950 + i * 1.12, 108.6, 950 + i * 1.12, 111.6]); over([[410, 304], [411, 295]], 6, -2.4, 2.4); over([[606, 288], [587, 263]], 4, -2, 2);
  return out;
})();
/** Lines on the asphalt: from, to, how wide. */
export const southLines = (() => {
  const out: [number, number, number, number, number][] = [], dash = (p: Pt[], o: number, a = 14, b = long(p) - 14, on = 2, off = 5, w = 0.12) => { for (let s = a; s < b; s += off) out.push([...at(p, s, o), ...at(p, Math.min(b, s + on), o), w]); };
  for (const p of [B, C, D, E1]) for (const o of [-MID, MID]) dash(p, o);
  for (const p of UPPER_ROAD) if (long(p) > 14) dash(p, 0, 3, long(p) - 3, 2, 5);
  for (const p of FIELD_ROAD) { dash(p, 0, 4, long(p) - 4, 3, 9); for (const o of [-3.9, 3.9]) dash(p, o, 0, long(p), 12, 12); }
  dash(E2, -3.4, 8, long(E2) - 4); dash(E2, 3.4, 8, long(E2) - 4); for (const o of [-0.14, 0.14]) dash(E2, o, 106, long(E2) - 4, 5, 5);
  dash(DOWN2, 0.7, 30, long(DOWN2) - 4); dash(UP2, 0.7, 4, long(UP2) - 30); dash(SOUTHWARD, 0, 14, long(SOUTHWARD)-43); dash(NORTHWARD, 0, 43);
  const taper = (s:number) => 2.8*(1-s/34);
  for (const o of [-1,1]) out.push([...at(approach,0,o*taper(0)),...at(approach,34),.14]);
  for (let s=0; s<31; s+=2.2) out.push([...at(approach,s,-taper(s)),...at(approach,s+2,taper(s+2)),.24]);
  dash(F,0,2,end-50);
  const solid = part(F,end-50,end);
  for(let i=1;i<solid.length;i++) out.push([...solid[i-1],...solid[i],.105]);
  for (const [p, a, b] of NORTH_DASHES) dash(p, 0, a, b);
  dash(SOUTH0, 0, 62, 108); dash(NORTH0, 0, 62, 108);
  // Bays of the car parks
  const bays = (a: Pt, b: Pt, n: number, deep: number) => { for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, y = a[1] + ((b[1] - a[1]) * i) / n, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; out.push([x, y, x + nx * deep, y + ny * deep, 0.1]); } };
  // Estimate a row along the rear boundary of the existing yard, clear of pumps and drives.
  bays(at(E1,286,16.5),at(E1,301.6,16.5),6,-4.8);
  bays([1007.6, 128.8], [975.1, 129.6], 13, -4.8); out.push([975.1, 134.3, 1007.6, 133.5, 0.1]);
  for (const [x, y] of [[975.5, 115.7], [978.2, 115.9], [980.9, 116.1], [983.4, 117.4], [985.8, 119.3], [988.4, 120.7], [991.1, 122]]) out.push([x, y, x - 2.7, y + 4.9, 0.1]); for (const x of [999.4, 1002, 1004.6, 1007.2]) out.push([x, 121.9 - (x - 999) * 0.45, x - 2.6, 125.6 - (x - 999) * 0.3, 0.1]);
  for (let i = 0; i < 6; i++) out.push([965.6 + i * 0.55, 143 + i * 3.1, 969.2 + i * 0.55, 145.4 + i * 3.1, 0.1]);
  // Лукоил: slanted bays along the street with hatched corners, a few more beside the wall
  for (let i = 0; i <= 10; i++) { const x = 917.9 + i * 2.88, y = 114.1 - i * 0.29; out.push([x, y, x - 2.7, y + 5.6, 0.12]); } for (let i = 0; i < 4; i++) { out.push([908 + i * 1.4, 115.4 + i * 0.5, 908.4 + i * 0.9, 118 + i * 0.6, 0.3], [943 + i * 1.5, 116 - i * 1.6, 944.4 + i * 1.3, 111.6 - i * 0.2, 0.3]); }
  for (let i = 0; i < 5; i++) out.push([954 + i * 1.25, 127.4 + i * 2.7, 949.6 + i * 1.25, 129.2 + i * 2.7, 0.12]); bays([2184.6, 79.6], [2185.4, 96], 6, -5); bays([2190, 78.4], [2228, 73], 14, 5); bays([1024, 124.4], [1081, 131.4], 21, 5); bays([765, 175.5], [718, 207], 20, 4.6);
  out.push(...westLines(), ...upperLines()); return out;
})();
/** The rails behind the station, down to the factory. */
export const RAILS: Pt[][] = [RAIL_WEST, [...RAILS_WEST, [39.1, 281.5], [80, 291], [266, 323], [618, 387], [655, 394], [708, 404], [731, 406.5], [762, 409], [820, 403], [870, 380], [912, 339], [930, 288]], [[-5.7, 272.8], [34.4, 276.5], [80, 286.6], [267, 318], [602, 379], [655, 394]]];
export const FLAGS: { x: number; y: number; c: string; /** a tall banner with this on it */ pic?: string }[] = [
  ...NORTH_FLAGS,
  ...['#d8232a', '#d8232a', '#d8232a', '#2f7fc4', '#dc4a50', '#5a2f7a'].map((c, i) => ({ x: 912.4 + i * 2.94, y: 113.2 - i * 0.64, c, pic: ['flag-luk', 'flag-luk', 'flag-luk', 'flag-95', 'flag-98', 'flag-diesel'][i] })), ...Array.from({ length: 6 }, (_, i) => { const p = along(E2, 26 + i * 10, 10.6); return { x: p.x, y: p.y, c: '#f4f4f2' }; }),
  { x: 2126, y: 104, c: '#d8232a' }, { x: 668, y: 429, c: '#d8232a' }, { x: 673, y: 429.4, c: '#2f7d3a' }, { x: 1098, y: 141, c: '#d8232a' }, { x: 1100.4, y: 141.3, c: '#2456a8' },
];
/** Signs on posts of their own; what is on them is drawn in src/three/south.ts. */
export const PYLONS: { id: 'lukoil' | 'stokomak' | 'mak' | 'autowelt' | 'gate' | 'tigar' | 'keramika' | 'shelter' | 'orev'; x: number; y: number; turn: number; half: number }[] = [
  { id: 'lukoil', x: 909.4, y: 115.6, turn: 1.2, half: 0.8 }, { id: 'stokomak', x: 961.8, y: 111.4, turn: 1.2, half: 0.3 }, { id: 'mak', x: -51.4, y: 149.4, turn: 1.1, half: 0.4 }, { id: 'mak', x: 1259.3, y: 147.6, turn: 1.6, half: 0.4 }, { id: 'autowelt', x: 1350, y: 163.6, turn: 1.45, half: 0.8 },
  { id: 'gate', x: 2135.2, y: 169.8, turn: 0.32, half: 0 }, { id: 'tigar', x: 1618.6, y: 174.4, turn: 0.12, half: 0.2 }, { id: 'keramika', x: 1658, y: 177, turn: 0.12, half: 0.3 }, { id: 'shelter', x: 2121.6, y: 198.7, turn: 0.45, half: 1.9 }, { id: 'orev', x: 650.4, y: 419.75, turn: 3.2, half: 1 },
];

/* ---------- where one can go ---------- */

const within = (x: number, y: number, p: Pt[]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r; } return r; };
const boxed = LAWNS.map((p) => ({ p, x0: Math.min(...p.map((q) => q[0])), x1: Math.max(...p.map((q) => q[0])), y0: Math.min(...p.map((q) => q[1])), y1: Math.max(...p.map((q) => q[1])) }));
/** Can one walk here? Metres from Prolet and what lies there. */
export function openSouth(x: number, y: number, tile: number) {
  if (openKarev(x, y, tile)) return true;
  if (x < TOWN.w - TX && x >= -TX && y < TOWN.h - TY && y >= -TY) { if (openSeam(x, y, tile)) return true; const s = (x - 106) * 0.685 + (y - 96) * 0.7285, o = (x - 106) * 0.7285 - (y - 96) * 0.685; return s > 80 && o > -19 && o < 11.4 && (tile === ROAD || tile === CONCRETE || tile === GRASS); }
  if (tile === GRASS) return boxed.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && within(x, y, b.p));
  return tile === FLOOR || tile === ROAD || tile === CONCRETE || tile === GRAVEL || tile === PAVER || tile === PLAZA || tile === COURT || tile === SAND || tile === BUILDING;
}
/** In front of the café at the fuel station: somebody has a coffee there, looking at the pumps. */
export const COFFEE_AT: Pt = [931.6, 123.4];
/** Small things beside the pumps: two white cabins on the lawn, a long shed, the red and the white cabinet for air and water. Outline, height, colour, roof. */
export const CABINS: [Pt[], number, string, string][] = [
  ...KAREV_CABINS, ...KAREV_SOUTH_CABINS, ...NORTH_CABINS, ...WEST_CABINS, ...FIELD_CABINS, ...UPPER_CABINS,
  [[[952.6, 149], [955.1, 149], [955.1, 152.3], [952.6, 152.3]], 2.5, '#efece2', '#d9d3c4'], [[[954.1, 155.1], [956.3, 155.1], [956.3, 157.6], [954.1, 157.6]], 2.3, '#efece2', '#d9d3c4'], [[[928.2, 149.9], [939.9, 152.6], [939.2, 155], [927.6, 152.4]], 2.6, '#e4dfd2', '#cfc6b2'],
  [[[898, 131.8], [898.7, 131.6], [898.9, 132.5], [898.2, 132.7]], 1.5, '#d8232a', '#d8232a'], [[[898.8, 134.6], [899.5, 134.4], [899.7, 135.3], [899, 135.5]], 1.5, '#ecece8', '#ecece8'],
];
/** Around the station and the gym: wooden poles in the order of their cables, road signs (which way they look, 0 is north), narrow cypresses, bins for rubbish. */
export const POLES: Pt[] = [[900, 108.9], [943.6, 109.1], [957.6, 119.4], [985.2, 115.4], [1010.6, 117.2], [1046, 120.6]];
export const ROAD_SIGNS: [number, number, 'stop' | 'zebra' | 'end', number][] = [[951.2, 119.4, 'stop', 0.3], [949, 110.9, 'stop', 0.5], [968.8, 111.6, 'zebra', -1.2], [906.8, 114.7, 'end', 0], [947.6, 110.5, 'end', 0]];
export const CYPRESSES: Pt[] = [[955.3, 123.9], [956.6, 126.5], [897.6, 141.6], [900, 149.5], [905.5, 150.6], [911, 151.8], [922, 154.2]];
export const BINS: Pt[] = [[1002.6, 121.3], [1004.2, 120.6], [1005.8, 119.9]];
export const NORTH_BENCHES = northBenches(along), NORTH_CARS = [...northCars(along), ...EAST_CARS, ...WEST_CARS, ...SEAM_CARS, ...FIELD_CARS, ...UPPER_CARS];
/** Every spot that something thin or small stands on, close enough together that nobody slips through. */
export function southSolid(): Pt[] {
  const out: Pt[] = [], run = (p: Pt[]) => { for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), n = Math.max(1, Math.ceil(l / 0.4)); for (let k = 0; k <= n; k++) out.push([p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * k) / n, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * k) / n]); } };
  out.push(...orchardPoles, ...westSolid(), ...fieldSolid(), ...upperSolid());
  for (const u of [-13.55,-8.45]) for (const z of [-14.6,-7.7]) out.push(frontage(u,z));
  for (const [, p] of SOUTH_FENCES) run(p); run([pitSpot(STEP.from, STEP.o + 0.5), pitSpot(STEP.to, STEP.o + 0.5)]);
  for (const [p, a, b] of BEDS) for (const o of [-0.4, 0.4]) run(beside(part(p, a, b), o));
  for (const [x, y, r] of RINGS) for (let j = -r; j <= r; j += 0.7) for (let i = -r; i <= r; i += 0.7) if (Math.hypot(i, j) < r - 0.3) out.push([x + i, y + j]);
  for (const [x, y] of SOUTH_LAMPS) out.push([x, y]);
  for (const [id, c] of Object.entries(CANOPIES)) { out.push(...c.posts); for (const [x, y] of c.pumps) for (let i = -1; i <= 1; i += 0.5) if (id.startsWith('lukoil')) out.push([x - 0.25, y + i], [x + 0.25, y + i]); else out.push([x + i, y], [x + i, y - 0.6]); }
  out.push(...BUS_YARD.posts); for (const [x, y, a, l] of BUS_YARD.buses) { const s = Math.sin(a * DEG), c = Math.cos(a * DEG); for (let u = -l / 2; u <= l / 2; u += 0.5) for (let v = -1; v <= 1; v += 0.5) out.push([x + s * u + c * v, y - c * u + s * v]); }
  for (const f of FLAGS) out.push([f.x, f.y]); out.push(...stallTops, ...NORTH_BENCHES.flatMap((q): Pt[] => [-0.7, 0, 0.7].map((s): Pt => [q.x + q.ux * s, q.y + q.uy * s])), ...BOLLARDS, ...gymTables(), ...POLES, ...CYPRESSES, ...BINS, ...BINS.map(([x, y]): Pt => [x + 0.7, y - 0.3]), ...ROAD_SIGNS.map(([x, y]): Pt => [x, y])); for (const [p] of CABINS) run([...p, p[0]]);
  for (const p of PYLONS) { if (p.id === 'gate') { for (const s of [-4.4, 4.4]) out.push([p.x + Math.cos(p.turn) * s, p.y - Math.sin(p.turn) * s]); continue; } for (let s = -p.half; s <= p.half; s += 0.45) out.push([p.x + Math.cos(p.turn) * s, p.y - Math.sin(p.turn) * s]); }
  for (const [x, y, a] of FOR_SALE) { const s = Math.sin(a * DEG), c = Math.cos(a * DEG); for (let u = -2; u <= 2; u += 0.5) for (let v = -0.75; v <= 0.75; v += 0.5) out.push([x + s * u + c * v, y - c * u + s * v]); }
  // The simple houses around it, see three/around.ts
  for (const [x, y, l, w, a] of [...AROUND.split(',').map((r) => r.split(' ').map(Number)).filter(([x, y]) => x > 100 && !inNorth(x, y) && !inEast(x, y) && !inWest(x, y) && !inFields(x, y) && !inSeam(x, y) && !bySouth(x, y, 5))]) { const s = Math.sin(a * DEG), c = Math.cos(a * DEG); for (let u = -l / 2; u <= l / 2; u += 0.6) for (let v = -w / 2; v <= w / 2; v += Math.abs(u) > l / 2 - 1.2 ? 0.6 : w) out.push([x + c * u - s * v, y + s * u + c * v]); }
  return out;
}

/** Names for where one is, the first that fits. */
export const SOUTH_PLACES: [string, string, number, number, number, number][] = [
  ...KAREV_PLACES, ...KAREV_SOUTH_PLACES, ...NORTH_PLACES,
  ['Автобуска станица', 'Автобуска станица', 138, 204, 189, 264], ['Зелен пазар', 'Пазар кај Автобуската', 208, 146, 238, 172], ['Жито Маркети', 'Супермаркет', 189, 214, 240, 248], ['Копачка', 'Продавница', 174, 240, 236, 270], ['Железничка станица', 'Железничка станица', 205, 270, 300, 326],
  ['Лукоил', 'Бензинска пумпа', 890, 108, 954, 157], ['Премиум Џим', 'Теретана', 954, 112, 1009, 168], ['Макпетрол', 'Бензинска пумпа', 1208, 132, 1294, 176], ['Аутовелт', 'Коли на продажба', 1406, 160, 1492, 232], ['Аутовелт', 'Коли на продажба', 1406, 112, 1508, 160],
  ['ТехноМаркет и Жито', 'Продавници', 712, 160, 770, 212], ['ОУ „Малина Попиванова“', 'Основно училиште', 690, 40, 850, 172], ['РУЕН', 'Фабрика', 1016, 118, 1216, 220], ['Кузе Моторс', 'Технички преглед', 1612, 140, 1676, 184],
  ['СОУ „Гошо Викентиев“', 'Средно училиште', 1976, 60, 2238, 178], ['Жито Ориз', 'Фабрика за ориз', 430, 392, 720, 475],
  ['ул. Тодосија Паунов', 'ул. Тодосија Паунов', 2238, -15, 2430, 145],
  ['ул. Тодосија Паунов', 'ул. Тодосија Паунов', 138, 158, 262, 268], ['ул. Тодосија Паунов', 'ул. Тодосија Паунов', 200, 60, 2400, 345],
  ...SEAM_PLACES, ...FIELD_PLACES, ...UPPER_PLACES, ...EAST_PLACES, ...WEST_PLACES,
];
/** The same on the big map. */
export const SOUTH_PINS: [string, string, number, number][] = [
  ...KAREV_PINS, ...KAREV_SOUTH_PINS, ...NORTH_PINS, ...EAST_PINS, ...WEST_PINS, ...SEAM_PINS, ...FIELD_PINS, ...UPPER_PINS,
  ['Зелен пазар', 'Зеленчук, овошје и ајвар', 222, 162], ['Автобуска станица', 'Автобуси', 165, 232], ['Жито Маркети', 'Супермаркет', 213, 237], ['Кит-Го', 'Супермаркет', 256, 236], ['Железничка станица', 'Возови', 236, 280], ['Железара Веди Метал', 'Алати', 520, 322], ['Жито Ориз', 'Фабрика за ориз', 664, 419], ['Урбан Бејкери', 'Пекара', 662, 252], ['ТехноМаркет', 'Бела техника и уште едно Жито', 742, 192],
  ['Бурекџилница Боби', 'Бурек', 862, 111], ['Лукоил', 'Бензинска пумпа', 926, 134], ['Премиум Џим', 'Теретана', 1003, 150], ['Blagica Kitchen', 'Готвени јадења', 996, 140], ['РУЕН', 'Фабрика', 1120, 155], ['Макпетрол', 'Бензинска пумпа', 1266, 146], ['Аутовелт', 'Коли на продажба', 1438, 188], ['Кузе Моторс', 'Технички преглед', 1638, 170], ['СОУ „Гошо Викентиев“', 'Средно училиште', 2130, 128],
];

/** Is there something of the street within r metres: asphalt, a yard, a house? For the simple houses and trees around it. */
let near_: Set<number> | null = null;
export function bySouth(x: number, y: number, r: number) {
  if (!near_) { // squares of 4 m that something lies in
    near_ = new Set(); const mark = (a: number, b: number) => near_!.add(Math.floor((b + 2000) / 4) * 4096 + Math.floor((a + 2000) / 4));
    const fill = (p: Pt[]) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [a, b] of p) { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, a); y1 = Math.max(y1, b); } for (const [a, b] of p) if (Math.abs(a) < 4000) mark(a, b); x0 = Math.max(x0, -400); y0 = Math.max(y0, NORTH_BOX.y0); x1 = Math.min(x1, 2600); y1 = Math.min(y1, 700); for (let b = y0; b <= y1; b += 2) { // row by row: where the outline crosses it, instead of asking the whole outline at every dot
        const cut: number[] = []; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [c, d] = p[i], [e, f] = p[j]; if (d > b !== f > b) cut.push(((e - c) * (b - d)) / (f - d) + c); } cut.sort((q, w) => q - w); if (!cut.length) continue;
        let k = 0; for (let a = x0; a <= x1; a += 2) { while (k < cut.length && cut[k] <= a) k++; if (k === cut.length) break; if ((cut.length - k) & 1) mark(a, b); }
      } };
    laySouth({ poly: (p, t) => { if (t !== GRASS) fill(p); }, disc: (cx, cy, q) => { for (let b = -q; b <= q; b += 2) for (let a = -q; a <= q; a += 2) if (Math.hypot(a, b) < q) mark(cx + a, cy + b); }, line: (p, w) => { for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], l = Math.hypot(bx - ax, by - ay) || 1; for (let s = 0; s <= l; s += 2) for (let o = -w / 2; o <= w / 2; o += Math.min(2, w)) mark(ax + ((bx - ax) * s - (by - ay) * o) / l, ay + ((by - ay) * s + (bx - ax) * o) / l); } } });
    for (const [, p] of SOUTH_BUILDINGS) fill(p);
  }
  for (let b = y - r; b <= y + r + 3.9; b += 4) for (let a = x - r; a <= x + r + 3.9; a += 4) if (near_.has(Math.floor((Math.min(b, y + r) + 2000) / 4) * 4096 + Math.floor((Math.min(a, x + r) + 2000) / 4))) return true;
  return false;
}
