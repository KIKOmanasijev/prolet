/**
 * What lies between the drawn centre and the later parts of the town: the quarter east of the park with ул. АСНОМ, ул. Иван Иванов-Балашо
 * and ул. 8ми Септември up to the school and Радио Кочани, and the row of houses where the west begins. All outlines are measured.
 */
import { SEAM_HOUSES as MEASURED, SEAM_LAMPS, SEAM_TREES as PLANTS } from './seams-data.js';
import { unpackPlants } from './west-pack.js';
import { BLOCK, westLook } from './west.js';
import type { Look } from './looks.js';
import type { PropKind, Pt } from './world.js';

const GRASS = 0, GRAVEL = 1, CONCRETE = 3, ROAD = 4, PLAZA = 15, COURT = 16, PAVER = 2, SAND = 8, PITCH = 14;
interface Pen { poly: (p: Pt[], t: number) => void; line: (p: Pt[], width: number, t: number) => void; disc: (x: number, y: number, r: number, t: number) => void }

/** Here everything stands in the plan: no simple houses from the picture above. */
export const inSeam = (x: number, y: number) => x > 100 && x < 206 && y > -400 && y < 140;
/** Inside the drawn centre, but behind its first edge: x from 112, y from 130. */
const OPEN = [GRASS, GRAVEL, CONCRETE, ROAD, PLAZA, COURT, PAVER, SAND, PITCH];
export const openSeam = (x: number, y: number, tile: number) => (x >= 111 || y >= 129) && OPEN.includes(tile);
/** Behind the shops of ул. Тодосија Паунов. */
export const SEAM_LAWNS: Pt[][] = [[[-370, 158], [-250, 158], [-250, 168], [-370, 168]], [[175, -352], [179, -352], [179, 118], [175, 118]], [[112, 158], [150, 158], [176, 186], [176, 214], [112, 214]]];

/* ---------- the ground ---------- */

/** Width of the asphalt, the line, from where the pavement begins and ends: not over the streets that were there before. */
const STREETS: [number, Pt[]][] = [
  [5, [[150, -121.8], [176, -123.9], [181, -124.3]]], // АСНОМ
  [5, [[104, -227.9], [115, -225], [122, -221], [130, -218], [135, -213], [137, -211], [142, -206], [146, -197], [149, -182], [154, -124]]], [5, [[154.2, -119.5], [161, -1], [178, 6.4]]], // Иван Иванов-Балашо
  [4, [[161.2, 2], [162, 10], [164, 24], [167, 30], [170, 37], [177, 49.2]]], [5, [[111.5, 9.2], [115, 14], [120, 17], [136, 29], [178, 60]]], [3.6, [[178, 88.4], [175, 90], [168, 91], [158, 84], [142, 72]]], // 8ми Септември and its side streets
  [5, [[149.8, -348], [148, -300], [146, -295], [141, -290], [136, -290], [70, -293], [62, -294], [56, -297], [53, -301], [53, -306], [56.6, -349]]], // Кузман Јосифовски Питу, in front of the school
];
/** On top at the end: asphalt where these meet the older ones. */
const MOUTHS: [number, Pt[]][] = [[5, [[146, -121.6], [160, -122.6]]], [5, [[153.7, -127], [154.4, -116]]], [5, [[100, -229], [108, -227]]], [5, [[160.4, -6], [161, -1], [168, 2.2]]], [4, [[161, -1], [161.8, 7]]], [5, [[107, 3], [114, 13]]],
  [5, [[174, -123.8], [188, -124.9]]], [5, [[172, 4], [184, 8.6]]], [5, [[172, 55.6], [184, 64.4]]], [4, [[173, 43], [180.6, 55]]], [3.6, [[172, 90.5], [175, 90], [182, 86], [186, 83.6]]], [5, [[148.2, -304], [149.9, -352]]], [5, [[56.4, -346], [57, -353]]], [6.4, [[-341, 154], [-341.6, 163], [-343.4, 172]]], [5, [[97.6, -34], [98.6, -26], [99.6, -18], [100, -9], [103, -2], [107, 3.4]]]];
const PATH: Pt[] = [[141, -287], [141, -286], [137, -283], [143, -279], [143, -260], [140, -259], [141, -248], [144, -248], [140, -228], [137, -228], [137, -214]], SQUARE: Pt[] = [[107, 42], [115, 33], [127, 43], [119, 52]];
const LOT: Pt[] = [[153, -222], [166, -217], [175.6, -200], [178, -184], [157, -184], [152.4, -201]], YARD: Pt[] = [[-128, -30], [-112.5, 36], [-160, 36.6], [-163, 4], [-150, -11], [-140, -30]];
export function laySeams(pen: Pen) {
  for (const [w, p] of STREETS) pen.line(p, w + 1.8, CONCRETE);
  pen.poly([[159.6, -186], [190, -186], [190, -134], [160.6, -134]], CONCRETE); pen.poly([[112, -297], [144, -296], [143, -291], [112, -292]], CONCRETE); pen.poly([[138, -356], [146, -356], [145, -298], [138, -298]], CONCRETE);
  pen.poly(YARD, CONCRETE); pen.line([...LOT, LOT[0]], 1.4, CONCRETE); pen.poly(LOT, ROAD); pen.poly([[-128.5, -27], [-122, 6], [-128.6, 10], [-140, -7], [-138, -27]], ROAD); pen.poly([[177, -317], [224, -304], [217, -280], [170, -293]], COURT);
  pen.poly([[-336.4, 291], [-325.8, 288.8], [-319.1, 306.7], [-330.3, 312.3]], ROAD); // the court by the railway
  pen.poly([[-417, 284], [-411, 288], [-404, 290], [-417, 307], [-424, 310], [-420.5, 302], [-419, 290]], ROAD); // the small square on ул. Димитар Влахов
  // ул. Плачковица: wide pavements on both sides, and the lane where cars stand in the south
  pen.line([[227.3, 124.3], [335.9, 201]], 2.2, CONCRETE); pen.line([[225, 134.5], [332, 210.1]], 2.4, CONCRETE); pen.line([[227.9, 133.8], [331.7, 207.1]], 2.6, ROAD); pen.poly([[236.1, 130.3], [238, 127.6], [252.2, 137.6], [250.3, 140.3]], CONCRETE); pen.poly([[325, 193.1], [327.3, 189.8], [334.3, 194.7], [332, 198]], CONCRETE);
  pen.poly([[291.5, 169.4], [295.2, 164.1], [299, 166.7], [295.2, 172]], CONCRETE); // the drive beside the dark garage
  pen.line([[219.6, 107], [215, 120.6], [209.2, 137.1], [205.2, 151.4]], 2, CONCRETE); pen.line([[222.8, 122], [217.4, 138.6], [213.4, 154.2], [208.8, 167.2]], 1.8, CONCRETE); // ул. 9ти Мај
  pen.line([[388, 219.8], [437.5, 151.9]], 2.2, CONCRETE); pen.line([[410.5, 204], [447, 153.9]], 2.4, CONCRETE); pen.line([[395.2, 225], [405.2, 211.3]], 2.4, CONCRETE); // ул. Гошо Викентиев, on both sides of the mouth of ул. Пролетерски Бригади
  // ул. Пролетерски Бригади, and the end of ул. Плачковица
  pen.line([[412.9, 209.4], [442.7, 226.6]], 2.6, CONCRETE); pen.line([[451.3, 231.4], [458.4, 235.2], [472.7, 240.6], [485.8, 244.6], [485.9, 244.5]], 2.6, CONCRETE); pen.line([[406.1, 215.1], [442.4, 236], [450.6, 240.4]], 2.4, CONCRETE); pen.line([[458.3, 244], [469.8, 248.3], [481.2, 251.9]], 2.4, CONCRETE); pen.line([[496.8, 246], [505.2, 247.1], [510.3, 247.3]], 2.4, CONCRETE);
  pen.line([[332.1, 212.8], [372.6, 238.7]], 2.6, CONCRETE); pen.line([[334.1, 211.6], [372, 235.9]], 2, ROAD);
  pen.line([[513, 247.3], [524.2, 246.5], [532, 245.3], [546.4, 240.9]], 2.4, CONCRETE); pen.line([[557, 236.8], [590, 219.6]], 2, CONCRETE); pen.line([[516, 255.2], [524.8, 254.9], [533.2, 253.6], [553, 247.5]], 2.2, CONCRETE); pen.line([[556, 245.1], [605, 219.4]], 2, CONCRETE);
  pen.poly([[524.9, 243], [532, 243], [532, 247], [524.9, 247.6]], CONCRETE); pen.line([[514, 290.4], [487, 288.6]], 3.6, ROAD); pen.line([[608, 212], [610.4, 217.4], [614.8, 226], [621.4, 233.8], [625, 239.4]], 4, ROAD); // the drive, and two lanes
  pen.line([[545.1, 180.6], [604.6, 143.6]], 2, CONCRETE); pen.line([[562, 162.2], [599.3, 139]], 1.4, CONCRETE); pen.line([[621.8, 132.7], [696.2, 83.8]], 2, CONCRETE); pen.line([[617.9, 126.8], [692.3, 78]], 2, CONCRETE); // ул. Балашо, both pavements
  pen.poly([[494.6, 84.4], [505.2, 74.8], [512.4, 74.8], [512.4, 87.4], [506.4, 87.4], [506.4, 95.6], [514.4, 95.6], [513.2, 103.4], [493.4, 93.6], [489.6, 91.6]], GRAVEL); // car park before the hall
  pen.line([[449.5, 154.9], [494, 177.7]], 2, CONCRETE); pen.line([[452.7, 148.7], [497.2, 171.5]], 2, CONCRETE); pen.line([[479.5, 89.1], [430.2, 56.7]], 2, CONCRETE); pen.line([[475.6, 95], [426.3, 62.6]], 2, CONCRETE); // both pavements
  pen.poly(SQUARE, PLAZA); pen.disc(115.5, 43.5, 1.6, GRASS); pen.line(PATH, 1.6, GRAVEL);
  for (const [w, p] of STREETS) pen.line(p, w, ROAD);
  for (const [w, p] of MOUTHS) pen.line(p, w, ROAD);
}

/* ---------- houses ---------- */

const RADIO: Pt[] = [[138.4, -298.9], [114.4, -300.2], [117.3, -354.4], [141.4, -353.1]], HIGH: Pt[] = [[162.6, -179.1], [184.2, -180.6], [186.9, -139], [165.3, -137.6]];
/** The white block with the café behind the offices of ул. Стево Теодосиевски, and the hall where the map ends in the south-west. */
const CORNER: Pt[] = [[-161, 1], [-150, -8], [-121, 13], [-121, 28], [-140, 28]], HALL: Pt[] = [[-1645, 1087.2], [-1582.4, 1083.1], [-1580.1, 1119.1], [-1645, 1123.2]];
const turnTo = (p: Pt[], first: number) => [...p.slice(first), ...p.slice(0, first)];
export const SEAM_HOUSES: [string, Pt[]][] = MEASURED.length ? [...MEASURED, ['radio', [RADIO[0], RADIO[1], RADIO[2], RADIO[3]].reverse() as Pt[]], ['asnom-6', turnTo(HIGH, 3).slice()], ['cacao', CORNER], ['w901367149', HALL]] : [];
export const SEAM_LOOKS: Record<string, Look> = {
  ...Object.fromEntries(MEASURED.map(([id, p], i) => [id, westLook(`r${5200 + i}`, p)])),
  // The house with the hedge, and the courier; further south a white bungalow, a white gable, Рич Маркет under grey balconies, the house behind the travel agency; seen
  w802551615: { floors: 1, low: 3.1, wall: '#e9e7e1', plinth: '#c9c5ba', trim: '#d9d5ca', frame: '#f4f4f2', front: [97], up: '.', ground: '=wDw', side: 'w.', yard: 'w.', roof: 'hip', tiles: '#a8563f', rise: 1.7, chimneys: 1, ac: 0.3 },
  w802551614: { floors: 2, low: 2.9, tall: 2.5, wall: '#ecebe7', plinth: '#8f8a80', trim: '#4a4038', frame: '#3a3c40', front: [97], up: '=.L.', ground: '=wDw', rail: 'solid', railing: '#2f3034', side: 'w.', yard: 'w.', roof: 'gable', tiles: '#5a4a44', rise: 1.9, chimneys: 1, ac: 0 },
  w802551613: { floors: 3, low: 3.5, tall: 3, wall: '#b3a898', plinth: '#a39b8c', trim: '#7a4a3c', frame: '#4a3a32', front: [97], up: '=LL', ground: '=..', inner: '#a89c8a', rail: 'bars', railing: '#8f9498', side: 'w.', yard: 'w.', roof: 'gable', tiles: '#8d5040', rise: 1.8, chimneys: 1, ac: 0 },
  w802551612: { floors: 1, low: 3.1, wall: '#d9d2c2', plinth: '#a9a092', trim: '#b9ae9a', frame: '#e9e6dc', front: [113], up: '.', ground: '=w.w', side: 'w.', yard: 'w.', roof: 'hip', tiles: '#a05a44', rise: 1.8, chimneys: 1, ac: 0 },
  // „Лебеди“ behind its glass kiosk, and the old house beside it
  w1047256738: { floors: 1, low: 3.3, wall: '#f0efea', plinth: '#c9c5ba', trim: '#e4e2da', frame: '#7a6a58', front: [304], up: '.', ground: '=.wDw', bays: [[5, 2.8, 2.6, 2.3]], side: 'w.w', yard: 'w.', roof: 'hip', tiles: '#9a5a44', rise: 1.9, chimneys: 2, ac: 0 },
  w1047256739: { floors: 1, low: 3.3, wall: '#dcd8cc', plinth: '#b5afa0', trim: '#c9c4b6', frame: '#5f8a84', front: [302], up: '.', ground: '=wDw', side: 'w.', yard: 'w.', roof: 'hip', tiles: '#8d5040', rise: 1.8, chimneys: 1, ac: 0 },
  // The house with the hedge, and the courier; seen
  w802551616: { floors: 2, low: 3.3, tall: 3.1, wall: '#e6e4de', plinth: '#b5b0a5', trim: '#4a3228', frame: '#f2f0ea', front: [90], up: '=wBB', ground: '=wDw', rail: 'solid', railing: '#dddad2', side: 'w.w', yard: 'w.w', roof: 'gable', tiles: '#7d4f40', rise: 2.9, chimneys: 1, ac: 0.1 },
  w902303374: { floors: 2, low: 3.9, tall: 3.2, wall: '#e9e6dc', plinth: '#b5ae9f', trim: '#d3cec2', frame: '#f4f4f2', front: [270], up: '=Lw.', ground: '=SSE', shops: '=ooo', bays: [[3.6, 3.8, 3], [3.8, 3.6, 3]], inner: '#b9ae9c', rail: 'solid', railing: '#e9e6dc', side: 'w.w', yard: 'w.w', roof: 'flat', tiles: '#a9a59c', eaves: '#6f7377', ac: 0.2 },
  // Concrete frames painted white, brick between them, red edges
  radio: { floors: 2, low: 3.9, tall: 3.6, bay: 4, wall: '#edebe5', base: '#a5473c', plinth: '#dedbd2', trim: '#a8453f', frame: '#f2f0ea', front: [90, 180], up: 'RwR', ground: '..RDR..', side: 'w.', yard: 'R.R', roof: 'flat', tiles: '#8d8a82', chimneys: 0, shops: 'x', ac: 0.15 },
  'asnom-6': BLOCK('#eeece6', 6, ['wWBWw', 'WwBwW'], [270, 90, 0, 180], { base: '#eeece6', trim: '#a9744c', frame: '#f4f3ef', rail: 'bars', railing: '#dcdedf', side: 'WwW', yard: 'wBw' }),
  cacao: BLOCK('#efede8', 5, ['BWB', 'WBW'], [51, 90, 180], { base: '#6d6f73', trim: '#8d9094', frame: '#5a5d61', rail: 'glass', railing: '#77797c', ground: 'SES', shops: 'co', yard: 'BwB' }),
  w901367149: { floors: 1, low: 6.5, bay: 5, wall: '#cfd3d5', plinth: '#8f897c', trim: '#8f9498', frame: '#5a5d5f', front: [0, 90], up: '.', ground: 'gw.w', side: '.w', yard: 'w.', roof: 'gable', tiles: '#8f9498', rise: 2.4, chimneys: 0, ac: 0.02 },
};
export const SEAM_SIGNS = MEASURED.length ? [
  { on: 'radio', face: 180, at: 0.28, w: 7.5, z: 2.35, h: 0.95, text: 'РАДИО', bg: '#a5473c', fg: '#f0eee8' }, { on: 'radio', face: 180, at: 0.28, w: 7.5, z: 1.35, h: 0.95, text: 'КОЧАНИ', bg: '#a5473c', fg: '#f0eee8' },
  { on: 'cacao', face: 90, at: 0.5, w: 5.5, z: 2.75, h: 0.6, text: 'CACAO LIBRE', bg: '#3a2a22', fg: '#e8cfa0' },
  { on: 'w902303374', face: 270, at: 0.6, w: 3.4, z: 3.05, h: 0.6, text: 'ELS НАЈБРЗА ПОШТА', bg: '#8cc23c', fg: '#1f3f8a' },
] : [];

/* ---------- fences, trees, lamps, names ---------- */

/** Low walls with iron bars in front of the gardens, both sides, with a gate every fourteen metres. */
export function seamFences(): ['iron' | 'white' | 'pipe', Pt[]][] {
  const out: ['iron' | 'white' | 'pipe', Pt[]][] = [], row = (a: Pt, b: Pt, o: number, kind: 'iron' | 'white' | 'pipe', gate = 3.4) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; for (let s = 0; s + 5 < l; s += 14) { const e = Math.min(l, s + 14 - gate); out.push([kind, [[a[0] + u * s - v * o, a[1] + v * s + u * o], [a[0] + u * e - v * o, a[1] + v * e + u * o]]]); } };
  if (!MEASURED.length) return out;
  row([155, -112], [160.6, -8], 4.3, 'iron'); row([155, -112], [160.6, -8], -4.3, 'iron'); row([150.6, -345], [148.6, -306], 4.6, 'white'); row([161, -129], [181, -130.4], 0, 'pipe', 0);
  row([140.4, -197.4], [143.2, -182], 0, 'white'); row([143.2, -181], [144.9, -164], 0, 'white'); row([145, -161], [145.9, -149], 0, 'iron'); row([146, -144], [147.6, -131.4], 0, 'white'); // the front gardens of ул. Иван Иванов-Балашо
  return out;
}
export const SEAM_PLANTS = (): [PropKind, number, number, number][] => unpackPlants(PLANTS).map(([x, y, v]) => (v === 5 ? ['bush', x, y, 0] : v > 7 ? ['pine', x, y, v - 8] : ['tree', x, y, v]));
export const SEAM_LAMP_POSTS = SEAM_LAMPS.map(([x, y, a]): [number, number, number, number] => [x, y, a, 1]);
export const SEAM_CARS: [number, number, number][] = MEASURED.length ? [[163, -190, 0], [166, -190, 0], [172, -190, 0], [158, -205, 60], [167, -209, 240], [-131, -22, 75], [-129.6, -15, 75]] : [];
export const SEAM_PLACES: [string, string, number, number, number, number][] = [
  ['Радио Кочани', 'Радио', 112, -357, 146, -291], ['Спортско игралиште', 'Игралиште', 168, -319, 226, -278], ['Cacao Libre', 'Кафе', -164, -12, -116, 34],
  ['ул. АСНОМ', 'ул. АСНОМ', 112, -128, 224, -114], ['ул. Иван Иванов-Балашо', 'ул. Иван Иванов-Балашо', 112, -232, 148, -196], ['ул. Иван Иванов-Балашо', 'ул. Иван Иванов-Балашо', 140, -210, 166, 4], ['ул. 8ми Септември', 'ул. 8ми Септември', 108, 4, 192, 70], ['ул. Кузман Јосифовски Питу', 'ул. Кузман Јосифовски Питу', 50, -299, 152, -286],
];
export const SEAM_PINS: [string, string, number, number][] = [['Радио Кочани', 'Радио', 127, -318]];
