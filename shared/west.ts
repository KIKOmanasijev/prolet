/**
 * The western half of the town and the fields in the south: from ул. Страшо Ербапче with the hospital and the hill Локубија over
 * ул. Роза Петрова, ул. Скопска and ул. Павлина Вељанова to the stadium, the pool and the two fuel stations at the way out.
 * The plan is in west-data.ts; what was seen and what is a guess: art/town-notes.md. south.ts takes everything from here into its lists.
 */
import { WEST_CANAL, WEST_GRAVES, WEST_HOUSES_PACKED, WEST_LAMPS, WEST_LANDS, WEST_MADE_PACKED, WEST_MOUTHS, WEST_PATHS, WEST_PLANTS, WEST_REAL, WEST_STREETS as PACKED } from './west-data.js';
import { unpackPlants, unpackShapes } from './west-pack.js';
import { FIELD_GRAVES } from './fields.js';
import { eastLook, streetPlaces } from './east.js';
import type { Look } from './looks.js';
import type { PropKind, Pt } from './world.js';

export { WEST_CARS, WEST_LANDS, WEST_CANAL } from './west-data.js';
const GRAVEL = 1, CONCRETE = 3, ROAD = 4, WATER = 5, SAND = 8, PLAZA = 15, COURT = 16;
interface Pen { poly: (p: Pt[], t: number) => void; line: (p: Pt[], width: number, t: number) => void; disc: (x: number, y: number, r: number, t: number) => void }
export const WEST_STREETS = PACKED.map(([w, n, s]): [number, string, Pt[]] => [w, n, unpackShapes(s)[0]]);
const PATHS = unpackShapes(WEST_PATHS);

/** Here everything stands in the plan: no simple houses from the picture above. */
export const inWest = (x: number, y: number) => x < -366 || y > 538;

/* ---------- places with a shape of their own ---------- */

/** A box that stands at an angle: its middle, half its length along the way (u, v), half its width across. */
const turned = ([x, y]: Pt, u: number, v: number, a: number, b: number): Pt[] => ([[-a, -b], [a, -b], [a, b], [-a, b]] as Pt[]).map(([s, o]) => [Math.round((x + u * s - v * o) * 10) / 10, Math.round((y + v * s + u * o) * 10) / 10]);
/** Споменик на слободата on Локубија: the middle of its round floor. It is open to the north, the mosaics stand towards the plain. */
export const MONUMENT: Pt = [-462.4, -392.9];
/** The wall with the paintings below the hill, along its yard on ул. Кирил и Методиј. */
export const MURAL: [Pt, Pt] = [[-402.4, -425], [-399.2, -391]];
/** The pitch of the stadium: its middle, the way it runs, half its length and width; the stand on its western side, and the blue seats on it. */
export const PITCH = { at: [-527, 752.5] as Pt, u: -0.236, v: 0.972, long: 51, wide: 33 };
const across = (o: number, s = 0): Pt => [PITCH.at[0] + PITCH.u * s - PITCH.v * o, PITCH.at[1] + PITCH.v * s + PITCH.u * o];
export const STAND = turned(across(44), PITCH.u, PITCH.v, 32, 4.4);
/** The basin, green at the end of the summer. */
export const POOL = turned([-637, 889], -0.286, 0.958, 22, 9), SLIDE: Pt = [-618.5, 879];
const FUEL = { mak: { at: [-852.4, 1196.4] as Pt, u: 0.485, v: -0.875 }, luk: { at: [-932.4, 1258.4] as Pt, u: 0.435, v: -0.9 } }, spot = (f: { at: Pt; u: number; v: number }, s: number, o: number): Pt => [f.at[0] + f.u * s - f.v * o, f.at[1] + f.v * s + f.u * o];
const station = (f: { at: Pt; u: number; v: number }, a: number, b: number) => ({ roof: turned(f.at, f.u, f.v, a, b), posts: [[-a + 2.4, 0], [a - 2.4, 0]].map(([s, o]) => spot(f, s, o)), pumps: [[-3.2, 0], [3.2, 0]].map(([s, o]) => spot(f, s, o)) });
export const WEST_CANOPIES = { 'mak-west': station(FUEL.mak, 6, 4.6), 'lukoil-west': station(FUEL.luk, 13, 6.5) };
/** ул. Лазар Андонов goes over the river here. */
const OVER: Pt[] = [[-325, 538.8], [-290, 552.6]];
/** The railway to Штип, on from where it left the old map. */
export const RAIL_WEST: Pt[] = [[-271, 251], [-307.2, 263.2], [-323.2, 268], [-354.7, 283.4], [-384.1, 305.6], [-402.3, 323.6], [-414.2, 334.5], [-429.9, 354.8], [-451.1, 385.3], [-467, 420.2], [-551.6, 597.5], [-636.4, 786.9], [-699.9, 917.7], [-761.7, 1123.3], [-793, 1233.9], [-810.5, 1276]];

/* ---------- the ground ---------- */

const L = WEST_LANDS, has = (k: string) => L[k] ?? [];
/** The pieces of a line that stay west of the drawn centre. */
function short(p: Pt[]): Pt[][] {
  const X = -373, out: Pt[][] = [[]], far = ([x, y]: Pt) => x <= X || y < -354 || y > 164; if (p.every(far)) return [p];
  p.forEach((b, i) => { const a = p[i - 1]; if (a && far(a) !== far(b) && (a[0] - X) * (b[0] - X) < 0) { const t = (X - a[0]) / (b[0] - a[0]), c: Pt = [X, a[1] + (b[1] - a[1]) * t]; if (far(a)) out[out.length - 1].push(c); else out.push([c]); } if (far(b)) out[out.length - 1].push(b); else if (out[out.length - 1].length) out.push([]); });
  return out.filter((q) => q.length > 1);
}
/** Below everything that was there before. */
export function layWest(pen: Pen) {
  if (!PACKED.length) return;
  // Not into the drawn centre: its own pavements are there already
  for (const [w, , p] of WEST_STREETS) if (w > 2.6) for (const q of short(p)) pen.line(q, w + (w > 6 ? 2.8 : 1.8), CONCRETE);
  for (const p of PATHS) pen.line(p, 1.9, CONCRETE);
  pen.line(RAIL_WEST.slice(4), 5, GRAVEL);
  pen.line(WEST_CANAL, 4.8, CONCRETE); pen.line(WEST_CANAL, 2.4, WATER);
  // Car parks between the blocks, yards, courts
  for (const k of ['clubLot', 'kinderLot', 'lotA', 'lotB', 'lotC', 'lotD', 'lotE']) { pen.line([...has(k), has(k)[0]], 1.4, CONCRETE); pen.poly(has(k), ROAD); }
  pen.poly(has('play'), SAND); pen.poly(has('parkPlay'), SAND); pen.poly(has('kinderPitch'), COURT); pen.poly(has('tennis'), COURT); pen.poly(has('pool'), CONCRETE); pen.poly(POOL, WATER);
  pen.poly([[-666, 236], [-672, 200], [-659.5, 198], [-658.6, 236]], ROAD); pen.poly([[-442, -214], [-486, -232], [-507, -214], [-495, -188], [-466, -190]], CONCRETE); // in front of Малена; the yard of the hospital
  pen.poly([[-399.4, -426], [-386, -428], [-383, -392], [-396.2, -390]], CONCRETE); pen.poly(turned([-452, 757], -0.243, 0.97, 24, 15), CONCRETE);
  pen.disc(...MONUMENT, 19.5, PLAZA); pen.line([[-455, -376], [-447, -355]], 4.4, PLAZA); pen.line([MONUMENT, [-455, -376]], 7, PLAZA);
  pen.poly(turned(spot(FUEL.mak, 0, 4), FUEL.mak.u, FUEL.mak.v, 17, 14), ROAD); pen.poly(turned(spot(FUEL.luk, -5, 2), FUEL.luk.u, FUEL.luk.v, 17, 12), ROAD);
  for (const [w, , p] of WEST_STREETS) if (w <= 2.6) pen.line(p, w, GRAVEL);
  for (const [w, , p] of WEST_STREETS) if (w > 2.6) pen.line(p, w, ROAD);
}
/** On top of everything: asphalt where one of these streets meets an older one, and the bridge. */
export function layWestMouths(pen: Pick<Pen, 'line'>) { if (!PACKED.length) return; pen.line(OVER, 7, CONCRETE); pen.line(OVER, 5, ROAD); for (const [w, p] of WEST_MOUTHS) pen.line(p, w, ROAD); }
const near = (x: number, y: number, [a, b]: Pt, [c, d]: Pt) => { const ex = c - a, ey = d - b, t = Math.max(0, Math.min(1, ((x - a) * ex + (y - b) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(a + ex * t - x, b + ey * t - y); };
/** How far it is to the nearest asphalt here. */
const toRoad = (x: number, y: number) => { let m = 99; for (const [w, , p] of WEST_STREETS) for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]; if (Math.max(a[0], b[0]) < x - 12 || Math.min(a[0], b[0]) > x + 12 || Math.max(a[1], b[1]) < y - 12 || Math.min(a[1], b[1]) > y + 12) continue; m = Math.min(m, near(x, y, a, b) - w / 2); } return m; };
/** Where a street goes over the rails. */
export const WEST_CROSSINGS: [number, number, number][] = ([[-323.6, 267.6, 6]] as [number, number, number][]).concat(WEST_STREETS.flatMap(([w, , p]) => p.slice(1).flatMap((b, i) => { const a = p[i], out: [number, number, number][] = []; for (let k = 5; k < RAIL_WEST.length; k++) { const c = RAIL_WEST[k - 1], d = RAIL_WEST[k], n = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (Math.abs(n) < 1e-6) continue; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / n, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / n; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, w / 2 + 3.4]); } return out; })));
/** The grass one can walk on: all of it. The river, the canal and the houses are closed anyway. */
export const WEST_LAWNS: Pt[][] = [[[-1646, -1038], [-366, -1038], [-366, 1278], [-1646, 1278]], [[-368, 537], [900, 537], [900, 1278], [-368, 1278]]];

/* ---------- fences ---------- */

type Fence = 'iron' | 'pipe' | 'mesh' | 'low' | 'white' | 'wall' | 'rail' | 'wood';
/** Around a piece of land, with gaps for the streets, the paths and the gates. */
function fenced(kind: Fence, p: Pt[], gates: Pt[] = [], ok: (x: number, y: number) => boolean = () => true): [Fence, Pt[]][] {
  const out: [Fence, Pt[]][] = [], q = [...p, p[0]]; let run: Pt[] = []; const end = () => { if (run.length > 1 && Math.hypot(run[0][0] - run[run.length - 1][0], run[0][1] - run[run.length - 1][1]) > 1.5) out.push([kind, run]); run = []; };
  for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n; if (!ok(x, y) || gates.some(([u, v]) => Math.hypot(u - x, v - y) < 3) || toRoad(x, y) < 1.2 || PATHS.some((c) => c.some((e, j) => j && near(x, y, c[j - 1], e) < 1.8))) { end(); continue; } if (run.length > 1 && k > 1) run.pop(); run.push([x, y]); } }
  end(); return out;
}
export const westFences = (): [Fence, Pt[]][] => (PACKED.length ? [
  ...fenced('mesh', L.stadium, [across(52, 20), [-507, 672.5], [-468, 767]]), ...fenced('mesh', L.pool, [[-650, 888], [-625, 866.5]]), ...fenced('mesh', L.tennis, [[-529, 885.5], [-546, 960.5]]), ...fenced('iron', L.kindergarten, [[-770, 631], [-738, 607], [-752, 557]]),
  ...fenced('wall', L.cemetery, [[192, 812], [299, 818], [249, 860]], (_, y) => y > 541), ...fenced('mesh', L.substation), ...fenced('pipe', L.parkPlay, [[-820, 67.5], [-831, 104]]), ...fenced('pipe', L.play, [[-600, 163]]),
] : []);

/* ---------- houses ---------- */

const REAL = unpackShapes(WEST_HOUSES_PACKED).map((p, i): [string, Pt[]] => [`r${i}`, p]), MADE = unpackShapes(WEST_MADE_PACKED).map((p, i): [string, Pt[]] => [`m${i}`, p]).filter(([, [[x, y]]]) => !(x > 396 && x < 440 && y > 528 && y < 655)); // there is a meadow
/** Not on the map: the hotel beside the stadium, the shops of the fuel stations, the house at the pool. */
const SEEN: [string, Pt[]][] = PACKED.length ? [['ale-dar', turned([-449, 757], -0.243, 0.97, 13, 7)], ['mak-west-shop', [[-863.5, 1199.8], [-868.8, 1196.8], [-861.6, 1183.8], [-856.3, 1186.8]]], ['luk-west-shop', [[-956.3, 1268.9], [-961.3, 1278], [-970.4, 1273.2], [-965.8, 1263.9]]], ['pool-house', turned([-629, 911.5], 0.958, 0.286, 7, 3)],
  // Along ул. Коле Неделков, the other half is in vlahov.ts: outlines from above, walls a guess
  ['kn-long', [[-382, -50], [-368.3, -50], [-368.3, -61], [-382, -61]]], ['kn-west', [[-391.2, -66.5], [-380.7, -63.2], [-384.3, -58], [-394.2, -61.9]]], ['kn-far', [[-402.5, -62.8], [-395.6, -62.8], [-395.6, -68], [-402.5, -68]]], ['kn-south', [[-385, -36], [-375.5, -28.6], [-381.5, -18], [-389.5, -23.7]]], ['kn-gable', [[-375.2, -21.6], [-368.7, -18.6], [-372.3, -10.1], [-379.8, -12.7]]], ['kn-stone', [[-388, -17.5], [-383, -15.2], [-385.6, -8.6], [-391, -11.3]]]] : [];
export const WEST_HOUSES: [string, Pt[]][] = [...WEST_REAL, ...REAL, ...MADE, ...SEEN];
const heading = ([a, b]: Pt[]) => (Math.round((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI) + 360) % 360;
const size = (p: Pt[]) => Math.abs(p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + (x * b - a * y) / 2; }, 0)), mid = (p: Pt[]): Pt => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const FRESH = ['#f3f1ea', '#e9e2d0', '#e6d3ac', '#d9c4a0', '#cfd2d0', '#dccbb8', '#e8c9a8', '#d8b98c', '#eceae6'], ROOFS = ['#a8492f', '#b25a3c', '#98503c', '#a5543a', '#8d4434', '#b8674a'];
/** What a house looks like that nobody has looked at closely: sheds and garages, family houses, and what is too large for one. */
export function westLook(id: string, p: Pt[]): Look {
  const i = Number(id.slice(1)) + (id[0] === 'm' ? 3000 : 0), v = (k: number) => { const q = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return q - Math.floor(q); }, any = <T>(l: T[], k: number) => l[Math.floor(v(k) * l.length)], f = heading(p), a = size(p), l = eastLook(`e${i + 9000}`, p);
  if (a < 42) return { floors: 1, low: 2.5, bay: 2.8, wall: any(['#cfc8ba', '#b46a48', '#d9d2c2', '#a9a498'], 31), plinth: '#8a8378', trim: '#bdb5a5', frame: '#6a5a48', front: [f], up: '.', ground: v(32) < 0.5 ? 'g' : 'D', side: '.', yard: '.', roof: v(33) < 0.5 ? 'gable' : 'flat', tiles: any(['#98503c', '#8f8a80', '#a5543a'], 34), rise: 1, chimneys: 0, ac: 0 };
  if (a > 330) return { floors: 1, low: 4.6, bay: 4.2, wall: any(['#d8d4c8', '#cdd2d4', '#e4dcc8'], 35), plinth: '#8f897c', trim: '#a9a498', frame: '#5a5d5f', front: [f], up: '.', ground: 'gwDw', side: 'w.', yard: 'w.', roof: p.length === 4 ? 'gable' : 'flat', tiles: any(['#8f9498', '#a5543a', '#7d8488'], 36), rise: 1.8, chimneys: 0, ac: 0.05 };
  // Down here most of them have their plaster: white, ochre, some grey and new, few still of bare brick
  const raw = v(21) < 0.13, look: Look = { ...l, wall: raw ? l.wall : any(FRESH, 22), tiles: any(ROOFS, 23), trim: raw ? '#cfc8ba' : any(['#f0ece2', '#e4dcca', '#5a5d61', '#c9b48c'], 24) };
  if (!raw && look.floors > 1 && v(25) < 0.16) return { ...look, wall: '#f1f0ec', base: '#53565b', trim: '#3f4245', frame: '#3f4245', railing: '#3f4245', rail: 'glass' };
  return look;
}
const SHOPS: [number, number, string, string, string, string][] = [ // where, name, background, letters, what is behind the glass
  [-1017, 613, 'ДИМ 20', '#f4f2ee', '#c8322a', 'm'], [-1088, 927, 'ОРТОДОНТ', '#ffffff', '#2f8fae', 'o'], [-765, 872, 'РЕСТОРАН', '#5a3a26', '#f4e6c8', 'k'], [-1038, -439, 'AVTO DEL', '#26282b', '#f0c43a', 'e'], [-1052, -260, 'АВТОЕЛЕКТРИКА', '#f0c43a', '#17181a', 'e'], [-976, -146, 'МАРКЕТ', '#2f8a34', '#ffffff', 'm'], [-1103, -548, 'ТРАНСПОРТ', '#2456a8', '#ffffff', 'o'],
  [-990, 347, 'MST TRADE', '#f4f2ee', '#2456a8', 'e'], [-772, -715, 'ФРИЗЕР ЗЕНИТ', '#26282b', '#ffffff', 'h'], [-388, 293, 'TATTOO', '#17181a', '#ffffff', 'h'], [-471, 276, 'АМБУЛАНТА', '#ffffff', '#c8202a', 'p'],
];
const OPEN = (REAL.length ? SHOPS : []).map((s) => { let best = REAL[0], d = 1e9; for (const h of REAL) { const [x, y] = mid(h[1]), q = Math.hypot(x - s[0], y - s[1]); if (q < d && size(h[1]) > 60) { d = q; best = h; } } return { s, h: best }; });
export const BLOCK = (wall: string, floors: number, up: string | string[], front: number[], more: Partial<Look> = {}): Look => ({ floors, low: 3, tall: 2.85, bay: 3.3, wall, plinth: '#8b867c', trim: '#d8d2c4', frame: '#f0ede6', front, up, ground: 'wDw', side: 'w.w', yard: 'BwB', rail: 'solid', railing: '#e4ded0', roof: 'flat', tiles: '#6a6660', chimneys: 2, shops: 'x', ac: 0.3, ...more });
const WARD = (floors: number, front: number[], more: Partial<Look> = {}): Look => ({ floors, low: 3.5, tall: 3.3, bay: 3.4, wall: '#b98763', plinth: '#8a8074', trim: '#e6dfcc', frame: '#f2f0ea', front, up: ['WWW', 'WwW'], ground: 'WDW', side: 'WwW', yard: 'WWw', roof: 'flat', tiles: '#7d7a72', chimneys: 0, shops: 'x', ac: 0.25, ...more });
const ORANGE: Partial<Look> = { base: '#e2d6bc', trim: '#c9743e', railing: '#c9743e', roof: 'hip', tiles: '#9c4a34', rise: 2.4, ground: 'SESw', shops: 'xo', eaves: '#b8653a' };
export const WEST_LOOKS: Record<string, Look> = {
  'kn-long': { floors: 2, low: 3, tall: 2.85, bay: 3, wall: '#e2d8c2', plinth: '#8a8378', trim: '#e4dcca', frame: '#f0ede6', up: 'wBw', ground: 'wDw', side: 'w.w', yard: 'w.w', rail: 'bars', railing: '#4e4f52', tiles: '#b0704a', chimneys: 1, ac: 0.2, roof: 'gable', front: [180] },
  'kn-west': { floors: 1, low: 3, tall: 2.85, bay: 3, wall: '#dcd0b8', plinth: '#8a8378', trim: '#e4dcca', frame: '#f0ede6', up: 'wBw', ground: 'wDw', side: 'w.w', yard: 'w.w', rail: 'bars', railing: '#4e4f52', tiles: '#b0704a', chimneys: 1, ac: 0.2, roof: 'hip', front: [180] },
  'kn-far': { floors: 1, low: 3, tall: 2.85, bay: 3, wall: '#d3c6ac', plinth: '#8a8378', trim: '#e4dcca', frame: '#f0ede6', up: 'wBw', ground: 'wDw', side: 'w.w', yard: 'w.w', rail: 'bars', railing: '#4e4f52', tiles: '#b0704a', chimneys: 1, ac: 0.2, roof: 'gable', front: [180] },
  'kn-south': { floors: 2, low: 3, tall: 2.85, bay: 3, wall: '#e6dcc6', plinth: '#8a8378', trim: '#e4dcca', frame: '#f0ede6', up: 'wBw', ground: 'wDw', side: 'w.w', yard: 'w.w', rail: 'bars', railing: '#4e4f52', tiles: '#a86a4c', chimneys: 1, ac: 0.2, roof: 'hip', front: [0] },
  'kn-gable': { floors: 2, low: 3, tall: 2.85, bay: 3, wall: '#d9ccb2', plinth: '#8a8378', trim: '#e4dcca', frame: '#f0ede6', up: 'wBw', ground: 'wDw', side: 'w.w', yard: 'w.w', rail: 'bars', railing: '#4e4f52', tiles: '#b0704a', chimneys: 1, ac: 0.2, roof: 'gable', front: [0] },
  'kn-stone': { floors: 1, low: 3, tall: 2.85, bay: 3, wall: '#cfc8ba', plinth: '#8a8378', trim: '#e4dcca', frame: '#f0ede6', up: 'wBw', ground: 'wDw', side: 'w.w', yard: 'w.w', rail: 'bars', railing: '#4e4f52', tiles: '#9a958c', chimneys: 1, ac: 0.2, roof: 'gable', front: [90] },
  ...Object.fromEntries(OPEN.map(({ s, h }) => [h[0], { ...westLook(h[0], h[1]), ground: 'SES', shops: s[5] }])),
  // The hospital: long blocks with bands of windows, terracotta between them
  w849626004: WARD(4, [135, 180]), w803440323: WARD(3, [190, 10]), w803440309: WARD(2, [200]), w803440310: WARD(2, [15]), w803440317: WARD(2, [120], { wall: '#e2dccb' }), w803440324: WARD(1, [340], { wall: '#d8d2c2' }), w803440325: WARD(1, [160], { wall: '#d8d2c2' }),
  // Малена: beige with a slanted front of blue glass, the market beside it
  w802303304: { floors: 2, low: 4, tall: 3.8, bay: 3.6, wall: '#dcc3b2', plinth: '#8f857a', trim: '#c8a896', frame: '#e8e6e0', front: [264, 180, 354], up: ['OOO'], ground: 'SEOO', side: 'w.w', yard: 'w.', roof: 'flat', tiles: '#7a7873', chimneys: 0, shops: 'me', ac: 0.2 },
  // Црвени згради: brick with white balconies; Бели згради and the long one beside them
  w802551799: BLOCK('#a8462f', 6, ['BwB', 'KwB', 'BwK'], [110, 290, 20, 200], { railing: '#ecebe6', trim: '#ecebe6', yard: 'KwB', side: 'w.B' }), w802551806: BLOCK('#eeece5', 5, ['BwB', 'KwK'], [110, 290, 20, 200], { railing: '#dcd8cc', trim: '#c9c4b8', yard: 'BwK', side: 'w.B' }), w802551805: BLOCK('#e0d6c0', 5, ['BwB', 'KwK'], [110, 290], { trim: '#b9a78a' }),
  // „Алекс“: orange and cream with a tiled roof, and the grey and white new one
  w849624097: BLOCK('#ead9b8', 6, ['BwB', 'wBw'], [90, 270, 0], ORANGE), w1046244919: BLOCK('#ead9b8', 6, ['BwB', 'wBw'], [90, 270, 180], ORANGE), w849624098: BLOCK('#e2b27a', 6, ['BwB', 'wBw'], [90, 270, 180], ORANGE), w851854168: BLOCK('#efe6d2', 5, ['BwB'], [180, 0], { ...ORANGE, trim: '#a8583f' }), w849624096: BLOCK('#eceae5', 6, ['BWB', 'WBW'], [100, 280, 0, 180], { base: '#77797c', trim: '#6d7075', frame: '#55585c', rail: 'glass', railing: '#77797c', ground: 'SSE', shops: 'xo' }),
  w802297119: BLOCK('#e4d6b8', 5, 'BwB', [90, 270]), w802297120: BLOCK('#dccbb0', 5, 'BwK', [90, 270]), w849623700: BLOCK('#e8ddc6', 5, 'KwB', [90, 270]), w849623701: BLOCK('#d8c6a8', 5, 'BwB', [100, 280]), w802551748: BLOCK('#e6dcc8', 4, 'BwB', [120, 300]), w874818335: BLOCK('#dcd0ba', 4, 'BwK', [120, 300]),
  w802551801: { floors: 1, low: 2.6, bay: 3, wall: '#c9c2b2', plinth: '#8f897c', trim: '#a9a498', frame: '#5a5d5f', front: [110, 290], up: '.', ground: 'g', side: '.', yard: '.', roof: 'flat', tiles: '#85827a', chimneys: 0, ac: 0 }, w802551802: { floors: 1, low: 2.6, bay: 3, wall: '#c9c2b2', plinth: '#8f897c', trim: '#a9a498', frame: '#5a5d5f', front: [110, 290], up: '.', ground: 'g', side: '.', yard: '.', roof: 'flat', tiles: '#85827a', chimneys: 0, ac: 0 },
  // The kindergarten: low, bright colours
  w851853881: { floors: 1, low: 3.6, bay: 3.2, wall: '#f0d78a', plinth: '#c8703a', trim: '#e88a3a', frame: '#ffffff', front: [65, 245], up: '.', ground: 'WDW', side: 'Ww', yard: 'WwD', roof: 'hip', tiles: '#b5583a', rise: 2, chimneys: 0, shops: 'x', ac: 0.1 },
  w851855748: { floors: 1, low: 5, bay: 3.6, wall: '#2a2c33', plinth: '#1c1d21', trim: '#7a2f8a', frame: '#17181a', front: [320, 140], up: '.', ground: 'SES', side: '.', yard: '.', roof: 'flat', tiles: '#3a3b40', chimneys: 0, shops: 'k', ac: 0 },
  w802299820: { floors: 1, low: 4.8, bay: 4, wall: '#f0efe9', plinth: '#8f8a80', trim: '#2f8a34', frame: '#2f8a34', front: [120, 210], up: '.', ground: 'SESS', side: 'w.', yard: '.', roof: 'flat', tiles: '#8f9498', chimneys: 0, shops: 'm', ac: 0.1 },
  w851855766: { floors: 1, low: 4.2, bay: 3.2, wall: '#efe9da', plinth: '#a89f8c', trim: '#c9a86a', frame: '#6a4a34', front: [270], up: '.', ground: 'tDt', side: '.t.', yard: 't', roof: 'gable', tiles: '#a8492f', rise: 2.8, chimneys: 0, ac: 0 },
  w183869014: { floors: 1, low: 4.6, bay: 4, wall: '#eceae3', plinth: '#9a958a', trim: '#b9b4a6', frame: '#5a5d5f', front: [270, 180], up: '.', ground: 'tDt', side: 'w.', yard: 'w.', roof: 'hip', tiles: '#8a4a3c', rise: 3, chimneys: 0, ac: 0 },
  w1047270036: { floors: 1, low: 4.6, bay: 4.4, wall: '#cdd0cf', plinth: '#8f897c', trim: '#a9a498', frame: '#5a5d5f', front: [0, 180], up: '.', ground: 'gw.', side: '.', yard: 'w.', roof: 'flat', tiles: '#8f9498', chimneys: 0, ac: 0 },
  'ale-dar': { floors: 4, low: 3.6, tall: 3, bay: 3.2, wall: '#f1efe9', base: '#4a4c50', plinth: '#3a3c40', trim: '#b89a5a', frame: '#3f4245', front: [256, 76], up: ['BWB', 'WBW'], ground: 'SES', side: 'W.W', yard: 'WwW', rail: 'glass', railing: '#77797c', roof: 'flat', tiles: '#6a6660', chimneys: 0, shops: 'k', ac: 0.1 },
  'mak-west-shop': { floors: 1, low: 3.8, bay: 3.4, wall: '#d3dae0', plinth: '#54585b', trim: '#2456a8', frame: '#2456a8', front: [240], up: '.', ground: 'SES', side: 'S.', yard: '.', roof: 'flat', tiles: '#8f9498', chimneys: 0, shops: 'm', ac: 0 },
  'luk-west-shop': { floors: 1, low: 4.2, bay: 3.4, wall: '#f4f4f2', plinth: '#54585b', trim: '#d8232a', frame: '#3a3c40', front: [26, 116], up: '.', ground: 'SES', side: 'SSS', yard: '.', roof: 'flat', tiles: '#a9a9a6', chimneys: 0, shops: 'k', ac: 0 },
  'pool-house': { floors: 2, low: 3, tall: 2.9, bay: 3.2, wall: '#b0553a', plinth: '#8a8378', trim: '#2f6fb0', frame: '#f0ede6', front: [16, 196], up: 'LwL', ground: 'wDw', side: '.', yard: 'w.w', rail: 'bars', railing: '#2f6fb0', roof: 'flat', tiles: '#8a8780', chimneys: 0, shops: 'k', ac: 0 },
};
export const WEST_SIGNS = PACKED.length ? [
  ...OPEN.map(({ s, h }) => ({ on: h[0], face: heading(h[1]), at: 0.5, w: Math.min(5.5, 1 + s[2].length * 0.4), z: 2.75, h: 0.55, text: s[2], bg: s[3], fg: s[4] })),
  { on: 'w849626004', face: 135, at: 0.5, w: 11, z: 3.55, h: 0.95, text: 'ОПШТА БОЛНИЦА КОЧАНИ', bg: '#f4f4f0', fg: '#c8202a' }, { on: 'w803440323', face: 190, at: 0.5, w: 8, z: 3.55, h: 0.8, text: 'ПОЛИКЛИНИКА', bg: '#f4f4f0', fg: '#2456a8' },
  { on: 'w802303304', face: 264, at: 0.2, w: 8, z: 6.7, h: 0.9, text: 'MALENA FITNESS', bg: '#dcc3b2', fg: '#8a1f3a' }, { on: 'w802303304', face: 264, at: 0.22, w: 6, z: 3.75, h: 0.75, text: 'МАРКЕТ', bg: '#1c3f8a', fg: '#f0c43a' },
  { on: 'w802299820', face: 120, at: 0.5, w: 9, z: 3.6, h: 0.95, text: 'ЖИТО МАРКЕТИ', bg: '#2f8a34', fg: '#ffffff' }, { on: 'w851855748', face: 320, at: 0.5, w: 7, z: 3.6, h: 1, text: 'КЛУБ ПУЛС', bg: '#17181a', fg: '#e84ab0' }, { on: 'w851853881', face: 65, at: 0.5, w: 9, z: 2.95, h: 0.6, text: 'ПАВЛИНА ВЕЉАНОВА', bg: '#ffffff', fg: '#c8562a' },
  { on: 'ale-dar', face: 76, at: 0.5, w: 7, z: 2.85, h: 0.7, text: 'ALE-DAR HOTEL', bg: '#26282b', fg: '#e0bf7a' }, { on: 'mak-west-shop', face: 240, at: 0.5, w: 6, z: 2.95, h: 0.7, text: 'МАКПЕТРОЛ', bg: '#2456a8', fg: '#ffffff' }, { on: 'luk-west-shop', face: 116, at: 0.5, w: 4.6, z: 3.2, h: 0.75, text: 'ЛУКОИЛ', bg: '#d8232a', fg: '#ffffff' }, { on: 'pool-house', face: 16, at: 0.5, w: 6, z: 2.6, h: 0.6, text: 'AQUA CENTAR', bg: '#2f6fb0', fg: '#ffffff' }, { on: 'w183869014', face: 270, at: 0.5, w: 6, z: 3.5, h: 0.6, text: 'ГРАДСКА КАПЕЛА', bg: '#eceae3', fg: '#3a3c40' },
] : [];

/* ---------- trees, lamps, small things ---------- */

export const WEST_TREES = (): [PropKind, number, number, number][] => unpackPlants(WEST_PLANTS).map(([x, y, v]) => (v === 5 ? ['bush', x, y, 0] : v > 7 ? ['pine', x, y, v - 8] : ['tree', x, y, v]));
const inside = (x: number, y: number, p: Pt[]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) r = !r; } return r; };
const YARD: Pt[] = [[-666, 236], [-672, 200], [-659.5, 198], [-658.6, 236]], ASPHALT = ['clubLot', 'kinderLot', 'lotA', 'lotB', 'lotC', 'lotD', 'lotE'].map(has).concat([YARD]);
export const WEST_LAMP_POSTS = WEST_LAMPS.filter(([x, y]) => Math.hypot(x + 369, y - 342) > 1.5 && !ASPHALT.some((p) => p.length && [-0.4, 0.4].some((d) => inside(x + d, y + d, p) || inside(x + d, y - d, p)))).map(([x, y, a]): [number, number, number, number] => [x, y, a, 1]);
/** The graves: where, and what kind of stone. */
export const GRAVES = unpackPlants(WEST_GRAVES).concat(FIELD_GRAVES);
/** Two shelters for the substitutes, the transformers of the substation, huts. */
export const WEST_CABINS: [Pt[], number, string, string][] = PACKED.length ? [
  ...[-9, 9].map((s): [Pt[], number, string, string] => [turned(across(36.5, s), PITCH.u, PITCH.v, 3, 0.8), 1.9, '#2f6fb0', '#e4e2da']),
  ...[[48, 690], [48, 716], [48, 742], [66, 702], [66, 728]].map(([x, y]): [Pt[], number, string, string] => [[[x - 3, y - 2], [x + 3, y - 2], [x + 3, y + 2], [x - 3, y + 2]], 3, '#8f9a94', '#7d8882']),
  [turned(spot(FUEL.mak, -14.5, 6), FUEL.mak.u, FUEL.mak.v, 2, 3), 2.7, '#a9adb0', '#8f9498'],
] : [];
/** The white lines of the pitch and of the tennis courts: from, to, how wide. */
export const westLines = (): [number, number, number, number, number][] => {
  if (!PACKED.length) return []; const out: [number, number, number, number, number][] = [], g = (o: number, s: number): Pt => across(o, s), put = (a: Pt, b: Pt, w = 0.14) => out.push([...a, ...b, w]), box = (o0: number, s0: number, o1: number, s1: number) => { put(g(o0, s0), g(o1, s0)); put(g(o1, s0), g(o1, s1)); put(g(o1, s1), g(o0, s1)); put(g(o0, s1), g(o0, s0)); };
  const { long: l, wide: w } = PITCH; box(-w, -l, w, l); put(g(-w, 0), g(w, 0)); for (const s of [-1, 1]) { box(-20.2, s * l, 20.2, s * (l - 16.5)); box(-9.2, s * l, 9.2, s * (l - 5.5)); } for (let i = 0; i < 28; i++) { const a = (i / 28) * 2 * Math.PI, b = ((i + 1) / 28) * 2 * Math.PI; put(g(Math.cos(a) * 9.15, Math.sin(a) * 9.15), g(Math.cos(b) * 9.15, Math.sin(b) * 9.15)); }
  for (const c of TENNIS) { const q = (s: number, o: number): Pt => [c[0] + 0.976 * s - 0.22 * o, c[1] + 0.22 * s + 0.976 * o], b = (s0: number, o0: number, s1: number, o1: number) => { put(q(s0, o0), q(s1, o0), 0.08); put(q(s1, o0), q(s1, o1), 0.08); put(q(s1, o1), q(s0, o1), 0.08); put(q(s0, o1), q(s0, o0), 0.08); }; b(-11.9, -5.5, 11.9, 5.5); b(-6.4, -4.1, 6.4, 4.1); put(q(-6.4, 0), q(6.4, 0), 0.08); }
  return out;
};
/** The middles of the three courts, one beside the other; the nets run from north to south. */
export const TENNIS: Pt[] = [[-532.3, 899.6], [-537.5, 923], [-542.7, 946.4]], NET: Pt = [-0.22 * 5.8, 0.976 * 5.8];
/** Every spot that something thin stands on: the walls of the monument, the painted wall, the stand, the graves. */
export function westSolid(): Pt[] {
  if (!PACKED.length) return []; const out: Pt[] = [], run = (a: Pt, b: Pt) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.45)); for (let k = 0; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); };
  for (const [r, a, b] of MOSAICS) for (let t = a; t <= b; t += 0.45 / r) out.push([MONUMENT[0] + Math.cos(t) * r, MONUMENT[1] + Math.sin(t) * r]);
  run(...MURAL); for (let o = -4; o <= 4; o += 0.8) run([(STAND[0][0] + STAND[3][0]) / 2 - PITCH.v * o, (STAND[0][1] + STAND[3][1]) / 2 + PITCH.u * o], [(STAND[1][0] + STAND[2][0]) / 2 - PITCH.v * o, (STAND[1][1] + STAND[2][1]) / 2 + PITCH.u * o]);
  for (const [x, y] of GRAVES) out.push([x, y]); for (const s of [-1, 1]) for (const o of [-3.66, 3.66]) out.push(across(o, s * PITCH.long)); for (const c of TENNIS) run([c[0] - NET[0], c[1] - NET[1]], [c[0] + NET[0], c[1] + NET[1]]); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.push([SLIDE[0] + i, SLIDE[1] + j]);
  return out;
}
/** The curved walls of the monument: radius, from, to (0 east, π/2 south), how high, and whether they carry a mosaic. */
export const MOSAICS: [number, number, number, number, boolean][] = [[11.5, 0.93, 2.21, 4.3, true], [14.5, 0.12, 0.72, 3.2, true], [14.5, 2.42, 3.02, 3.2, true], [19, 0.2, 0.75, 1, false], [19, 1.25, 2.95, 1, false]];

/* ---------- names ---------- */

const box = (p: Pt[], m = 0): [number, number, number, number] => [Math.min(...p.map((q) => q[0])) - m, Math.min(...p.map((q) => q[1])) - m, Math.max(...p.map((q) => q[0])) + m, Math.max(...p.map((q) => q[1])) + m];
const known = (id: string) => WEST_HOUSES.find((h) => h[0] === id)?.[1];
export const WEST_PLACES: [string, string, number, number, number, number][] = PACKED.length ? [
  ['Споменик на слободата', 'Споменик', -484, -415, -440, -372], ['Малена Фитнес', 'Теретана', -674, 194, -628, 240], ['Жито Маркети', 'Супермаркет', ...box(known('w802299820') ?? L.park, 8)], ['Макпетрол', 'Бензинска пумпа', -872, 1188, -834, 1226], ['Лукоил', 'Бензинска пумпа', -956, 1236, -916, 1277], ['Але-Дар', 'Хотел и ресторан', -466, 736, -430, 779],
  ['Градски стадион „Никола Мантов“', 'Фудбал', -604, 660, -450, 845], ['Градски базен', 'Базен', ...box(L.pool)], ['Тениски терени', 'Тенис', ...box(L.tennis)], ['Градинка „Павлина Вељанова“', 'Градинка', ...box(L.kindergarten)], ['Клуб Пулс', 'Ноќен клуб', -1480, 1145, -1442, 1186], ['Црвени згради', 'Згради', -702, 314, -660, 428], ['Бели згради', 'Згради', -752, 285, -704, 362], ['Алекс згради', 'Згради', -662, 50, -568, 200],
  ['Општа болница', 'Болница', -592, -270, -400, -110], ['Градски гробишта', 'Гробишта', 146, 545, 346, 862], ['Градски парк', 'Парк', ...box(L.park)],
  ...OPEN.map(({ s, h }): [string, string, number, number, number, number] => [s[2], 'Продавница', ...box(h[1], 3)]), ...streetPlaces(WEST_STREETS),
  ['Локубија', 'Парк на ридот', ...box(L.lokubija)], ['Белско Маало', 'Населба', -1420, -1040, -580, -30], ['Драчевиќ', 'Населба', -1640, 78, -1130, 900], ['Текишински Лозја', 'Населба', -1090, 769, -700, 1100], ['Беверли', 'Населба', -1215, 1100, -863, 1280], ['Сиви Дом', 'Населба', -1330, -34, -750, 1100],
] : [];
export const WEST_PINS: [string, string, number, number][] = PACKED.length ? [
  ['Споменик на слободата', 'Споменик на Локубија', -462, -386], ['Општа болница', 'Болница', -515, -205], ['Малена Фитнес', 'Теретана', -655, 222], ['Алекс згради', 'Згради', -612, 120], ['Црвени згради', 'Згради', -684, 373], ['Градски стадион', 'Фудбал', -527, 752], ['Градски базен', 'Базен', -634, 888], ['Але-Дар', 'Хотел и ресторан', -441, 757], ['Жито Маркети', 'Супермаркет', -925, 790],
  ['Градинка „Павлина Вељанова“', 'Градинка', -768, 596], ['Макпетрол', 'Бензинска пумпа', -853, 1206], ['Лукоил', 'Бензинска пумпа', -934, 1255], ['Клуб Пулс', 'Ноќен клуб', -1458, 1165], ['Градски гробишта', 'Гробишта', 250, 680], ['Локубија', 'Парк на ридот', -560, -520], ['Белско Маало', 'Населба', -887, -438], ['Драчевиќ', 'Населба', -1355, 498], ['Сиви Дом', 'Населба', -1159, 717],
] : [];
