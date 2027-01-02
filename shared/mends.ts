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
  [[-316, 272], [-304, 266], [-268, 257], [-262, 268], [-262, 282], [-300, 297], [-309, 297]], [[-372, 304], [-360, 298], [-357, 300], [-350, 316], [-358, 324], [-364, 325], [-376, 318]], // round the new building by the railway, the yard of the flats
  [[-456, 333], [-449, 336], [-455, 345], [-462, 352], [-464.5, 342], [-472, 331], [-462, 327]], [[-409.2, 268.6], [-398, 273], [-405.9, 283.6], [-409.2, 280.4]], // the bare plot below the square, the metal yard
  [[-164.3, -146.6], [-151.2, -146.6], [-151.2, -138], [-155, -134.5], [-164.3, -137]], // behind the playground of the centre
  // The gravel lanes between the quay and ул. Браќа Ставреви with the bare plot, the yard behind the chemist
  [[-58, -463.8], [-99.5, -464.6], [-122.5, -465.2], [-128.5, -457], [-138, -453], [-151.5, -451], [-158.8, -446.6], [-157.6, -444.4], [-149.5, -448.7], [-137, -450], [-126.5, -454.2], [-121, -462], [-99, -462], [-58, -460.2]],
  [[-126, -457], [-123, -457], [-122.5, -478], [-118.5, -496], [-121, -497], [-125, -478]], [[-142, -469.5], [-127.5, -470], [-127.5, -457.5], [-137, -453.5], [-147, -452], [-150, -461]],
  [[-98, -591], [-97, -582], [-103, -573], [-107.5, -564.5], [-111.5, -564], [-105, -580], [-100.5, -590]],
  [[-134, -36.5], [-125.5, -33], [-124.8, -15], [-139, -3], [-153, -9.5], [-162.5, -0.8], [-168, 8], [-178, 3], [-168.5, -10.5], [-152, -26]],
  [[352, 308], [433, 319], [500, 332.5], [545, 343], [540, 357], [485, 349.5], [433, 340.5], [356, 327.5], [346, 320]],
];
/** Paved from wall to wall, only over grass: the block between ул. Скопска and ул. Пере Тошев, the strip in front of the fitness centre south of it, shop fronts on ул. Тодосија Паунов. */
/** Woods the random planting never reached, from above: between the school, the bus station and the railway; the strip behind the football pitch; along the railway and the ruins; beside ул. Никола Карев. */
export const WOODS: Pt[][] = [
  [[29, 253], [40, 249], [54, 250], [62, 243], [73, 230], [84, 231], [96, 229], [110, 233], [117, 224], [125, 226], [131, 236], [132, 243], [150, 243], [155, 252], [148, 257], [146, 266], [134, 271], [130, 286], [80, 279], [45, 274], [33, 270]],
  [[10, 241], [24, 240], [49, 243], [48, 247], [28, 250], [26, 256], [18, 250.5]],
  [[95, 161], [105.4, 153.6], [119.7, 151], [131, 168], [144, 183.6], [155.4, 196.5], [162.6, 203.6], [159.7, 212], [151, 209], [142.6, 218], [125.4, 218], [122.6, 211], [144, 204.5], [139.7, 197.4], [129.7, 184.5], [122.6, 173], [108.3, 170.7], [95, 168]],
  [[24, 287], [45, 291], [68, 297], [102, 302.6], [136, 309], [163, 314], [199, 320], [192, 326], [194.7, 347.6], [191.9, 373], [171.8, 373], [171.8, 350], [187.5, 344.7], [181.9, 330.4], [164.7, 319.6], [144.8, 320.4], [119, 316.4], [96, 312.4], [84.7, 309.6], [47.6, 305], [39, 303]],
  [[138, 347.6], [156, 347.6], [156, 362], [138, 362]],
  [[-14, 276], [6, 277], [8, 291], [-6, 296], [-18, 300], [-18, 332], [-11, 333], [8, 331], [10, 305], [2, 303], [6, 292]],
  [[-13.5, 345], [-1, 345], [-1, 368], [-9, 368]],
];
/** The open bit in the middle of the big one. */
export const GLADE: Pt[] = [[116.4, 250.7], [127.9, 250.7], [127.9, 272], [116.4, 272]];
export const PAVES: Pt[][] = [
  [[-209.5, 60.4], [-159.5, 60.4], [-159.5, 65.5], [-209.5, 65.5]], // before the long block on the boulevard
  [[-246, 80], [-92, 80], [-78, 88], [-91, 88.4], [-139, 86.6], [-178, 84.9], [-178, 91], [-190.4, 89], [-190.4, 84], [-242.8, 84], [-242.8, 97], [-246, 97]], // across from it, in front of the shops and the hall
  [[-258.8, 124], [-253.5, 124], [-253.5, 152], [-258, 152]], [[-259.3, 76], [-253, 80], [-253, 93], [-259.4, 86.2]], [[-298.5, 75], [-271, 75], [-271, 78.6], [-298.5, 78.6]], [[-318, 215.2], [-203, 215.2], [-203, 219], [-318, 219]], [[-299, 219], [-289, 219], [-289, 223], [-299, 223]], [[-228, 219], [-217, 219], [-217, 222], [-228, 222]], [[-203, 209], [-185.6, 208], [-169.6, 205], [-157, 201], [-147, 198], [-146, 208], [-149.5, 211.5], [-163, 214.4], [-177, 216.6], [-191, 217.5], [-203, 218.4]],
  [[-334, 91], [-326, 91], [-326, 110], [-334, 110]], [[-349, 97], [-341, 97], [-341, 128], [-349, 128]], [[-346, 128], [-341, 128], [-341, 164], [-346, 164]], // ул. Димитар Влахов south of its roundabout
  [[-340, 164], [-326, 164], [-326, 192], [-340, 192]], [[-331, 216], [-304, 216], [-304, 220], [-317, 220], [-331, 218]], [[-350, 208], [-342, 208], [-341, 217], [-350, 217]], [[-350, 160], [-346, 160], [-347, 176], [-351, 192], [-354, 192], [-352, 176]], [[-359, 193], [-352, 193], [-355, 206], [-364, 211], [-363, 206]], [[-337, 221], [-330, 221], [-330, 238], [-337, 238]], // the small roundabout at ул. Гочо
  [[-326, 288], [-313, 288], [-307, 305], [-319, 307]], [[-333, 236], [-327, 236], [-318, 262], [-326, 262]], [[-370, 226], [-361, 226], [-373, 246], [-383, 262], [-391, 262], [-387, 256], [-380.5, 246], [-374, 234]], // south of it: before the court, the old lane behind the posts, the wide pavement in the west
  [[-426, 282], [-417, 282], [-415, 300], [-422, 310], [-428, 310], [-428, 301], [-426, 293]], [[-423, 272], [-417, 272], [-417, 283], [-423, 283]], [[-428, 306], [-422, 306], [-431, 319], [-450, 337], [-454, 333], [-441, 322], [-433, 313]], [[-412, 262], [-409, 262], [-409, 281], [-404, 285], [-402, 288], [-407, 293], [-412, 290]], // the small square with the discount shop
  [[222, 103], [222, 108], [216, 119], [212, 122], [205, 123], [214, 112], [220, 103]], // before the kindergarten
  [[-143, 212], [-143, 196], [-133, 190], [-124, 184], [-121, 194], [-132, 205], [-139, 213]], // ул. Гочо opposite the school, and its corner at the river [[-318, 206], [-254.6, 206], [-254.6, 210], [-318, 210]], [[-281.6, 200], [-278, 200], [-278, 206.5], [-271.6, 206.5], [-271.6, 208], [-281.6, 208]], // front yards of ул. Иво Лола Рибар, the corner
  // Before the water company and its yard, before the garage and the shops up that street
  [[-253.4, -371.3], [-252.4, -371.3], [-245, -357.5], [-254, -357.5]], [[-283.6, -356.8], [-254, -356.8], [-254, -344.5], [-278, -344.5], [-278.6, -348.5], [-283.6, -348.5]],
  [[-268.8, -401], [-267.4, -401], [-271.4, -409], [-272.8, -409]], [[-275.2, -413.5], [-274, -413.5], [-277.6, -421.5], [-279, -421.5]],
  [[-73, -301.5], [-69, -305], [-67, -304.5], [-66.6, -291], [-69.5, -291.5]], // before Мики Дент and Сарита
  // The east side of Димитар Влахов: before Prime, the garden and the garages, the steps of the dentist, the old asphalt behind
  [[-245.6,-107.1],[-243,-105.4],[-260.5,-85.6],[-262.6,-87.4]], [[-262.6,-87.4],[-261.7,-86.6],[-272.5,-74.5],[-268.4,-70.9],[-272.8,-65.2],[-280.1,-65.2],[-281.4,-66.2]], [[-292, -38.6], [-294.8, -30.5], [-299, -32], [-296.3, -40]], [[-303, -29], [-296, -29], [-296, -23], [-303, -23]], [[-313, -2.5], [-311, -2.5], [-311.6, 8.5], [-315.6, 8.5]], [[-254, -47.5], [-244.5, -45.5], [-236.5, -41], [-240.5, -32.5], [-247.5, -35.5], [-253, -42]],
  // Димитар Влахов: before the houses on its west side, the terrace and the car park of the hotel, the yard beside the butcher; seen
  [[-237.2, -306.5], [-233.5, -306.5], [-233.5, -228.5], [-237.2, -228.5]], [[-242, -327.5], [-232.5, -327.5], [-232.5, -306], [-236, -306], [-236, -316], [-242, -316]],
  [[-246, -349.5], [-235, -349.5], [-228.5, -341], [-229, -327], [-234.3, -327], [-234.3, -339], [-246, -339]], [[-247.2, -237.2], [-236, -237.2], [-236, -229.5], [-245.2, -229.5]],
  [[-189, -364], [-186, -369.5], [-167, -369.5], [-157, -356], [-147, -339], [-140, -327], [-147, -318], [-151.4, -319.7], [-164.4, -339.5], [-175.5, -356.8], [-180.9, -353.4], [-187.7, -363.8]], // before the bank and around the kiosk under the lindens, seen
  [[-110, -258], [-101, -258], [-95, -241], [-97, -238], [-110, -240]], // the pavement before the painted stairs, seen
  [[-97, -219], [-92, -219], [-92, -224], [-97, -224]], // under the kiosk and the billboard at the car park of the centre
  [[-686, 80], [-671.7, 74.2], [-648.3, 62.5], [-623.3, 55], [-591.7, 45], [-575, 85], [-567.5, 111.7], [-564.2, 134.2], [-565, 146.7], [-569.7, 155], [-677.5, 158.7]],
  [[-662, 176.5], [-660, 176.5], [-654.5, 237], [-659.5, 237]],
  [[503.5, 315.5], [545, 317], [545, 321], [503.5, 321]],
  [[350.5, 274], [365.5, 280], [379, 285], [377, 291.5], [362, 288], [347, 283.5]],
  // The corner at the roundabout under Брилијант and the lane between the bank and the post office; the barber on ул. Тодосија Паунов; around Декордом; under the steel roof of Kipper
  [[-79, 57], [-63, 55.5], [-58, 51.5], [-56, 46], [-53, 46], [-53.5, 60], [-57, 67], [-79, 67]], [[-83, -2.5], [-57, -4.5], [-50, -5.5], [-50, -3], [-62, -1], [-83, 1]],
  [[411, 291], [415.4, 291.7], [427, 294.8], [426.6, 299], [411, 298]], [[580, 326], [588, 320], [604, 332.5], [596, 345], [589, 343.5], [580, 334]],
  [[594.3, 352.6], [608.4, 356.4], [604.6, 370.4], [590.6, 366.6]],
  // Behind the white block on the quay, where ул. Анче Пенов ends among parked cars
  [[-131, -540], [-103, -540], [-102.5, -538], [-104, -537.8], [-112, -533.5], [-116, -532], [-133, -533.5]], [[-118, -547], [-109.5, -549], [-101.5, -549], [-102, -545.5], [-121, -544]],
  // ул. Браќа Ставреви: in front of the shops, garages and yards on the east side, the cosmetics shop, the wide pavement across
  [[-53.5, -508.1], [-50, -508.1], [-50, -494.4], [-51, -494.2], [-51, -485.9], [-54, -485.9]], [[-57, -477.5], [-50, -477.5], [-50, -467.6], [-57, -467.6]], [[-58.5, -443.5], [-51, -443.5], [-51, -435.6], [-58.5, -435.6]], [[-59.5, -426], [-53, -426], [-53, -413.5], [-59.5, -413.5]],
  [[-60.5, -413], [-57.5, -413], [-58, -358.8], [-62.5, -358.8], [-62, -385]], [[-47.5, -561], [-44.5, -561], [-38, -549], [-32.5, -537.8], [-35.5, -537.5], [-43, -549.5]], [[-57.5, -560.5], [-53, -560.5], [-54.5, -531.5], [-58, -531.5]],
  // The corner at the Red Cross, the pavement across the street, the shop fronts on two side streets
  [[-43, -613], [-42, -589], [-30, -589], [-28, -605], [-12, -601], [-12, -606], [-40, -617]], [[-53.6, -605], [-49, -605], [-49, -585], [-53.6, -585]],
  [[566.5, -262], [571.8, -262], [575, -254.4], [569.5, -254]], [[566, -56.9], [572.7, -49.4], [570.3, -47.3], [563.6, -54.8]], [[381.11, -884.49], [389.66, -877.57], [387.1, -874.5], [378.6, -881.4]],
  // The shops in the bend where Димитар Влахов meets the quay, and the strip along the offices across
  [[-226, -348.2], [-216.6, -355.5], [-207.6, -362.2], [-201.5, -369.7], [-197.1, -377.2], [-195.2, -388.7], [-195.5, -396.8], [-197.9, -405.5], [-192, -407], [-190.5, -397], [-190, -388], [-191.5, -375], [-196.5, -366.5], [-203, -358.5], [-212, -349], [-222, -345]],
  [[-205.9, -349.8], [-187.7, -363.8], [-191, -368.5], [-210.5, -354]],
];
/** Made-up houses where measured ones stand. */
export const GONE = new Set(['e146', 'e568', 'e2722', 'e2723', 'e566', 'e2287', 'e3746', 'e1361', 'e1362', 'e1360', 'e1384', 'e2310', 'e208', 'e334', 'e257', 'e3138', 'e3859', 'e252', 'e253', 'e254', 'e255', 'e256', 'e2540', 'e2541', 'e2542', 'e3710', 'e3712', 'r1819', 'e237', 'e238', 'e1372', 'e1373', 'e1374', 'e1375', 'e2208', 'e2209', 'e2210', 'e2225', 'e2226', 'e2227', 'e2228', 'e2229', 'e2230', 'e3151', 'e3583', 'e3584', 'e179', 'e180', 'e202', 'e203', 'e204', 'e205', 'e206', 'e207', 'e212', 'e213', 'e1363', 'e1364', 'e1365', 'e1366', 'e1367', 'e1368', 'e1376', 'e1377', 'e1378', 'e1379', 'e1380', 'e1381', 'e1382', 'e1383', 'e2476', 'e2492', 'e2493', 'e2505', 'e2506', 'e2507', 'e2508', 'e2509', 'e2514', 'e3144', 'e3145', 'e3146', 'e3147', 'e3148', 'e3149', 'e3152', 'e3153', 'e3154', 'e3155', 'e3156', 'e3863', 'e3864', 'e3865', 'e3866', 'e164', 'e165', 'e166', 'e181', 'e182', 'e214', 'e215', 'e1385', 'e1386', 'e1387', 'e1388', 'e1389', 'e1390', 'e2477', 'e2478', 'e2479', 'e2480', 'e2515', 'e3157', 'e3158', 'e3166', 'e3167', 'e3168', 'e3169', 'e3748']);
/** The open steel roof at the door of Kipper, a red tin gable on grey posts. */
export const SHELTER: { roof: Pt[]; posts: Pt[] } = { roof: [[595.1, 353.8], [607.2, 357.0], [603.7, 369.8], [591.6, 366.5]], posts: [[595.4, 354.5], [592.3, 366.1], [606.0, 357.3], [602.9, 368.9], [593.8, 360.3]] };
/** Round roofs on eight posts: behind the school Никола Карев and in the yard of the kindergarten Павлина Вељанова. Middle and radius, from above. */
export const ROUND: [number, number, number][] = [[57.5, 238, 6.3], [167.3, 113.4, 5.1]];
export const ringPosts = ([x, y, r]: [number, number, number]): Pt[] => Array.from({ length: 8 }, (_, k) => { const a = ((k + 0.5) / 8) * Math.PI * 2; return [x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86]; });
/** What the children of the kindergarten play on: what, where, which way it runs in degrees from east, colour. */
export const TOYS: ['swing' | 'slide' | 'bars', number, number, number, string][] = [['swing', 180.6, 120.4, 35, '#d0453a'], ['slide', 178, 123, 35, '#4f86c0'], ['bars', 176.3, 126.3, 30, '#e08a30'], ['swing', 191.5, 131.5, 35, '#3f8a5a']];
export const toySpots = ([, x, y, a]: (typeof TOYS)[number]): Pt[] => [-1.6, -0.8, 0, 0.8, 1.6].map((s) => [x + Math.cos((a * Math.PI) / 180) * s, y + Math.sin((a * Math.PI) / 180) * s]);
export const MEND_HOUSES: [string, Pt[]][] = [...SHEDS, ...SWAPPED];

/** The low houses round the yard on 9ти Мај: crumbling plaster, brown wood, old tiles. Seen from the street. */
const OLD = (wall: string, front: number[], more: Partial<Look> = {}): Look => ({ floors: 1, low: 2.8, bay: 3.4, wall, plinth: '#8d8272', trim: '#a08f74', frame: '#5e4632', front, up: '.', ground: 'w.Dw', side: '.w', yard: '.w', roof: 'hip', tiles: '#a2553c', chimneys: 1, ac: 0, ...more });
const SEEN: Record<string, Look> = {
  'w852076799': OLD('#a9603f', [30], { floors: 2, low: 2.8, tall: 2.9, up: '=w', ground: '=w', side: '.', yard: 'w', frame: '#e9e7e0', roof: 'gable', tiles: '#8a5542', rise: 1.9, chimneys: 0 }), // bare bricks between two houses on ул. Пролетерски Бригади
  'maj-n': OLD('#c9b793', [30], { ground: 'w.w', chimneys: 3 }), 'maj-w': OLD('#bfa884', [300], { ground: '.w', chimneys: 0 }), 'maj-e': OLD('#c4b08c', [120], { ground: 'w.', chimneys: 0 }),
  'maj-s': OLD('#e4dfd2', [270, 180], { ground: 'w', frame: '#6b5138', chimneys: 2 }), 'maj-t': OLD('#d6cbb4', [210], { chimneys: 2 }),
  // Grey walls with a red front under the steel roof where people park; long and green with white above, wired windows; old brick and plaster
  orbis: OLD('#e3c79c', [246], { low: 3.1, bay: 3, trim: '#3f5c94', frame: '#f2f2f0', plinth: '#cdb088', ground: '=SES', shops: '=kkk', side: '.', yard: '.', roof: 'flat', tiles: '#a9a59a', chimneys: 0, terrace: '#23262b' }), 'orbis-house': OLD('#e0c49a', [246], { floors: 2, low: 3.1, tall: 2.9, up: 'wBw', ground: '...', rail: 'curly', railing: '#23262b', frame: '#8a5a3a' }),
  kipper: OLD('#a6a59f', [285, 15], { low: 3.5, bay: 3.2, plinth: '#8f8d86', trim: '#7e3a30', frame: '#3a3c40', ground: '=.............', shops: '=xxxx', faces: { 270: { ground: '=.ES.', shops: '=xmmx', base: '#b8282c' } }, side: '.', yard: '.', roof: 'gable', tiles: '#96463a', rise: 2, chimneys: 1 }),
  'hall-green': OLD('#dfdfd9', [195, 15], { floors: 2, low: 3, tall: 2.8, base: '#8fae74', plinth: '#7f9a68', trim: '#c9c9c2', frame: '#8a4a3a', up: 'WwWw', ground: 'w.w.', side: '.', yard: 'w.w.', roof: 'gable', tiles: '#9a968c', rise: 1.4, chimneys: 0 }),
  'store-low': OLD('#d8d4ca', [195], { low: 3, ground: 'w.w.Dw', yard: '.w.', roof: 'gable', tiles: '#b5654a', rise: 1.8, chimneys: 2 }), 'store-house': OLD('#dcd6c8', [180], { low: 3, ground: 'wwDw', tiles: '#b0603f', chimneys: 2 }),
  // White and a little stained, dark brown windows below a wide wooden eave
  w850503172: { ...eastLook('e9002', SWAPPED[8][1]), floors: 2, wall: '#e6e2da', frame: '#4a372c', trim: '#f2f0ea', plinth: '#7d7a74', roof: 'hip', tiles: '#b0603f', ground: 'wDw' },
  // Beige, a long balcony with a brick-red parapet
  w850503196: { floors: 2, low: 2.7, tall: 2.8, wall: '#ead9b4', plinth: '#a39c8c', trim: '#d9cdb0', frame: '#6a4436', front: [215], up: '=WwBB', ground: '=.Dgg', side: 'w.', yard: 'wDw', rail: 'solid', railing: '#8a5040', roof: 'hip', tiles: '#b5583a', rise: 1.6, chimneys: 3 },
  w852078201: { ...eastLook('e9006', SWAPPED[11][1]), floors: 2, wall: '#d6cdb8', frame: '#8a6a4c', trim: '#a5503f', up: 'BwB', rail: 'solid', railing: '#a5503f', roof: 'hip', tiles: '#a8583c' },
};
export const MEND_LOOKS: Record<string, Look> = {
  ...Object.fromEntries(SHEDS.map(([id, p], i) => [id, westLook(`r${5400 + i}`, p)])),
  ...Object.fromEntries(SWAPPED.map(([id, p], i) => [id, SEEN[id] ?? (i > 14 ? OLD('#b9b2a4', [120], { low: 2.4, ground: 'g', side: '.', yard: '.', roof: 'flat', tiles: '#8f8a80', chimneys: 0 }) : eastLook(`e${9010 + i}`, p))])),
  // Flats on ул. 9ти Мај: corners of stone, a balcony on each side of the stairs
  w850503180: { floors: 3, low: 2.4, tall: 2.95, wall: '#d6c7ab', base: '#a0968a', plinth: '#7f766b', trim: '#c4b598', frame: '#ece9e2', front: [295], up: '=BtB', ground: '=wDw', side: 'wWw', yard: 'wWw', rail: 'solid', railing: '#dcd3c0', roof: 'hip', tiles: '#a2553c', chimneys: 2, ac: 0.4 },
  // The northern half of the flats by the court; the other half is in karev.ts
  w1047270029: { floors: 5, low: 3.4, tall: 2.8, wall: '#cdc2ac', plinth: '#a39b8c', trim: '#b5a98f', frame: '#eceae4', front: [65, 245], up: ['=wBGww', '=wBGww', '=wBKww'], ground: '=SESDS', shops: '=oxqox', bays: [[3, 3.6, 3, 3, 3], [3, 3.6, 3, 3, 3], [3, 3.6, 3, 3, 3], [3, 3.6, 3, 3, 3], [3, 3.6, 3, 3, 3]], rail: 'bars', railing: '#b9b4a8', side: '.', yard: 'w.w', roof: 'hip', tiles: '#7d5242', rise: 1.6, chimneys: 3, ac: 0.35 },
};

/** The middle of each measured crossing: walkers head for them, and the kerb is low there. */
export const ZEBRA_AT = ZEBRAS.map(([a, b, c, d]): Pt => [(a + c) / 2, (b + d) / 2]);
/** The bars of those crossings: x0, y0, x1, y1 each, 3 m long, square to the way people walk. The drawn centre and what lies around it are painted by different hands. */
export const zebraBars = (centre: boolean) => ZEBRAS.filter(([a, b, c, d]) => { const x = (a + c) / 2, y = (b + d) / 2; return (x > -368 && x < 176 && y > -350 && y < 160) === centre; }).flatMap(([a, b, c, d]) => {
  const l = Math.hypot(c - a, d - b), u = (c - a) / l, v = (d - b) / l, n = Math.max(2, Math.floor((l - 0.5) / 0.95)); return Array.from({ length: n }, (_, i): [number, number, number, number] => { const s = l / 2 + (i - (n - 1) / 2) * 0.95, x = a + u * s, y = b + v * s; return [x + v * 1.5, y - u * 1.5, x - v * 1.5, y + u * 1.5]; });
});
