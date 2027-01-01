/**
 * The quarters on the hills east of the centre: the streets behind ул. Тодосија Паунов, Доклевац, everything between ул. Вељко Влаховиќ,
 * ул. Стамен Манов and ул. Никола Пампуров, and the few streets at the south west corner of the map. The plan is in east-data.ts;
 * what was seen and what is a guess: art/town-notes.md. south.ts takes everything from here into its own lists, as from north.ts.
 */
import { EAST_LAMPS, EAST_MOUTHS, EAST_PATHS, EAST_REAL, EAST_STREETS, PACKED_HOUSES, PACKED_TREES } from './east-data.js';
import { unpackHouses, unpackTrees } from './east-pack.js';
import type { Look } from './looks.js';
import type { PropKind, Pt } from './world.js';

export { EAST_CARS } from './east-data.js';
const CONCRETE = 3, ROAD = 4, COURT = 16, GRAVEL = 1;
interface Pen { poly: (p: Pt[], t: number) => void; line: (p: Pt[], width: number, t: number) => void }

/** Here everything stands in the plan: no simple houses from the picture above. */
export const inEast = (x: number, y: number) => (x > 176 && y < 330) || (x > 140 && y < -350) || (x < -120 && y > 162);

/* ---------- the ground ---------- */

/** The football court above the ravine, the concrete one at ОМУ Ристо Јуруков. */
const PITCHES: Pt[][] = [[[517.5, -546.5], [549, -555.5], [562, -515], [528, -497]], [[176.8, -316.6], [223.4, -304], [217, -280.4], [176.8, -291]]];
/** Below everything that was there before. */
export function layEast(pen: Pen) {
  for (const [w, , p] of EAST_STREETS) pen.line(p, w + (w > 6 ? 2.8 : 1.7), CONCRETE);
  for (const p of EAST_PATHS) pen.line(p, 1.9, CONCRETE);
  pen.poly([[838, -431], [849, -445], [854, -429], [842, -418]], GRAVEL); pen.poly([[990, -198], [992, -184], [1012, -186], [1018, -230], [1011, -230], [1011, -198]], CONCRETE);
  pen.poly(PITCHES[0], CONCRETE); pen.poly(PITCHES[1], COURT);
  for (const [w, , p] of EAST_STREETS) pen.line(p, w, ROAD);
}
/** On top of everything: asphalt where one of these streets meets an older one. */
export function layEastMouths(pen: Pen) { for (const [w, p] of EAST_MOUTHS) pen.line(p, w, ROAD); }
/** Is this spot off the new asphalt, and so far away from it? */
const off = (x: number, y: number, far: number, boxes: typeof BOXES) => boxes.every(([w, a, b, x0, y0, x1, y1]) => { const m = w / 2 + far; if (x < x0 - m || x > x1 + m || y < y0 - m || y > y1 + m) return true; const ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(a[0] + ex * t - x, a[1] + ey * t - y) > m; });
/** The pieces of street that could be within NEXT metres of a square of CELL metres. Fences ask for every half metre of theirs; with all streets each time that took a third of a second before the game could begin. */
const CELL = 24, NEXT = 8; let near: Map<number, typeof BOXES> | null = null; const NONE: typeof BOXES = [], cell = (v: number) => Math.floor(v / CELL);
function around(x: number, y: number) {
  if (!near) { near = new Map(); for (const b of BOXES) { const m = b[0] / 2 + NEXT; for (let i = cell(b[3] - m); i <= cell(b[5] + m); i++) for (let j = cell(b[4] - m); j <= cell(b[6] + m); j++) { const k = i * 65536 + j; const l = near.get(k); if (l) l.push(b); else near.set(k, [b]); } } }
  return near.get(cell(x) * 65536 + cell(y)) ?? NONE;
}
export const offEast = (x: number, y: number, far: number) => off(x, y, far, far <= NEXT ? around(x, y) : BOXES);
/** The same, asking every street: for the test. */
export const offEastSlow = (x: number, y: number, far: number) => off(x, y, far, BOXES);
const BOXES = EAST_STREETS.flatMap(([w, , p]) => p.slice(1).map((b, i): [number, Pt, Pt, number, number, number, number] => { const a = p[i]; return [w, a, b, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; }));
/** What is left of a fence once the new streets go through it. */
export function gates(p: Pt[]): Pt[][] {
  if (p.slice(1).every((b, i) => { const a = p[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5) || 1; for (let k = 0; k <= n; k++) if (!offEast(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, 0.4)) return false; return true; })) return [p];
  const out: Pt[][] = []; let run: Pt[] = []; const end = () => { if (run.length > 1 && Math.hypot(run[0][0] - run[run.length - 1][0], run[0][1] - run[run.length - 1][1]) > 1) out.push(run); run = []; };
  p.forEach((b, i) => { if (!i) { if (offEast(b[0], b[1], 0.4)) run.push(b); return; } const a = p[i - 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5) || 1; for (let k = 1; k <= n; k++) { const q: Pt = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]; if (!offEast(q[0], q[1], 0.4)) { end(); continue; } if (run.length > 1 && k > 1) run.pop(); run.push(q); } }); end(); return out;
}
/** The grass one can walk on; `edge`: the northern side of ул. Тодосија Паунов, from west to east. */
export const eastLawns = (edge: Pt[]): Pt[][] => [[[140, -1036], [2472, -1036], [2472, edge[edge.length - 1][1]], ...[...edge].reverse(), [177, edge[0][1]], [177, -349], [140, -349]], [[-366, 164], [-200, 164], [-268, 211], [-268, 538], [-366, 538]]];

type Fence = 'iron' | 'pipe' | 'mesh' | 'low' | 'white' | 'wall' | 'rail' | 'wood';
export const eastFences = (): [Fence, Pt[]][] => [['mesh', [[517.7, -546.9], [548.8, -555.9], [561.8, -515.3]]], ['mesh', [[528.4, -497.3], [518, -545.7]]]];

/* ---------- houses ---------- */

const FILL = unpackHouses(PACKED_HOUSES).map((p, i): [string, Pt[]] => [`e${i}`, p]);
export const EAST_HOUSES: [string, Pt[]][] = [...EAST_REAL, ...FILL];
const RAW = ['#a8583f', '#b0603f', '#9c5040', '#b46a48'], PLASTER = ['#efece4', '#e6dcc4', '#e2d2ae', '#d9c4a0', '#f1efe8', '#dccbb8', '#e8d0bc', '#d2c6ae', '#cfd4d0'], TILES = ['#a8492f', '#b25a3c', '#98503c', '#9f4a34', '#a5543a'];
/** The first edge of a house in the rows is its front. */
const heading = ([a, b]: Pt[]) => (Math.round((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI) + 360) % 360;
/** As the houses there are: brick that never got its plaster, white parapets, a garage below, small old ones in between. */
export function eastLook(id: string, p: Pt[]): Look {
  const i = Number(id.slice(1)), v = (k: number) => { const q = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return q - Math.floor(q); }, any = <T>(l: T[], k: number) => l[Math.floor(v(k) * l.length)];
  const raw = v(1) < 0.3, old = !raw && v(2) < 0.2, wall = any(raw ? RAW : PLASTER, 3), f = heading(p);
  if (old) return { floors: 1, low: 3.1, bay: 2.9, wall, plinth: '#8a8378', trim: '#d8cfbc', frame: any(['#6a4a34', '#e8e4da'], 4), front: [f], up: '.', ground: any(['wDw', 'wwD', 'Dww'], 5), side: 'w.', yard: 'w.w', roof: 'hip', tiles: any(TILES, 6), chimneys: 1, shops: 'x', ac: 0.15 };
  const floors = v(7) < 0.3 ? 3 : 2;
  return { floors, low: 3, tall: 2.9, bay: 3, wall, plinth: '#8a8378', trim: raw ? '#cfc8ba' : any(['#e4dcca', '#f0ece2', '#c9b48c'], 8), frame: any(['#f0ede6', '#f0ede6', '#6a4a34'], 9), front: [f, (f + 180) % 360].slice(0, v(10) < 0.4 ? 2 : 1), up: any(raw ? ['BwB', 'BdB', 'UwB', 'BBw'] : ['BwB', 'wBw', 'BdB', 'wBB', 'LwB'], 11), ground: any(['gDw', 'wDg', 'ggD', 'wDw', 'Dgg'], 12), side: any(['w.', '.w', 's.'], 13), yard: 'wBw', rail: any(raw ? ['solid', 'bars'] : ['bars', 'solid', 'curly', 'stone'], 14), railing: v(15) < 0.5 ? '#e6e1d6' : '#4a4c4f', roof: v(16) < 0.6 ? 'hip' : 'gable', tiles: any(TILES, 6), rise: 2.1, chimneys: 1 + Math.floor(v(17) * 2), shops: 'x', ac: 0.22 };
}
const SHOPS: [number, number, string, string, string, string][] = [ // where, name, background, letters, what is behind the glass
  [555, -226, 'АВТО СЕРВИС', '#26282b', '#f0c43a', 'e'], [583, -240, 'ФРИЗЕРСКО СТУДИО', '#f4f2ee', '#8a3a6a', 'h'], [726, -287, 'АВТО ДЕТАЈЛИНГ', '#17181a', '#ffffff', 'e'], [579, -55, 'АВТО СЕРВИС', '#c8322a', '#ffffff', 'e'], [816, -500, 'СТИЛ', '#f4f2ee', '#26282b', 'h'], [391, -875, 'БЕРБЕР', '#26282b', '#ffffff', 'h'],
  [1546, -688, 'БЕРБЕР', '#1f3f6a', '#ffffff', 'h'], [1489, -434, 'НЕНА ДИЗАЈН', '#f4f2ee', '#b03a6a', 't'], [1415, -393, 'TAXI ROYAL', '#f0c43a', '#17181a', 'o'], [1339, -236, 'VALMAL', '#2456a8', '#ffffff', 'o'], [1566, 28, 'АВТО ДЕЛОВИ', '#d8232a', '#ffffff', 'e'],
];
/** The tall iron cross on the meadow beside the chapel. */
export const IRON_CROSS: Pt = [860, -437];
const mid = (p: Pt[]): Pt => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
/** The shop is in the house that stands closest to its place. */
const OPEN = SHOPS.map((s) => { let best = FILL[0], d = 1e9; for (const h of FILL) { const [x, y] = mid(h[1]), q = Math.hypot(x - s[0], y - s[1]); if (q < d) { d = q; best = h; } } return { s, h: best }; });
export const EAST_LOOKS: Record<string, Look> = {
  ...Object.fromEntries(OPEN.map(({ s, h }) => [h[0], { ...eastLook(h[0], h[1]), ground: s[2].startsWith('АВТО') ? 'gEg' : 'SES', shops: s[5] }])),
  // The filter station: bare concrete with broken windows, grown over
  w863356650: { floors: 3, low: 3.8, tall: 3.4, bay: 3.6, wall: '#a9a498', plinth: '#7d796f', trim: '#8f8a7e', frame: '#6a6a66', front: [0, 90, 180, 270], up: 'w.sw', ground: 'g.ww', side: 'w.', yard: 'w.', roof: 'flat', tiles: '#85827a', chimneys: 0, shops: 'x', ac: 0 },
  ...Object.fromEntries(['w863356648', 'w863356649', 'w863356655'].map((id): [string, Look] => [id, { floors: 1, low: 4.6, wall: '#aaa599', plinth: '#827e74', trim: '#97938a', frame: '#6a6a66', front: [0], up: '.', ground: '.', side: '.', yard: '.', roof: 'flat', tiles: '#7f8478', chimneys: 0, ac: 0 }])),
  'sv-dimitrija': { floors: 1, low: 3.2, bay: 2.8, wall: '#e8d4a6', plinth: '#9a8f78', trim: '#b8683e', frame: '#6a4a34', front: [270], up: '.', ground: 'tDt', side: '.t', yard: 't', roof: 'gable', tiles: '#b0492f', rise: 1.9, chimneys: 0, ac: 0 },
  'white-gable': { floors: 1, low: 4.4, bay: 4, wall: '#ece9e1', plinth: '#a39c8c', trim: '#d2ccbe', frame: '#8a8378', front: [180], up: '.', ground: 'DsD', side: 'w.', yard: '.', roof: 'gable', tiles: '#7d6a58', rise: 3, chimneys: 1, ac: 0 },
};
export const EAST_SIGNS = OPEN.map(({ s, h }) => ({ on: h[0], face: heading(h[1]), at: 0.5, w: Math.min(5.5, 1 + s[2].length * 0.4), z: 2.75, h: 0.55, text: s[2], bg: s[3], fg: s[4] }));

/* ---------- trees, lamps, names ---------- */

export const EAST_TREES: [PropKind, number, number, number][] = [
  ...unpackTrees(PACKED_TREES).map(([x, y, v]): [PropKind, number, number, number] => (v === 5 ? ['bush', x, y, 0] : ['tree', x, y, v])),
  // Around the filter station and on the way up to the old white house
  ...([[424, -206], [430, -210], [438, -208], [444, -204], [402, -190], [396, -170], [420, -140], [470, -118]] as Pt[]).map(([x, y]): [PropKind, number, number, number] => ['tree', x, y, 2]), ...Array.from({ length: 14 }, (_, i): [PropKind, number, number, number] => ['pine', 1021 + ((i * 7) % 5) * 2, -204 - i * 9, i % 2 ? 1 : 3]),
];
export const EAST_LAMP_POSTS = EAST_LAMPS.map(([x, y, a]): [number, number, number, number] => [x, y, a, 1]);
/** A name every forty metres of every street that has one. */
export const streetPlaces = (l: [number, string, Pt[]][]) => l.flatMap(([w, name, p]) => { if (!name) return []; const out: [string, string, number, number, number, number][] = [], m = w / 2 + 4; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], k = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / 40)); for (let j = 0; j < k; j++) { const x = a + ((c - a) * j) / k, y = b + ((d - b) * j) / k, u = a + ((c - a) * (j + 1)) / k, v = b + ((d - b) * (j + 1)) / k; out.push([`ул. ${name}`, `ул. ${name}`, Math.min(x, u) - m, Math.min(y, v) - m, Math.max(x, u) + m, Math.max(y, v) + m]); } } return out; });
export const EAST_PLACES: [string, string, number, number, number, number][] = [
  ['Свети Димитрија', 'Црква', 840, -446, 872, -412], ['Филтер станица', 'Вода за градот', 392, -222, 484, -98], ['Игралиште', 'Фудбал', 512, -560, 566, -492], ...OPEN.map(({ s, h }): [string, string, number, number, number, number] => { const [x, y] = mid(h[1]); return [s[2], 'Продавница', x - 8, y - 8, x + 8, y + 8]; }), ...streetPlaces(EAST_STREETS),
];
export const EAST_PINS: [string, string, number, number][] = [['Свети Димитрија', 'Црква', 843, -425], ['Филтер станица', 'Вода за градот', 440, -166], ['Игралиште', 'Фудбал', 538, -528]];
