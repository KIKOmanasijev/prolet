/**
 * South of the railway: ул. Индустриска with the rice mill and its silos, the yards along ул. Дамјан Груев, the expressway, and
 * Кочанско Поле with its rice fields on both sides of Оризарска Река. Streets and water are measured, halls roughly, fields made up.
 * The plan is in fields-data.ts; what was seen and what is a guess: art/town-notes.md. south.ts takes everything from here into its lists.
 */
import { BALES, DITCHES, FIELD_PLANTS, FIELD_STREETS as PACKED, HALLS, MUSLIM_GRAVES, ORIZARSKA, PLOUGHED, STUBBLE, YARDS } from './fields-data.js';
import { streetPlaces } from './east.js';
import { unpackPlants, unpackShapes } from './west-pack.js';
import type { Look } from './looks.js';
import type { PropKind, Pt } from './world.js';

export { BALES, ORIZARSKA } from './fields-data.js';
const GRAVEL = 1, CONCRETE = 3, ROAD = 4, WATER = 5, SAND = 8;
interface Pen { poly: (p: Pt[], t: number) => void; line: (p: Pt[], width: number, t: number) => void }
const STREETS = PACKED.map(([w, n, t, s]): [number, string, number, Pt[]] => [w, n, t, unpackShapes(s)[0]]);
/** The rooms of the homes lie in this corner (homes.ts): nobody gets there on foot. */
export const CORNER = { x: 2060, y: 1104 };
const corner = (x: number, y: number) => x > CORNER.x - 6 && y > CORNER.y - 6;
/** The ditches, but not through that corner. */
export const WATERWAYS = DITCHES.flatMap((p) => { const out: Pt[][] = [[]]; for (const q of p) if (corner(...q)) { if (out[out.length - 1].length) out.push([]); } else out[out.length - 1].push(q); return out.filter((q) => q.length > 1); });

/** The fields: stubble, ploughed earth. */
export const RICE = unpackShapes(STUBBLE), EARTH = unpackShapes(PLOUGHED);

/** Here everything stands in the plan: no simple houses from the picture above. */
export const inFields = (x: number, y: number) => (x > 180 && y > 392) || (x > 1000 && y > 250);
export const FIELD_LAWNS: Pt[][] = [
  [[440, 372], [600, 330], [700, 300], [800, 330], [800, 430], [640, 418], [440, 396]],
  [[122, 334], [262, 350], [420, 386], [780, 428], [900, 440], [900, 540], [122, 540]],
  [[760, 236], [900, 200], [1900, 226], [2090, 240], [2484, 100], [2484, CORNER.y], [CORNER.x, CORNER.y], [CORNER.x, 1278], [898, 1278], [898, 440], [760, 424]],
];

/* ---------- the ground ---------- */

/** The way over the river. */
export const FORD: [Pt, Pt] = [[2224, 757.6], [2266, 770.4]];
const SHUT = (p: Pt[]) => [...p, p[0]];
export function layFields(pen: Pen) {
  for (const p of RICE) pen.poly(p, SAND); for (const p of EARTH) pen.poly(p, GRAVEL);
  for (const k of ['mbkom', 'demi', 'pit', 'stoim', 'wrecks', 'slep', 'east', 'depot']) pen.poly(YARDS[k], GRAVEL);
  pen.poly(YARDS.levi, SAND); for (const k of ['mill', 'millYard', 'cufle', 'round', 'brew']) { pen.line(SHUT(YARDS[k]), 1.2, CONCRETE); pen.poly(YARDS[k], CONCRETE); }
  for (const p of WATERWAYS) pen.line(p, 1.8, WATER);
  pen.line(ORIZARSKA, 12.5, GRAVEL); pen.line(ORIZARSKA, 8, WATER);
  for (const [w, , t, p] of STREETS) if (t === ROAD) pen.line(p, w + (w > 8 ? 2.4 : 1.6), w > 8 ? GRAVEL : CONCRETE);
  for (const [w, , t, p] of STREETS) if (t !== ROAD) pen.line(p, w, GRAVEL);
  for (const [w, , t, p] of STREETS) if (t === ROAD) pen.line(p, w, ROAD);
  pen.line(FORD, 5, CONCRETE);
}
/** The white line in the middle of the expressway, and the two along its edges. */
export const FIELD_ROAD = STREETS.filter(([w]) => w > 8).map((s) => s[3]);

/* ---------- halls ---------- */

export const FIELD_HOUSES: [string, Pt[]][] = HALLS;
const heading = ([a, b]: Pt[]) => (Math.round((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI) + 360) % 360;
const hall = (id: string, wall: string, tiles: string, more: Partial<Look> = {}): Look => ({ floors: 1, low: 5.2, bay: 4.6, wall, plinth: '#8f897c', trim: '#9a958a', frame: '#5a5d5f', front: [heading(HALLS.find((h) => h[0] === id)![1])], up: '.', ground: 'gw.w', side: 'w.', yard: 'w.w', roof: 'gable', tiles, rise: 2, chimneys: 0, ac: 0.03, ...more });
const TIN = '#8f9498', CLAY = '#a5573c', RUST = '#8a4a38', small: Partial<Look> = { low: 3, bay: 3, ground: 'wDw', side: 'w.', rise: 1.5 };
const KINDS: [string, string, string, Partial<Look>?][] = [
  ['steel-dep', '#d9cdb8', CLAY, { low: 4.4, ground: 'wgWw' }], ['yard-shed', '#a9adb0', '#7f8a94', { low: 4 }], ['politehna', '#d8d4c8', TIN, { roof: 'flat', low: 4 }], ['politehna-2', '#e4e0d4', TIN, { ...small, roof: 'flat' }], ['tf-mebel', '#d9b8a4', '#a8483e', { low: 5.6 }],
  ['pivara', '#d5dcd6', '#5f7f72', { low: 5.4, ground: 'gSgw' }], ['pivara-2', '#c9c6bc', '#8d9094', { low: 4.2 }], ['yard-long', '#c9b8a0', CLAY, { low: 3.8 }], ['yard-brick', '#b8744e', CLAY, { low: 3.8 }], ['tiles-long', '#cdbfa8', CLAY, { low: 3.4 }], ['yard-small', '#c4c0b4', TIN, small], ['corner-red', '#e2d5c0', '#b04a3a', small], ['mill-house', '#dccbb0', CLAY, { ...small, floors: 2, up: 'wWw', tall: 2.8, roof: 'hip' }],
  // The rice mill: white walls behind the ramp, a hall with a black roof, old brown tiles, concrete
  ['w1044334659', '#e9e6dd', '#4a4846', { floors: 2, tall: 4, up: 'w.ww', roof: 'flat' }], ['w1044334660', '#cfc3b0', '#6f4436', { low: 5.4 }], ['w1044334665', '#d8d2c4', TIN, small], ['mill-flat', '#cfcabd', '#8f8b80', { floors: 2, low: 3.2, tall: 3, up: 'WWW', ground: 'WDW', side: 'WW', yard: 'WWW', roof: 'flat' }], ['mill-white', '#eceae4', '#d8d4c8', { low: 6 }], ['mill-pump', '#c4bfb2', '#8a867c', { low: 3.4, roof: 'flat' }],
  ['levi-long', '#e6d8c0', '#c0694c', { floors: 2, low: 4.4, tall: 3.8, up: 'w.w', ground: 'wgWw' }], ['levi-red', '#e2d2bc', '#a8483e', { low: 6 }], ['levi-white', '#eceae4', '#dfe0de', { low: 5 }],
  ['teal-hall', '#a9b8b4', '#3f6f70', { low: 5.6 }], ['grey-row', '#c4c4be', '#8d9298', { low: 4 }], ['grey-side', '#c4c4be', '#8d9298', { low: 4 }], ['inn-motors', '#d9c8ac', CLAY, { low: 3.6, ground: 'SgD' , shops: 'e' }], ['inn-gate', '#dccbb0', CLAY, small],
  ['white-depot', '#eceae4', '#d4d5d2', { low: 5.6 }], ['red-barn', '#b07058', '#7a2f30', { low: 4 }], ['white-small', '#efece4', '#d8d4c8', { ...small, roof: 'flat' }], ['yard-orange', '#d5c0a2', CLAY, { low: 4.2 }], ['yard-white', '#e6e6e2', '#cfd2d0', { low: 5 }], ['old-ruin', '#b5ab98', '#8f897c', { low: 3.4, roof: 'flat', ground: '..w', side: '.', yard: '.' }],
  ['mbkom', '#c9c8c0', '#8d9094', { low: 4.4 }], ['cufle', '#dcdcd6', '#b9bcbc', { low: 5 }], ['cufle-shed', '#c98a68', CLAY, { low: 3.4 }], ['field-hut-1', '#c4b8a4', RUST, small], ['field-hut-2', '#b8704a', CLAY, small], ['field-hut-3', '#d8d2c4', TIN, { ...small, low: 2.6 }],
  ['demi', '#d8c8b4', '#93383a', { low: 5.2 }], ['stoimenov', '#5a6a8c', '#26324e', { low: 6.4, roof: 'gable', rise: 1.8, ground: 'g.g.' }], ['stoim-red', '#cdb8a4', '#a8504a', small], ['dg-1', '#d9824a', CLAY, { ...small, floors: 2, up: 'wBw', tall: 2.8, roof: 'hip' }], ['dg-2', '#e0d2b8', CLAY, { ...small, floors: 2, up: 'BwB', tall: 2.8, roof: 'hip' }], ['dg-3', '#c4a080', CLAY, small], ['dg-4', '#c98468', '#8a3236', small],
  ['dg-5', '#dcdeda', '#c4ccd0', { low: 4.4 }], ['dg-6', '#cdbca8', '#a03c3c', small], ['bozji-dar', '#dfe3e2', '#a9b4b8', { low: 5.4, ground: 'SgSw', shops: 'f' }], ['bozji-dar-2', '#dfe3e2', '#a9b4b8', { low: 5.4 }],
  ['motomaster', '#d8dadb', '#a4a9ac', { low: 4.6, ground: 'gSg', shops: 'e' }], ['slep', '#d4d5d2', '#b0b4b4', { low: 5 }], ['slep-house', '#dccbb0', CLAY, small], ['field-house', '#e2d0b0', CLAY, { ...small, floors: 2, up: 'wBw', tall: 2.8, roof: 'hip' }], ['glass-house', '#cfdcd8', '#c4d8d4', { low: 2.6, rise: 1.4, ground: 'W', side: 'W', yard: 'W', up: '.' }],
  ['polje-1', '#d4b48c', CLAY, small], ['polje-2', '#dcd4c4', TIN, small], ['polje-3', '#c98468', CLAY, small], ['atom-steel', '#c4b4a4', '#9c5a48', { low: 7 }], ['atom-steel-2', '#c4b4a4', '#8f5a4c', { low: 7 }], ['ruen-south', '#cdc4b4', '#a8685a', { low: 6.4 }],
  ['rice-institute', '#ece4d0', CLAY, { floors: 2, low: 3.4, tall: 3.1, bay: 3.2, up: 'WwW', ground: 'WDW', side: 'w.w', yard: 'WwW', roof: 'hip', rise: 2.2 }],
];
export const FIELD_LOOKS: Record<string, Look> = Object.fromEntries(KINDS.map(([id, wall, tiles, more]) => [id, hall(id, wall, tiles, more)]));
const NAMES: [string, string, string, string, string, number, number, number?][] = [ // on, text, background, letters, kind of place, how high, how wide, another side
  ['w1044334659', 'ЖИТО ОРИЗ', '#f4f2ea', '#2f7d3a', 'Мелница за ориз', 6.4, 9], ['levi-long', 'ЛЕВИ АГРО', '#f4f2ea', '#a8322a', 'Откуп и сушара', 6.2, 8], ['pivara', 'ПРИЛЕПСКА ПИВАРНИЦА', '#1f4f34', '#f0d68a', 'Магацин', 4.4, 9], ['tf-mebel', 'Т.Ф. МЕБЕЛ', '#f4f2ea', '#5a3a26', 'Мебел', 4.6, 6],
  ['mbkom', 'МБ-КОМ', '#f0c43a', '#17181a', 'Градежни материјали', 3.6, 5], ['cufle', 'CUFLE PREVOZ', '#f4f4f2', '#2456a8', 'Превоз', 4, 6], ['stoimenov', 'STOIMENOV', '#f4f4f2', '#26324e', 'Градежништво', 5.4, 8], ['bozji-dar', 'МЕБЕЛ БОЖЈИ ДАР', '#5a3a26', '#f4e6c8', 'Мебел', 4.4, 8], ['motomaster', 'MOTOMASTER', '#17181a', '#d8322a', 'Делови', 3.8, 6],
  ['slep', 'ПРЧАНА ШЛЕП', '#f0c43a', '#17181a', 'Шлеп служба', 4.2, 7], ['inn-motors', 'IN MOTORS', '#26282b', '#ffffff', 'Мотори', 2.9, 4.6], ['atom-steel', 'ATOM STEEL', '#f4f4f2', '#a8322a', 'Челик', 5.6, 9], ['rice-institute', 'ИНСТИТУТ ЗА ОРИЗ', '#f4f2ea', '#2f7d3a', 'Наука', 2.9, 7],
];
export const FIELD_SIGNS = NAMES.map(([on, text, bg, fg, , z, w]) => ({ on, face: heading(HALLS.find((h) => h[0] === on)![1]), at: 0.5, w, z, h: w > 6.5 ? 0.9 : 0.7, text, bg, fg }));

/* ---------- silos, fences, trees, names ---------- */

/** The round silos of the mill: where, radius, height. */
export const SILOS: [number, number, number, number][] = [...[498.5, 508.5, 518.5, 528.5, 538.5].flatMap((y) => [560, 570.4, 580.8].map((x): [number, number, number, number] => [x, y, 4.7, 12.5])), [569.3, 562.4, 3.4, 7]];
const round = (x: number, y: number, r: number): Pt[] => Array.from({ length: 12 }, (_, i): Pt => [x + Math.cos((i * Math.PI) / 6) * r, y + Math.sin((i * Math.PI) / 6) * r]);
export const FIELD_CABINS: [Pt[], number, string, string][] = SILOS.map(([x, y, r, h]): [Pt[], number, string, string] => [round(x, y, r), h, '#b9bdbf', '#a4a9ac']);
type Fence = 'wall' | 'mesh' | 'iron' | 'wood';
export const FIELD_FENCES: [Fence, Pt[]][] = [
  ['wall', [[425, 398.5], [441, 398.6]]], ['iron', [[402, 470], [402, 540]]], ['mesh', [[692.6, 637], [692.6, 552]]], ['mesh', [[563, 640], [686, 636.5]]], ['mesh', [[405.8, 572], [405.8, 634]]],
  ['mesh', [[842, 454], [845, 492]]], ['mesh', [[1056, 640], [1056, 602]]], ['mesh', [[1064, 505], [1106, 505], [1104, 545], [1064, 545]]],
  ['wood', [[CORNER.x, 1278], [CORNER.x, CORNER.y], [2478, CORNER.y]]],
];
export const FIELD_TREES = (): [PropKind, number, number, number][] => unpackPlants(FIELD_PLANTS).map(([x, y, v]) => (v === 5 ? ['bush', x, y, 0] : v > 7 ? ['pine', x, y, v - 8] : ['tree', x, y, v]));
export const FIELD_GRAVES = unpackPlants(MUSLIM_GRAVES);
export const FIELD_CARS: [number, number, number][] = PACKED.length ? [[352, 462, 1.2], [356, 468, 1.2], [522, 488, 0], [527, 488, 0], [1010, 622, 2.4], [1018, 628, 2.4], [1192, 762, 0.8], [1200, 772, 0.8], [1584, 742, 1], [1500, 836, 1.1], [1512, 830, 1.1], [842, 556, 0]] : [];
const box = (p: Pt[], m = 2): [number, number, number, number] => [Math.min(...p.map((q) => q[0])) - m, Math.min(...p.map((q) => q[1])) - m, Math.max(...p.map((q) => q[0])) + m, Math.max(...p.map((q) => q[1])) + m];
const nice = (s: string) => s.split(' ').map((w) => (/^[А-ШЃЌЅЈЉЊЏ]{4,}$/.test(w) ? w[0] + w.slice(1).toLowerCase() : w)).join(' ');
export const FIELD_PLACES: [string, string, number, number, number, number][] = PACKED.length ? [
  ...NAMES.map(([on, text, , , kind]): [string, string, number, number, number, number] => [nice(text), kind, ...box(HALLS.find((h) => h[0] === on)![1], 5)]), ['Муслимански гробишта', 'Гробишта', ...box(YARDS.graves, 0)],
  ...streetPlaces(STREETS.map(([w, n, , p]): [number, string, Pt[]] => [w, n, p])), ['Оризови полиња', 'Кочанско Поле', 1300, 700, 2480, 1280], ['Оризови полиња', 'Кочанско Поле', -360, 640, -14, 1270],
] : [];
export const FIELD_PINS: [string, string, number, number][] = [['Жито Ориз', 'Фабрика', 480, 478], ['Кочанско Поле', 'Поле', 1900, 900], ['Оризарска Река', 'Река', 1690, 1106]];
/** Straw and silos stand in the way. */
export const fieldSolid = (): Pt[] => [...BALES.flatMap(([x, y]): Pt[] => [[x - 0.4, y], [x + 0.4, y]]), ...FIELD_GRAVES.map(([x, y]): Pt => [x, y]), ...SILOS.flatMap(([x, y, r]) => Array.from({ length: Math.ceil(r * 14) }, (_, i): Pt => [x + Math.cos((i * 2 * Math.PI) / Math.ceil(r * 14)) * r, y + Math.sin((i * 2 * Math.PI) / Math.ceil(r * 14)) * r]))];
