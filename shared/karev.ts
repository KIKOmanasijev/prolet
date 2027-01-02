/**
 * The south-west of the centre: ул. Глигор Апостолов Гочо along the river (Иво Лола Рибар on other maps), the two schools
 * with their yard and pitch, and the footbridge to ул. Никола Карев. Outlines and middles of the streets: OpenStreetMap
 * (© OpenStreetMap contributors, ODbL), metres from Prolet. What was seen in the pictures of June 2026 and what is a
 * guess is in art/town-notes.md. south.ts takes everything from here into its own lists.
 */
import { LAZAR, OPEN_EAST } from './karev-south.js';
import type { Look } from './looks.js';
import type { PropKind, Pt } from './world.js';

const GRASS = 0, GRAVEL = 1, CONCRETE = 3, ROAD = 4, WATER = 5, BANK = 6, PITCH = 14, COURT = 16;
type Tree = [PropKind, number, number, number];

/** The football pitch of the schools, green turf, level. Its goals, lines and cage: three/football.ts. */
export const KIRIL_PITCH: Pt[] = [[-150, 122], [-107, 122], [-107, 143], [-150, 143]];

/* ---------- the river below the boulevard ---------- */

/** Its two walls from the end of the park to the edge of the map: west along the pavement, east behind the offices, Макпетрол and the court, then through the fields. North to south. */
export const LOWER = {
  west: [[-45, 83], [-67, 130], [-73, 138.7], [-85.8, 157.4], [-109.5, 183.5], [-133, 206.5], [-147, 229], [-158, 252], [-164, 266.2], [-192, 313.2], [-216, 350.1], [-248, 390], [-269.5, 420],
    [-292.2, 459.7], [-309.1, 525.4], [-320.2, 570.2], [-328.2, 602.6], [-346.4, 644.8], [-355.7, 667.0], [-373.5, 692.3], [-377.2, 714.3], [-389.5, 744.7], [-403.9, 776.5], [-421.6, 796.9], [-430.1, 821.3], [-439.7, 845.0], [-451.4, 859.5], [-482.5, 955.8], [-498.1, 989.8], [-511.8, 1019.5], [-517.7, 1037.2], [-532.1, 1092.0], [-537.8, 1135.2], [-539.2, 1174.5], [-534.1, 1210.7], [-536.3, 1255.1], [-544.9, 1279.0]] as Pt[],
  east: [[-25, 86], [-42, 123], [-46.5, 137], [-53, 143.8], [-61.2, 156.2], [-75.9, 173], [-83, 181.5], [-114.5, 214.8], [-129, 231], [-139, 252], [-145.5, 266.2], [-173.6, 313.2], [-197.6, 350.1], [-229.6, 390], [-251, 420],
    [-273.4, 459.7], [-290.3, 525.4], [-301.4, 570.2], [-309.4, 602.6], [-327.6, 644.8], [-336.9, 667.0], [-354.7, 692.3], [-358.4, 714.3], [-370.7, 744.7], [-385.1, 776.5], [-402.8, 796.9], [-411.3, 821.3], [-420.9, 845.0], [-432.6, 859.5], [-463.7, 955.8], [-479.3, 989.8], [-493.0, 1019.5], [-498.9, 1037.2], [-513.3, 1092.0], [-519.0, 1135.2], [-520.4, 1174.5], [-515.3, 1210.7], [-517.5, 1255.1], [-526.1, 1279.0]] as Pt[],
};
/** The water runs along the east wall there: how far its middle is from it, to the west. */
export const STREAM = 5.4;
/** The footbridge from the pavement of the schools to ул. Никола Карев. */
export const FOOTBRIDGE: Pt[] = [[-76.5, 136], [-47, 144.2]];

/* ---------- streets ---------- */

export const GOCO: Pt[] = [[-60.6, 90], [-60.4, 97], [-63.4, 104.3], [-70.6, 118.1], [-92.2, 151.9], [-95.1, 155], [-116.3, 177.7], [-129.6, 189.7], [-136.7, 195.6], [-147.2, 200.2], [-157, 203.8], [-169.6, 208], [-185.6, 211.1], [-202.5, 212], [-247.2, 212.6]];
const WEST: Pt[] = [[-249, 75], [-249, 139.2], [-249, 212.6]];
/** The two carriageways of ул. Никола Карев, as far as they are open. */
const DOWN: Pt[] = [[-15.9, 88.2], [-19.8, 104.3], [-23.9, 117.7], [-30.3, 135.9], [-34.6, 155]], UP: Pt[] = [[-28.5, 155], [-23.4, 136.4], [-11.4, 99], [-8.6, 88.5]];
const PATHS: [number, Pt[]][] = [
  [2.6, [[-74, 117.8], [-133.3, 119], [-158.2, 119.5], [-173.4, 123.1], [-189.7, 126.4], [-204.8, 141.5], [-212, 141.6]]], [2.4, [[-152.9, 119.4], [-152.9, 155.4], [-100.5, 155.4]]],
  [2.4, [[-152.9, 155.4], [-158, 155], [-158, 141]]], [4, [[-246, 141], [-230, 141]]], [2.2, [[-171, 177], [-171, 208]]],
];
const KIRIL: Pt[] = [[-198.6, 142.8], [-198.8, 168.5], [-202.6, 170.7], [-231.8, 170.5], [-232, 199.1], [-192.1, 199.3], [-192, 177.4], [-167.4, 177.5], [-167.5, 191.7], [-140, 191.9], [-139.8, 157.3], [-165.6, 157.1], [-165.5, 143]];
/** Anything that draws: the same pen as in south.ts. */
interface Pen { poly: (p: Pt[], t: number) => void; line: (p: Pt[], width: number, t: number) => void }
type Beside = (p: Pt[], o: number) => Pt[];
export function layKarev(pen: Pen, beside: Beside) {
  // Yards of paving around the two schools, then pavements, then asphalt
  pen.poly([[-237, 113], [-211, 113], [-211, 168.5], [-237, 168.5]], CONCRETE); pen.line([...KIRIL, KIRIL[0]], 5.6, CONCRETE); pen.poly([[-192, 177], [-167.4, 177], [-167.4, 194], [-192, 194]], CONCRETE);
  for (const [w, p] of PATHS) pen.line(p, w, CONCRETE);
  pen.line(WEST, 10.4, CONCRETE); pen.line(LAZAR.slice(8), 8, CONCRETE); pen.line(beside(GOCO, 5), 3.6, CONCRETE); pen.line(beside(GOCO.slice(0, 9), -5.9), 5.6, CONCRETE); pen.line(beside(GOCO.slice(8), -4.6), 2.8, CONCRETE);
  pen.poly([...LOWER.east.slice(0, 3), [-34, 138], [-12, 88]], CONCRETE); pen.poly([[-45.5, 126], [-14, 126], [-20, 156], [-48, 156]], CONCRETE);
  // The channel in the ground; what lies in it is made in three/ground.ts
  pen.poly([...LOWER.west, ...[...LOWER.east].reverse()], BANK); pen.line(LOWER.east.map(([x, y]): Pt => [x - STREAM, y]), 3.4, WATER); pen.line(FOOTBRIDGE, 2.8, CONCRETE);
  pen.line(WEST, 6, ROAD); pen.line(LAZAR, 5, ROAD); pen.line(LAZAR.slice(1, 9), 5.2, GRAVEL); pen.line(GOCO, 6.6, ROAD); pen.line(beside(DOWN, 1), 7.2, ROAD); pen.line(beside(UP, 1), 7.2, ROAD); // with a row of parked cars
}

/* ---------- where one can go ---------- */

/** Grass one can walk on behind the edge of the old town: the yard of the schools. */
export const KAREV_LAWNS: Pt[][] = [[[-245, 128], [-76, 128], [-92, 152], [-116, 178], [-137, 196], [-170, 208], [-203, 212], [-247, 212.6]]];
/** The part between the old edge and the southern region, y 130 to 160. */
const OPEN: Pt[][] = [[[-254.8, 128], [-65.5, 128], [-73, 138.7], [-90, 162], [-254.8, 162]], [[-78, 134], [-46, 142], [-46, 128], [-12, 128], [-19, 151.4], [-44, 151.4], [-47, 146.5], [-77, 138.6]], OPEN_EAST];
const within = (x: number, y: number, p: Pt[]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r; } return r; };
export const openKarev = (x: number, y: number, tile: number) => y >= 129 && y < 162 && x < 118 && (tile === ROAD || tile === CONCRETE || tile === PITCH || tile === COURT || tile === GRASS) && OPEN.some((p) => within(x, y, p));

/* ---------- fences, houses, trees ---------- */

type Fence = 'iron' | 'pipe' | 'mesh' | 'low' | 'white';
/** A line with gaps where there is a gate: its middle and half its width. */
function gated(p: Pt[], gates: [number, number, number][]): Pt[][] {
  const out: Pt[][] = [[]]; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.5)); for (let k = i === 1 ? 0 : 1; k <= n; k++) { const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n; if (gates.some(([u, v, r]) => Math.hypot(u - x, v - y) < r)) { if (out[out.length - 1].length) out.push([]); } else out[out.length - 1].push([x, y]); } }
  // Only the corners are needed, the rest lies on a straight line
  return out.filter((l) => l.length > 2).map((l) => l.filter((q, i) => !i || i === l.length - 1 || Math.abs((q[0] - l[i - 1][0]) * (l[i + 1][1] - q[1]) - (q[1] - l[i - 1][1]) * (l[i + 1][0] - q[0])) > 1e-3));
}
export const karevFences = (beside: Beside): [Fence, Pt[]][] => [
  ...gated([...beside(GOCO.slice(3), 7.1).slice(0, -1), [-243.7, 206.2], [-243.7, 98]], [[-79.2, 118, 3], [-104.8, 155.4, 2.6], [-171, 202, 2.2], [-243.7, 141, 3]]).map((p): [Fence, Pt[]] => ['iron', p]),
  // Front gardens of ул. Иво Лола Рибар
  ...([[93, 100.6], [102, 106.4], [133.2, 138.6], [141.4, 148.2], [150, 151.6], [168.4, 174]] as [number, number][]).map(([a, b]): [Fence, Pt[]] => ['iron', [[-254.9, a], [-254.9, b]]]), ['mesh', [[-254.9, 123.6], [-254.9, 128.6]]], ['iron', [[-297, 60.4], [-292.6, 60.4]]], ['iron', [[-291.4, 60.4], [-287.6, 60.4]]], ['iron', [[-286.4, 60.4], [-283, 60.4]]], ['low', [[-319.6, 63.3], [-316.4, 63.3]]], ['low', [[-315, 63.3], [-309.4, 63.3]]],
  ['low', [[-354.6, 165.2], [-354.6, 175.6]]], ['iron', [[-331.4, 218.4], [-317.6, 218.4]]], ['iron', [[-320.8, 206.3], [-317.3, 206.3]]], // the small roundabout
  // South of it: gardens on both streets, the court behind its wire
  ['iron', [[-329, 224], [-327, 234], [-318.5, 256], [-309.5, 255]]], ['low', [[-333.6, 264.4], [-329.4, 262.8]]], ['iron', [[-357.4, 241.4], [-362, 247.6]]], ['iron', [[-369.6, 255.2], [-372.8, 260.4]]], ['iron', [[-370, 226.8], [-374.6, 235]]], ['iron', [[-376.6, 238.2], [-381.4, 246.2]]], ['low', [[-384.8, 250.4], [-389, 258]]],
  ['mesh', [[-325.8, 288.8], [-336.4, 291], [-330.3, 312.3], [-319.1, 306.7], [-321.4, 300.6]]], ['mesh', [[-322.5, 297.6], [-325.8, 288.8]]],
  // The metal yard by the small square, the closed café across from it, the low wall towards the railway
  ['iron', [[-409.2, 269], [-409.2, 280.4], [-405.9, 283.9], [-399, 274.6]]], ['iron', [[-425.7, 302.4], [-425.9, 307.4]]], ['low', [[-418.4, 323.8], [-427, 334]]],
  // ул. Гочо at the crossroads: garden walls in the south, iron on low walls in the north, white iron round the corner garden
  ...([[-264.4, -255.6], [-248.2, -241], [-239.6, -230.6]] as const).map(([a, b]): [Fence, Pt[]] => ['low', [[a, 219.3], [b, 219.3]]]), ...([[-284.6, -283.2], [-281.8, -271.6], [-218.6, -216.4], [-214.9, -212.4], [-210.6, -204.6]] as const).map(([a, b]): [Fence, Pt[]] => ['iron', [[a, 219.3], [b, 219.3]]]),
  ['mesh', [[-202.8, 218.8], [-198.4, 218.4]]], ['low', [[-190.7, 217.9], [-177.6, 217.1]]], ['iron', [[-170.5, 215.8], [-166.4, 215.3]]], ['iron', [[-163.4, 214.8], [-160.8, 214.3]]], ['iron', [[-157.3, 213.5], [-151, 212], [-152.3, 220], [-155.6, 229]]],
  ...([[-317, -298], [-296.6, -285.8], [-284.2, -281.6], [-277.8, -276.6], [-274.9, -271.6]] as const).map(([a, b]): [Fence, Pt[]] => ['iron', [[a, 207.4], [b, 207.4]]]), ['white', [[-257.4, 206.9], [-254.5, 206.9], [-254.5, 199.4]]],
  ...gated(beside(GOCO.slice(6, 14), 3.75), [[-171, 204.6, 3]]).map((p): [Fence, Pt[]] => ['pipe', p]),
];
/** Not on the map: the offices behind the river, the long shed between the pitch and the school. */
export const KAREV_HOUSES: [string, Pt[]][] = [
  ['w183984195', KIRIL], ['shed-blue', [[-164, 134], [-160.4, 134], [-160.4, 153], [-164, 153]]],
  ['office-a', [[-27, 91.5], [-22.6, 92.7], [-26.2, 105.6], [-31.4, 104.2]]], ['office-b', [[-32, 106.4], [-26.8, 107.8], [-29.4, 117], [-35.6, 115.4]]],
  ['office-c', [[-36.8, 118.6], [-30.8, 120.2], [-33.6, 130.4], [-40.4, 128.6]]], ['office-d', [[-40.4, 128.8], [-33.7, 130.6], [-36.6, 141], [-44.4, 138.9]]],
  ['w1047256719', [[-172.5, 217], [-172.2, 233.6], [-161.6, 233.4], [-161.9, 216.8]]], ['w1047256720', [[-193.2, 220.7], [-192.7, 230.2], [-178.7, 229.5], [-179.2, 219.9]]], ['w1047256721', [[-205.3, 221.6], [-205.4, 232.8], [-195.8, 232.8], [-195.7, 221.7]]],
  ['w1047256722', [[-216.5, 222.7], [-216.5, 234], [-208.6, 234], [-208.7, 222.6]]], ['goco-board', [[-151.8, 213.6], [-154.8, 217], [-155.06, 216.77], [-152.06, 213.37]]], ['goco-hedge', [[-318.1, 195.6], [-306.1, 195.5], [-306.1, 205], [-317.9, 205.2]]], ['goco-tools', [[-315.9, 220.3], [-304.8, 220.3], [-304.8, 223.2], [-315.7, 223.1]]], ['dv-hubos', [[-330, 181], [-326.2, 181], [-326.2, 187.6], [-330, 187.6]]],
  ['dv-richb', [[-362.8, 202.7], [-363.3, 207], [-375, 205.5], [-374.45, 201.2]]], ['dv-rich', [[-361.5, 194.4], [-358.3, 194], [-359.3, 202.1], [-362.5, 202.5]]], ['dv-benjah', [[-362, 210.8], [-365.2, 217.4], [-367.1, 216.8], [-364.6, 210.8]]], ['nova-w', [[-304.5, 273.2], [-300.1, 272], [-298.1, 280.2], [-302.5, 281.3]]], ['nova-o', [[-302.5, 281.3], [-298.1, 280.2], [-297.1, 284.2], [-301.5, 285.3]]],
  ['nova-n', [[-300.1, 272], [-270.8, 264.3], [-268.8, 272.4], [-298.1, 280.2]]], ['nova-s', [[-298.1, 280.2], [-268.8, 272.4], [-267.8, 276.4], [-297.1, 284.2]]], ['nova-shed', [[-310.2, 268.8], [-305.2, 267.7], [-304.3, 271.6], [-309.3, 272.9]]],
  ['dv-lebedi', [[-364.7, 249.6], [-367.5, 253.7], [-365.7, 254.9], [-362.9, 250.8]]], ['dv-tattoo', [[-384, 312.6], [-375.3, 322.5], [-381.4, 332], [-390, 326.4]]], ['dv-rail-b', [[-392, 329.2], [-384.5, 335], [-389.6, 344.6], [-397.4, 339.2]]], ['dv-rail-c', [[-402.6, 339.8], [-394.8, 346.5], [-402.1, 354.3], [-410.8, 348.7]]],
  ['dv-battery', [[-425.4, 293.7], [-426.1, 299.3], [-437.8, 297.7], [-437.1, 292.1]]], ['dv-battery-b', [[-426.5, 299.5], [-426.7, 301.4], [-430.2, 300.9], [-430, 299]]], ['dv-stall', [[-433.2, 313.6], [-436, 310.8], [-434.2, 309], [-431.4, 311.8]]],
  ['goco-laser', [[-223.8, 222.7], [-223.7, 237.6], [-216.6, 237.6], [-216.6, 222.7]]], ['w1047256723', [[-236.8, 231.2], [-228.3, 231.2], [-228.3, 222], [-236.7, 221.9]]], ['w1047256724', [[-249.3, 233.3], [-239.8, 233.6], [-239.5, 222.1], [-249, 221.8]]], ['w1047256725', [[-267.4, 233.3], [-257.8, 233.3], [-257.8, 222.4], [-267.4, 222.4]]],
  ['w902303376', [[-258.3, 153.7], [-258.1, 167.6], [-265.8, 167.7], [-265.9, 163.7], [-270.2, 163.8], [-270.3, 153.9]]], ['w902303377', [[-268.4, 139.8], [-258.8, 139.6], [-258.7, 150.4], [-268.3, 150.6]]], ['w902303379', [[-269.4, 177.1], [-259.1, 176.9], [-258.9, 188.2], [-269.2, 188.4]]], ['lola-narrow', [[-269.2, 188.4], [-259.9, 188.3], [-259.8, 195], [-269.1, 195.1]]], ['lola-kiosk', [[-258.1, 162], [-253.9, 162], [-253.9, 167], [-258.1, 167]]], ['lola-sandwich', [[-258.1, 191.7], [-254, 191.7], [-254, 198.4], [-258.1, 198.4]]], ['w902303380', [[-269.4, 206.3], [-269.5, 196.9], [-258.2, 196.8], [-258.1, 206.1]]],
];
const TIN = '#a8483c', OFFICE = (wall: string, ground: string): Look => ({ floors: 1, low: 2.9, bay: 2.7, wall, plinth: '#a9a498', trim: '#e6e0d2', frame: '#f2f1ec', front: [106], up: '.', ground, side: '.', yard: 's.', roof: 'gable', tiles: TIN, rise: 0.8, chimneys: 0, shops: 'o', ac: 0.5 });
export const KAREV_LOOKS: Record<string, Look> = {
  // One floor on a high base, bands of white windows between ribs of pale concrete, a low roof of red tiles
  w183984195: { floors: 1, low: 4.4, bay: 3.8, wall: '#d8cbb0', plinth: '#8f8a80', trim: '#c9bda4', frame: '#f2f1ec', front: [0, 90, 180, 270], up: '.', ground: 'RRR.RR', side: '.', yard: 'RR', roof: 'gable', tiles: '#a8492f', rise: 1.9, chimneys: 1, ac: 0.05 },
  'shed-blue': { floors: 1, low: 2.6, bay: 3.2, wall: '#d9d6cc', plinth: '#9a968c', trim: '#c4c1b8', frame: '#dcdad4', front: [90], up: '.', ground: '.g.', side: '.', yard: '.', roof: 'gable', tiles: '#3f6fa8', rise: 0.6, chimneys: 0, ac: 0 },
  // The west side of ул. Иво Лола Рибар, seen: raw render with arches, green with long balconies, white with stone balusters, a narrow green one, stone and plaster at the end; the closed kiosk and the sandwich shop before them
  w902303377: { floors: 4, low: 2.2, tall: 2.75, wall: '#948d80', plinth: '#8a8376', trim: '#8a8376', frame: '#3a2f2a', front: [90], up: ['=aaa', '=aBa', '=wBw'], ground: '=SSw', bays: [[3, 3.6, 3], [3, 4, 3], [3, 4, 3], [3, 4, 3]], inner: '#8a8376', rail: 'solid', railing: '#c4bfb2', side: 'w.w', yard: 'w.w', roof: 'hip', tiles: '#5f4a42', rise: 1.5, chimneys: 1, shops: '=xx.' },
  w902303376: { floors: 3, low: 2.6, tall: 2.75, wall: '#87a08c', plinth: '#8f8a80', trim: '#e4e2da', frame: '#f0ede6', front: [90], up: '=BLLB', ground: '=w.gw', rail: 'bars', railing: '#2f2723', inner: '#87a08c', side: 'w..w', yard: 'w.w', roof: 'gable', tiles: '#8f4a3a', rise: 1.2, chimneys: 1 },
  w902303379: { floors: 2, low: 3, tall: 3, wall: '#ecebe6', plinth: '#a9a498', trim: '#7a2f28', frame: '#3a3330', front: [90], up: '=Bw.', ground: '=wDw', bays: [[4, 3.4, 4], [4.4, 3.4, 3.4]], rail: 'stone', railing: '#f4f3ee', side: 'w.w', yard: 'w.w', roof: 'hip', tiles: '#a8492f', rise: 1.5, chimneys: 1 },
  'lola-narrow': { floors: 2, low: 3, tall: 2.7, wall: '#8fb0a0', plinth: '#8f8a80', trim: '#c9d4cc', frame: '#f0ede6', front: [90], up: '=Bw', ground: '=wD', rail: 'bars', side: '.', yard: 'w.', roof: 'gable', tiles: '#a8492f', rise: 1, chimneys: 1 },
  w902303380: { floors: 3, low: 3, tall: 2.9, wall: '#d9d5ca', plinth: '#a39b8c', trim: '#6a4a3c', frame: '#f0ede6', front: [90], up: '=BBw', ground: '=wwD', rail: 'solid', railing: '#b5673e', side: '.', yard: 'w.w', roof: 'gable', tiles: '#8f5a48', rise: 1.6, chimneys: 1 },
  // The crossroads with ул. Гочо, seen from it: bays go from left to right as from the street. The blind wall with the shop window of Авто Упи is in src/three/vlahov.ts
  w902303381: { floors: 1, low: 3.5, wall: '#f0eee8', plinth: '#d9d4c8', trim: '#5a5248', frame: '#6a4a32', front: [180], up: '.', ground: '=ES', bays: [[2, 4.4]], shops: '=bb', side: '.', yard: '.', roof: 'gable', tiles: '#b0543e', rise: 1.5, chimneys: 1 },
  w902303382: { floors: 2, low: 3.1, tall: 3, wall: '#ded2c0', plinth: '#a9a294', trim: '#b9654a', frame: '#e6e2da', front: [180], up: '=w.wwLL.', ground: '=wDwwww.', bays: [[3, 2, 3, 3, 3.4, 3.4, 1.8], [3, 2, 3, 3, 3.5, 3.5, 1.6]], inner: '#ded2c0', rail: 'bars', railing: '#e6e3da', side: 'w.w', yard: 'w.w', roof: 'hip', tiles: '#a05844', rise: 1.6, chimneys: 2, ac: 0.4 },
  w1047256727: { floors: 2, low: 3.5, tall: 2.7, wall: '#9a7a70', base: '#8a6a60', plinth: '#8a7a70', trim: '#7a3a30', frame: '#f4f4f2', front: [0], up: '=Lw', ground: '=DSE', shops: '=uuo', bays: [[1.5, 3.4, 4], [5.2, 4.2]], inner: '#dcd6ca', rail: 'solid', railing: '#8f7f78', side: '.', yard: 'w.w', roof: 'hip', tiles: '#a8553e', rise: 1.5, chimneys: 1 },
  w1047256726: { floors: 1, low: 3, wall: '#e0c6b0', plinth: '#b9ab9c', trim: '#e9dccc', frame: '#f4f4f2', front: [0], up: '.', ground: '=.WW.', side: '.', yard: 'w.', roof: 'gable', tiles: '#a5423a', rise: 1.7, chimneys: 1 },
  w1047256725: { floors: 2, low: 3, tall: 2.9, wall: '#a8583c', base: '#a08a74', plinth: '#8f8272', trim: '#8a7a6a', frame: '#f0ede6', front: [0], up: '=LW', ground: '=WW', inner: '#c9c3b6', rail: 'solid', railing: '#c9c3b6', side: 'w.', yard: 'w.', roof: 'hip', tiles: '#85503e', rise: 1.7, chimneys: 1 },
  w1047256724: { floors: 2, low: 2.9, tall: 2.9, wall: '#aba08c', plinth: '#8f8778', trim: '#8a7f6e', frame: '#f2f0ea', front: [0], up: '=Bw', ground: '=wwD', bays: [[3.2, 3.2, 3], [6.4, 3]], rail: 'bars', railing: '#dcdad4', side: '.', yard: 'w.', roof: 'hip', tiles: '#a06048', rise: 1.5, chimneys: 1 },
  w1047256723: { floors: 2, low: 2.9, tall: 2.9, wall: '#d6d1c8', plinth: '#a9a398', trim: '#a8392f', frame: '#eceae4', front: [0], up: '=BB', ground: '=Dww', rail: 'bars', railing: '#e0d6d0', side: '.', yard: 'w.', roof: 'hip', tiles: '#96523f', rise: 1.5, chimneys: 1 },
  w1047256722: { floors: 1, low: 3, wall: '#c6ccce', plinth: '#9fa4a6', trim: '#8a8f92', frame: '#f0efea', front: [0], up: '.', ground: '=wDW', side: 'w.', yard: 'w.', roof: 'hip', tiles: '#a8684e', rise: 1.8, chimneys: 1 },
  // Opposite the school: a house on a high base, a bungalow, Топтроникс with its gable of glass, and its board on the corner
  w1047256721: { floors: 2, low: 2.4, tall: 2.9, wall: '#dcd6ca', plinth: '#9c958a', trim: '#8a6a58', frame: '#f0ede6', front: [0], up: '=.Bw', ground: '=.gw', rail: 'bars', railing: '#5a5f66', side: '.', yard: 'w.', roof: 'hip', tiles: '#96563f', rise: 1.7, chimneys: 1 },
  w1047256720: { floors: 1, low: 2.9, wall: '#ddd0b6', plinth: '#a39a88', trim: '#8a6a58', frame: '#e9e6dc', front: [0], up: '.', ground: '=wwD.', bays: [[3, 2.6, 3.4, 4.4]], side: '.', yard: 'w.', roof: 'hip', tiles: '#855240', rise: 1.9, chimneys: 2, ac: 0 },
  w1047256719: { floors: 2, low: 3, tall: 2.9, wall: '#dedad2', plinth: '#9c958a', trim: '#7a2f2c', frame: '#5f3526', front: [0], up: '=BB', ground: '=wwD', rail: 'bars', railing: '#2c2d31', side: 'w...', yard: 'w.', roof: 'gable', tiles: '#a5403a', rise: 2.9, chimneys: 1, ac: 0.3 },
  'goco-board': { floors: 1, low: 4.6, wall: '#eceae6', plinth: '#8a8d90', trim: '#8a8d90', front: [311], up: '.', ground: '=.', side: '.', yard: '.', roof: 'flat', tiles: '#8a8d90', ac: 0 },
  // The small roundabout where ул. Гочо meets ул. Димитар Влахов: ХуБос with its yellow shed, Рич Маркет under bare brick, the travel agency behind glass, the white house with the hedge, tools across from it. Seen, left to right as from the street
  w902303375: { floors: 3, low: 4, tall: 3, wall: '#e2d5c2', base: '#d9c9ae', plinth: '#a9a08f', trim: '#8f9498', frame: '#f4f4f2', front: [270], up: '=BBB', ground: '=.SES', shops: '=oooo', bays: [[3.6, 3.2, 1.6, 3.4]], rail: 'bars', railing: '#e6e6e2', side: '.', yard: 'w.w', roof: 'flat', tiles: '#a9a59c', eaves: '#6a6e72', ac: 0.2 },
  'dv-hubos': { floors: 1, low: 3.7, wall: '#d69c3a', plinth: '#8a6a3a', trim: '#5f646a', frame: '#e6e6e2', front: [270], up: '.', ground: '=..', side: '.', yard: '.', roof: 'flat', tiles: '#8b98a3', eaves: '#5f646a', ac: 0 },
  w902303373: { floors: 1, low: 3.4, wall: '#d9d5ca', plinth: '#a9a294', trim: '#a5473c', frame: '#e9e6dc', front: [270], up: '.', ground: '=w.w', side: 'w.', yard: 'w.', roof: 'flat', tiles: '#a8503f', eaves: '#a8503f', ac: 0 },
  'dv-richb': { floors: 3, low: 3.5, tall: 3, wall: '#a8583c', base: '#c9c3b6', plinth: '#a39b8c', trim: '#7a4a3c', frame: '#4a3a32', front: [97], up: ['=Bw', '=ww'], ground: '=P', rail: 'bars', railing: '#d9d6cc', side: '.', yard: 'w.', roof: 'gable', tiles: '#8d5040', rise: 1.6, chimneys: 1, ac: 0 },
  'dv-rich': { floors: 1, low: 3.3, wall: '#1a2356', plinth: '#1a2356', trim: '#2f6a4a', frame: '#c9ccd0', front: [97], up: '.', ground: '=..E', bays: [[3.2, 3.2, 1.6]], shops: '=mmm', side: '.', yard: '.', roof: 'flat', tiles: '#3a7a58', eaves: '#2f6a4a', ac: 0 },
  'dv-benjah': { floors: 1, low: 3, wall: '#e9e6de', plinth: '#b9ab98', trim: '#f2f0ea', frame: '#f4f4f2', front: [116], up: '.', ground: '=SS', shops: '=oo', side: 'S', yard: '.', roof: 'flat', tiles: '#dcdcd8', eaves: '#c9ccce', ac: 0 },
  'goco-hedge': { floors: 2, low: 3, tall: 3, wall: '#e4e0d6', plinth: '#b5ab98', trim: '#8a8478', frame: '#eceae4', front: [180], up: '=..w', ground: '=w.w', side: 'B', rail: 'bars', railing: '#4a4038', yard: 'w.w', roof: 'hip', tiles: '#a05844', rise: 1.6, chimneys: 1, ac: 0 },
  'goco-tools': { floors: 1, low: 2.9, wall: '#8a8d90', plinth: '#7a7d80', trim: '#5f646a', frame: '#c9ccd0', front: [0], up: '.', ground: '=...E', bays: [[3, 3, 3, 1.4]], shops: '=oooo', side: '.', yard: '.', roof: 'flat', tiles: '#7d8286', ac: 0 },
  w1047256728: { floors: 2, low: 3, tall: 2.8, wall: '#eceae6', plinth: '#a9a398', trim: '#c9c4b8', frame: '#e4e0d4', front: [0], up: '=wL', ground: '=..', bays: [[5, 5], [4.6, 5.4]], inner: '#eceae6', rail: 'bars', railing: '#4a4038', side: '.', yard: 'w.', roof: 'hip', tiles: '#8d5a46', rise: 1.6, chimneys: 2, ac: 0 },
  w1047256729: { floors: 2, low: 2.9, tall: 2.8, wall: '#d9b8a0', plinth: '#a9a092', trim: '#9a4a3a', frame: '#f0ede6', front: [270], up: '=wLL', ground: '=wDw', inner: '#a5473c', rail: 'solid', railing: '#c9a48c', side: 'w.w', yard: 'w.', roof: 'hip', tiles: '#a5583e', rise: 1.7, chimneys: 2, ac: 0 },
  // South of the small roundabout. By the railway a building of six floors just finished: grey with blue frames and an orange corner, its back still bare brick; the flats by the court; houses in gardens. Seen, left to right as from the street
  'nova-w': { floors: 5, low: 3.8, tall: 2.9, wall: '#d6d6d9', plinth: '#8f8f92', trim: '#c4c5c9', frame: '#f4f4f6', front: [256], up: '=tLw', ground: '=SSS', shops: 'x', bays: [[2.7, 3.4, 2.3], [2.7, 3.4, 2.3], [2.7, 3.4, 2.3], [2.7, 3.4, 2.3], [2.7, 3.4, 2.3]], inner: '#b9babd', rail: 'solid', railing: '#1f7f9f', side: '.', yard: '.', roof: 'flat', tiles: '#9a9a96', eaves: '#b9babd', top: { back: 0.1, wall: '#d6d6d9', up: 'O', roof: 'flat', tiles: '#9a9a96' }, chimneys: 0, ac: 0 },
  'nova-o': { floors: 5, low: 3.8, tall: 2.9, wall: '#d9952e', base: '#c9cacd', plinth: '#8f8f92', trim: '#d9952e', frame: '#f4f4f6', front: [256, 166], up: '=W', ground: '=S', shops: 'x', side: '.', yard: '.', roof: 'flat', tiles: '#9a9a96', eaves: '#b9babd', top: { back: 0.1, wall: '#d6d6d9', up: 'O', roof: 'flat', tiles: '#9a9a96' }, chimneys: 0, ac: 0.9 },
  'nova-n': { floors: 5, low: 3.8, tall: 2.9, wall: '#a84f34', base: '#b9a89a', plinth: '#8f8f92', trim: '#b9b4a8', frame: '#f4f4f6', front: [346], up: '=wBwwBwwBw', ground: '=w.w.w.w.w', rail: 'bars', railing: '#e6e6e6', side: 'w.w', yard: 'w.w', roof: 'flat', tiles: '#9a9a96', eaves: '#8f9094', top: { back: 0.1, wall: '#8f9094', up: 'w', roof: 'flat', tiles: '#9a9a96' }, chimneys: 0, ac: 0 },
  'nova-s': { floors: 5, low: 3.8, tall: 2.9, wall: '#dcdcde', plinth: '#8f8f92', trim: '#c4c5c9', frame: '#f4f4f6', front: [166], up: '=.wLww.wLw', ground: '=wwSEwwwSE', shops: 'x', inner: '#b9babd', rail: 'solid', railing: '#1f7f9f', side: 'w', yard: '.', roof: 'flat', tiles: '#9a9a96', eaves: '#b9babd', top: { back: 0.1, wall: '#d6d6d9', up: 'w', roof: 'flat', tiles: '#9a9a96' }, chimneys: 0, ac: 0.25 },
  'nova-shed': { floors: 1, low: 2.7, wall: '#cfc8b6', plinth: '#a9a294', trim: '#b9b09c', frame: '#8a8478', front: [256], up: '.', ground: '=..', side: '.', yard: '.', roof: 'gable', tiles: '#a85a40', rise: 1, chimneys: 0, ac: 0 },
  w1047270028: { floors: 5, low: 3.4, tall: 2.8, wall: '#cdc2ac', plinth: '#a39b8c', trim: '#b5a98f', frame: '#eceae4', front: [65, 245], up: ['=BGKww', '=BGBww', '=BKGww'], ground: '=SSDSE', shops: '=qxoxp', bays: [[3.6, 3, 3, 3, 3], [3.6, 3, 3, 3, 3], [3.6, 3, 3, 3, 3], [3.6, 3, 3, 3, 3], [3.6, 3, 3, 3, 3]], rail: 'bars', railing: '#b9b4a8', side: 'w.w', yard: '.', roof: 'hip', tiles: '#7d5242', rise: 1.6, chimneys: 3, ac: 0.35 },
  w1047256736: { floors: 1, low: 4, wall: '#d6a94e', plinth: '#a9946a', trim: '#8f3a2a', frame: '#e4dcca', front: [62], up: '.', ground: '=WDw', side: 'w.w', yard: '.w', roof: 'hip', tiles: '#8d5444', rise: 1.9, chimneys: 1, ac: 0 },
  w1047256737: { floors: 1, low: 3.5, wall: '#a8957c', plinth: '#8a7f6c', trim: '#6a4a3c', frame: '#8a6a4c', front: [64, 300], up: '.', ground: 'w.w', side: 'w.', yard: 'w.', roof: 'hip', tiles: '#7d5444', rise: 1.9, chimneys: 2, ac: 0 },
  'dv-lebedi': { floors: 1, low: 3.1, wall: '#d9c9b4', plinth: '#b9a48c', trim: '#eceae4', frame: '#6a4630', front: [304], up: '.', ground: '=SE', shops: 'x', bays: [[3.1, 1.9]], side: '.', yard: '.', roof: 'flat', tiles: '#a85a40', eaves: '#f0efea', ac: 0 },
  r1820: { floors: 2, low: 2.7, tall: 2.9, wall: '#a5492f', base: '#8f8578', plinth: '#a39b8c', trim: '#b5ada0', frame: '#f4f4f2', front: [309], up: '=wwLw', ground: '=VVwP', bays: [[3, 3, 3.4, 2.6], [2.6, 2.4, 5, 3]], inner: '#e4e0d6', rail: 'solid', railing: '#2f7a34', side: 'w.', yard: 'w.B', roof: 'gable', tiles: '#7a6a5c', rise: 0.9, chimneys: 1, ac: 0.3 },
  r1821: { floors: 1, low: 3.3, wall: '#f0eee8', plinth: '#c9c5ba', trim: '#5a4636', frame: '#8a6848', front: [310], up: '.', ground: '=w.wD', side: 'w.', yard: 'w.', roof: 'hip', tiles: '#8a5a44', rise: 2, chimneys: 2, ac: 0.3 },
  r1253: { floors: 2, low: 2.9, tall: 2.9, wall: '#a89f90', plinth: '#8a8376', trim: '#948b7c', frame: '#eceae4', front: [121], up: '=LLw', ground: '=.w.', bays: [[3.6, 3.6, 3.8], [3.6, 3.6, 3.8]], inner: '#958c7e', rail: 'stone', railing: '#b9b1a2', side: '.', yard: 'w.', roof: 'hip', tiles: '#99553f', rise: 1.5, chimneys: 1, ac: 0 },
  r1254: { floors: 1, low: 3.5, wall: '#a89e8e', plinth: '#948b7c', trim: '#8a8274', frame: '#e4e0d6', front: [121], up: '.', ground: '=wUw', bays: [[3.4, 3.6, 4]], side: 'w.', yard: 'w.', roof: 'hip', tiles: '#a85a42', rise: 1.7, chimneys: 2, ac: 0 },
  r1244: { floors: 1, low: 2.9, wall: '#d9d2c2', plinth: '#a9a092', trim: '#b9ae9a', frame: '#e9e6dc', front: [110], up: '.', ground: '=wDw', side: 'w.', yard: 'w.', roof: 'hip', tiles: '#a05a44', rise: 1.6, chimneys: 1, ac: 0 },
  r1245: { floors: 3, low: 3.5, tall: 3.1, wall: '#eeedea', base: '#e4e2dc', plinth: '#b9b4a8', trim: '#cf8a7a', frame: '#f4f4f2', front: [111], up: ['=WwW', '=WLW'], ground: '=AwA', shops: 'x', inner: '#e4e2dc', rail: 'bars', railing: '#c9ccd0', side: '.', yard: '.', roof: 'gable', tiles: '#a5523e', rise: 2.2, chimneys: 1, ac: 0 },
  'dv-tattoo': { floors: 2, low: 2.9, tall: 2.8, wall: '#e4dccb', plinth: '#a9a092', trim: '#c9bfa8', frame: '#f0ede6', front: [49], up: '=wBw', ground: '=wDw', rail: 'bars', side: 'w.w', yard: 'w.', roof: 'hip', tiles: '#a85a40', rise: 1.9, chimneys: 1, ac: 0.3 },
  'dv-rail-b': { floors: 1, low: 3.1, wall: '#ddd3bf', plinth: '#a9a092', trim: '#c9bfa8', frame: '#f0ede6', front: [128], up: '.', ground: 'wDw', side: 'w.w', yard: 'w.', roof: 'hip', tiles: '#a5583e', rise: 1.8, chimneys: 1, ac: 0 },
  'dv-rail-c': { floors: 1, low: 3.1, wall: '#e6e2d6', plinth: '#a9a092', trim: '#c9bfa8', frame: '#f0ede6', front: [133], up: '.', ground: 'wDw', side: 'w.w', yard: 'w.', roof: 'hip', tiles: '#a05440', rise: 1.8, chimneys: 1, ac: 0 },
  // The small square on ул. Димитар Влахов: the vet, the discount shop under stone balusters, bare brick over batteries, a closed café, the corner house with the pet shop; seen, left to right as from the street
  r1336: { floors: 3, low: 3.6, tall: 3, wall: '#eeeeec', plinth: '#b9b9b6', trim: '#d9d9d6', frame: '#f4f4f2', front: [98], up: '=LB', ground: '=ESSS', shops: '=ppp', bays: [[2, 2.6, 2.6, 2.8]], inner: '#7d8084', rail: 'curly', railing: '#4a4c50', side: 's.w', yard: 'w.w', roof: 'flat', tiles: '#a9a59c', top: { back: 2.2, wall: '#eeeeec', up: 'w.w', roof: 'flat', tiles: '#a9a59c' }, chimneys: 1, ac: 0.6 },
  r1335: { floors: 3, low: 3.3, tall: 2.9, wall: '#aaa79c', plinth: '#8f8a80', trim: '#c9c5ba', frame: '#f4f4f2', front: [98], up: '=BB', ground: '=ESS', shops: '=mmm', bays: [[3, 3.6, 3.4]], awning: '#2f7a44', rail: 'stone', railing: '#f0efea', side: '.', yard: 'w.w', roof: 'flat', tiles: '#a9a59c', eaves: '#8f8c84', chimneys: 1, ac: 0 },
  'dv-battery': { floors: 4, low: 3.4, tall: 2.9, wall: '#b5532f', base: '#dcdad4', plinth: '#a9a498', trim: '#b9b0a2', frame: '#f4f4f2', front: [97], up: '=wL', ground: '=SD', shops: '=ee', bays: [[3.7, 1.9], [3.3, 2.3], [3.3, 2.3], [3.3, 2.3]], awning: ['#1f5a3c', null], inner: '#c9c2b4', rail: 'solid', railing: '#b5532f', side: 'w..', yard: 'w.w', roof: 'gable', tiles: '#8f4f3c', rise: 1.3, chimneys: 1, ac: 0.2 },
  'dv-battery-b': { floors: 4, low: 3.4, tall: 2.9, wall: '#b5532f', base: '#dcdad4', plinth: '#a9a498', trim: '#b9b0a2', frame: '#f4f4f2', front: [97], up: '=t', ground: '=.', side: '.', yard: '.', roof: 'flat', tiles: '#8f4f3c', chimneys: 0, ac: 0 },
  r1331: { floors: 3, low: 3.3, tall: 2.9, wall: '#d4c4a4', plinth: '#a99c84', trim: '#b9ab90', frame: '#8a6848', front: [97], up: ['=Lww', '=Bw.'], ground: '=DSES', shops: '=xxxx', bays: [[1.1, 1.9, 1.3, 2], [3.2, 1.6, 1.5], [3.2, 1.7, 1.4]], awning: '#dcdad4', inner: '#c4b494', rail: 'bars', railing: '#3a3430', side: '.', yard: 'w.w', roof: 'hip', tiles: '#9a5844', rise: 1.3, chimneys: 1, ac: 0.3 },
  r1333: { floors: 3, low: 3.2, tall: 2.9, wall: '#d6c6a8', plinth: '#b5a88e', trim: '#c4b494', frame: '#f0ede6', front: [134], up: ['=LwB', '=BwL'], ground: '=Lw.', inner: '#c9ba9c', rail: 'bars', railing: '#3f4145', side: 'w.B', yard: 'w.w', roof: 'hip', tiles: '#8d5444', rise: 1.5, chimneys: 2, ac: 0.4 },
  'dv-stall': { floors: 1, low: 2.5, wall: '#dcd6c6', plinth: '#a9a092', trim: '#3a5a34', frame: '#8f9498', front: [44, 134], up: '.', ground: '=V', side: '.', yard: '.', roof: 'flat', tiles: '#8f8a80', chimneys: 0, ac: 0 },
  r1332: { floors: 1, low: 2.9, wall: '#7fb4c9', plinth: '#a9a498', trim: '#b9665a', frame: '#e9e6dc', front: [131], up: '.', ground: '=SSES', shops: '=uouo', side: '.', yard: '.', roof: 'flat', tiles: '#c08478', eaves: '#a8564a', chimneys: 0, ac: 0 },
  r1339: { floors: 3, low: 3.5, tall: 3, wall: '#f0efeb', base: '#dca592', plinth: '#b98a78', trim: '#dca592', frame: '#f4f4f2', front: [126], up: '=BwB', ground: '=E..S', shops: '=kk', rail: 'curly', railing: '#3a3430', side: '.s', yard: 'w.w', roof: 'hip', tiles: '#a05a44', rise: 1.8, chimneys: 2, ac: 0.4 },
  r1822: { floors: 1, low: 2.6, wall: '#85898a', plinth: '#6f7374', trim: '#6a4a3c', frame: '#7a7e80', front: [310], up: '.', ground: '=g', side: '.', yard: '.', roof: 'flat', tiles: '#8d8f90', chimneys: 0, ac: 0 },
  'goco-laser': { floors: 2, low: 3.5, tall: 2.7, wall: '#e2e1de', plinth: '#9fa4a6', trim: '#8a8f92', frame: '#f4f4f2', front: [0], up: '=B', ground: '=.SE', bays: [[2, 2.6, 2.2]], shops: '=uuu', rail: 'solid', railing: '#35363a', side: '.', yard: 'w.', roof: 'gable', tiles: '#9aa0a3', rise: 1.5, chimneys: 0 },
  'lola-kiosk': { floors: 1, low: 2.8, wall: '#a5988a', plinth: '#8f8678', trim: '#8a6a58', frame: '#dcdad4', front: [90], up: '.', ground: '=SES', side: '.', yard: '.', roof: 'flat', tiles: '#a58f80', terrace: '#5a4a42', shops: '=xxx' },
  'lola-sandwich': { floors: 1, low: 3.1, wall: '#a89a88', plinth: '#8f8678', trim: '#8a8376', frame: '#eceae4', front: [90], up: '.', ground: '=SS', side: '.', yard: '.', roof: 'flat', tiles: '#8fa59a', terrace: '#8a7a6a', shops: '=kk', fascia: '#a89a88' },
  'office-a': OFFICE('#f0eee8', 'wDwDw'), 'office-b': OFFICE('#ece4d2', 'DwDw'), 'office-c': OFFICE('#e8dcc0', 'wDwDw'), 'office-d': OFFICE('#e9e2d0', 'DwwDw'),
};
/** Signs on them. No names: those belong to people. */
export const KAREV_SIGNS = [
  { on: 'w183984195', face: 90, at: 0.5, w: 9, z: 3.5, h: 0.7, text: 'ОУ „КИРИЛ И МЕТОДИЈ“', bg: '#e6dcc4', fg: '#3a3a3c' },
  { on: 'lola-sandwich', face: 90, at: 0.26, w: 2.3, z: 2.55, h: 0.5, text: 'СЕНДВИЧАРА ФАНТАСТИКО', bg: '#b32a24', fg: '#f4d04a' }, { on: 'lola-kiosk', face: 90, at: 0.5, w: 1, z: 2.3, h: 0.35, text: 'PEPSI', bg: '#1f3f8f', fg: '#ffffff' },
  { on: 'w902303381', face: 180, at: 0.5, w: 2.6, z: 2.65, h: 0.6, text: 'БУРЕКЏИЛНИЦА РЕКОРД', bg: '#1f1c1a', fg: '#e8c98a' }, { on: 'w902303380', face: 180, at: 0.84, w: 3.2, z: 3.35, h: 0.5, text: 'АВТО УПИ', bg: '#eceae4', fg: '#2a2c30' },
  { on: 'w902303380', face: 90, at: 0.1, w: 1.6, z: 2.3, h: 0.6, text: 'АВТО УПИ', bg: '#f4f4f2', fg: '#1f2023' }, { on: 'w902303382', face: 180, at: 0.92, w: 1.4, z: 1.9, h: 0.5, text: 'ПЗУ ПРО-МЕДИКА', bg: '#6a2040', fg: '#f4f2ee' },
  { on: 'w1047256727', face: 0, at: 0.36, w: 2.6, z: 2.3, h: 0.5, text: 'PET SHOP', bg: '#f4f2ee', fg: '#d8702a' }, { on: 'goco-laser', face: 0, at: 0.6, w: 3, z: 1.95, h: 0.5, text: 'ЛАСЕРСКО ГРАВИРАЊЕ', bg: '#26282c', fg: '#f0c84a' },
  { on: 'w902303375', face: 270, at: 0.72, w: 3.4, z: 3.1, h: 0.75, text: 'ХУБОС', bg: '#f2f0ea', fg: '#c8322c' }, { on: 'dv-hubos', face: 270, at: 0.16, w: 1.8, z: 2.85, h: 0.65, text: 'ХУБОС', bg: '#f2f0ea', fg: '#c8322c' }, { on: 'dv-rich', face: 97, at: 0.76, w: 3.2, z: 2.5, h: 0.7, text: 'РИЧ МАРКЕТИ', bg: '#24406a', fg: '#eef2f4' },
  { on: 'dv-benjah', face: 116, at: 0.5, w: 4.6, z: 2.35, h: 0.6, text: 'ВЕЛ-ЈАН', bg: '#e4ecf4', fg: '#1f4fa4' }, { on: 'goco-tools', face: 0, at: 0.46, w: 3.6, z: 1.7, h: 0.9, text: 'СЀ НА ЕДНО МЕСТО', bg: '#eceae4', fg: '#26282c' },
  { on: 'w1047256738', face: 304, at: 0.72, w: 1.9, z: 2.5, h: 0.42, text: 'Лебеди', bg: '#4fa8b4', fg: '#f4f8f8', script: true }, { on: 'dv-tattoo', face: 49, at: 0.5, w: 2.2, z: 2.4, h: 0.5, text: 'SPIRKO TATTOO', bg: '#17181a', fg: '#ffffff' },
  { on: 'w1047270029', face: 245, at: 0.6, w: 2.6, z: 2.7, h: 0.5, text: 'STUDIO KETI', bg: '#f4e4ea', fg: '#a83a6a' }, { on: 'w1047270028', face: 245, at: 0.84, w: 2.8, z: 2.7, h: 0.5, text: 'ПЗУ ГОРДАНА', bg: '#ffffff', fg: '#b8323a' },
  { on: 'r1336', face: 98, at: 0.16, w: 1.5, z: 3, h: 0.45, text: 'VET', bg: '#eef4f8', fg: '#1f6fae' }, { on: 'r1336', face: 98, at: 0.9, w: 1.5, z: 3, h: 0.45, text: 'VET', bg: '#dcebf4', fg: '#1f6fae' }, { on: 'r1335', face: 98, at: 0.2, w: 2.4, z: 2.72, h: 0.5, text: 'БОКИ', bg: '#2f8a44', fg: '#f4f8f2' },
  { on: 'dv-battery', face: 97, at: 0.36, w: 3.5, z: 2.72, h: 0.36, text: 'АВТО ДИНАМИКА - ИСКРА АКУМУЛАТОРИ', bg: '#1f5a3c', fg: '#eef2ea', o: 0.1 }, { on: 'r1332', face: 131, at: 0.5, w: 3.4, z: 2.35, h: 0.42, text: 'ПЕТ ШОП ЛУСИ', bg: '#f0d24a', fg: '#2a4a8a' },
  { on: 'goco-board', face: 311, at: 0.5, w: 4.2, z: 3, h: 0.8, text: 'ТОПТРОНИКС', bg: '#eceae6', fg: '#1c1c1e' }, { on: 'goco-board', face: 311, at: 0.5, w: 4.2, z: 2.2, h: 0.5, text: 'СЕРВИС ЗА ЕЛЕКТРОНИКА', bg: '#eceae6', fg: '#c0282c' },
  { on: 'w902303377', face: 90, at: 0.7, w: 1.2, z: 4.3, h: 0.4, text: 'OPUS SEKTILE', bg: '#e6d68a', fg: '#4a3a24' },
  ...(['office-a', 'office-b', 'office-c', 'office-d'] as const).flatMap((on, i) => [0.24, 0.74].map((at, k) => ({ on, face: 106, at, w: 2, z: 2.35, h: 0.42, text: (i + k) % 3 === 2 ? 'НОТАР' : 'АДВОКАТ', bg: (i + k) % 2 ? '#f4f3ee' : '#26364f', fg: (i + k) % 2 ? '#26364f' : '#ffffff' }))),
];
/** Brick posts at the gate, the white monument of the two brothers in front of the school: outline, height, colour, roof. */
const box = (x: number, y: number, a: number, b = a): Pt[] => [[x - a, y - b], [x + a, y - b], [x + a, y + b], [x - a, y + b]], post = (x: number, y: number): [Pt[], number, string, string] => [box(x, y, 0.27), 2.1, '#9c4a34', '#c9c4b8'];
export const KAREV_CABINS: [Pt[], number, string, string][] = [
  post(-77.5, 115.4), post(-80.9, 120.6), [box(-173.6, 196, 1.3, 0.7), 1.1, '#e9e7e0', '#dedcd4'], [box(-174.1, 196, 0.32, 0.3), 2.7, '#f1f0ea', '#e6e4dc'], [box(-173.1, 196, 0.32, 0.3), 2.6, '#f1f0ea', '#e6e4dc'],
];

type Row = (kind: PropKind, v: number, p: Pt[], s0: number, s1: number, step: number, o: number) => Tree[];
/* 0 linden, 2 plane, 3 young, 4 chestnut; pine 11 spruce, 13 black pine: numbers as in south.ts */
export const karevTrees = (row: Row): Tree[] => [
  ...row('tree', 0, GOCO, 30, 104, 9.4, -4.5), ...row('tree', 2, GOCO, 108, 132, 10.5, -4.5), ['tree', -84, 123.5, 0], ['tree', -28.6, 118.7, 2],
  ...row('tree', 0, [[-240, 116], [-240, 166]], 1, 50, 8.2, -2), ...row('pine', 1, [[-207, 150], [-207, 166]], 0, 16, 7, 0), ['tree', -209, 128, 0], ['tree', -201, 118, 3], ['tree', -186, 118, 0], ['tree', -178, 135, 3], ['tree', -190, 136, 0], ['pine', -172, 131, 1],
  ['pine', -133, 160, 1], ['pine', -130, 168, 1], ['tree', -132, 177, 3], ['tree', -124, 164, 0], ['tree', -118, 160, 3], ['tree', -112, 163, 0], ['tree', -121, 171, 0], ['pine', -136, 187, 1], ['tree', -96, 143, 0], ['tree', -91, 134, 0], ['tree', -98, 129, 3], ['tree', -88, 126, 0],
  ['tree', -147, 195.5, 3], ['pine', -160, 196, 1], ['tree', -178, 200, 3], ['pine', -186, 202.5, 1], ['tree', -200, 204, 0], ['tree', -214, 204, 0], ['tree', -228, 204, 0], ['tree', -237, 178, 0], ['tree', -237, 192, 3], ['tree', -155.5, 126, 0], ['tree', -156, 147, 3],
  // A walnut before ХуБос, ashes and limes across from it, conifers at the travel agency, the gardens round the small roundabout; seen
  ['tree', -333.6, 189.6, 4], ['tree', -348.8, 163.6, 0], ['tree', -351, 168.6, 0], ['tree', -352.4, 182.4, 3], ['tree', -354.6, 189.8, 0], ['tree', -357, 199.4, 2], ['pine', -367.4, 222.6, 1], ['pine', -369.4, 224.6, 0], ['tree', -320, 203.6, 0], ['tree', -319, 200.6, 3], ['tree', -329.6, 219.6, 0], ['tree', -322.6, 222.4, 7], ['tree', -326, 230, 2], ['tree', -321.6, 236, 7],
  ...([[-328.6, 220], [-326, 219.6], [-323.6, 219.8], [-321, 219.6], [-318.6, 220], [-329, 223.6], [-327, 226.4], [-325.4, 235], [-324.6, 238.6]] as const).map(([x, y], i): ['bush', number, number, number] => ['bush', x, y, i % 4]), ['tree', -303, 184, 0], ['tree', -297, 178, 2], ['tree', -307, 181, 7], ['tree', -294.6, 187, 3], ['tree', -300, 190, 1],
  // Between the two streets south of the small roundabout: gardens, a birch and an oak on the old lane, silver willows, a birch and red plums round the court, the railway bank; seen
  ['tree', -325.6, 253.6, 1], ['tree', -323.6, 258, 0], ['tree', -319.8, 243.4, 4], ['tree', -317.6, 250.6, 7], ['tree', -311, 250.8, 3], ['tree', -304.6, 250.6, 0], ['tree', -297.6, 246.8, 2], ['tree', -290.4, 243.6, 0], ['tree', -285, 249, 3],
  ['tree', -351.6, 249.6, 4], ['tree', -341, 244.6, 3], ['tree', -350.4, 263.4, 7], ['tree', -345.6, 267.4, 0], ['tree', -353, 271, 7], ['tree', -361.6, 273.4, 3], ['tree', -368.6, 286, 0], ['tree', -375.6, 285.6, 7], ['tree', -340.6, 265.6, 7],
  ['tree', -329, 284.4, 5], ['tree', -334, 286.8, 5], ['tree', -339.2, 289.6, 0], ['tree', -338.8, 298, 4], ['tree', -335, 306, 0], ['tree', -320.4, 295.6, 1], ['tree', -317.4, 302.4, 7], ['tree', -322.6, 286.4, 7], ['tree', -371.4, 316, 5], ['tree', -366.6, 328.4, 0], ['tree', -393.6, 322.6, 4], ['tree', -405.6, 336.6, 0], ['tree', -383.6, 250.8, 3],
  ...([[-351, 230.4], [-349.4, 229.4], [-348, 230.2], [-332.6, 247.4], [-331.8, 255], [-337.2, 262.6], [-335, 268], [-344.4, 262.6], [-325.6, 240.6], [-322.4, 248.8], [-320, 254], [-313.6, 253.4], [-386.4, 251.8], [-387.6, 254.4], [-389.6, 257.6], [-371.4, 262.4], [-376, 266.4], [-401.6, 296.2], [-388.6, 280.6], [-360.4, 281.6], [-329.4, 279.6]] as const).map(([x, y], i): ['bush', number, number, number] => ['bush', x, y, i % 4]),
  // Two limes at the small square, a tree in the alley, green on the bare plot; seen
  ['tree', -420.4, 285.6, 0], ['tree', -410.3, 283.6, 0], ['tree', -438.6, 307.6, 0], ['tree', -466.4, 333, 7], ['tree', -461.4, 325.4, 3], ['tree', -471.6, 327, 0], ['tree', -409.6, 314.6, 7],
  ...([[-463.4, 334.6], [-460.6, 331], [-465.6, 338], [-419.4, 327.6], [-422.4, 331], [-412.4, 314.8]] as const).map(([x, y], i): ['bush', number, number, number] => ['bush', x, y, i % 4]),
  ['tree', -126.2, 193.2, 3], ['tree', -180.6, 220, 3], ['tree', -184.2, 219.9, 7], ['tree', -176, 224.6, 0], ['tree', -158.6, 218.2, 3], ['tree', -158.8, 228, 0], ['tree', -201.4, 220.9, 3], ['bush', -157.4, 215.6, 1], ['bush', -165, 216, 2], ['bush', -198.6, 220, 1], // the gardens opposite the school; seen
  // Ashes of the school along its fence, conifers and a bush at the gardens across; seen
  ['tree', -241.3, 201.5, 0], ['tree', -235, 204, 0], ['tree', -221, 204, 0], ['tree', -207, 204, 0], ['pine', -253.4, 220.8, 1], ['pine', -229.4, 220.6, 1], ['tree', -207, 220.8, 3], ['tree', -256.3, 202.4, 3], ['bush', -256.2, 205.2, 1], ['bush', -262.6, 220.6, 1], ['bush', -260.4, 220.7, 2], ['bush', -258, 220.6, 3],
];
export const karevLamps = (along: (p: Pt[], s: number, o?: number) => { x: number; y: number; ux: number; uy: number }): [number, number, number, number][] => [
  ...Array.from({ length: 8 }, (_, i): [number, number, number, number] => { const s = 36 + i * 27 + (i === 4 ? 7 : 0), near = s < 148, q = along(GOCO, s, near ? -7.9 : -5.4); return [q.x, q.y, Math.atan2(q.ux, -q.uy), 1]; }),
  [-105, 160.5, 0.8, 1], [-242.9, 104, Math.PI, 1], [-242.9, 132, Math.PI, 1], [-242.9, 166, Math.PI, 1], [-242.9, 198, Math.PI, 1],
];
/** Where the white bars of the crossings go: a line, how far along it, from and to beside it. */
export const KAREV_CROSSINGS: [Pt[], number][] = [[GOCO, 14], [GOCO, 55], [GOCO, 169.6]];
export const KAREV_PLACES: [string, string, number, number, number, number][] = [
  ['Игралиште', 'Игралиште на училиштата', -152, 120, -105, 145], ['СОУ „Љупчо Сантов“', 'Средно училиште', -244, 112, -207, 169], ['ОУ „Кирил и Методиј“', 'Основно училиште', -236, 139, -137, 202],
  ['Мост кај училиштата', 'Пешачки мост', -76, 134, -46, 146], ['ул. Никола Карев', 'ул. Никола Карев', -46, 128, -10, 156], ['ул. Глигор Апостолов Гочо', 'ул. Глигор Апостолов Гочо', -256, 90, -60, 240],
];
export const KAREV_PINS: [string, string, number, number][] = [['ОУ „Кирил и Методиј“', 'Основно училиште', -181, 160], ['Игралиште', 'Училишно игралиште', -128.5, 132.5]];
