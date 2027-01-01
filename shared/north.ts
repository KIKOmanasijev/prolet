/**
 * The town north of the centre, up to Градски Пазар: Маршал Тито and Кеј на Револуцијата on both sides of the river, the library, МКЦ,
 * the banks, Градски плоштад with the town hall, Гоце Делчев with the market, ул. Борис Трајковски with the school, the two medieval
 * towers and the mosque. The plan is in north-data.ts; what was seen and what is a guess: art/town-notes.md.
 * south.ts takes everything from here into its own lists, as from karev.ts.
 */
import type { Look } from './looks.js';
import { NORTH_PLAN, NORTH_STREETS, UPPER, YARD_TREES } from './north-data.js';
import type { PropKind, Pt } from './world.js';

export { UPPER } from './north-data.js';
const GRASS = 0, PAVER = 2, CONCRETE = 3, ROAD = 4, WATER = 5, BANK = 6, SAND = 8, PLAZA = 15, COURT = 16;
interface Pen { poly: (p: Pt[], t: number) => void; line: (p: Pt[], width: number, t: number) => void }
type Beside = (p: Pt[], o: number) => Pt[];
type Along = (p: Pt[], s: number, o?: number) => { x: number; y: number; ux: number; uy: number };
type Tree = [PropKind, number, number, number];

/** From the edge of the drawn centre to the end of the map, metres from Prolet. */
export const NORTH_BOX = { x0: -368, x1: 150, y0: -1040, y1: -350 };
export const inNorth = (x: number, y: number) => x > NORTH_BOX.x0 && x < NORTH_BOX.x1 && y > NORTH_BOX.y0 && y < NORTH_BOX.y1;

/* ---------- streets ---------- */

/** All of these run from the south to the north. */
export const TITO: Pt[] = [[-166.1, -369.1], [-186.5, -403], [-191.9, -412], [-197.9, -425], [-203.5, -438], [-208.1, -454.3], [-211.2, -472.3], [-211.1, -479.8], [-208.9, -488.5], [-205.2, -500.6], [-201.4, -509.4], [-194.5, -525], [-180.7, -559.6], [-169.4, -589.6], [-161.7, -609.1], [-156, -623.4]];
export const KEJ: Pt[] = [[-113, -356.3], [-141, -402.6], [-159.2, -430.8], [-166.5, -443.9], [-173, -457], [-175.1, -468.4], [-173.5, -489.4], [-171.5, -495.8], [-164.4, -511.7], [-124.9, -610.8], [-120, -623.6]];
export const GOCE: Pt[] = [[-156, -623.4], [-157.7, -640.2], [-163, -650.7], [-171, -659], [-180.9, -668.6], [-192, -677.5], [-210.6, -693], [-221.5, -704], [-226.6, -710.7], [-231.3, -721.8], [-233.3, -733.1], [-236.4, -749], [-236.4, -763.4], [-228.9, -780.5], [-220.8, -800.2], [-212.8, -816.8], [-209.9, -821.7], [-199.9, -842.2], [-196.3, -859.5], [-192.4, -970.7], [-193.5, -985.1]];
export const BORIS: Pt[] = [[-120, -623.6], [-121.5, -633.1], [-124.9, -647.1], [-134.1, -662.3], [-141.6, -674.4], [-153.5, -692.3], [-153, -708], [-153.3, -734.2], [-155.8, -804.5], [-156.2, -841.2], [-160, -871.3], [-163.8, -917.8], [-164.1, -986.2], [-165.2, -1037.7]];
const RADE: Pt[] = [[-45.9, -619.5], [-49, -630.7], [-53.4, -641.1], [-61.8, -656.1], [-70.4, -672], [-77.6, -687.6], [-93.8, -711.8], [-108.2, -734.3], [-108.6, -744.8], [-106.5, -758.8], [-93.8, -796.4], [-87.2, -830.7], [-86.7, -877.4], [-90.7, -989.5], [-92.1, -1036]];
const STAVREVI: Pt[] = [[-65.1, -361.5], [-57.5, -484.3], [-51.8, -537.6], [-48.5, -580.7], [-45.9, -619.5]];
const SANTOV: Pt[] = [[-120, -623.6], [-108.6, -624.4], [-57.9, -623.3], [-45.9, -619.5], [-26.1, -613.7], [13.2, -599.4], [24.9, -592.6], [43.8, -567.7], [53.9, -544.5], [64.9, -505.7]];
/** The walks above both walls of the river. */
const WALK_W: Pt[] = [[-155.9, -368.4], [-166.5, -385.5], [-172.1, -394.4], [-185.8, -418.3], [-197.6, -442.4], [-200.3, -450], [-202.2, -461.4], [-202.9, -472.1], [-203, -481.4], [-201.6, -490.4], [-189.3, -522.1], [-175.4, -556.2], [-163.9, -587.5], [-155.8, -609.2], [-151.4, -619.3]];
const WALK_E: Pt[] = [[-124.7, -360.5], [-145.8, -399.5], [-166.3, -428.7], [-174.3, -443.1], [-179.9, -460.2], [-180.5, -475.7], [-178.1, -492.3], [-169.3, -514.2], [-152.2, -556.3], [-135.7, -597.7], [-129.9, -611.5], [-129, -619.1]];
/** Bridges over the river, from the west to the east: middle line and width. The first is the road at Градски плоштад with its two footways. */
export const BRIDGES: [Pt[], number][] = [
  [[[-152.4, -621.8], [-127.8, -621.8]], 13.4], [[[-166.5, -385.5], [-145.8, -399.5]], 2.8], [[[-189.3, -522.1], [-169.3, -514.2]], 2.8], [[[-225.6, -779.3], [-202.3, -770.8]], 2.8], [[[-205.2, -820.6], [-181, -814.8]], 4.6], [[[-190.4, -985], [-171, -985]], 2.6],
  [[[-317.2, 541.9], [-295.4, 550.5]], 7], // ул. Лазар Андонов, south of the town
];
const FOOTWAYS: Pt[][] = [[[-181, -814.8], [-175.3, -813.9], [-155.8, -804.5]], [[-179.1, -806.3], [-191.3, -784.6], [-202.3, -770.8], [-194.9, -765.9], [-184.6, -752.6], [-181.1, -743.7], [-181.6, -733.5], [-186, -725]], [[-171, -985], [-164.1, -986.2]], [[-113.8, -618.4], [-51.7, -615]], [[-108.2, -356.2], [-96.9, -358.2], [-72.3, -360.8]]];

export function layNorth(pen: Pen, beside: Beside) {
  for (const [w, p] of NORTH_STREETS) pen.line(p, w + (w > 4.6 ? 3 : 1.4), CONCRETE);
  // The two streets at the river: slabs on both sides, a strip of trees above the walls
  pen.line(beside(TITO, -6), 4.6, PAVER); pen.line(beside(TITO, 5.6), 4, PAVER); pen.line(beside(KEJ, 5.6), 4.6, CONCRETE); pen.line(beside(KEJ, -5), 3.4, PLAZA);
  pen.line(WALK_W, 3.6, PAVER); pen.line(WALK_E, 3.6, PLAZA); pen.line(beside(GOCE.slice(0, 13), -5), 3.6, CONCRETE); pen.line(beside(GOCE.slice(0, 7), 5), 3.4, CONCRETE); pen.line(beside(BORIS, 5), 3.4, CONCRETE); pen.line(beside(BORIS, -5), 3.4, CONCRETE);
  // Yards: behind the shops, the library, the blocks on the quay, the square with the town hall, the market, the school, the mosque
  pen.poly([[-199, -412], [-226, -404], [-236, -433], [-252, -455], [-224, -480], [-209, -470]], CONCRETE); pen.poly([[-212, -492], [-232, -496], [-236, -524], [-205, -560], [-186, -612], [-160, -618], [-178, -575]], CONCRETE);
  pen.poly([[-157, -512], [-143, -505], [-103, -590], [-60, -599], [-60, -618], [-116, -619]], CONCRETE); pen.poly([[-119, -620], [-50, -618], [-66, -646], [-112, -647], [-120, -640]], CONCRETE);
  pen.poly([[-126.8, -662.7], [-112.3, -645.7], [-67.3, -644.6], [-78.8, -661.6]], GRASS); pen.line([[-90, -645], [-97, -663]], 3, PLAZA); pen.line([[-112, -648], [-80, -659]], 2.2, PLAZA);
  pen.poly([[-136, -663], [-80, -661.6], [-90, -695], [-104, -710], [-149, -709], [-149, -694]], CONCRETE); pen.poly([[-207, -757], [-207, -744], [-187, -719], [-168, -704.5], [-157, -704], [-159.6, -821.5], [-177.8, -824.5], [-196, -790]], CONCRETE);
  // At the market: the grove with the old house, the grass above the wall of the river
  pen.poly([[-184, -797.5], [-165.5, -797.5], [-163.8, -779], [-160.8, -765], [-160.8, -750.5], [-168, -753], [-170, -757.8], [-184.5, -757], [-192, -766.2], [-189.5, -779]], GRASS); pen.poly([[-208, -762], [-196, -760], [-196, -749], [-196, -737], [-194, -728], [-188, -721.5], [-180, -712.5], [-168, -704.5], [-187, -719], [-207, -744]], GRASS);
  pen.poly([[-280, -826], [-277, -764], [-238, -766], [-216, -818], [-240, -826]], CONCRETE); pen.poly([[-158, -916], [-156.6, -874.4], [-89, -879], [-91, -914]], CONCRETE); pen.poly([[-242, -918], [-243, -887], [-263, -886], [-263.5, -866.5], [-203, -867], [-203, -888], [-216, -891], [-218, -918]], GRASS);
  pen.poly([[-190, -1003], [-212, -1003], [-212, -1044], [-190, -1044]], CONCRETE); pen.poly([[-299, -696], [-282, -696], [-282, -681], [-299, -681]], CONCRETE); pen.poly([[-48, -902], [-33, -902], [-33, -887], [-48, -887]], CONCRETE);
  pen.poly([[-179, -842], [-177.5, -826], [-165.6, -826], [-165.6, -842]], SAND); // the playground at the market
  for (const p of FOOTWAYS) pen.line(p, 2.4, CONCRETE);
  // The channel, its stream, and what crosses it
  pen.poly([...UPPER.west, ...[...UPPER.east].reverse()], BANK); pen.line(UPPER.west.map(([x, y], i): Pt => [(x + UPPER.east[Math.min(i, UPPER.east.length - 1)][0]) / 2, y]), 0.2, BANK); pen.line(stream(), 5, WATER);
  for (const [p, w] of BRIDGES) pen.line(p, w, CONCRETE);
  // Asphalt
  for (const [w, p] of NORTH_STREETS) pen.line(p, w, ROAD);
  pen.line(TITO, 8.2, ROAD); pen.line(KEJ, 7, ROAD); pen.line([[-156, -623.6], [-120, -623.6]], 7.4, ROAD);
  pen.poly([[-114, -628.6], [-57, -627.4], [-66.5, -643.4], [-111, -644.4]], PAVER); pen.line([[-90, -622], [-90, -632]], 6, ROAD); // the square: a car park of grey setts
  pen.poly([[-124.9, -912.3], [-124.1, -880.8], [-92.3, -881.6], [-93.1, -913.1]], COURT); pen.poly([[-251, -800], [-251, -826], [-216, -819], [-222, -808]], ROAD);
}
/** The middle of the channel, from row to row. */
function stream(): Pt[] {
  const at = (p: Pt[], y: number) => { for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; if (a[1] >= y && b[1] <= y) return a[0] + ((b[0] - a[0]) * (a[1] - y)) / (a[1] - b[1]); } return p[p.length - 1][0]; };
  const out: Pt[] = []; for (let y = -371; y > -1046; y -= 6) out.push([(at(UPPER.west, y) + at(UPPER.east, y)) / 2 + Math.sin(y / 13) * 1.6, y]); return out;
}

/** The grass there: everything between the houses. The river is closed by its walls. */
export const NORTH_LAWNS: Pt[][] = [[[-367, -1038], [149, -1038], [149, -350], [-367, -350]]];

/* ---------- fences ---------- */

type Fence = 'iron' | 'pipe' | 'mesh' | 'low' | 'white' | 'wall' | 'rail' | 'wood';
export const northFences = (beside: Beside): [Fence, Pt[]][] => [
  // The rails of the bridges
  ...BRIDGES.flatMap(([p, w]): [Fence, Pt[]][] => [['pipe', beside(p, w / 2 - 0.15)], ['pipe', beside(p, 0.15 - w / 2)]]),
  // The town hall, the school, the kindergarten, the market behind its bent iron fence with its openings
  ['iron', [[-86, -663], [-86.6, -692]]], ['iron', [[-130, -664.4], [-117, -664.2]]], ['iron', [[-104, -663.8], [-86, -663]]],
  // The stone wall on ул. Анче Пенов
  ['wall', [[-69.6, -571.7], [-84.5, -565.7]]],
  // Gardens and walls along Љупчо Сантов
  ['wall', [[64.8, -545], [65.2, -537]]], ['iron', [[81.5, -499.5], [87, -490.5]]], ['iron', [[88.5, -486.5], [93, -481]]], ['white', [[71, -516], [74.5, -507]]],
  // Gardens along Тошо Арсов
  ['iron', [[-30.7, -481.5], [-30.7, -468.5]]], ['iron', [[-29.6, -513.5], [-29.6, -504]]], ['iron', [[-31.2, -432.5], [-31.2, -416.5]]], ['mesh', [[-30.8, -446], [-31, -436]]], ['wall', [[-34, -411], [-34.4, -396]]], ['wall', [[-35, -391], [-35.2, -373]]],
  // Gardens along Браќа Ставреви
  ['mesh', [[-65.4, -445.8], [-65.8, -431]]], ['iron', [[-64.7, -449.2], [-64.2, -463.2]]], ['iron', [[-67.7, -412], [-67.6, -414.2]]], ['iron', [[-67.5, -415.5], [-66.8, -429.5]]], ['mesh', [[-68.5, -399], [-68.1, -409.5]]],
  ['wall', [[-54.1, -464.6], [-54.5, -446.6]]], ['low', [[-56, -425.5], [-56.1, -421.7]]], ['low', [[-56.1, -420.2], [-56.3, -413.7]]],
  ['iron', [[-64.3, -479.5], [-64.5, -465]]], ['white', [[-58.6, -530.5], [-59.5, -516]]], ['iron', [[-60.2, -506.5], [-58.8, -498]]],
  // Gardens up ул. Иван Милутиновиќ: the mesh of number 46, the high wall before the blue house, iron before the corner house
  ['mesh', [[-282.4, -429], [-286.6, -439.6]]], ['wall', [[-287.9, -442.5], [-289.5, -453.6]]], ['iron', [[-273.6, -431.6], [-276.2, -439.6]]], ['iron', [[-277.6, -445], [-281, -454.6]]], ['iron', [[-290.6, -464.4], [-291.6, -476]]],
  ['mesh', [[-155.4, -878], [-157.2, -914]]], ['mesh', [[-124, -880], [-91, -880.8]]], ['mesh', [[-91.6, -882], [-92.4, -911]]],
  ['mesh', [[-219, -916], [-217.6, -892], [-205, -889.4], [-205, -869]]], ['iron', [[-158.4, -716.5], [-159.2, -738.4]]], ['iron', [[-159.6, -744], [-161.2, -782]]], ['iron', [[-161.4, -788], [-161.8, -800]]],
];

/* ---------- houses ---------- */

export const NORTH_HOUSES = NORTH_PLAN;
const W = [110, 70], E = [292, 240];
const FLATS = (front: number[], wall: string, floors: number, up: string | string[], ground: string, shops: string, more: Partial<Look> = {}): Look => ({ floors, low: 3.6, tall: 2.9, bay: 3.3, wall, plinth: '#8b8475', trim: '#dcd6c8', frame: '#eceae3', front, up, ground, side: '..s', yard: 'wBww', rail: 'solid', railing: '#dedacd', roof: 'flat', tiles: '#8f8f8c', chimneys: 4, shops, ac: 0.35, ...more });
const SHOP = (front: number[], wall: string, ground: string, shops: string, more: Partial<Look> = {}): Look => ({ floors: 1, low: 3.6, wall, plinth: '#8a8378', trim: '#d8d4ca', frame: '#e8e6e0', front, up: '.', ground, side: '.', yard: 'w', roof: 'flat', tiles: '#8f8f8c', shops, ac: 0.2, ...more });
const HOME = (front: number[], wall: string, floors: number, up: string | string[], ground: string, shops = 'x', more: Partial<Look> = {}): Look => ({ floors, low: 3.3, tall: 2.9, bay: 3, wall, plinth: '#8a8378', trim: '#e4dcca', frame: '#f0ede6', front, up, ground, side: 'w.w', yard: 'wBw', rail: 'bars', railing: '#4e4f52', roof: 'hip', tiles: '#a8492f', chimneys: 1, shops, ac: 0.25, ...more });
export const NORTH_LOOKS: Record<string, Look> = {
  /* ---- The water company behind the hotel and the houses up the street from there; seen from nine spots in 2026 ---- */
  vodovod: HOME([90], '#e9e8e6', 2, '=.ww.t.W.', '=.wE.w.w.', '=oooooooo', { bays: [[0.8, 1.5, 1.7, 1.3, 1.6, 2.3, 2.6, 2.4], [0.8, 1.5, 1.7, 1.3, 1.6, 2.3, 2.6, 2.4]], low: 3.7, frame: '#5a4136', trim: '#dcdad4', plinth: '#b9a892', eaves: '#6a2f2a', roof: 'hip', tiles: '#a5604a', chimneys: 2 }),
  'vodovod-back': HOME([90, 180], '#e2dfd9', 2, 'ww', 'gg', 'x', { roof: 'flat', tiles: '#b9b5ae', frame: '#e9e7e1' }), 'vodovod-hall': HOME([90], '#e9e6de', 1, '.', 'gw', 'x', { roof: 'flat', tiles: '#e4e1d8' }),
  'milut-garage': HOME([58], '#b8ab94', 1, '.', '=.g.Dw.D.', '=xxxxxxxx', { bays: [[0.5, 3, 1, 0.9, 1.3, 0.8, 1.2, 0.7]], low: 3, frame: '#7a3a2e', trim: '#8a7f70', plinth: '#8f8573', roof: 'flat', tiles: '#7d6f60' }),
  'milut-60': HOME([72], '#eeece8', 2, '=BB', '=g.D', 'x', { bays: [[2.9, 0.9, 1.45], [2.6, 2.6]], rail: 'stone', railing: '#f4f2ee', frame: '#6a3a26', eaves: '#6a2f28', plinth: '#8a3f34', roof: 'hip', tiles: '#a8603f' }),
  'milut-58': HOME([58], '#d9d6d0', 2, '=BBw', '=SE.w.', '=ooooo', { bays: [[2.4, 1.3, 0.8, 2.4, 1.8], [2.6, 2.6, 3.5]], rail: 'stone', railing: '#f4f2ee', frame: '#f4f4f2', roof: 'hip', tiles: '#a8603f' }),
  'milut-pegas': HOME([68], '#e8cf96', 3, '=BBwB', '=.EwSE', '=xoooo', { bays: [[4.8, 1.2, 1.5, 2.4, 1.3], [2.6, 2.6, 2.8, 3.2]], rail: 'solid', railing: '#e8cf96', frame: '#f2f0ea', trim: '#d8bd84', roof: 'hip', tiles: '#5f4f58' }),
  'milut-analitika': HOME([65], '#dedbd4', 2, '=BBB.', '=.SE.ES.', '=ooooooo', { bays: [[0.6, 2.9, 1.1, 0.6, 1.3, 3, 2.1], [3.3, 3.3, 3.3, 1.7]], low: 3.5, frame: '#f2f2f0', railing: '#3b3c40', roof: 'gable', tiles: '#a8432f' }),
  // Further up, as far as the fork
  'milut-46': HOME([69], '#eeebe2', 2, '=BBBB', '=.Dwww', 'x', { bays: [[1.2, 1.4, 2.9, 2.9, 2.7], [2.8, 2.8, 2.8, 2.7]], railing: '#4a4f54', roof: 'hip', tiles: '#c0523a' }), 'milut-44': HOME([97], '#d0bb98', 3, 'BBB', 'wgw', 'x', { rail: 'solid', railing: '#ddd0b4', roof: 'gable', tiles: '#a8503a' }),
  'milut-blue': HOME([84], '#c0c7d6', 2, '=.ww.L', '=.D.w', 'x', { bays: [[1.2, 1.4, 1.6, 4.1], [0.6, 1.3, 1.3, 1, 4.1]], roof: 'flat', tiles: '#9a9da4', frame: '#8a6a4a' }), 'milut-old': HOME([87], '#ddd2bd', 2, '=BBBB', '=g.wWDW.', 'x', { bays: [[2.8, 0.6, 1.8, 2.8, 1.2, 2.6, 1.2], [3.2, 3.2, 3.3, 3.3]], railing: '#eceae4', frame: '#4a3a36', roof: 'hip', tiles: '#b0533c' }),
  'tv-kocani': HOME([91], '#e6e8ea', 4, '=.BBwww.', '=.SE.SSD', '=ooooooo', { bays: [[0.5, 2.3, 1.5, 0.5, 2.2, 2.4, 1.6], [0.4, 2.4, 2.4, 1.6, 1.6, 1.6, 1]], low: 3.5, railing: '#26282b', frame: '#dfe3e6', eaves: '#6a2f2a', roof: 'hip', tiles: '#a5503c' }),
  'milut-n1': HOME([95], '#e0cfae', 2, '=LLw', '=AAw', 'x', { bays: [[2.6, 2.6, 2.4], [2.6, 2.6, 2.4]], rail: 'stone', railing: '#f0ede4', frame: '#7a4a32', roof: 'hip', tiles: '#a8603f' }),
  'milut-e1': HOME([248], '#ead9b4', 3, '=wBB', '=DWW', 'x', { bays: [[2.5, 2.9, 2.9], [2.5, 2.9, 2.9]], railing: '#b9bcc0', trim: '#f2efe6', roof: 'gable', tiles: '#8a3a34' }), 'milut-e2': HOME([250], '#e6dac0', 2, '=w.Bw', '=w.ww', 'x', { bays: [[2.4, 2.2, 2.6, 2.2], [2.4, 2.2, 2.6, 2.2]], roof: 'flat', tiles: '#a9a69e' }),
  'milut-corner': HOME([251], '#e8d5b0', 2, '=BWB', '=.Wg', 'x', { bays: [[2.8, 5, 3.2], [2.8, 5, 3.2]], railing: '#2b2c2f', frame: '#7a5a3e', eaves: '#2f2c2b', roof: 'hip', tiles: '#4a4442' }),
  'milut-e4': HOME([345], '#e6d2a8', 3, 'Bw', 'Dw', 'x', { roof: 'hip', tiles: '#a8603f' }), 'milut-e5': HOME([170], '#e2dac8', 2, 'wBw', 'wDw', 'x', { tiles: '#b0683f' }),
  'milut-grey': HOME([261, 167], '#d2d0d6', 3, 'wwww', 'DSwS', 'ooo', { low: 3.5, base: '#b9b8be', plinth: '#8f8f95', trim: '#8f9096', frame: '#eceef0', roof: 'hip', tiles: '#8d9096', chimneys: 0 }),
  'milut-shed': HOME([268], '#dcd6ca', 1, '.', '=.WW..', 'x', { bays: [[0.6, 3, 2.4, 1.8, 1.6]], low: 3.5, frame: '#f0eee8', eaves: '#6f6a62', roof: 'flat', tiles: '#77726a', chimneys: 0 }),
  ...Object.fromEntries(([['milut-gar1', 71, '#8f887a', '#8a3f34'], ['milut-gar2', 86, '#9a9284', '#7f858f'], ['milut-gar3', 252, '#9a9284', '#c8584a']] as const).map(([id, h, wall, door]) => [id, { floors: 1, low: 2.7, wall, plinth: '#7d766b', trim: '#8a8478', frame: door, front: [h], up: '.', ground: '=.g.', bays: [[0.2, 2.3, 0.2]], side: '.', roof: 'flat', tiles: '#8f8a80' } as Look])),
  'milut-yard': HOME([90], '#e6dcc8', 2, 'wBw', 'wDw', 'x', { tiles: '#ad6a46' }),
  // Across the street: the pink house, the lighting shop, the corner house with the brown balconies
  w863289749: HOME([239], '#eebfae', 2, '=wB.', '=wW.', 'x', { bays: [[2.9, 3.6, 2.7], [2.9, 3.6, 2.7]], rail: 'solid', railing: '#eebfae', trim: '#efe6da', frame: '#e8e6e0', plinth: '#d9a898', roof: 'hip', tiles: '#b0683f' }),
  w863289748: HOME([242], '#cdbfbe', 3, '=wBBB', '=.DSESS', '=xxeeee', { bays: [[1, 1.4, 2.3, 1.3, 2.1, 2.1], [2.1, 2.7, 2.7, 2.7]], rail: 'solid', railing: '#cdbfbe', trim: '#e4dcda', frame: '#f0eeea', awning: [, , '#eceae6', '#eceae6', '#eceae6', '#eceae6'] as string[], roof: 'gable', tiles: '#a5603f' }),
  w863289747: HOME([243], '#ece9e4', 3, '=BBwww', '=SSSS', '=oooo', { bays: [[2.5, 2.1, 2.3, 2.3], [2.5, 2.3, 1.5, 1.5, 1.4]], rail: 'solid', railing: '#5a2f2a', trim: '#dcd8d0', frame: '#6a4232', roof: 'hip', tiles: '#a5603f' }),
  /* ---- Маршал Тито, west side, from the south ---- */
  // The bend at the quay, each shop in its own house: seen from five spots on the street in 2026
  w863289750: HOME([136], '#cbbfa9', 3, ['OBB', 'wBB'], '=DSES', '=tttt', { frame: '#f2f0ea', trim: '#b9ad97', rail: 'solid', railing: '#cdbf9f' }),
  w863289751: HOME([129], '#e0dacb', 2, 'wBB', '=DSS', '=xxx', { rail: 'solid', railing: '#dcd5c4' }),
  w863289752: HOME([120], '#d3ccbe', 2, 'wWB', '=ESS', '=ooo', { base: '#55595f', frame: '#eceae3', rail: 'solid', railing: '#d3ccbe' }),
  w863289753: HOME([99], '#b9a88f', 3, ['OOOO', 'wwBB'], '=SESS', '=bbbb', { base: '#3a3d41', fascia: '#3a3d41', frame: '#2a2c2f', rail: 'solid', railing: '#8d8274', roof: 'flat', tiles: '#8f8f8c' }),
  w863289754: HOME([88], '#d2d3d2', 3, ['wBB', 'wBB'], '=ESE', '=kkx', { base: '#1c1d1f', frame: '#eceae3', rail: 'solid', railing: '#e8e6e0' }),
  w863289755: HOME([75], '#b4b8ba', 2, 'WWB', '=SESE', '=ooyy', { trim: '#c9cbcc' }),
  diwienn: SHOP([69, 160], '#3b3c40', '=SE', '=xx', { low: 4.6, bay: 3, frame: '#141416', trim: '#141416', tiles: '#5a5b5e', base: '#17181a' }),
  halkbank: { floors: 2, low: 3.9, tall: 3.4, bay: 2.8, wall: '#e6dfc9', base: '#a9abad', plinth: '#8b8d8f', trim: '#2456a8', frame: '#e8e8e4', front: [70, 340], up: 'WWWWW', ground: '=SSESS', side: 'WWW', yard: 'w.w', roof: 'flat', tiles: '#a9a9a4', shops: '=ooooo', ac: 0.2 },
  w863286271: { floors: 2, low: 4, tall: 3.8, bay: 3.2, wall: '#f2f1ec', plinth: '#8d8a83', trim: '#dcdad3', frame: '#8c9094', front: [72, 343], up: 'WWWWWWWW', ground: '=WWWEEWWW', side: 'WW', yard: 'w.w', roof: 'flat', tiles: '#a19e96', shops: 'o', ac: 0.15 },
  w863287978: { floors: 2, low: 4.4, tall: 4.2, bay: 3.4, wall: '#a4a8ab', base: '#7f8488', plinth: '#6d7073', trim: '#5f6468', frame: '#4a4f54', front: [73, 343], up: 'CCCC', ground: 'CECC', side: '.', yard: '.', roof: 'flat', tiles: '#8d8f91', shops: 'o', ac: 0 },
  // The long block with its red-brown balconies, then the gap with the green tin fence
  'tito-block-a': FLATS(W, '#e4dcc8', 5, ['BwBwBwBw', 'wBwBwBwB'], '=SESSSESS', '=tttxxxuu', { railing: '#9a4a3a', trim: '#cbbfa6', base: '#d6cdb8' }), 'tito-block-b': FLATS(W, '#e4dcc8', 5, ['BwBwBwBw', 'wBwBwBwB'], '=SESSSVSg', '=pppxxxxx', { railing: '#9a4a3a', trim: '#cbbfa6', base: '#d6cdb8' }),
  'tito-raw': HOME(W, '#a8583f', 3, 'UwU', 'gVg', 'x', { trim: '#a9a59a', roof: 'gable', yard: 'U' }), comodo: HOME(W, '#e0d6c0', 3, 'wBw', '=SES', '=ttt', { base: '#17181a', frame: '#17181a', roof: 'flat', tiles: '#9a978e' }),
  sparkasse: FLATS(W, '#cfc8b8', 4, ['WWWW', 'WWWW'], '=SSES', '=oooo', { low: 4, bay: 3.6, base: '#b9b6ac', frame: '#8a3a34', trim: '#a9a598', yard: 'wWw', chimneys: 1 }),
  iris: HOME(W, '#e6dcc6', 2, 'wBw', '=SE', '=pp'), kompas: HOME(W, '#d2c6ae', 2, 'ww', '=SE', '=tt', { base: '#17181a', frame: '#17181a' }),
  'exchange-row': HOME(W, '#e2d9c8', 2, 'wBw', '=SES', '=yio', { awning: '#e0b02e' }), 'red-door': HOME(W, '#9a9a94', 3, 'www', 'wDS', 't', { frame: '#8a2a24', tiles: '#8a4a3a' }), willys: SHOP(W, '#d9cdb4', 'SES', 'kk', { low: 3, roof: 'gable', tiles: '#b03a2e', rise: 1.8 }),
  /* ---- Кеј на Револуцијата, from Градски плоштад to the south ---- */
  w852054319: FLATS([294, 2], '#d9d0bc', 4, 'wBBw', 'SES', 'o', { base: '#7a4a34', trim: '#c2b496' }), w852054317: FLATS([294], '#e6e0d0', 5, ['BwBwBwBwBwBw', 'wBwBwBwBwBwB'], '=SESSESESSESS', '=eemmpppooxxx', { awning: ['#8a3a34', '#8a3a34', '#2456a8', '#2456a8', null, null, null, null, null, '#2f8f3a', '#2f8f3a', '#2f8f3a'] }),
  w852054316: FLATS([292], '#f1efe8', 6, ['BwwBwBwwB', 'wBwBwwBwB'], '=SESSESSESSESSSESS', '=cchheexxxookkoooo', { trim: '#d9d6cc', chimneys: 6 }), w852054318: FLATS([2, 182], '#dccfb4', 4, 'wBBw', 'SES', 'ocxk'),
  'kej-black': HOME(E, '#dccfb2', 2, 'wBw', '=wDw', 'x', { frame: '#1f2022' }), 'kej-beige': HOME([258, 270], '#e0cfae', 2, 'wBw', 'wDw'), 'kej-pink': HOME(E, '#dfb0a0', 2, 'wBw', '=SEw', '=ttx'), 'kej-kreativ': HOME(E, '#e2d6c0', 2, 'wWw', '=SES', '=ttt', { base: '#c8b28a' }),
  'kej-hemija': HOME(E, '#d8c6ac', 2, 'wBw', '=SE', '=qq', { awning: '#e9e6de' }), 'kej-office': SHOP(E, '#7fae6a', '=SES', '=ooo', { trim: '#5f8f4c' }), 'kej-ttk': FLATS(E, '#e4dccb', 3, 'wWWw', '=SESS', '=oooo', { base: '#c9cbd0' }), 'kej-bike': HOME(E, '#cfc7b6', 3, 'WWW', '=SES', '=eee', { base: '#1d1e20', frame: '#c8202a', roof: 'flat', tiles: '#9a978e' }),
  'kej-servis': HOME(E, '#d9ceb8', 2, 'wBw', '=SE', '=ee'), w849617182: FLATS([172, 352], '#a3a6af', 3, 'wBwwBw', 'wBwDBw', 'x', { trim: '#d8d8d4', low: 3.1, plinth: '#5f6268', side: 'w..w', roof: 'hip', tiles: '#a8553a', rise: 2.6, chimneys: 5 }),
  /* ---- Градски Пазар: the houses between the stalls and the river ---- */
  'pazar-grove': HOME([270, 180], '#e4ddcf', 1, '.', 'wDw', 'x', { low: 3, tiles: '#a8593c', yard: '.', ac: 0 }), 'pazar-west': HOME([90], '#dcd8cf', 1, '.', 'wD.', 'x', { low: 2.6, side: '.', yard: '.', roof: 'gable', tiles: '#b06a4a', rise: 1.2, chimneys: 0, ac: 0 }),
  'pazar-mid': HOME([90, 180], '#d6c9b2', 2, 'wBw', 'wDw', 'x', { base: '#a87a5c', tiles: '#a5583c', ac: 0 }), 'pazar-white': SHOP([180, 90], '#e9e7e0', 'gg', 'x', { low: 2.7, tiles: '#e4e4e0', yard: '.', ac: 0 }),
  'pazar-south': SHOP([90, 180], '#c2ad8c', 'wDw', 'x', { low: 3.4, tiles: '#8d8a80', yard: '.', ac: 0 }), 'pazar-cafe': SHOP([0, 90], '#e9e6de', 'SES', 'k', { low: 2.9, trim: '#f4f2ee', awning: '#d8d4c8', yard: '.' }),
  /* ---- Градски плоштад ---- */
  w184154770: { floors: 2, low: 4.2, tall: 3.8, bay: 3.4, wall: '#f3f1ea', plinth: '#a09a8e', trim: '#dedacf', frame: '#f4f2ec', front: [182], up: 'WWWWWWWWWWWWW', ground: '=WWWWWDEDWWWWW', side: 'WW', yard: 'WWWW', roof: 'hip', tiles: '#a8492f', rise: 3.2, chimneys: 2, ac: 0.2 },
  'square-market': SHOP([270, 0, 180], '#b9bbbb', 'SES', 'm', { low: 4, trim: '#c8202a', tiles: '#33506a', yard: 'SS' }), 'square-white': HOME([206, 296, 230], '#f4f3ee', 3, ['BwB', 'wBw'], 'wDw', 'x', { rail: 'stone', railing: '#f4f3ee', pillars: '#ffffff' }), 
  // The corner of the Red Cross: cream stucco with dark frames, two houses with balconies next to it, a new grey one; across Браќа Ставреви shops between stone pillars and a shell of bare columns
  'square-cross': HOME([265, 8], '#ddd4bf', 3, ['wwwww', 'w.w.w'], '=ESSSD', '=xooox', { low: 3.4, roof: 'flat', tiles: '#a9a59a', trim: '#cfc6b0', frame: '#33363b', plinth: '#3c4048', faces: { 8: { ground: '=.w.S', shops: '=xxxo' } } }),
  'cross-orange': HOME([6], '#d9a878', 3, 'B', '=g', 'x', { low: 3.4, roof: 'flat', tiles: '#a06a4a', trim: '#c08a62', side: '.', railing: '#3a3c40' }),
  'cross-pink': HOME([16], '#c0a59a', 3, ['wBw', 'wBB'], '=w.w', 'x', { low: 3, rail: 'solid', railing: '#a98a7e', roof: 'flat', tiles: '#9a8f88', plinth: '#b0958a', side: '.' }),
  'cross-grey': HOME([19], '#a7a9b2', 2, 'wBw', '=wDw', 'x', { roof: 'gable', frame: '#2f3236' }),
  'stavrevi-shops': HOME([90], '#c9b6b3', 3, 'wwBw', '=SSE', '=xxx', { low: 3.5, pillars: '#8f8168', frame: '#f2f2f0', rail: 'solid', railing: '#c9b6b3', side: 'w.', roof: 'gable', tiles: '#b8623f', chimneys: 0, ac: 0 }),
  'stavrevi-raw': HOME([90, 180], '#a9a59a', 3, 'UUU', '=UUU', 'x', { low: 3.5, trim: '#9d998f', side: 'UU', yard: 'UU', roof: 'gable', tiles: '#b8623f', chimneys: 0, ac: 0 }),
  /* ---- ул. Анче Пенов and the gardens between it and the quay: the first three seen from Браќа Ставреви, the rest from above, walls guessed ---- */
  'penov-vine': HOME([221, 141], '#d9cdb0', 1, '.', '=ww', 'x', { tiles: '#b5584a', yard: '.', ac: 0 }), 'penov-brick': HOME([168], '#a8624a', 2, 'w.w.', '=.wD.', 'x', { trim: '#a8624a', plinth: '#9a8d78', side: '.w', tiles: '#b0504a', ac: 0 }),
  'penov-pink': HOME([143], '#dcc3b4', 2, 'wBBw', '=wwDw', 'x', { trim: '#f0ece4', railing: '#f0ece4', tiles: '#b25f42' }), 'penov-yard': HOME([151], '#e3d5bb', 2, 'wBw', '=wDg', 'x', { roof: 'gable' }),
  'penov-back': HOME([342], '#d8cbb0', 1, '.', 'wD', 'x', { roof: 'gable', yard: '.', ac: 0 }), 'penov-corner': HOME([332, 244], '#e8dcc6', 2, 'wBw', 'wDw', 'x', { tiles: '#b56a48' }), 'penov-2': HOME([246], '#ddd0b6', 2, 'wBw', 'wDw', 'x', { tiles: '#b0603f' }),
  'penov-hut': HOME([244], '#cdbfa4', 1, '.', 'g', 'x', { low: 2.5, side: '.', yard: '.', ac: 0 }), 'penov-3': HOME([61], '#e6dfd0', 2, 'wBw', 'wDw', 'x', { roof: 'gable' }), 'penov-4': HOME([68], '#dfc8a6', 2, 'wBw', 'wDw', 'x', { tiles: '#a85c3e' }),
  'penov-5': HOME([68], '#ebe6da', 2, 'wBBw', 'wDww', 'x', { tiles: '#b4633f' }), 'penov-6': HOME([71], '#d9ccb4', 2, 'wBw', 'wDw', 'x', { tiles: '#a9583c' }),
  'lot-cube': HOME([180], '#dccbb2', 2, 'wB', 'Dw', 'x', { tiles: '#83433c' }), 'lot-white': HOME([180], '#efece4', 2, 'wBBw', 'wDww', 'x', { tiles: '#a9603f' }), 'lot-south': HOME([180], '#eee9dd', 2, 'wBBw', 'wwDw', 'x', { tiles: '#b0603f' }),
  'lot-lean': HOME([180, 0], '#e2d3b8', 2, 'wBw', 'wDw', 'x', { tiles: '#b2653f' }), 'lot-grey': HOME([180], '#cfcbc1', 1, '.', 'wDww', 'x', { roof: 'flat', tiles: '#a29f98', ac: 0 }), 'lot-office': HOME([95], '#dcceb4', 2, 'wBw', 'wDw', 'x', { roof: 'gable', tiles: '#a5583c' }),
  'lot-shed': HOME([135], '#c9bba2', 1, '.', 'g.g', 'x', { low: 2.6, roof: 'gable', rise: 1, side: '.', yard: '.', tiles: '#8f4238', ac: 0 }), 'kej-orange': HOME([292], '#e3cba8', 2, 'wBw', 'wDw', 'x', { roof: 'gable', tiles: '#b8683f' }),
  /* ---- ул. Љупчо Сантов: the west side and the east side, seen; the second row and the bend from above, walls guessed ---- */
  'san-brown': HOME([68], '#9c6a5c', 3, 'BBBw', '=UUUD', 'x', { railing: '#a8503c', trim: '#c9a79b', roof: 'flat', tiles: '#a5a29a', eaves: '#8d9094' }), 'san-beige': HOME([68], '#d8c29c', 2, 'w.w', '=D.w', 'x', { tiles: '#9c5a42' }),
  'san-shop': HOME([67], '#dcc9a4', 2, 'BwB', '=.ES', '=xxx', { rail: 'curly', railing: '#e6e2da', trim: '#8f5f58', roof: 'flat', tiles: '#a5a29a', top: { back: 2.2, wall: '#8a4a3c', up: 'w', roof: 'gable', tiles: '#6d3f36' } }),
  'san-3': HOME([270], '#b0614a', 2, 'wBw', '=w.D', 'x', { trim: '#c9b5a5' }), 'san-white': HOME([270], '#efeeea', 2, 'w.', '=.Dw', 'x', { tiles: '#8d3f34', railing: '#4a2a2a' }),
  'san-lane': HOME([245], '#dcc0a0', 2, 'Bww', '=w.ww', 'x', { rail: 'curly', railing: '#e9e5dc', frame: '#6a4532', tiles: '#9c6048' }), 'san-raw': HOME([235], '#eceae4', 2, 'wBw', '=wDw', 'x', { railing: '#3a3c40', trim: '#b0614a', tiles: '#a5583f' }),
  'san-peach': HOME([228], '#e3b48f', 2, 'BwB', '=wDw', 'x', { railing: '#5a4038', roof: 'flat', tiles: '#a5a29a' }), 'san-28': HOME([232], '#b5a78f', 2, 'BwwB', '=wDA.', 'x', { frame: '#6a3f2c', railing: '#26282b', tiles: '#8f5a44', eaves: '#6a4434' }),
  'san-blue': HOME([230], '#8fb8c6', 2, 'BwB', '=wDw', 'x', { rail: 'stone', railing: '#c9b08a', trim: '#5f93a8', frame: '#f2f0ea' }), 'san-99': HOME([222], '#ecebe7', 3, 'Bwww', '=.wDw', 'x', { rail: 'solid', railing: '#ecebe7', trim: '#7fa05a' }),
  'san-pink': HOME([222], '#b0614a', 2, 'BB', '=SE', '=xx', { base: '#e2a08c', railing: '#3a2a26', tiles: '#a5583f' }),
  'san-1': HOME([260], '#e6d8c4', 2, 'wBw', 'wDw', 'x', { tiles: '#b8584c' }),
  'san-2': HOME([270], '#e3d2b4', 2, 'wBw', 'wDw'),
  'san-4': HOME([180], '#e8dcc8', 2, 'wBw', 'wDw'),
  'san-5': HOME([235], '#dfcdb0', 2, 'wBw', 'wDw'),
  'san-6': HOME([240], '#ebe2d2', 2, 'wBw', 'wDw'),
  'san-7': HOME([130], '#ece8de', 2, 'wBww', 'wDwg'),
  'san-8': HOME([140], '#d9d4c8', 2, 'wBww', 'wDww'),
  'san-w1': HOME([90], '#efeae0', 2, 'wBw', 'wDw'),
  'san-w2': HOME([0], '#e6d3b4', 2, 'wBww', 'wDww'),
  'san-w3': HOME([50], '#e9dcc4', 2, 'wBw', 'wDw'),
  'san-w4': HOME([50], '#dfc9a8', 2, 'wBw', 'wDw'),
  'san-w5': HOME([0], '#ead9bd', 2, 'wBw', 'wDw'),
  'vita-30': HOME([0], '#dad6cc', 2, 'wBw', 'wDg', 'x', { roof: 'flat', tiles: '#a9a69e' }),
  'vita-32': HOME([0], '#e6cdb2', 2, 'wBw', 'wDw'),
  /* ---- ул. Тошо Арсов from north to south, the east side; seen. Behind it ул. Вита Поп Јорданова, the roofs from above, the walls guessed ---- */
  'arsov-raw': HOME([200, 290], '#a8624a', 3, 'BBB', '=UUU', 'x', { frame: '#6a4a3a', trim: '#b5afa2', railing: '#b5afa2', tiles: '#b5603f' }),
  'arsov-13': HOME([278], '#e0a582', 3, 'BB', '=SS', '=oo', { low: 4, rail: 'bars', railing: '#3a3c40', frame: '#f2f0ec', trim: '#d2936f' }),
  'arsov-17': HOME([270], '#ebe3cf', 2, 'BBB', '=www', 'x', { railing: '#a5a9ad', tiles: '#b25a3c' }), 'arsov-19': HOME([270], '#eceae4', 2, 'wBw', '=.g.', 'x', { base: '#cdb795', roof: 'flat', tiles: '#a5a29a' }),
  'arsov-25': HOME([270], '#b06a4e', 2, 'wBBw', '=w.ww', 'x', { base: '#a39f94', clad: '#a39f94', railing: '#2f3033', tiles: '#b8643f' }),
  'arsov-27': HOME([270], '#e6d6cb', 3, ['BwB', 'BBw'], '=w.w', 'x', { rail: 'solid', railing: '#8f7561', trim: '#f0ece6', tiles: '#b5573a' }),
  'arsov-29': HOME([270], '#a9573f', 2, 'w.w', '=w.w', 'x', { base: '#9a8f80', trim: '#8a5a48', tiles: '#a8603f' }), 'arsov-31': HOME([270], '#ddd2bc', 3, 'wBB', '=gDw', 'x', { railing: '#7a4438', roof: 'flat', tiles: '#a5a29a' }),
  'arsov-33': HOME([270], '#e3cfa9', 3, 'BBw', '=w.w', 'x', { base: '#c9bda3', clad: '#c9bda3', railing: '#2c2d30', frame: '#8a5a3c', roof: 'flat', tiles: '#b3a097' }), 'arsov-35': HOME([270], '#eceae5', 2, 'wBw', '=UUw', 'x', { railing: '#4a505c', roof: 'flat', tiles: '#a9a69e' }),
  'arsov-37': HOME([270], '#d9c8a8', 1, '.', '=wD', 'x'), 'arsov-39': HOME([270], '#d8cbb4', 2, 'wBBw', '=UUUUU', 'x', { base: '#8d877c', railing: '#4a505c', tiles: '#a5503c' }),
  'vita-1': HOME([180], '#e9dfca', 2, 'wBw', 'wDw'),
  'vita-3': HOME([190], '#f0eee8', 3, 'BwB', 'gDw'),
  'vita-5': HOME([180], '#dccbb0', 2, 'ww', 'wD'),
  'vita-7': HOME([200], '#e6d3b8', 2, 'wBBw', 'wDgw'),
  'vita-9': HOME([75], '#f0efeb', 3, 'wBB', '=wwDw', 'x', { railing: '#a5a9ad', trim: '#f6f5f2', tiles: '#8d4a38' }),
  'vita-11': HOME([75], '#dad7cf', 2, '..w', '=.D.', 'x', { plinth: '#a89a86', frame: '#5a3a28', roof: 'gable', tiles: '#8a6a55', rise: 1.6 }), // the old tavern
  'vita-2': HOME([10], '#e4e0d6', 2, 'wBw', 'wDw', 'x', { roof: 'flat', tiles: '#a9a69e' }),
  'vita-4': HOME([0], '#f0ede4', 2, 'ww', 'wD'),
  'vita-6': HOME([0], '#e2d2b4', 2, 'wBw', 'wDw'),
  'vita-8': HOME([60], '#ece6da', 2, 'wBww', 'wDww'),
  'vita-10': HOME([170], '#e7d9c0', 2, 'wBwBw', 'wDwgw'),
  'vita-12': HOME([180], '#eeeae0', 1, '.', 'wDw'),
  'vita-14': HOME([0], '#dad6cc', 2, 'wBw', 'wDg', 'x', { roof: 'flat', tiles: '#a9a69e' }),
  'vita-16': HOME([0], '#e9c9b4', 2, 'wBw', 'wDw'),
  'vita-18': HOME([20], '#eadcc2', 2, 'wBw', 'wDw'),
  'vita-20': HOME([0], '#e6d8bd', 1, '.', 'wDw'),
  'vita-22': HOME([180], '#efe2cb', 2, 'wBw', 'wDw'),
  'vita-24': HOME([180], '#d9d5cb', 2, 'wBw', 'gDw', 'x', { roof: 'flat', tiles: '#a9a69e' }),
  'vita-26': HOME([110], '#ead8bc', 2, 'wBww', 'wDww'),
  'vita-28': HOME([60], '#e5d9c6', 2, 'wBw', 'wDw'),
  /* ---- ул. Браќа Ставреви, from the Red Cross south to the small park: the east side, then the west ---- */
  'stav-gate': HOME([270], '#8a7466', 2, 'ww', '=gD', 'x', { roof: 'flat', tiles: '#a29d92' }),
  'stav-delia': HOME([240], '#e39a7c', 3, 'wwB', '=ESSD', '=qqqx', { low: 3.5, pillars: '#f2f0ee', rail: 'solid', railing: '#cbb4bf', frame: '#f4f2f0' }),
  'stav-white': HOME([245], '#eeebe6', 3, 'BBB', '=.WD', 'x', { railing: '#a0583a' }),
  'stav-cream': HOME([270, 90], '#e2d6c2', 3, 'wwwww', '=g.wDw', 'x', { frame: '#5a3a2c', roof: 'flat', tiles: '#a5a29a', eaves: '#7a4a34', chimneys: 1, ac: 0.5 }),
  'stav-new': HOME([270, 90], '#f1f1ef', 4, '=BWWB', '=.w.W.E.S.', '=xxxxxxxoo', { low: 3.3, bays: [[0.7, 1.5, 1.1, 2.4, 1.3, 1.1, 0.4, 3.8, 1.4], [3.3, 3.5, 3.5, 3.4], [3.3, 3.5, 3.5, 3.4], [3.3, 3.5, 3.5, 3.4]], clad: '#4a464b', plinth: '#3b383c', frame: '#1b1d20', trim: '#f1f1ef', railing: '#1b1d20', roof: 'flat', tiles: '#2f3338', chimneys: 0 }),
  'stav-pink': HOME([270], '#dc9a92', 3, 'BBw', '=DSS', '=xth', { rail: 'curly', railing: '#5a3a36', trim: '#e7b3aa' }),
  'stav-grey': HOME([270], '#b9b2a6', 4, 'w.w', '=g.gD', 'x', { frame: '#7a3f34', roof: 'flat', tiles: '#e3e4e3', trim: '#a59e92' }),
  'stav-vines': HOME([270], '#b3a796', 2, '=BBB', '=wDw', 'x', { roof: 'flat', tiles: '#a9a69e', railing: '#b9a24a' }),
  'stav-fizio': HOME([270], '#ebe2c4', 3, 'BBw', '=EV', '=ox', { rail: 'solid', railing: '#4f5d3a', trim: '#b0603f', frame: '#3a3c40' }),
  'stav-walnut': HOME([270], '#d9ccb0', 2, 'wBw', 'wDw', 'x', { tiles: '#a5603f' }), 'stav-garage': { floors: 1, low: 2.8, wall: '#8d867a', plinth: '#7d766b', trim: '#8a5a48', frame: '#8a2f28', front: [90], up: '.', ground: '=.g.', bays: [[0.3, 2.3, 0.3]], side: '.', roof: 'flat', tiles: '#a5563f' },
  'stav-balcony': HOME([270], '#eee7d9', 3, ['wBB', 'BBB'], '=wDww', 'x', { rail: 'solid', railing: '#eee7d9', trim: '#96605a' }),
  'stav-yard': HOME([270], '#dccfae', 2, '=wB', '=wDww', 'x', { bays: [[3.2, 2.1, 3.6, 3.6], [5.3, 7.2]], low: 2.7, rail: 'solid', railing: '#e4dfd2', tiles: '#a5563f' }),
  'stav-orange': HOME([270], '#dfc6a6', 2, 'BBB', '=WDWD', 'x', { base: '#dd9562', plinth: '#b9744a', roof: 'flat', tiles: '#a39f95' }),
  'stav-hair': HOME([270], '#d6d6d4', 3, '=BBw', '=.SSE.SSE.D.', '=ooooooqqqqqq', { bays: [[1, 1.25, 1.3, 0.95, 0.5, 1.4, 1.4, 1, 0.4, 2.7, 0.4], [4.7, 4.7, 2.9], [4.7, 4.7, 2.9]], base: '#d8cdb4', plinth: '#2f5588', sill: 0.5, trim: '#b98a6a', railing: '#d9d9d6', roof: 'gable', tiles: '#8a3f42' }),
  'stav-parts': HOME([270], '#d8c4a4', 3, '=BB', '=.ESSS.', '=oooooo', { bays: [[0.65, 1.6, 1.55, 1.7, 1.75, 0.85], [3.6, 4.5], [3.6, 4.5]], base: '#dccab0', low: 3.7, sill: 0.3, trim: '#8d7a6c', railing: '#b5b8ba', roof: 'hip', tiles: '#7d6a60' }),
  'stav-tiles': HOME([270], '#abacb0', 2, '=wB', '=.D.S.', '=xxxoo', { bays: [[0.7, 1.2, 0.9, 3.2, 0.5], [2.7, 3.8]], base: '#8f9094', low: 3.5, sill: 0.4, frame: '#3a3c40', roof: 'flat', tiles: '#a5a29a' }),
  'stav-cold': HOME([270], '#ddd0ae', 3, ['=BBB', '=BBB'], '=.SE.ES.w.', '=ooooooooo', { low: 3.6, bays: [[0.4, 1.95, 0.8, 0.5, 0.85, 2.05, 0.4, 1, 1.05]], sill: 0.45, frame: '#8d8f90', trim: '#b98a4a', railing: '#d9d7d0', tiles: '#a65a40' }),
  'hotel-leder': HOME([270, 90], '#5b5c62', 3, ['BBBBB', 'BBwBB'], '=SESES', '=kkkkk', { low: 3.7, base: '#1d1b1b', plinth: '#1d1b1b', frame: '#26262a', trim: '#b6b8bc', railing: '#d9dbdd', tiles: '#b06a50' }),
  'stav-terrace': HOME([90], '#b8a281', 2, 'BBBB', '=wwwww', 'x', { railing: '#f1f0ec', frame: '#f2f0ea', yard: 'w.w' }), 'stav-wine': HOME([90], '#f2f1ed', 2, 'BBw', '=wDwg', 'x', { plinth: '#6a2b29', railing: '#55585c' }),
  'stav-seven': HOME([66], '#efece4', 2, 'ww', 'w.w', 'x', { plinth: '#94755a' }), 'stav-lane': HOME([64], '#e3d8c3', 2, 'wBw', 'wDw'),
  w852053050: HOME([90], '#dcae92', 2, 'BwwB', '=WwwW', 'x', { rail: 'curly', railing: '#3b3c40', tiles: '#b25a3c' }), w852053051: HOME([90], '#ecdaa9', 2, 'wBw', 'wDw', 'x', { tiles: '#a5433a' }), w852053052: HOME([90], '#efede6', 1, '.', 'w.ww', 'x', { low: 3.6, roof: 'gable', tiles: '#b0603f' }),
  w852053049: HOME([90], '#e3dfd4', 3, 'BBw', 'gDw', 'x', { tiles: '#9c988e', roof: 'flat' }), w852053048: HOME([90], '#e0d2b6', 2, 'wBw', 'wDw'),
  n64: HOME([275], '#cdbd9f', 3, 'BBB', '=gww', 'x', { roof: 'gable', railing: '#55585c' }),
  w524064314: HOME([269, 180], '#e8c9b4', 2, 'wBw', 'SES', 'kk'),
  /* ---- Гоце Делчев ---- */
  evn: FLATS([41, 131, 311], '#c9cccf', 7, ['OOWO', 'WOOW'], 'SSES', 'oooo', { bay: 3.6, trim: '#e6e8ea', frame: '#5a6066', side: 'WW', yard: 'WWWW', top: { back: 1.2, wall: '#b03a34', up: 'WW', roof: 'flat', tiles: '#8a8c8e' } }),
  w493920600: FLATS([90, 178], '#b9b6ae', 3, 'OOOO', '=SSESS', '=mmmmm', { low: 4, tall: 3.4, pillars: '#a5a29a', trim: '#8f8d86', side: 'OO', ac: 0.1 }), w915998992: HOME([77, 90], '#a5a7a8', 2, 'wWw', '=SES', '=bbb'), w915998991: HOME([72], '#d9ceb4', 2, 'wBw', '=SES', '=kkk'),
  w37936587: { floors: 2, low: 4.4, tall: 4, bay: 4.2, wall: '#e6e4dc', base: '#b9b4a8', plinth: '#8f8a80', trim: '#c9c6bb', frame: '#8a4a34', front: [87, 90, 180, 270, 0], up: 'RRRR', ground: 'VSVV', side: 'RR', yard: 'RRRR', roof: 'gable', tiles: '#4f8a6a', rise: 2, pillars: '#d6d3c8', shops: 'm', chimneys: 0, ac: 0 },
  w184159002: { floors: 2, low: 3.4, tall: 3.2, bay: 3.4, wall: '#f0e2b0', plinth: '#8f8a80', trim: '#e07a4a', frame: '#f4f2ec', front: [89, 179], up: 'WWwW', ground: 'WDWW', side: 'w.w', yard: 'WWWW', roof: 'flat', tiles: '#a5a098', shops: 'o', ac: 0 },
  // ОУ „Раде Кратовче“: three long beige floors
  w183800641: { floors: 3, low: 3.7, tall: 3.5, bay: 3.4, wall: '#e2d5b6', plinth: '#9a917e', trim: '#cdbf9d', frame: '#f4f2ea', front: [269, 89], up: 'WWWW', ground: 'WWDWW', side: '.w.', yard: 'WWWW', roof: 'gable', tiles: '#a4503a', rise: 2.4, chimneys: 0, ac: 0.08 },
  w851312559: { floors: 1, low: 5.4, bay: 3.4, wall: '#f4f3ee', plinth: '#b9b5aa', trim: '#dcd9cf', frame: '#4f8a7a', front: [86, 267], up: '.', ground: 'tttt', side: 'tDt', yard: 't', roof: 'hip', tiles: '#5f9a94', rise: 3, chimneys: 0, ac: 0 }, 'mosque-row': SHOP([90, 0], '#f4f4f0', 'SES', 'mt', { low: 3 }),
};

/** Same as in south-looks.ts: which house, which wall, where on it, then what is written there. */
export const NORTH_SIGNS = [
  { on: 'w863289752', face: 120, at: 0.6, w: 4, z: 2.5, h: 0.7, text: 'EUROLINK', bg: '#f2f2ee', fg: '#1d2a33' }, { on: 'w863289753', face: 99, at: 0.376, w: 3.1, z: 2.75, h: 1, text: 'КАМЕЛ', bg: '#d2b184', fg: '#8a2f26' },
  { on: 'w863289754', face: 88, at: 0.36, w: 3.2, z: 2.65, h: 0.7, text: 'Кај Сомаџо', bg: '#1c1d1f', fg: '#c9a24a', script: true }, { on: 'w863289755', face: 75, at: 0.27, w: 2.7, z: 2.6, h: 0.75, text: 'СМЕТКОВОДСТВЕНО БИРО', bg: '#1f3f96', fg: '#ffffff' },
  { on: 'w863289755', face: 75, at: 0.53, w: 1.9, z: 2.65, h: 0.6, text: 'MoneyGram', bg: '#f2f2ee', fg: '#d8262c' }, { on: 'w863289755', face: 75, at: 0.89, w: 1.3, z: 2.2, h: 0.5, text: 'HAPPY CORNER', bg: '#1d1d1d', fg: '#f2f2ee' },
  { on: 'w863289750', face: 136, at: 0.62, w: 2.6, z: 2.55, h: 0.55, text: 'ФЛОРА', bg: '#e9efe4', fg: '#3f7a3a' },
  { on: 'diwienn', face: 69, at: 0.5, w: 5, z: 3.5, h: 0.9, text: 'DIWIENN SLOT', bg: '#141416', fg: '#e0b84a' }, { on: 'halkbank', face: 70, at: 0.5, w: 7, z: 6.4, h: 0.95, text: 'HALKBANK', bg: '#e6dfc9', fg: '#1f4f9a' }, { on: 'halkbank', face: 70, at: 0.5, w: 12, z: 3.3, h: 0.55, text: 'ХАЛКБАНК АД СКОПЈЕ', bg: '#1f4f9a', fg: '#ffffff' },
  { on: 'w863286271', face: 72, at: 0.5, w: 8, z: 3.55, h: 0.75, text: 'БИБЛИОТЕКА „ИСКРА“', bg: '#8c9094', fg: '#c8202a', o: 1.2 }, { on: 'w863287978', face: 73, at: 0.5, w: 4.4, z: 5.2, h: 1.6, text: 'МКЦ', bg: '#7f8488', fg: '#ffffff' },
  { on: 'tito-block-a', face: 110, at: 0.19, w: 6, z: 2.85, h: 0.6, text: 'ТЕКСТИЛ', bg: '#e6dcc4', fg: '#2456a8' }, { on: 'tito-block-a', face: 110, at: 0.87, w: 4.6, z: 2.85, h: 0.6, text: 'ЛИНО', bg: '#f4e06a', fg: '#c8324a' }, { on: 'tito-block-b', face: 113, at: 0.18, w: 7, z: 2.85, h: 0.65, text: 'АПТЕКА ЛЕК-ФАРМ', bg: '#2456a8', fg: '#ffffff' },
  { on: 'comodo', face: 111, at: 0.5, w: 6, z: 2.65, h: 0.65, text: 'COMODO HOME', bg: '#17181a', fg: '#f4f2ea' }, { on: 'sparkasse', face: 111, at: 0.44, w: 7.4, z: 3.15, h: 0.85, text: 'SPARKASSE BANK', bg: '#f4f4f2', fg: '#1f4f9a' }, { on: 'sparkasse', face: 111, at: 0.9, w: 0.9, z: 3.15, h: 0.85, text: 'S', bg: '#d8232a', fg: '#ffffff' },
  { on: 'iris', face: 111, at: 0.5, w: 5, z: 2.65, h: 0.6, text: 'АПТЕКА ИРИС', bg: '#2f8f3a', fg: '#ffffff' }, { on: 'kompas', face: 111, at: 0.5, w: 4.8, z: 2.65, h: 0.6, text: 'КОМПАС', bg: '#17181a', fg: '#f4f2ea' }, { on: 'exchange-row', face: 112, at: 0.2, w: 3, z: 2.65, h: 0.55, text: 'МЕЊАЧНИЦА', bg: '#e0b02e', fg: '#1f2022' }, { on: 'exchange-row', face: 112, at: 0.62, w: 3, z: 2.65, h: 0.55, text: 'ФОТОКОПИР', bg: '#f4f4f0', fg: '#2456a8' }, { on: 'red-door', face: 112, at: 0.8, w: 2.4, z: 2.5, h: 0.45, text: 'HANDMADE', bg: '#e8d6c0', fg: '#8a2a24' }, { on: 'willys', face: 111, at: 0.5, w: 5, z: 2.4, h: 0.5, text: "WILLY'S", bg: '#7a2a24', fg: '#f4e6c8' },
  { on: 'w852054319', face: 294, at: 0.5, w: 11, z: 3, h: 0.8, text: 'КОМЕРЦИЈАЛНА БАНКА', bg: '#f4f4f0', fg: '#1f8a4a' }, { on: 'w852054319', face: 2, at: 0.5, w: 11, z: 3, h: 0.8, text: 'КОМЕРЦИЈАЛНА БАНКА ', bg: '#f4f4f0', fg: '#1f8a4a' },
  { on: 'w852054317', face: 294, at: 0.08, w: 5.4, z: 2.85, h: 0.65, text: 'MOZZART SPORT', bg: '#17181a', fg: '#f2c230' }, { on: 'w852054317', face: 294, at: 0.25, w: 5.4, z: 2.85, h: 0.65, text: 'ПИЛЈАРА БОНИТА', bg: '#2456a8', fg: '#ffffff' }, { on: 'w852054317', face: 294, at: 0.46, w: 7, z: 2.85, h: 0.7, text: 'АПТЕКА ЗЕГИН', bg: '#1f4f9a', fg: '#f2d23a' }, { on: 'w852054317', face: 294, at: 0.66, w: 4.4, z: 2.85, h: 0.6, text: 'СТОМАТОЛОГ', bg: '#f4f4f0', fg: '#2f7a8a' }, { on: 'w852054317', face: 294, at: 0.87, w: 7, z: 2.85, h: 0.75, text: 'MAXBET', bg: '#2f8f3a', fg: '#ffffff' },
  { on: 'w852054316', face: 292, at: 0.06, w: 4.6, z: 2.85, h: 0.65, text: 'М КЕП', bg: '#c8202a', fg: '#ffffff' }, { on: 'w852054316', face: 292, at: 0.18, w: 5.4, z: 2.85, h: 0.65, text: 'SPORT LIFE', bg: '#2456a8', fg: '#ffffff' }, { on: 'w852054316', face: 292, at: 0.88, w: 10, z: 2.85, h: 0.8, text: 'УНИ БАНКА', bg: '#1f4f9a', fg: '#ffffff' },
  { on: 'kej-kreativ', face: 241, at: 0.5, w: 5, z: 2.6, h: 0.6, text: 'КРЕАТИВ', bg: '#f4f2ea', fg: '#c8324a' }, { on: 'kej-hemija', face: 238, at: 0.5, w: 4.6, z: 2.6, h: 0.55, text: 'ХЕМИЈА', bg: '#e6f0f4', fg: '#2456a8' }, { on: 'kej-office', face: 237, at: 0.5, w: 5, z: 2.7, h: 0.55, text: 'СМЕТКОВОДСТВО', bg: '#5f8f4c', fg: '#ffffff' }, { on: 'kej-ttk', face: 237, at: 0.5, w: 7, z: 2.9, h: 0.8, text: 'ТТК БАНКА', bg: '#f4f4f2', fg: '#c8202a' }, { on: 'kej-bike', face: 239, at: 0.5, w: 7, z: 2.6, h: 0.7, text: 'BIKE CENTER', bg: '#17181a', fg: '#e0342a' }, { on: 'kej-bike', face: 239, at: 0.5, w: 6, z: 5.75, h: 0.5, text: 'GENIAL', bg: '#f4f2ea', fg: '#2456a8' }, { on: 'kej-servis', face: 239, at: 0.5, w: 4.4, z: 2.6, h: 0.6, text: 'СЕРВИС', bg: '#e9e6de', fg: '#2f3236' },
  { on: 'w184154770', face: 182, at: 0.5, w: 9, z: 3.65, h: 0.7, text: 'ОПШТИНА КОЧАНИ', bg: '#f3f1ea', fg: '#3a2a20' }, { on: 'vita-11', face: 75, at: 0.5, w: 2, z: 2.75, h: 0.5, text: 'ЧАРДАК', bg: '#5a3a24', fg: '#e8cf9a' }, { on: 'hotel-leder', face: 270, at: 0.78, w: 4.6, z: 3, h: 0.75, text: 'HOTEL LEDER', bg: '#1d1b1b', fg: '#d9b23a' }, { on: 'stav-parts', face: 270, at: 0.62, w: 5.4, z: 2.8, h: 0.6, text: 'АВТО ДЕЛОВИ ДЕЧОВСКИ', bg: '#26282b', fg: '#ffffff' },
  { on: 'stav-hair', face: 270, at: 0.52, w: 2.9, z: 2.7, h: 0.45, text: 'ЕКСАЈТ · ФРИЗЕРСКИ САЛОН', bg: '#f2f0ec', fg: '#8a2f3a' },
  { on: 'vodovod', face: 90, at: 0.24, w: 3.2, z: 3.45, h: 0.7, text: 'ЈП ВОДОВОД', bg: '#2f5fa8', fg: '#f4f4f2' }, { on: 'w863289748', face: 242, at: 0.34, w: 2, z: 2.8, h: 0.45, text: 'LED MARKET', bg: '#26282b', fg: '#e88a76' }, { on: 'w863289747', face: 243, at: 0.72, w: 2.3, z: 2.9, h: 0.7, text: 'СОНК', bg: '#e9e7ec', fg: '#4a4a86' },
  { on: 'tv-kocani', face: 91, at: 0.27, w: 2.7, z: 2.9, h: 0.6, text: 'ТВ КОЧАНИ', bg: '#f2f2f0', fg: '#c8302a' },
  { on: 'milut-58', face: 58, at: 0.18, w: 2.6, z: 2.6, h: 0.45, text: 'СМЕТКОВОДСТВЕНО БИРО', bg: '#8fa39c', fg: '#26282b' }, { on: 'milut-pegas', face: 68, at: 0.83, w: 2.6, z: 2.7, h: 0.6, text: 'ПЕГАС', bg: '#3a3a36', fg: '#e8603a' }, { on: 'milut-analitika', face: 65, at: 0.18, w: 2.7, z: 2.75, h: 0.45, text: 'АНАЛИТИКА', bg: '#8d9896', fg: '#f4f4f2' },
  { on: 'stav-fizio', face: 270, at: 0.33, w: 3.6, z: 2.75, h: 0.55, text: 'ФИЗИОТЕМА', bg: '#f2f4f0', fg: '#2f8f4a' }, { on: 'stav-pink', face: 270, at: 0.5, w: 3.4, z: 2.7, h: 0.5, text: 'КЕРАМИКА ПЕРДИС', bg: '#f2efe8', fg: '#7a3a2a' }, { on: 'stav-pink', face: 270, at: 0.84, w: 3, z: 2.7, h: 0.5, text: 'ФРИЗЕРСКО СТУДИО', bg: '#3a3c40', fg: '#f2efe8' },
  { on: 'stav-delia', face: 240, at: 0.45, w: 4, z: 2.95, h: 0.5, text: 'ELEGI COSMETICS', bg: '#f4e9e6', fg: '#a8456a' },
  { on: 'square-market', face: 270, at: 0.5, w: 7, z: 3.2, h: 0.7, text: 'СУПЕРМАРКЕТ', bg: '#c8202a', fg: '#ffffff' }, { on: 'square-cross', face: 265, at: 0.3, w: 6, z: 2.6, h: 0.6, text: '✚ ЦРВЕН КРСТ', bg: '#ffffff', fg: '#d8232a' }, { on: 'w524064314', face: 269, at: 0.5, w: 7, z: 2.6, h: 0.6, text: 'СЕНДВИЧАРА АБРАКАДАБРА', bg: '#e8842a', fg: '#ffffff' },
  { on: 'evn', face: 41, at: 0.5, w: 6, z: 18.4, h: 1.4, text: 'ЕВН', bg: '#c9cccf', fg: '#c8202a' }, { on: 'w915998992', face: 77, at: 0.5, w: 7, z: 2.6, h: 0.6, text: 'БУРЕКЏИЛНИЦА МЛАДОСТ', bg: '#c8202a', fg: '#ffffff' }, { on: 'w915998991', face: 72, at: 0.5, w: 4.6, z: 2.6, h: 0.55, text: 'КАФЕ', bg: '#2f3236', fg: '#f4f2ea' },
  { on: 'w493920600', face: 90, at: 0.3, w: 5, z: 3.15, h: 0.75, text: 'SPAR', bg: '#1f7a3a', fg: '#ffffff' }, { on: 'w493920600', face: 90, at: 0.75, w: 5, z: 3.15, h: 0.75, text: 'КИТ-ГО', bg: '#f4f6f8', fg: '#1f4f9a' }, { on: 'w493920600', face: 90, at: 0.5, w: 8, z: 6.6, h: 0.7, text: 'BILLIARD CLUB 8', bg: '#17181a', fg: '#f2c230' },
  { on: 'w37936587', face: 87, at: 0.5, w: 9, z: 7.2, h: 0.9, text: 'ГРАДСКИ ПАЗАР', bg: '#e6e4dc', fg: '#8a4a34' }, { on: 'w37936587', face: 1, at: 0.5, w: 8, z: 3.3, h: 0.8, text: 'ЖИТО МАРКЕТИ', bg: '#2f8a34', fg: '#ffffff' }, { on: 'w183800641', face: 269, at: 0.5, w: 11, z: 3.6, h: 0.75, text: 'ОУ „РАДЕ КРАТОВЧЕ“', bg: '#e2d5b6', fg: '#3a3a3c' }, { on: 'w184159002', face: 89, at: 0.5, w: 8, z: 3.2, h: 0.6, text: 'ДЕТСКА ГРАДИНКА', bg: '#f0e2b0', fg: '#c8502a' },
];

/* ---------- roofs, tables and other things at the market; made in three/north.ts ---------- */

/** Rows of concrete tables under grey roofs, along the iron fence: middle, half length to the north and south, half width. */
export const STALLS: [number, number, number, number][] = [[-162.6, -736.5, 8.5, 2.6], [-162.2, -719.5, 6.5, 2.6], [-169.5, -739.5, 7, 2.6], [-168.2, -711, 4.5, 2.6]];
/** What is left of an old wall of stone and brick in the grove: two corners. */
export const OLD_WALL: [Pt, Pt] = [[-167.5, -795.7], [-165.8, -789.7]];
export const stallTops = STALLS.flatMap(([x, y, a]): Pt[] => [-1.5, 1.5].flatMap((o): Pt[] => { const out: Pt[] = []; for (let s = -a + 0.4; s <= a - 0.4; s += 0.4) out.push([x + o, y + s]); return out; })).concat(Array.from({ length: 12 }, (_, i): Pt => [OLD_WALL[0][0] + 0.5 + (i % 2) * 0.8, OLD_WALL[0][1] + 0.5 + Math.floor(i / 2)]));
/** The small kiosks with their arches on the bridge at the market, the Velo kiosk on the square. */
export const NORTH_CABINS: [Pt[], number, string, string][] = [
  [[[-171.8, -809.4], [-168.6, -809.4], [-168.6, -806.6], [-171.8, -806.6]], 2.6, '#e8c9a4', '#8a4a34'], [[[-168, -809.4], [-164.8, -809.4], [-164.8, -806.6], [-168, -806.6]], 2.6, '#c9dcc4', '#8a4a34'],
  [[[-60.4, -618.9], [-56.6, -618.9], [-56.6, -616.1], [-60.4, -616.1]], 2.6, '#f4f4f0', '#2456a8'], [[[-237.6, -784], [-234.2, -784], [-234.2, -780.6], [-237.6, -780.6]], 2.6, '#c8322a', '#8a8d8f'],
  [[[-168.2, -771], [-164, -771], [-164, -768], [-168.2, -768]], 2.6, '#8f8a80', '#b9b7b0'], [[[-206, -737], [-200, -737], [-200, -734.4], [-206, -734.4]], 2.5, '#7a2f2e', '#8f8d88'],
];
/** The flags in front of the town hall. */
export const NORTH_FLAGS = [{ x: -98, y: -645.4, c: '#1f3f9a' }, { x: -95, y: -645.4, c: '#d8232a' }, { x: -92, y: -645.4, c: '#e0c23a' }];
/** Benches on the walk above the river: x, y, along the street. */
export const northBenches = (along: Along) => Array.from({ length: 12 }, (_, i) => along(TITO, 22 + i * 19, 5)).concat(Array.from({ length: 6 }, (_, i) => along(KEJ, 60 + i * 34, -4.6)), [[-99.9, -360.4, 1, -0.06], [-78.4, -361.8, 1, -0.06], [-78.2, -351, 1, 0.2]].map(([x, y, ux, uy]) => ({ x, y, ux, uy })));

/* ---------- trees, lamps, cars ---------- */

/** Not in the mouth of a side street: is every middle line more than half its width and this far away? */
const clear = (x: number, y: number, far: number) => NORTH_STREETS.every(([w, p]) => p.every((b, i) => { if (!i) return true; const a = p[i - 1], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(a[0] + ex * t - x, a[1] + ey * t - y) > w / 2 + far; }));
type Row = (kind: PropKind, v: number, p: Pt[], s0: number, s1: number, step: number, o: number) => Tree[];
export const northTrees = (row: Row): Tree[] => [
  ...YARD_TREES.map(([x, y, v]): Tree => ['tree', x, y, v]),
  // Tall limes above the river, planes in the pavement of the quay
  ...row('tree', 0, TITO, 14, 232, 9.5, 5.4), ...row('tree', 2, KEJ, 66, 230, 15, 4.9), ...row('tree', 2, KEJ, 40, 230, 12, -4.6), ...row('tree', 3, BORIS, 30, 80, 9, 4.8), ...row('tree', 3, BORIS, 206, 300, 13, 5), ...row('tree', 2, GOCE, 30, 66, 10, 4.9), ...row('tree', 2, GOCE, 210, 316, 14, -4.8),
  // The small park around the grey block on the quay: limes along its south wall, a ball tree, two junipers by the path, a chestnut; gardens behind it
  ...([[-107, -366.9, 0], [-99.8, -366.8, 0], [-90, -366, 6], [-84.9, -368.4, 0], [-79.2, -355.8, 3], [-87.7, -353.5, 0], [-106.2, -396, 0], [-103.4, -388, 0], [-96.3, -398.9, 2], [-93.4, -390.4, 0], [-84.9, -403.2, 0], [-82, -389, 0]] as const).map(([x, y, v]): Tree => ['tree', x, y, v]), ['pine', -93.6, -353.5, 3], ['pine', -75.2, -368.2, 3], ['pine', -78.6, -366, 1], ['pine', -82.6, -351.5, 1],
  // The little wood behind the white block on the quay, the gardens south of it, the walnuts behind ул. Анче Пенов
  ...([[-130, -518, 0], [-124, -514, 2], [-118, -510, 0], [-112, -516, 2], [-127, -508, 0], [-121, -503, 0], [-113, -523, 0], [-109, -506, 2], [-134, -505, 2], [-107, -407, 0], [-99, -408, 2], [-92, -404.5, 0], [-117, -387, 2], [-95, -420.5, 2], [-94, -588, 0], [-92, -583.5, 2], [-97.5, -583, 0], [-66.5, -585.5, 0], [-98.5, -482.5, 2], [-150, -485.5, 0]] as const).map(([x, y, v]): Tree => ['tree', x, y, v]),
  ['tree', 65.5, -533.2, 2], ['tree', 72, -459, 2], ['tree', 78, -460, 0], ['tree', 82.5, -456, 2], ['tree', 73, -453, 0], ['tree', 78.5, -453, 2], ['pine', 83.6, -494, 1], ['pine', 86.2, -489.6, 1], ['pine', 67, -477.3, 0], ['tree', 69.5, -514.5, 3], // Љупчо Сантов: the overgrown plot, the gardens
  ['tree', -29.5, -430.5, 2], ['tree', -28.5, -449.3, 0], ['tree', -20.5, -485, 0], ['tree', -18, -392, 2], ['tree', -19, -402, 0], ['tree', -17, -381, 0], // the gardens along Тошо Арсов
  // Along Браќа Ставреви: limes in front of the garages, a walnut at the physiotherapist, the green triangle where Тошо Арсов begins
  ...([[-52.7, -472.6, 0], [-52, -480.6, 0], [-53, -445.2, 2], [-54.6, -437, 2], [-56.2, -423.6, 2], [-47, -543.6, 0], [-45.5, -534, 0], [-43, -532, 4], [-47, -486, 0]] as const).map(([x, y, v]): Tree => ['tree', x, y, v]),
  // The grove above the shed, the trees between the two streets, the fruit trees in the gardens
  ...([[-280.8, -491.5, 0], [-277, -494.5, 2], [-281.6, -498, 0], [-277.5, -501.5, 0], [-280.6, -504.6, 2], [-276, -507.4, 0], [-314.6, -442, 0], [-312, -447.5, 2], [-313, -436, 0], [-316.5, -482, 0], [-317, -488, 2], [-315.8, -494, 0], [-269.5, -424.9, 3], [-287.2, -461.9, 3]] as const).map(([x, y, v]): Tree => ['tree', x, y, v]),
  // The old lime before the water company, the spruces at its gate, the fig, the big thuja across the street
  ['tree', -249.8, -359.6, 0], ['pine', -250, -349.3, 1], ['pine', -253.6, -346.2, 1], ['tree', -258.5, -384.6, 3], ['pine', -249.6, -392.2, 0], ['tree', -276, -340.5, 2],
  ['pine', -55.8, -430.4, 0], ['pine', -55.7, -427.2, 0],
  // The square and the park in front of the town hall
  ['pine', -118, -658, 1], ['pine', -108, -651, 1], ['pine', -103, -658, 3], ['pine', -84, -650, 1], ['pine', -77, -656, 1], ['pine', -86, -657, 3], ['tree', -113, -654, 0], ['tree', -75, -649, 0], ['pine', -84, -676, 0], ['pine', -84, -686, 1], ['tree', -141, -683, 0],
  // The market and its playground, the school, the kindergarten
  ['tree', -174.5, -792, 0], ['tree', -169.4, -786.5, 2], ['tree', -173.6, -782.5, 0], ['tree', -167.6, -776.5, 2], ['tree', -188.6, -764.8, 0], ['tree', -183.2, -762.6, 2], ['tree', -177.2, -763.6, 0], ['tree', -171.3, -764.2, 0], ['tree', -163.4, -764.5, 2], ['tree', -163, -755.8, 0], ['tree', -166.4, -759.4, 2],
  ['tree', -201.6, -727.5, 0], ['tree', -187.4, -713.5, 0], ['tree', -177.7, -711, 2], ['tree', -174.2, -706.5, 0], ['tree', -201.4, -762.4, 2], ['tree', -188.6, -751.5, 3], ['tree', -180, -845, 0], ['tree', -170, -845.6, 0],
  ['tree', -151, -880, 0], ['tree', -151, -890, 0], ['tree', -152, -901, 0], ['pine', -126.7, -886, 1], ['tree', -209, -874, 0], ['tree', -214, -884, 2], ['tree', -248, -893, 0], ['tree', -248, -908, 2], ['pine', -212, -877, 1],
].filter(([, x, y]) => clear(x as number, y as number, 0.5)) as Tree[];
export const northLamps = (along: Along): [number, number, number, number][] => ([[TITO, 26, 262, 5.2], [KEJ, 56, 262, -4.7], [GOCE, 20, 250, 4.8], [BORIS, 16, 400, -4.8], [SANTOV, 20, 70, 4.9], [RADE, 24, 400, 3.4], [STAVREVI, 16, 250, 3.4]] as [Pt[], number, number, number][]).flatMap(([p, a, b, o]) => {
  const out: [number, number, number, number][] = []; for (let s = a; s < b; s += 30) { const q = along(p, s, o), k = Math.sign(o); out.push([q.x, q.y, Math.atan2(-q.ux * k, q.uy * k), 1]); } return out;
}).concat([[-97, -361, 3.1, 1], [-76.9, -363.4, 3.1, 1], [-82.5, -355, 0, 1]]).filter(([x, y]) => clear(x, y, 0.4));
const nose = (ux: number, uy: number) => Math.atan2(ux, -uy);
/** Parked cars: x, y, heading. On Маршал Тито in a row in front of the shops, on the square in three rows. */
export const northCars = (along: Along): [number, number, number][] => [
  ...[18, 24.5, 31, 58, 64, 90, 96.5, 136, 142.5, 149, 162, 168.5, 175, 196, 202.5, 226, 252, 258.5].map((s): [number, number, number] => { const q = along(TITO, s, -2.95); return [q.x, q.y, nose(-q.ux, -q.uy)]; }),
  ...[66, 72.5, 92, 120, 126.5, 150, 190, 208, 214.5].map((s): [number, number, number] => { const q = along(KEJ, s, 2.4); return [q.x, q.y, nose(q.ux, q.uy)]; }),
  ...Array.from({ length: 13 }, (_, i): [number, number, number] => [-107.5 + i * 2.8, -641.4, i % 3 ? 0 : Math.PI]).filter((_, i) => i % 5 !== 3), ...Array.from({ length: 6 }, (_, i): [number, number, number] => [-110 + i * 2.8, -631.4, i % 4 ? Math.PI : 0]), ...Array.from({ length: 6 }, (_, i): [number, number, number] => [-82 + i * 2.8, -631.2, Math.PI]),
  [-240, -821.4, 0], [-236.6, -821, 0], [-226, -818.6, 0.3],
];
export const NORTH_CROSSINGS: [Pt[], number][] = [[TITO, 13], [TITO, 104], [TITO, 172], [TITO, 268], [KEJ, 50], [KEJ, 178], [KEJ, 282], [BORIS, 8], [SANTOV, 8], [SANTOV, 60], [BORIS, 180], [GOCE, 6]];
/** Dashes in the middle of the streets with two directions. */
export const NORTH_DASHES: [Pt[], number, number][] = [[SANTOV, 14, 180], [BORIS, 14, 400], [GOCE, 12, 380]];
export const NORTH_PLACES: [string, string, number, number, number, number][] = [
  ['Библиотека „Искра“', 'Библиотека', -230, -466, -208, -434], ['Sparkasse', 'Банка', -204, -580, -176, -556], ['Градски плоштад', 'Плоштад', -126, -664, -52, -610], ['Општина Кочани', 'Општина', -136, -698, -86, -664], ['Градски Пазар', 'Пазар', -212, -826, -156, -699], ['Градски Пазар', 'Пазар', -282, -828, -224, -764], ['Средновековна кула', 'Кула', -300, -698, -280, -680], ['Средновековна кула', 'Кула', -50, -904, -31, -885],
  ['ОУ „Раде Кратовче“', 'Основно училиште', -160, -918, -88, -872], ['Џамија Дуди Ханум', 'Џамија', -214, -1044, -188, -1002], ['ул. Маршал Тито', 'ул. Маршал Тито', -236, -600, -186, -368], ['ул. Маршал Тито', 'ул. Маршал Тито', -186, -622, -152, -368], ['Кеј на Револуцијата', 'Кеј на Револуцијата', -182, -620, -108, -352],
  ['ул. Браќа Ставреви', 'ул. Браќа Ставреви', -108, -610, -44, -352], ['ул. Борис Трајковски', 'ул. Борис Трајковски', -170, -1040, -118, -624], ['ул. Гоце Делчев', 'ул. Гоце Делчев', -260, -1000, -156, -624], ['ул. Раде Кратовче', 'ул. Раде Кратовче', -118, -1040, -42, -620], ['ул. Илинденска', 'ул. Илинденска', -368, -770, -290, -350], ['ул. Осоговска', 'ул. Осоговска', -368, -1040, -300, -830], ['Доклевац', 'Доклевац', -42, -640, 150, -350], ['Кочани', 'Кочани', -368, -1040, 150, -350],
];
export const NORTH_PINS: [string, string, number, number][] = [
  ['Библиотека „Искра“', 'Библиотека', -215, -450], ['МКЦ', 'Младински културен центар', -234, -465], ['Halkbank', 'Банка', -211, -422], ['Sparkasse', 'Банка', -190, -568], ['Уни Банка', 'Банка', -146, -522], ['ТТК Банка', 'Банка', -133, -414], ['Комерцијална банка', 'Банка', -112, -606], ['Градски плоштад', 'Плоштад и паркинг', -88, -636], ['Општина Кочани', 'Општина', -110, -682],
  ['Градски Пазар', 'Пазар', -170, -752], ['Градски Пазар', 'Покриен пазар', -252, -796], ['Средновековна кула', 'Кула', -291, -689], ['Средновековна кула', 'Кула', -41, -895], ['ОУ „Раде Кратовче“', 'Основно училиште', -143, -900], ['Џамија Дуди Ханум', 'Џамија', -200, -1016],
];
