/**
 * The north of the town: both sides of Кочанска Река from the mosque up to the sports ground Бавчалк, the houses on the slopes, the water
 * works on the hill and the road to the dam. Streets, the river and the sports grounds are measured; most houses stand where the picture
 * from above shows houses, but which one is where is made up. The plan is in upper-data.ts, the sources in art/town-notes.md.
 */
import { CROSSINGS, LIFT, UPPER_CARS as CARS, UPPER_LAMPS, UPPER_MADE, UPPER_MOUTHS, UPPER_PATHS, UPPER_PLANTS, UPPER_REAL, UPPER_STREETS as PACKED } from './upper-data.js';
import { streetPlaces } from './east.js';
import { unpackPlants, unpackShapes } from './west-pack.js';
import { westLook } from './west.js';
import type { Look } from './looks.js';
import type { PropKind, Pt } from './world.js';

export { CROSSINGS } from './upper-data.js';
const GRAVEL = 1, PAVER = 2, CONCRETE = 3, ROAD = 4, SAND = 8, PITCH = 14, COURT = 16;
interface Pen { poly: (p: Pt[], t: number) => void; line: (p: Pt[], width: number, t: number) => void }
const back = (p: Pt[]): Pt[] => p.map(([x, y]) => [x, Math.round((y - LIFT) * 10) / 10]), shapes = (s: string) => unpackShapes(s).map(back);
const STREETS = PACKED.map(([w, n, s]): [number, string, Pt[]] => [w, n, shapes(s)[0]]), PATHS = shapes(UPPER_PATHS);
const mid = (p: Pt[]): Pt => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length], heading = ([a, b]: Pt[]) => (Math.round((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI) + 360) % 360;
const near = (x: number, y: number, p: Pt[]) => { let d = 1e9; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, e] = p[i], u = c - a, v = e - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(a + u * t - x, b + v * t - y)); } return d; };

export const UPPER_LAWNS: Pt[][] = [[[-1646, -2118], [2478, -2118], [2478, -1034], [-1646, -1034]]];

/* ---------- Бавчалк: the sports ground at the river ---------- */

/** The pitch of green plastic, the court with two baskets, the small pitch of earth, the concrete for skaters, the machines, the swings. */
export const BAV = {
  big: [[-225.8, -1957], [-217.4, -1917.7], [-195.3, -1922.4], [-203.7, -1961.7]] as Pt[], basket: [[-214, -1908.5], [-208.3, -1880.2], [-191.9, -1883.5], [-197.5, -1911.8]] as Pt[],
  small: [[-258.3, -1965.5], [-252.7, -1953.4], [-232.6, -1958.9], [-238, -1970.6]] as Pt[], skate: [[-232.9, -1982.8], [-225.3, -1985.9], [-230.7, -1996.1], [-237.4, -1992.8]] as Pt[],
  fit: [[-253.1, -1985.3], [-244.8, -1982.3], [-237.3, -1995.3], [-245.6, -1998.6]] as Pt[], play: [[-184.7, -1924.3], [-166.8, -1925.4], [-184, -1949.4], [-192.5, -1947]] as Pt[],
  terrace: [[-186, -1914.5], [-176.5, -1916], [-175.6, -1904.4], [-184.6, -1903]] as Pt[],
};
/** Between two corners of a lot: s along the first edge, o along the last one, both from 0 to 1. */
export const spotIn = ([a, b, , d]: Pt[], s: number, o: number): Pt => [a[0] + (b[0] - a[0]) * s + (d[0] - a[0]) * o, a[1] + (b[1] - a[1]) * s + (d[1] - a[1]) * o];
export const TABLES = [[0.2, 0.2], [0.2, 0.7], [0.5, 0.45], [0.8, 0.2], [0.8, 0.7]].map(([s, o]) => spotIn(BAV.terrace, s, o));
export const SWINGS: [Pt, Pt] = [[-180.5, -1929.5], [-174.8, -1930]], SLIDE: Pt = [-184.6, -1938], MACHINES = [[0.2, 0.3], [0.2, 0.75], [0.5, 0.5], [0.8, 0.3], [0.8, 0.75]].map(([s, o]) => spotIn(BAV.fit, s, o)), RAMPS = [[0.5, 0.14], [0.5, 0.86]].map(([s, o]) => spotIn(BAV.skate, s, o));

/* ---------- the ground ---------- */

export function layUpper(pen: Pen) {
  pen.poly([[398, -1294], [441, -1295], [444, -1172], [404, -1172]], CONCRETE); // the yard of the water works
  for (const p of PATHS) pen.line(p, 1.9, CONCRETE);
  for (const [w, , p] of STREETS) if (w > 3.3) pen.line(p, w + 1.8, CONCRETE);
  for (const [w, , p] of STREETS) if (w <= 3.3) pen.line(p, w, GRAVEL);
  pen.poly(BAV.big, PITCH); pen.poly(BAV.basket, COURT); pen.poly(BAV.small, GRAVEL); pen.poly(BAV.skate, CONCRETE); pen.poly(BAV.fit, SAND); pen.poly(BAV.play, SAND); pen.poly(BAV.terrace, PAVER);
  for (const [p, w] of CROSSINGS) pen.line(p, w, CONCRETE);
  for (const [w, , p] of STREETS) if (w > 3.3) pen.line(p, w, ROAD);
  for (const [w, p] of UPPER_MOUTHS) pen.line(p, w, ROAD);
}
/** Streets with a white line in the middle: ул. Борис Трајковски, the road to the dam, ул. Стамен Манов. */
export const UPPER_ROAD = STREETS.filter(([w]) => w > 6).map((s) => s[2]);
/** The lines on the pitch and on the court. */
export const upperLines = (): [number, number, number, number, number][] => {
  if (!PACKED.length) return []; const out: [number, number, number, number, number][] = [];
  for (const p of [BAV.big, BAV.basket]) { const g = (s: number, o: number) => spotIn(p, s, o), put = (a: Pt, b: Pt) => out.push([...a, ...b, 0.1]), box = (s0: number, o0: number, s1: number, o1: number) => { put(g(s0, o0), g(s1, o0)); put(g(s1, o0), g(s1, o1)); put(g(s1, o1), g(s0, o1)); put(g(s0, o1), g(s0, o0)); };
    box(0.02, 0.03, 0.98, 0.97); put(g(0.5, 0.03), g(0.5, 0.97)); box(0.02, 0.28, p === BAV.big ? 0.16 : 0.2, 0.72); box(p === BAV.big ? 0.84 : 0.8, 0.28, 0.98, 0.72); const c = g(0.5, 0.5); for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, b = a + Math.PI / 8, r = p === BAV.big ? 3 : 1.8; put([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r], [c[0] + Math.cos(b) * r, c[1] + Math.sin(b) * r]); } }
  return out;
};

/* ---------- houses ---------- */

const REAL = shapes(UPPER_REAL).map((p, i): [string, Pt[]] => [`r${7000 + i}`, p]), MADE = shapes(UPPER_MADE).map((p, i): [string, Pt[]] => [`m${6000 + i}`, p]);
/** The café beside the river, the hut at the entrance, the two halls of the water works with solar panels on them, and the house of the watchman. */
export const WORKS: Pt[][] = [[[415.3, -1237.5], [411.5, -1261.4], [431.6, -1266.6], [435.4, -1242.3]], [[420, -1178], [408.5, -1235], [426, -1239], [438, -1182]]];
const OWN: [string, Pt[]][] = [['bavca', [[-172.7, -1899.5], [-174.2, -1911], [-164.7, -1909], [-162.7, -1898.5]]], ['bav-hut', [[-259.6, -1979.4], [-265.6, -1976.8], [-268, -1982.5], [-262, -1985]]], ['water-a', WORKS[0]], ['water-b', WORKS[1]], ['water-house', [[423.2, -1284], [413.4, -1283.4], [412.6, -1288.8], [422.8, -1289.6]]]];
export const UPPER_HOUSES: [string, Pt[]][] = PACKED.length ? [...REAL, ...MADE, ...OWN] : [];
const SHOPS: [number, number, string, string, string, string, string][] = [ // where, name, background, letters, what is behind the glass, kind of place
  [-158, -1190, 'МАРКЕТ', '#c8202a', '#ffffff', 'm', 'Продавница'], [-256, -1492, 'КАЈ ГАЦО', '#3a2a22', '#f0d68a', 'k', 'Кафе'], [-203, -1374, 'PET GROOMING', '#f4f2ee', '#c84a8a', 'h', 'Салон за миленици'], [-157, -1133, 'AGARTHA', '#26282b', '#e0bf7a', 'o', 'Дуќан'], [-278, -1143, 'KLIMA EXPERT', '#2456a8', '#ffffff', 'e', 'Клима уреди'],
];
const OPEN = (PACKED.length ? SHOPS : []).map((s) => { let best = MADE[0], d = 1e9; for (const h of [...REAL, ...MADE]) { const [x, y] = mid(h[1]), f = mid(h[1].slice(0, 2)), q = Math.hypot(x - s[0], y - s[1]); if (q < d && STREETS.some(([w, , p]) => w > 3.3 && near(f[0], f[1], p) < w / 2 + 5)) { d = q; best = h; } } return { s, h: best }; });
const HALL: Look = { floors: 1, low: 5.4, bay: 4.6, wall: '#eceae4', plinth: '#9a958a', trim: '#b9bcbc', frame: '#5a5d5f', front: [heading(WORKS[1])], up: '.', ground: 'w.gw', side: '.w', yard: 'w.w', roof: 'flat', tiles: '#b4b8b8', chimneys: 0, ac: 0 };
export const UPPER_LOOKS: Record<string, Look> = {
  ...Object.fromEntries(OPEN.map(({ s, h }) => [h[0], { ...westLook(h[0], h[1]), ground: 'SES', shops: s[5] }])),
  bavca: { floors: 1, low: 3.3, bay: 3.1, wall: '#e8dcc4', plinth: '#7a6a58', trim: '#5a4030', frame: '#5a4030', front: [heading(OWN[0][1])], up: '.', ground: 'SES', side: 'WW', yard: 'w.', roof: 'flat', tiles: '#7d7a72', chimneys: 0, shops: 'k', ac: 0.2 },
  'bav-hut': { floors: 1, low: 2.7, bay: 2.8, wall: '#b98a5c', plinth: '#8a8378', trim: '#6a4a34', frame: '#5a4030', front: [heading(OWN[1][1])], up: '.', ground: 'wD', side: 'w', yard: '.', roof: 'gable', tiles: '#8d4434', rise: 1.3, chimneys: 0, ac: 0 },
  'water-a': { ...HALL, front: [heading(WORKS[0])] }, 'water-b': HALL, 'water-house': { ...HALL, low: 3, bay: 3, front: [heading(OWN[4][1])], ground: 'wDw', side: 'w', yard: 'w.', roof: 'hip', tiles: '#a5543a', rise: 1.6 },
};
export const UPPER_SIGNS = PACKED.length ? [
  ...OPEN.map(({ s, h }) => ({ on: h[0], face: heading(h[1]), at: 0.5, w: Math.min(5.5, 1 + s[2].length * 0.4), z: 2.75, h: 0.55, text: s[2], bg: s[3], fg: s[4] })), { on: 'bavca', face: heading(OWN[0][1]), at: 0.5, w: 5.4, z: 2.65, h: 0.6, text: 'КАФЕ БАР БАВЧА', bg: '#3a2a22', fg: '#f0d68a' },
] : [];

/* ---------- fences, trees, lamps, names ---------- */

type Fence = 'mesh' | 'pipe' | 'wood';
const ring = (p: Pt[], gate: number): Pt[] => { const [a, b] = p, l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = gate / l; return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ...p.slice(1), a]; };
export const UPPER_FENCES: [Fence, Pt[]][] = PACKED.length ? [
  ...CROSSINGS.flatMap(([p, w]): [Fence, Pt[]][] => { const [a, b] = [p[0], p[p.length - 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [(-(b[1] - a[1]) / l) * (w / 2 - 0.15), ((b[0] - a[0]) / l) * (w / 2 - 0.15)]; return [1, -1].map((s): [Fence, Pt[]] => ['pipe', [[a[0] + n[0] * s, a[1] + n[1] * s], [b[0] + n[0] * s, b[1] + n[1] * s]]]); }),
  ['mesh', ring(BAV.big, 3)], ['mesh', ring(BAV.basket, 3)], ['wood', ring(BAV.play, 4)], ['mesh', [[425, -1172], [444, -1172], [443, -1240], [441, -1295], [398, -1294], [401, -1230], [404, -1178]]],
] : [];
export const UPPER_TREES = (): [PropKind, number, number, number][] => unpackPlants(UPPER_PLANTS).map(([x, y, v]) => (v === 5 ? ['bush', x, y - LIFT, 0] : v > 7 ? ['pine', x, y - LIFT, v - 8] : ['tree', x, y - LIFT, v]));
export const UPPER_LAMP_POSTS = UPPER_LAMPS.map(([x, y, a]): [number, number, number, number] => [x, y, a, 1]);
export const UPPER_CARS: [number, number, number][] = PACKED.length ? CARS : [];
/** The basins of the water works. */
export const UPPER_CABINS: [Pt[], number, string, string][] = PACKED.length ? [[[402, -1281], 4.4], [[402.6, -1269], 4.4]].map(([c, r]): [Pt[], number, string, string] => [Array.from({ length: 14 }, (_, i): Pt => [(c as Pt)[0] + 3 + Math.cos((i * Math.PI) / 7) * (r as number), (c as Pt)[1] + Math.sin((i * Math.PI) / 7) * (r as number)]), 1.1, '#c4c0b4', '#3f7886']) : [];
/** Wooden poles that carry the cables along the narrow streets, street by street. */
export const POLES: Pt[][] = STREETS.filter(([w, n]) => w > 3.3 && w < 6 && /Сандански|Кратовче|Ловџија|Самуил|Делчев/.test(n)).map(([w, , p]) => {
  const out: Pt[] = []; let left = 9; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], l = Math.hypot(c - a, d - b); while (left < l) { const t = left / l, x = a + (c - a) * t + ((d - b) / l) * (w / 2 + 0.6), y = b + (d - b) * t - ((c - a) / l) * (w / 2 + 0.6); if (y < -1092 && STREETS.every(([v, , q]) => near(x, y, q) > v / 2 + 0.35) && CROSSINGS.every(([q]) => near(x, y, q) > 6)) out.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]); left += 31; } left -= l; } return out;
}).filter((p) => p.length);
const box = (p: Pt[], m = 2): [number, number, number, number] => [Math.min(...p.map((q) => q[0])) - m, Math.min(...p.map((q) => q[1])) - m, Math.max(...p.map((q) => q[0])) + m, Math.max(...p.map((q) => q[1])) + m];
export const UPPER_PLACES: [string, string, number, number, number, number][] = PACKED.length ? [
  ...OPEN.map(({ s, h }): [string, string, number, number, number, number] => [s[2], s[6], ...box(h[1], 4)]), ['Кафе бар Бавча', 'Кафе', ...box([...OWN[0][1], ...BAV.terrace])], ['Детско игралиште „Бавчалк“', 'Игралиште', ...box(BAV.play)], ['Игралиште', 'Бавчалк', ...box(BAV.big)], ['Кошаркарско игралиште', 'Бавчалк', ...box(BAV.basket)], ['Скејт парк', 'Бавчалк', ...box(BAV.skate)], ['Фитнес на отворено', 'Бавчалк', ...box(BAV.fit)],
  ['Бавчалк', 'Излетиште', -272, -2010, -160, -1854], ['Чиста вода', 'Вода за градот', 392, -1298, 450, -1168], ...streetPlaces(STREETS),
] : [];
export const UPPER_PINS: [string, string, number, number][] = [['Бавчалк', 'Излетиште', -212, -1935], ['Чиста вода', 'Вода за градот', 424, -1236]];
/** Poles, ramps, machines and tables stand in the way. */
export const upperSolid = (): Pt[] => PACKED.length ? [...POLES.flat(), ...MACHINES, ...TABLES, ...RAMPS, SLIDE, ...SWINGS, ...[BAV.big, BAV.basket].flatMap((p) => [0.02, 0.98].flatMap((s) => (p === BAV.big ? [0.43, 0.57] : [0.5]).map((o) => spotIn(p, s, o))))] : [];
