/**
 * What every house around the park looks like, one description per building, by its OpenStreetMap way id.
 * Where each of these comes from (a photo, a listing, or a guess) is in art/town-notes.md.
 * src/three/facade.ts turns a description into walls; art/town.py takes heights, colours and roofs from here.
 */
import { CENTRE_LOOKS, CENTRE_NAMES } from './centre-looks.js';
import { WEST_CROSSINGS } from './vlahov.js';
import type { BuildingStyle, Pt } from './world.js';

/**
 * Walls are written as letters, one per bay, repeated along the wall; "=" in front: exactly these bays.
 *   .  bare wall         w  window            W  wide window       s  small window      t  tall narrow window
 *   d  French door       B  balcony           L  loggia            G  glazed-in balcony R  ribbon of windows
 *   O  office glass      a  arch with a loggia behind             C  glazed in from wall to wall
 *   U  open concrete frame, never finished
 *   K  loggia closed by whoever lives there       H  loggia that stands out from the wall, open or closed, with a roof a step higher
 * and on the ground floor
 *   S  shop window       E  glass door        D  front door        g  garage
 *   A  shop under a round arch                V  roller shutter    P  open stairway
 */
export interface Look {
  floors: number;
  /** Height of the ground floor and of the others, and how wide a bay is, in metres. */
  low?: number; tall?: number; bay?: number;
  wall: string; /** ground floor, if it has another colour */ base?: string; plinth?: string; trim?: string; frame?: string;
  /** Sides that count as the front: 0 north, 90 east, 180 south, 270 west. The others get side and yard. */
  front?: number[];
  up: string | string[]; ground: string; side?: string; yard?: string;
  /** Balconies: bars, a solid parapet, curly iron, stone balusters or milky glass in a frame; and its colour. */
  rail?: 'bars' | 'solid' | 'curly' | 'stone' | 'glass'; railing?: string;
  /** A terrace on the flat roof, with a railing in this colour. */
  terrace?: string; /** the terrace has its railing only on the walls that look this way */ rails?: number[];
  /** Slabs of stone in this colour on the ground floor. */ clad?: string;
  /** Columns in this colour between the bays. */
  pillars?: string;
  /** How wide the bays of the front are compared with each other, ground floor first; without it all are the same. */
  bays?: (number[] | undefined)[];
  /** Colours of the ground floor bay by bay, null: the usual one. */ paint?: (string | null)[];
  /** Where the shop windows begin, in metres. The plinth then leaves the doors free, and below 0.2 there is none. */ sill?: number;
  /** Colour of the walls inside a loggia. */ inner?: string;
  /** What stands behind a terrace: a floor set back, and if there is one, the tin roof over the terrace and the cloth that hangs from it. */
  behind?: { wall: string; roof?: string; cloth?: string };
  /** The edge of a flat roof, if it is not in the colour of the trim. */ eaves?: string;
  roof: 'hip' | 'gable' | 'flat'; tiles: string; /** metres from the eaves to the ridge */ rise?: number; chimneys?: number;
  /** A smaller floor on top, set back from the edge. */
  top?: { back: number; wall: string; up: string; roof: 'hip' | 'gable' | 'flat'; tiles: string };
  /** A round metal shell over the back two thirds of a flat roof, in this colour. */
  vault?: string;
  /** What is behind the shop windows: c clothes, m groceries, p pharmacy, o office, k café, b bakery, e appliances, a sound and light, u children, h shoes, g glasses, j jewellery, i computers, y exchange, q cosmetics, t textiles and household, x closed. With "=" in front: one letter for every bay. */
  /** What is different on one of the fronts, by heading. */ faces?: Record<number, Partial<Pick<Look, 'ground' | 'shops' | 'paint' | 'pillars' | 'fascia' | 'base'>>>;
  /** A flat band over the shop windows, one colour or one for every bay. */ fascia?: string | string[];
  shops?: string; /** one colour for some of the shops, or one for every bay, null: none */ awning?: string | (string | null)[]; /** share of windows with an air conditioner */ ac?: number;
}

const BRICK = '#a8492f', RUST = '#b5583a', GREY = '#8f8f8c', MAROON = '#5e1f27';

const YELLOW: Look = { floors: 6, low: 4.2, tall: 3, bay: 3.4, wall: '#e6cf92', base: '#55585e', plinth: '#3f4147', trim: '#6d7077', frame: '#f1f0ec', front: [90, 180, 135, 45, 0], up: ['OOOO', 'WBwL', 'WBwL', 'WBwL', 'WLwB'], ground: 'SSES', side: 'w.wL', yard: 'S.gS', rail: 'curly', railing: '#6b7178', pillars: '#777b84', roof: 'flat', tiles: '#b9bbbb', top: { back: 1.6, wall: '#e6cf92', up: 'WdW', roof: 'flat', tiles: '#c3c5c5' }, shops: 'ceokpe', ac: 0.4 };
// Bays go from left to right as seen from the roundabout, that is from east to west
const SLAB: Look = { floors: 5, low: 3, tall: 2.85, bay: 3.2, wall: '#d8d6d0', plinth: '#8b867c', trim: '#b5b1a8', frame: '#eceae4', front: [0, 180], up: 'KH', ground: 'KH', side: '..s..', yard: '.', rail: 'bars', railing: '#dddbd5', eaves: '#4a2f2b', roof: 'flat', tiles: '#8d8474', chimneys: 3, ac: 0.25 };
const THREE = (wall: string, base: string, up: string, roof: Look['roof'] = 'gable'): Look => ({ floors: 3, low: 3.6, tall: 2.95, wall, base, plinth: '#7d776d', trim: '#d9d1bf', frame: '#efece5', front: [90], up, ground: 'SESS', side: 'w.w', yard: 'w.B', rail: 'bars', railing: '#5a5d61', roof, tiles: BRICK, rise: 2.6, chimneys: 3, shops: 'ckmb', awning: '#9c2f2c', ac: 0.35 });
const HOUSE = (wall: string, floors: number, up: string | string[], ground: string, more: Partial<Look> = {}): Look => ({ floors, low: 3.1, tall: 2.9, wall, plinth: '#8a8378', trim: '#e4dcca', frame: '#f0ede6', front: [270], up, ground, side: 'w.w', yard: 'w.w', rail: 'bars', railing: '#4e4f52', roof: 'hip', tiles: BRICK, chimneys: 1, shops: 'cxmo', ac: 0.25, ...more });

export const LOOKS: Record<string, Look> = {
  ...CENTRE_LOOKS,
  // The grill at the car park: an open wooden front under an awning; behind it a low house with red tiles. Further along the lane the
  // pizza place with its gable of brown planks. Seen from Маршал Тито (June 2026) and from above
  'skara-stole': { floors: 1, low: 2.9, bay: 2.8, wall: '#7d4334', plinth: '#5f3a2c', trim: '#a8604a', frame: '#5a3022', front: [350], up: '.', ground: '=SES', side: '.', yard: '.', roof: 'hip', tiles: '#a8402f', rise: 0.9, chimneys: 0, shops: '=kkk', awning: '#d8d0bc', ac: 0 },
  'w1046995303': { floors: 1, low: 2.8, bay: 3.2, wall: '#e2dbcd', plinth: '#8f8a80', trim: '#c9c4b8', frame: '#6a4a38', front: [8], up: '.', ground: 'w.w', side: 'w.', yard: 'wDw', roof: 'hip', tiles: '#b0604a', rise: 1.5, chimneys: 1, ac: 0.3 },
  'w1046995305': { floors: 1, low: 3, bay: 3, wall: '#8a4a36', plinth: '#6f5244', trim: '#a5684e', frame: '#5a3022', front: [0], up: '.', ground: '=SES', side: 'w..', yard: '.', roof: 'gable', tiles: '#b5644a', rise: 1.7, chimneys: 1, shops: '=kkk', ac: 0.2 },
  // The corner house: an insurance and a money shop under brown balconies
  'w852053041': { floors: 3, low: 3.5, tall: 2.95, bay: 3.4, wall: '#e6e2d6', plinth: '#a5a199', trim: '#d9d5c9', frame: '#8a6a48', front: [82], up: 'BB', ground: '=SS', side: '.', yard: 'w.', rail: 'bars', railing: '#6a4034', roof: 'gable', tiles: '#9c5a44', chimneys: 1, shops: '=oo', paint: ['#d9dcdd', '#f2f0ec'], ac: 0.2 },
  'w852053043': { floors: 1, low: 3.1, bay: 3, wall: '#eeede8', plinth: '#a5a199', trim: '#f4f2ee', frame: '#e9e6de', front: [17], up: '.', ground: 'SES', side: 'S', yard: '.', roof: 'flat', tiles: '#b9bbb8', chimneys: 0, shops: 'gc', ac: 0.4 },
  // The arcade under the shopping centre and the storeys over the cafés: seen, not in OpenStreetMap
  'gtc-podium': { floors: 1, low: 3.9, bay: 3.3, wall: '#eceae4', plinth: '#8f8a80', trim: '#f4f2ee', frame: '#5b5e62', front: [90, 0, 180, 270], up: '.', ground: 'SSES', side: 'SES', yard: 'SES', roof: 'flat', tiles: '#b5afa2', shops: '=cccokctjcccccgc', ac: 0.3, faces: { 0: { ground: '=.' } } }, // from south to north, one letter a bay
  // Further north the shops stand forward on a low wall: Verona, Lumière and its gowns, the insurance, the jeweller, smikki; the covered way goes round the corner
  'gtc-north': { floors: 1, low: 3.75, bay: 2.95, wall: '#eceae4', trim: '#f4f2ee', frame: '#d9dadb', front: [90], up: '.', ground: '=SEEEES', side: '.', yard: '.', roof: 'flat', tiles: '#a9a294', eaves: '#7d6a5c', chimneys: 0, shops: '=xccojq', ac: 0.2, faces: { 0: { ground: '=SS', shops: '=cc' } } },
  'gtc-south': { floors: 1, low: 3.9, bay: 3.3, wall: '#eceae4', plinth: '#8f8a80', trim: '#f4f2ee', frame: '#5b5e62', front: [90], up: '.', ground: '=SS', side: '.', yard: '.', roof: 'flat', tiles: '#b5afa2', terrace: '#f2f0ea', shops: '=cc', ac: 0, faces: { 180: { ground: '=.WW......', shops: '=xxxxxxxxx' } } }, // around the corner; its roof is a terrace
  // The low row under the gallery, from south to north: phones, travel, then the stairs up, a money changer, motorcycles; most of the goods are guessed
  'gtc-front-s': { floors: 1, low: 2.85, bay: 3.28, wall: '#eceae4', plinth: '#8f8a80', trim: '#f4f2ee', frame: '#4b4e52', front: [90], up: '.', ground: '=SSSSSSS', side: 'S', yard: '.', roof: 'flat', tiles: '#b5afa2', terrace: '#f2f0ea', rails: [], chimneys: 0, shops: '=iiooxox', ac: 0.2 },
  'gtc-front-n': { floors: 1, low: 2.85, bay: 3.28, wall: '#eceae4', plinth: '#8f8a80', trim: '#f4f2ee', frame: '#4b4e52', front: [90], up: '.', ground: '=SSSSSSS', side: 'S', yard: '.', roof: 'flat', tiles: '#b5afa2', terrace: '#f2f0ea', rails: [], chimneys: 0, shops: '=xxioxco', ac: 0.2 },
  // The sports shop under the terrace, between the covered way and the mall: dark windows to the car park and to the mall; seen
  'gtc-sport': { floors: 1, low: 3.85, bay: 3.07, wall: '#eceae4', trim: '#f4f2ee', frame: '#4b4e52', front: [180], up: '.', ground: '=..SSSSS', side: '.', yard: '.', roof: 'flat', tiles: '#b5afa2', terrace: '#f2f0ea', rails: [0, 90], chimneys: 0, shops: '=ccchhhh', ac: 0, faces: { 0: { ground: '=SS.....', shops: '=hhhhhhh' }, 90: { ground: '=S..', shops: '=hhh' } } },
  'gtc-wing': { floors: 1, low: 3, bay: 3.3, wall: '#eceae4', plinth: '#8f8a80', trim: '#f4f2ee', frame: '#5b5e62', front: [270, 0, 180, 90], up: '.', ground: 'SSES', side: 'SES', yard: 'SES', roof: 'flat', tiles: '#b5afa2', terrace: '#f2f0ea', shops: 'cexoc', ac: 0.3 },
  // In front of the towers from north to south: shops under a terrace with a black roof, the glass storey over the cafés, a grey block with dark tin at its roof. Seen from the street in 2026 and on the square in 2017
  'towers-annex': { floors: 1, low: 3.6, bay: 3.1, wall: '#dedbd2', base: '#3d3a38', plinth: '#8f8a80', trim: '#cfcbc0', frame: '#e9e7e1', front: [90, 0], up: '.', ground: 'SSESSS', side: '.', yard: '.', roof: 'flat', tiles: '#a9a59b', terrace: '#c9c5ba', shops: 'kkkkkk', chimneys: 0, ac: 0.2, faces: { 90: { ground: '=SSESSSES', shops: '=kkkkppex' }, 0: { ground: '=ESS', shops: '=eee' } } },
  'towers-mid': { floors: 2, low: 3.1, tall: 2.8, bay: 3.2, wall: '#e6e2d8', base: '#3a2c26', plinth: '#8f8a80', trim: '#8a3a34', frame: '#f2f0ea', front: [90], up: 'OOOO', ground: 'SSESSS', side: 'WW', yard: 'WW', roof: 'flat', tiles: '#a5483c', shops: 'kkkkkk', chimneys: 1, ac: 0.1 },
  'towers-south': { floors: 2, low: 3.2, tall: 2.9, bay: 3.4, wall: '#dcdbd6', base: '#3b3d40', plinth: '#8f8f8a', trim: '#b9bab6', frame: '#3b3e42', front: [90, 0], up: ['WOOW'], ground: 'SSESS', side: 'WW', yard: 'WW', eaves: '#4a4e54', roof: 'flat', tiles: '#9a4438', shops: 'kkkkk', chimneys: 1, ac: 0.3 },
  /* ---- around Prolet ---- */
  'w849619316': HOUSE('#ddd6c8', 2, 'wBw', 'wDw', { front: [270, 0], tiles: RUST }),
  // The old villa with the arched loggia, its low annex with skylights, and a shed to the street
  'villa': { floors: 2, low: 3.6, tall: 3.6, bay: 2.7, wall: '#eee9dc', plinth: '#a39a8a', trim: '#d6cbb4', frame: '#7a5a3e', front: [180, 270], up: 'aaaw', ground: 'www', side: 'w.w', yard: 'w.w', roof: 'hip', tiles: '#b0502f', rise: 3.1, chimneys: 4, ac: 0.1 },
  // Offices of the tax administration: wide windows with curtains over brown panels, between white columns
  'villa-pavilion': { floors: 1, low: 3.7, bay: 3.4, wall: '#efece4', plinth: '#c9c5ba', trim: '#f6f4ee', frame: '#f4f3ef', front: [90], up: '.', ground: '=.WWWWWD', side: 'W.', roof: 'flat', tiles: '#a19d94', pillars: '#f6f4ee', ac: 0.7 },
  'villa-annex': { floors: 1, low: 3.2, wall: '#ddd5c4', plinth: '#8d867a', frame: '#e9e6de', front: [180, 90], up: '.', ground: 'WEW', side: 'W.', roof: 'flat', tiles: '#a19d94' },
  'villa-north': { floors: 2, low: 3.1, tall: 3, bay: 3, wall: '#e3d8d0', plinth: '#a39a8a', trim: '#8f4a3e', frame: '#f2f0ea', front: [0, 90], up: 'w.ww', ground: '.w.D', side: 'w.w', yard: 'w', roof: 'gable', tiles: '#9298ab', rise: 1.6, ac: 0.4 },
  'villa-shed': { floors: 1, low: 3, wall: '#d2c8b4', plinth: '#8d867a', frame: '#e9e6de', front: [0, 270], up: '.', ground: 'w.D', side: '.w', roof: 'gable', tiles: '#a05038', rise: 1.5 },
  // The apartment house on the boulevard: long solid parapets, some of them glazed in, a set-back top floor
  'w849622322': HOUSE('#f0eee8', 2, 'WBW', 'SES', { front: [270, 180], tiles: '#ad4a2c', roof: 'gable', rise: 2.5, awning: '#a8322c', shops: 'ox' }),
  'w853300193': { floors: 5, low: 3.3, tall: 2.85, bay: 3.2, wall: '#cfc6b3', plinth: '#8b8475', trim: '#e2dccd', frame: '#eceae3', front: [180], up: 'BBwBBw', ground: 'SWESWW', side: '.s.', yard: 'wBwwsw', rail: 'solid', railing: '#e4dfd1', roof: 'flat', tiles: GREY, chimneys: 4, top: { back: 2, wall: '#d8d0be', up: 'dWdW', roof: 'gable', tiles: '#6b8a78' }, shops: 'oxck', ac: 0.4 },
  'w853300194': { floors: 5, low: 3.3, tall: 2.85, bay: 3.5, wall: '#d6cebc', plinth: '#8b8475', trim: '#e2dccd', frame: '#eceae3', front: [180], up: ['BGWWBB', 'BBWWBG', 'GBWWBB', 'BBWWBB'], ground: 'WSEWSW', side: '...s', yard: 'wGwwBw', rail: 'solid', railing: '#e7e2d6', roof: 'flat', tiles: GREY, chimneys: 5, top: { back: 2, wall: '#ddd6c6', up: 'WdWd', roof: 'gable', tiles: '#a5492f' }, shops: 'xock', ac: 0.4 },
  // Два Другара on the corner, white with a long red roof
  'w849618321': { floors: 2, low: 3.5, tall: 3, bay: 3.3, wall: '#f0ede6', plinth: '#7b3b30', trim: '#e6dfd0', frame: '#6d4630', front: [180, 90], up: 'wLWwwd', ground: 'SSESWS', side: 'w.w', yard: 'w.B', rail: 'bars', railing: '#eae6da', roof: 'gable', tiles: '#b24d2d', rise: 2.3, chimneys: 2, shops: '=kkkkok', awning: '#a5302b', ac: 0.3 },
  // Војни Отсек: long and low, peeling ochre render between dark red steel columns, a black flat roof
  'w849618319': { floors: 2, low: 3.4, tall: 3.2, bay: 3.4, wall: '#d6c094', plinth: '#8f887a', trim: '#cfc3a6', frame: '#d9d4c6', front: [0, 180, 270], up: 'RRRR', ground: 'RRRRDR', side: '..w', roof: 'flat', tiles: '#2b2b2d', pillars: '#6b2226', chimneys: 2, shops: 'o', ac: 0.35 },

  /* ---- the west bank, ул. Маршал Тито ---- */
  'post-north': { floors: 3, low: 3.5, tall: 3.3, bay: 3.2, wall: '#ebe6da', plinth: '#5e2b30', trim: MAROON, frame: '#4c4a4a', front: [90, 0, 180], up: 'RRRR', ground: 'RRER', side: '.R.', roof: 'gable', tiles: '#a03a42', rise: 2, shops: 'o', ac: 0.45 },
  'post-south': { floors: 1, low: 4.2, bay: 3.2, wall: '#ece7db', plinth: '#8c8577', trim: MAROON, frame: '#4c4a4a', front: [90, 180], up: '.', ground: 'RSESR', side: 'w.', roof: 'hip', tiles: '#a03a42', rise: 2.4, shops: 'o', ac: 0.3 },
  'w37879844': { floors: 3, low: 3.4, tall: 3.2, bay: 3.2, wall: '#ece8de', plinth: '#8c8577', trim: '#d5cfc1', frame: '#4c4a4a', front: [180, 0], up: 'tt.tt', ground: 'tt.tE', side: '.w.', roof: 'gable', tiles: '#a03a42', rise: 2.6, chimneys: 0, ac: 0.4 },
  'w223164467': { ...YELLOW, shops: 'o' }, 'w874436328': { ...YELLOW, shops: 'ceoc', faces: { 180: { ground: 'SSE', shops: 'h' } } }, 'w874436325': { ...YELLOW, wall: '#d9a65e', base: '#9a4a34', trim: '#9a4a34', pillars: '#9a4a34', frame: '#efece5', up: ['OOOO', 'wLwW'], ground: 'SSES', shops: 'eeee', tiles: '#a9a69d', top: { back: 1.6, wall: '#9a4a34', up: 'WdW', roof: 'flat', tiles: '#c3c5c5' } }, 'w874436326': { ...YELLOW, wall: '#e6dcc4', ground: 'SSESESSES', shops: '=kkuohhhcc' }, 'w874436327': { ...YELLOW, shops: 'kmoce' },
  // A wooden kiosk with posters, and garages behind it
  'w852053040': { floors: 1, low: 2.9, wall: '#6b4a34', trim: '#4a3426', front: [90, 180], up: '.', ground: '=Sggg', side: '.', roof: 'gable', tiles: '#5a3a2c', rise: 0.8, shops: '=oxxx' },
  // Bays from left to right are from south to north here
  'w852051473': { ...THREE('#d9b978', '#8e7f68', 'BWwB', 'flat'), front: [180], ground: 'wDwS', side: '.', shops: 'c' },
  'w223164463': { ...THREE('#a8593c', '#e4ddcd', 'BWWB'), ground: '=SSSDDSS', shops: '=kkexxcc', trim: '#a29d92' },
  'w223164464': { ...THREE('#c4a888', '#4a4642', '=wBOBw'), floors: 4, ground: '=SSESS', shops: '=xoocc', rail: 'solid', railing: '#a8907a', tiles: BRICK, chimneys: 5 },
  'optika': { floors: 1, low: 3.2, wall: '#e4ddcd', plinth: '#8a8378', trim: '#d9d1bf', frame: '#efece5', front: [90], up: '.', ground: '=SE', side: '.', roof: 'gable', tiles: BRICK, rise: 1.2, shops: 'p' },

  /* ---- ул. Тодосија Паунов, across from the park ---- */
  'w853817517': HOUSE('#d9b468', 3, '=BBB', '=SES', { low: 3.4, rail: 'solid', railing: '#c9a45c', shops: '=cxy', tiles: RUST, awning: '#efece4' }),
  'w853817516': HOUSE('#efede6', 3, '=BBB', '=SSE', { low: 3.4, trim: '#8a3a34', rail: 'solid', railing: '#efede6', shops: '=ucc', awning: '#d9546a' }),
  'w851883873': HOUSE('#e2e1dc', 2, '=BwBB', '=SSSD', { front: [270], shops: '=hhhx' }),
  'w851883872': HOUSE('#dfddd6', 3, '=LLL', '=SES', { front: [270], trim: '#b5684a', railing: '#b5684a', shops: '=ccc', awning: '#efece4' }),
  'w1046622825': HOUSE('#dcd6c8', 2, 'wBw', 'wDg', { front: [90] }),
  'w1046622824': HOUSE('#e6d9c0', 3, 'BWwB', 'gDww', { front: [90], tiles: '#a83c40' }),
  'w1046622823': HOUSE('#d6c4a4', 2, 'BWG', 'wDg', { front: [90] }),
  'w1046622822': HOUSE('#efece4', 2, 'wBw', 'gDw', { front: [90] }),
  'w1046622821': HOUSE('#dccfae', 3, 'BWwB', 'gDww', { front: [90], chimneys: 2 }),
  'w1046622820': HOUSE('#cfae93', 2, 'wBw', 'wDg', { front: [0] }),

  // The row on the pavement, from ул. АСНОМ south, as seen on the walk. Bays go from left to right, that is from north to south
  'row-1': { floors: 1, low: 2.7, wall: '#e9e6df', plinth: '#6b5038', trim: '#6b3a2a', frame: '#efece5', front: [270, 0], up: '.', ground: '=S', side: '.', roof: 'gable', tiles: '#7a2420', rise: 0.8, shops: 'c' },
  'row-2': HOUSE('#a8593c', 4, '=BwB', '=SEE', { low: 3.4, trim: '#c9c0b0', rail: 'curly', railing: '#3b3c3f', shops: '=ocx', tiles: '#8a4a38' }),
  'row-3': HOUSE('#e6d5b0', 4, '=wBBB', '=DSES', { low: 3.4, base: '#c9b591', trim: '#d9cba8', rail: 'solid', railing: '#a8604a', shops: '=xccc', tiles: RUST, ac: 0.35 }),
  'row-4': HOUSE('#d8a95c', 3, '=BBBB', '=SESS', { low: 3.4, trim: '#c9b58a', railing: '#8f9499', shops: '=qqcj', roof: 'flat', tiles: '#a19d94', awning: '#b89a62', ac: 0.7 }),
  'row-5': HOUSE('#d9b068', 3, ['=CC', '=BB'], '=SES', { low: 3.4, trim: '#efece4', rail: 'solid', railing: '#efece4', shops: '=ccc', tiles: '#a65436', ac: 0.4 }),
  'row-6': HOUSE('#dcc7a0', 3, '=CC', '=SD', { low: 3.4, frame: '#8a5a38', trim: '#c9b58a', shops: '=xx', roof: 'gable', tiles: '#8a4a38' }),
  'row-7': HOUSE('#a5583e', 3, '=UUUUU', '=SSEDS', { low: 3.6, tall: 3.1, base: '#d9d5ca', trim: '#a29d92', railing: '#a29d92', shops: '=ttpxq', roof: 'flat', tiles: '#8f8b82', awning: '#2f6b46', chimneys: 0, ac: 0 }),
  'row-8': HOUSE('#dedad0', 3, '=BBBBB', '=SSVDS', { low: 3.4, trim: '#cfcabd', rail: 'glass', railing: '#3f8a58', shops: '=cgxxi', roof: 'flat', tiles: '#3f6a6a', awning: '#efece4', ac: 0.35 }),
  'row-9': HOUSE('#e6e4de', 3, ['=BBBBB', '=wBBwG'], '=SESPS', { low: 3.4, base: '#8d8f8f', trim: '#cfcdc6', rail: 'curly', railing: '#4a4d52', shops: '=uucxa', clad: '#8b8d8e', roof: 'flat', tiles: '#dcdcd8', ac: 0.35 }),
  'row-10': { floors: 1, low: 3.5, wall: '#e4dfd2', plinth: '#8a8378', trim: '#d9d1bf', frame: '#efece5', front: [270, 225], up: '.', ground: '=ESS.', side: 'w.', roof: 'flat', tiles: '#b9b2a4', terrace: '#6b4630', shops: '=occc' },

  // Across from the culture centre, from ул. АСНОМ north. Here the first letter of a wall is its northern end, too
  'kej-1': HOUSE('#c9b394', 3, '=BwBB', '=SSES', { low: 3.5, front: [240], trim: '#d6c4a6', rail: 'stone', railing: '#d3bf9e', roof: 'gable', rise: 3, tiles: '#96492f', shops: '=ccce', awning: '#f3f1ea', side: 'w.w', ac: 0.4 }),
  // Up ул. АСНОМ behind it: grey render that was never painted, long balconies full of flowers
  'asnom-1': HOUSE('#a89c86', 3, 'BBwB', 'wDww', { front: [180, 270], trim: '#8f8472', rail: 'bars', railing: '#8a3a2c', roof: 'gable', rise: 2.2, tiles: '#4b4a48', chimneys: 2, ac: 0.2 }),
  // PODIUM, white bricks; NEXTGEN, grey stone and black glass. From here to quay-18 seen house by house in June 2026
  'kej-2': { floors: 1, low: 3.4, wall: '#c9b9a0', plinth: '#8a8378', trim: '#d9d5ca', frame: '#e8e8e6', front: [240], up: '.', ground: '=.SE..', bays: [[0.55, 2.1, 0.85, 0.45, 0.8]], paint: ['#eceae5', '#eceae5', '#eceae5', '#eceae5', null], sill: 0.12, side: '.', roof: 'flat', tiles: '#b9b2a4', terrace: '#8f8d88', behind: { wall: '#c9b9a0', roof: '#6b665e' }, shops: '=x' },
  'kej-8': { floors: 1, low: 3.5, wall: '#cfc9bf', trim: '#8d8f92', frame: '#26282c', front: [240], up: '.', ground: '=.SE.S.E.', bays: [[0.4, 1.5, 0.9, 0.4, 0.65, 0.45, 0.75, 0.4]], sill: 0.3, plinth: '#c2bcb2', side: '.', roof: 'flat', tiles: '#b9b2a4', terrace: '#dcdcd8', rail: 'curly', behind: { wall: '#cfc9bf', roof: '#4a4c50' }, shops: '=oooooxxx' },
  'kej-3': HOUSE('#dfe1e2', 2, '=BW.', '=.ESS.SSE.', { low: 3.4, front: [240], base: '#cdc5b8', sill: 0.3, plinth: '#c2bcb2', bays: [[0.5, 0.75, 1.1, 1.2, 1.3, 1.2, 1.25, 0.8, 0.5], [4.5, 2.2, 2.6]], rail: 'curly', railing: '#e6e4dc', tiles: '#4a4541', rise: 1.6, shops: '=c', awning: [null, '#e9e4d6', '#e9e4d6', '#e9e4d6', null, '#4f86c9', '#4f86c9', '#4f86c9', null], ac: 0.9 }),
  'kej-4': HOUSE('#e4e1d9', 3, ['=BBB', '=wBww'], '=.A.A.', { low: 3.5, front: [240], base: '#7b7066', sill: 0.45, plinth: '#a39c92', bays: [[0.9, 3.75, 1.1, 3.8, 0.85], undefined, [1.6, 3.6, 2.1, 2.1]], trim: '#e6e0d2', rail: 'stone', railing: '#efeae0', shops: '=xuxcx', tiles: '#7a4a3a', chimneys: 2, ac: 0.6 }),
  // Its northern end: only the terrace above the computer shop
  'kej-9': { floors: 1, low: 3.5, wall: '#7b7066', plinth: '#a39c92', trim: '#efeae0', frame: '#efece5', front: [240], up: '.', ground: '=.A.D', bays: [[0.45, 3.05, 0.35, 1.3]], sill: 0.45, side: '.', roof: 'flat', tiles: '#b9b2a4', terrace: '#efeae0', rail: 'stone', behind: { wall: '#d9d2c4', roof: '#a5583e' }, shops: '=xixx' },
  'kej-5': { floors: 1, low: 3.4, wall: '#cfc8ba', plinth: '#c9c6c0', trim: '#e2ded4', frame: '#e8e8e6', front: [240], up: '.', ground: '=D.SES.', bays: [[1.1, 0.3, 1.05, 0.95, 1.1, 1]], sill: 0.36, side: '.', roof: 'flat', tiles: '#8f8b82', terrace: '#2f6b46', rail: 'glass', behind: { wall: '#cfc8ba', roof: '#5d6468', cloth: '#2f4a42' }, shops: '=xxtttx' },
  'kej-6': HOUSE('#a5593f', 2, '=B.W.', '=.SSE.w.', { low: 3.35, front: [240], base: '#cdbb98', sill: 0.12, bays: [[0.4, 1.25, 1.2, 0.85, 2.3, 1.6, 2.1], [4.6, 1.3, 2, 2]], trim: '#b5a585', rail: 'glass', railing: '#2f6b46', roof: 'flat', tiles: '#8f8b82', top: { back: 1.3, wall: '#a5593f', up: 'wBw', roof: 'gable', tiles: '#8a4a38' }, shops: '=u', ac: 1 }),
  'kej-7': { floors: 1, low: 3.35, wall: '#343949', clad: '#343949', trim: '#c9c5bb', frame: '#d5d7d9', front: [240], up: '.', ground: '=.D.SE.', bays: [[0.15, 1.75, 0.35, 2, 0.9, 0.5]], sill: 0.15, side: '.', roof: 'flat', tiles: '#8f8b82', terrace: '#dcdcd4', rail: 'curly', behind: { wall: '#a5694a', roof: '#8a5a3c', cloth: '#24423a' }, shops: '=m', awning: [null, null, null, '#ece6d8', '#ece6d8', null] },

  /* ---- south of the boulevard ---- */
  'w863355117': { ...SLAB, up: '=KHwHK', ground: '=KHDHK', side: '...', eaves: '#3f4a46', tiles: '#5f8f87', chimneys: 2 },
  'w863355116': { ...SLAB, wall: '#d3cec4', base: '#c9ab88', up: '=HKwHKH', ground: '=KEDHKK', shops: 'o' },
  'w849618317': { ...SLAB, wall: '#d3cec4', base: '#c9ab88', up: '=KHwKHK', ground: '=KKDKHK' },
  'w849618318': { floors: 5, low: 3.8, tall: 2.9, bay: 3.4, wall: '#d8bda4', base: '#8f7a68', plinth: '#5a4c44', trim: '#eadfce', frame: '#efeae0', front: [270, 180], up: ['WBBW', 'WBBW', 'wBBw', 'wBBw'], ground: 'SSES', side: 'w.w', yard: 'w.w', rail: 'bars', railing: '#4a4b4e', roof: 'hip', tiles: '#5f3c2c', rise: 3.4, chimneys: 2, shops: 'kkb', awning: '#a5302b', ac: 0.4 },
  'row-12': { floors: 1, low: 3.1, wall: '#efede7', plinth: '#8a8378', trim: '#d9d1bf', frame: '#efece5', front: [225], up: '.', ground: '=SE', side: '.', roof: 'flat', tiles: '#b9b2a4', rail: 'curly', terrace: '#2f3033', shops: 'o' },
  'w852095556': HOUSE('#efede7', 3, 'BWB', '=ES', { front: [225], shops: '=cc', roof: 'gable', rail: 'curly', railing: '#2f3033', awning: '#efece4' }),
  'w853817514': HOUSE('#efede8', 2, '=BB', '=SE', { front: [225], shops: '=cc' }),
  'w853817513': HOUSE('#bdbab2', 3, 'BBB', '=SES', { front: [225], shops: '=ccc' }),
  'w853817512': HOUSE('#e4e3de', 2, 'BwB', '=ESSS', { front: [225, 135], shops: '=pccx', tiles: RUST, awning: '#8f9396' }),
  // Further down, both sides: houses on the photos of 2021 and 2022, shops as in the street pictures of June 2026
  'w853817511': HOUSE('#eeece6', 2, 'BwB', 'SDg', { front: [225], shops: 'c', rail: 'curly', railing: '#26282b', roof: 'gable', tiles: RUST, ac: 0.5 }),
  'w853817515': HOUSE('#ece9e2', 3, 'BBW', 'SES', { front: [225], shops: 'hcc', rail: 'curly', railing: '#26282b', awning: '#d8b62e' }),
  'w853817509': HOUSE('#f2f1ed', 2, 'BWB', 'SES', { front: [225], shops: 'xxc', rail: 'solid', railing: '#f4f3ef', roof: 'gable', awning: '#4a4d50' }),
  'w853817510': HOUSE('#efede8', 2, 'wwBBw', 'SESSV', { front: [225], shops: 'cccx', rail: 'bars', railing: '#c9ccce', tiles: RUST, awning: '#a9aaa8', ac: 0.4 }),
  'w853817507': HOUSE('#eae8e2', 2, 'wB', '=SEVS', { front: [225], plinth: '#5f4038', rail: 'solid', railing: '#eae8e2', shops: '=ccxx', ac: 0.4 }),
  'w853817508': HOUSE('#f1efea', 3, 'WW', 'SES', { front: [225], base: '#6b4a30', frame: '#b07f4c', shops: 'eo', roof: 'flat', tiles: GREY, awning: BRICK, ac: 0.6 }),
  // Never plastered; the shops below are bright
  'w853817506': HOUSE('#9a8472', 2, 'wdw', 'SES', { front: [225], base: '#efede8', trim: '#8f8a80', frame: '#5a3a28', shops: 'qtt', roof: 'flat', tiles: '#8d857a', awning: '#8a9aac', ac: 0.5 }),
  'w853817505': HOUSE('#e6dfcf', 2, 'wWw', 'SES', { front: [225, 135], base: '#f2f1ec', shops: 'tt', tiles: '#b5684a', awning: '#5f7a6c' }),
  'idnina': { floors: 1, low: 2.9, wall: '#d9b936', plinth: '#8a8378', trim: '#8f9396', frame: '#d9c04a', front: [225, 135], up: '.', ground: 'SE', side: 'w.', roof: 'flat', tiles: '#9b9f9f', shops: 't' },
  // Green Hub on ул. 22ри Октомври: the house itself is in src/three/greenhub.ts, this is for the map
  'w1046995284': HOUSE('#b3aba7', 3, 'BWWB', 'wEw', { low: 3.4, front: [180], side: '.', roof: 'gable', tiles: '#74493f', rail: 'solid', railing: '#b3aba7', trim: '#c6bfb9', chimneys: 1, shops: 'o', ac: 0 }),
  'w849618792': HOUSE('#d8cfbd', 2, 'wBw', 'wDw', { front: [45] }),
  'w849618790': HOUSE('#a9593c', 3, 'wBw', '.gD', { front: [45], trim: '#a29d92', railing: '#a29d92', roof: 'flat', tiles: '#99958b', chimneys: 0, ac: 0 }),
  'w849618791': HOUSE('#d9d2bf', 4, 'BwtwB', '=wwDwES', { front: [45], rail: 'solid', railing: '#d2cdbf', roof: 'hip', tiles: '#5b4a42', shops: 'o', chimneys: 3, ac: 0.4 }),
  // The police station: pinkish render, red-brown band under the roof
  'w849618789': { floors: 2, low: 3.9, tall: 3.4, bay: 3, wall: '#d9bfb0', plinth: '#a98f82', trim: '#9a6857', frame: '#e6e2da', front: [270, 0, 315, 225], up: 'WWW', ground: 'WWE', side: 'W.W', roof: 'hip', tiles: '#8a6354', rise: 1.6, shops: 'o', ac: 0.5 },
  'w849621044': { floors: 2, low: 3.3, tall: 3, wall: '#e5dcc6', plinth: '#8b7f6e', trim: '#5b4632', frame: '#6b4a30', front: [180, 270], up: 'wdw', ground: 'wDw', side: 'w.w', rail: 'bars', railing: '#5b4632', roof: 'hip', tiles: BRICK, rise: 2.6, chimneys: 2 },
};

const mix = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
/** For a house nobody has described: something usual for this town, always the same for the same spot. */
export function lookOf(id: string | undefined, style: BuildingStyle, p: Pt[]): Look {
  if (id && LOOKS[id]) return LOOKS[id];
  const n = p[0][0] * 3.7 + p[0][1] * 1.3, r = (k: number) => mix(n + k), pick = <V>(k: number, l: V[]) => l[Math.floor(r(k) * l.length)];
  if (style === 'shop') return { floors: 1, low: 3.3, wall: pick(1, ['#e4dccb', '#d3c19e', '#cfcac0']), front: [0, 90, 180, 270], up: '.', ground: pick(2, ['Dw', 'gD', 'wgw']), roof: pick(3, ['gable', 'gable', 'flat'] as const), tiles: pick(4, [BRICK, RUST, '#8a4a38']), rise: 1.2 };
  const raw = r(5) < 0.09; // one in eleven was never plastered
  return HOUSE(raw ? '#a9694a' : pick(1, ['#efeae0', '#e6d6b6', '#e0c39a', '#d9d8d0', '#ecdcc8', '#cdb79a', '#dcd9c4']), style === 'apartment' ? 3 : pick(2, [2, 2, 2, 3]), pick(3, ['wBw', 'BwB', 'WBw', 'wdw', 'BWB']), pick(4, ['wDw', 'gDw', 'wDg', 'wDw']), { front: [0, 90, 180, 270].slice(Math.floor(r(6) * 3)), tiles: pick(7, [BRICK, RUST, '#9a4630', '#a65436', '#8c4a3a']), roof: r(8) < 0.6 ? 'hip' : 'gable', frame: pick(9, ['#f0ede6', '#f0ede6', '#7a5438']), chimneys: 1 + Math.floor(r(10) * 2) });
}
export const heightOf = (l: Look) => (l.low ?? 3.1) + (l.floors - 1) * (l.tall ?? 2.9);

/** Names on the walls. x, y: a spot at the wall; the sign goes flat onto the nearest one. z: its lower edge. */
/** fg with commas: one colour after the other for the letters. script: handwriting. round: a round board, w across. down: the letters stand under each other. */
export interface Name { text: string; x: number; y: number; w: number; z: number; h?: number; bg: string; fg: string; script?: boolean; round?: boolean; down?: boolean }
export const NAMES: Name[] = [
  // The yellow block, from the roundabout north; seen, or listed where it says so
  { text: 'СПОРТИСИМО', x: -56.6, y: 49.5, w: 5, z: 3.45, bg: '#26282c', fg: '#e02b26' },
  { text: 'НОТАР', x: -55, y: 43.6, w: 1.6, z: 3.3, h: 0.5, bg: '#f0ede6', fg: '#26282c' },
  { text: 'SETEC', x: -54.2, y: 36.6, w: 6.4, z: 3.45, bg: '#1f4fa6', fg: '#ffffff' },
  { text: 'АПИДЕНТ', x: -54.2, y: 38, w: 3.6, z: 4.6, h: 0.55, bg: '#e6e2d8', fg: '#c62a26' }, // listed; a dentist's glazed first floor was seen
  { text: 'ДЕКОРДОМ', x: -53.1, y: 29.6, w: 4, z: 3.45, bg: '#f2f0ea', fg: '#8a2f2a' },
  { text: 'ЕДИНСТВО', x: -52.6, y: 25.5, w: 2.6, z: 3.45, h: 0.6, bg: '#efece4', fg: '#2a4f86' },
  { text: 'MEGASPORT', x: -52, y: 20.3, w: 5.4, z: 3.45, bg: '#f4f5f6', fg: '#2456a4' },
  { text: 'SMARTPRINT', x: -52, y: 19, w: 3.8, z: 4.7, h: 0.6, bg: '#f2f2f0', fg: '#2b5fae' },
  { text: 'ПРОСВЕТНО ДЕЛО', x: -51.2, y: 14.4, w: 4, z: 3.45, h: 0.6, bg: '#3a3c42', fg: '#d9b45a' }, // gold letters seen, the name is listed
  { text: 'NLB БАНКА', x: -50.8, y: 5.6, w: 8, z: 3.45, h: 0.75, bg: '#22124a', fg: '#ffffff' },
  { text: 'NLB', x: -54, y: 0, w: 2.6, z: 3.3, h: 0.75, bg: '#22124a', fg: '#ffffff' },
  { text: 'COOL & CUT', x: -58, y: 0.6, w: 4, z: 4.7, bg: '#161618', fg: '#f4f2ee' },
  // Along the boulevard to the west
  { text: 'САЛОН ЗА ЗАВЕСИ БРИЛИЈАНТ', x: -66.5, y: 56.5, w: 5, z: 7.05, h: 0.75, bg: '#5d6066', fg: '#f04a3c' }, { text: 'SPORT REALITY', x: -60.5, y: 54, w: 5, z: 3.4, h: 0.75, bg: '#1f7fd6', fg: '#ffffff' }, // seen
  { text: 'RIVERSOFT', x: -66, y: -3.3, w: 4, z: 3.1, h: 0.7, bg: '#1b222c', fg: '#35b6e8' }, // seen
  { text: 'ПЕКАРНИЦА ЈАЈА', x: -98, y: 59.3, w: 4.6, z: 3.45, h: 0.6, bg: '#f0ede6', fg: '#26282c' },
  { text: 'mat star', x: -110, y: 59.3, w: 4.6, z: 3.45, bg: '#f4f3ef', fg: '#2456a4' },
  { text: 'SWEET SENSATION', x: -122, y: 59.3, w: 5, z: 3.45, h: 0.65, bg: '#e79ab4', fg: '#ffffff', script: true },
  { text: 'NEPTUN', x: -134.5, y: 59.3, w: 6.6, z: 3.5, h: 1.05, bg: '#9a4a34', fg: '#1f56d0' }, { text: 'МИЧИ', x: -149, y: 59.3, w: 4.6, z: 3.9, h: 0.9, bg: '#f4f2ee', fg: '#e07a3a' }, // seen
  { text: '60 РАТИ', x: -149.4, y: 59.3, w: 5.8, z: 0.55, h: 2.1, bg: '#1f58b4', fg: '#ffffff' }, { text: 'ЕКСПЕРТИ', x: -142.6, y: 59.3, w: 5.8, z: 0.55, h: 2.1, bg: '#1f58b4', fg: '#ffffff' }, { text: 'НЕПТУН', x: -156, y: 59.3, w: 5, z: 0.55, h: 2.1, bg: '#1f58b4', fg: '#ffffff' }, // posters that cover its windows
  { text: 'АПТЕКА ЕУРОФАРМ', x: -128, y: 44.6, w: 4.6, z: 3.3, h: 0.6, bg: '#eef3ee', fg: '#178a48' }, // listed
  // The post office and the streets north of it
  { text: 'ПОШТА', x: -59, y: -25, w: 3.4, z: 3.2, h: 0.8, bg: '#f2c51d', fg: '#1d2f5c' },
  { text: 'МАКЕДОНСКИ ТЕЛЕКОМ', x: -60.5, y: -40, w: 6.4, z: 3.0, h: 0.5, bg: '#e2007a', fg: '#ffffff' }, // listed
  { text: 'TAVIP', x: -70.5, y: -71.6, w: 2.8, z: 2.9, h: 0.6, bg: '#1d6fb4', fg: '#ffffff' }, // listed
  { text: 'АДВОКАТ', x: -78, y: -62.9, w: 2.2, z: 2.3, h: 0.5, bg: '#e9e2cf', fg: '#1d1b18' }, // seen on the low offices behind the kiosk
  { text: 'Џинџер', x: -64.3, y: -95.4, w: 4.2, z: 2.85, h: 0.75, bg: '#efe9dc', fg: '#c62a26', script: true },
  { text: 'ANTARIAS  A1', x: -65.1, y: -100, w: 3.8, z: 2.85, bg: '#f4f3ef', fg: '#d6201c' },
  { text: 'INTERIERING', x: -66.4, y: -108.3, w: 4.8, z: 2.85, h: 0.65, bg: '#6b4a3a', fg: '#f3e6cb' },
  { text: 'ГОЛДЕН ФЕШН', x: -67.4, y: -114.2, w: 3.8, z: 2.85, h: 0.65, bg: '#1b1b1d', fg: '#d9b45a' },
  { text: 'ОПТИКА ФЛЕКС', x: -68.4, y: -120.3, w: 4.4, z: 2.6, h: 0.55, bg: '#f0f0ec', fg: '#1a5f9e' },
  { text: 'PACE GARDEN', x: -71.2, y: -128.6, w: 2.2, z: 2.2, h: 0.5, bg: '#2f5a3a', fg: '#f3e6cb' },
  { text: 'STUDIO IMAGE', x: -74.2, y: -139.6, w: 3.8, z: 2.85, h: 0.65, bg: '#1d1d20', fg: '#f0ede6' },
  // The boulevard, around Два Другара, and the houses south of Prolet
  { text: 'NIGONA-DENT', x: -5.4, y: 25, w: 2.6, z: 2.45, h: 0.5, bg: '#eef3f6', fg: '#1f7a9a' }, // listed
  { text: 'АВТОШКОЛА СПИД', x: -5, y: 56.1, w: 4.6, z: 2.9, h: 0.6, bg: '#1d1b1c', fg: '#e8402c' },
  { text: 'НОТАР', x: 45, y: 57, w: 2.6, z: 3.0, h: 0.55, bg: '#f0ede6', fg: '#26282c' }, // listed
  { text: 'ДВА ДРУГАРА', x: 59.2, y: 52.3, w: 6, z: 3.05, h: 0.7, bg: '#7f2a22', fg: '#ffe2a0' }, // listed
  { text: 'SIGAL', x: 59.8, y: 42.5, w: 4.2, z: 3.0, h: 0.85, bg: '#1f56b0', fg: '#ffffff' },
  { text: 'АДВОКАТ', x: 59.8, y: 42.5, w: 2.8, z: 4.2, h: 0.5, bg: '#f0ede6', fg: '#26282c' },
  { text: 'ФИЛИПОВ EXCHANGE', x: 86.6, y: 60.2, w: 3.8, z: 2.55, h: 0.7, bg: '#f0c62c', fg: '#1b1b1d' },
  { text: 'МЕНУВАЧНИЦА', x: 85.5, y: 56.7, w: 2.3, z: 2.1, h: 0.6, bg: '#f0c62c', fg: '#1b1b1d' }, // on the wall along the stairs
  { text: 'МИК', x: 92, y: 65.6, w: 2.6, z: 2.55, h: 0.6, bg: '#8d9194', fg: '#ffffff' }, // a grey sign was seen, the name is listed
  { text: 'ПЗУ ДР ЛЕНЧЕ', x: 89, y: 62.6, w: 2.4, z: 3.5, h: 0.5, bg: '#f0ece0', fg: '#a83228' }, // listed
  { text: 'АПТЕКА ЗЕГИН', x: 107, y: 82.2, w: 4, z: 2.55, h: 0.7, bg: '#f2c51d', fg: '#1f3f96' },
  { text: 'СУЗАНА', x: 110.6, y: 86.2, w: 3.4, z: 2.55, h: 0.65, bg: '#a82636', fg: '#ffffff' },
  { text: 'УНИ КОНЗУМ', x: 73.2, y: 111, w: 3.1, z: 2.35, h: 0.55, bg: '#e9e4d2', fg: '#1f3f9c' },
  { text: 'MR BLACK', x: -5, y: 119, w: 5, z: 3.0, h: 0.75, bg: '#121113', fg: '#f0ece0' },
  { text: 'ПЕКАРА', x: -5, y: 106, w: 3, z: 3.0, h: 0.65, bg: '#e9c98a', fg: '#6b3a1a' }, // a bakery with a striped awning, no name to be read
  { text: 'MR BLACK', x: 3, y: 124, w: 7, z: 3.0, h: 0.75, bg: '#121113', fg: '#f0ece0' },
  // Beyond the edge of the map; Албион, Нова 99 and Иднина-С as in the street pictures of June 2026
  { text: 'S STYLE BUTIK', x: 149, y: 128, w: 4.4, z: 2.5, h: 0.6, bg: '#1d1d20', fg: '#f0ede6' }, // listed
  { text: 'АЛБИОН', x: 170.9, y: 149.4, w: 3.2, z: 2.5, h: 0.7, bg: '#8a9aac', fg: '#ffffff' }, { text: 'КИДС', x: 174.8, y: 152.9, w: 1.7, z: 2.5, h: 0.55, bg: '#eaf2f2', fg: '#3f8fd0' }, { text: 'АНТЕП', x: 176.7, y: 154.5, w: 2.1, z: 2.55, h: 0.6, bg: '#f3efe6', fg: '#c8324a' },
  { text: 'НОВА 99', x: 182.4, y: 162.6, w: 5, z: 2.5, h: 0.75, bg: '#d3261f', fg: '#ffffff' },
  { text: 'ИДНИНА-С', x: 188.8, y: 169.3, w: 4.6, z: 2.3, h: 0.55, bg: '#eef0ec', fg: '#2a4f86' },
  { text: 'ЛОВЕН ДОМ', x: 98.5, y: 31, w: 4.6, z: 2.75, h: 0.55, bg: '#2e5a3c', fg: '#f3e6cb' }, // listed
  // Across from the park, from ул. АСНОМ south; every one of these was seen
  { text: 'ENTER SOLAR', x: 38.3, y: -105.2, w: 2.6, z: 2.6, h: 0.75, bg: '#e8862a', fg: '#ffffff' },
  { text: 'ШАНЕЛ', x: 39.1, y: -101, w: 4.2, z: 2.6, h: 0.6, bg: '#b98a5c', fg: '#1b1b1d' },
  { text: 'AURA BOUTIQUE', x: 40.9, y: -90.7, w: 7.4, z: 2.6, h: 0.6, bg: '#26232a', fg: '#e8d9c8' },
  { text: 'ВИВАДЕНТ', x: 41.5, y: -87.2, w: 1.8, z: 3.5, h: 0.45, bg: '#f4f5f6', fg: '#1f7a9a' },
  { text: 'ESSENCE', x: 42.9, y: -79.3, w: 3.2, z: 2.6, h: 0.6, bg: '#f1edf2', fg: '#7a3f86' },
  { text: 'SWISS SILVER', x: 44.6, y: -70.8, w: 2.8, z: 2.6, h: 0.6, bg: '#17181b', fg: '#d9dde2' },
  { text: 'СТРУЖАНКА', x: 46, y: -64.6, w: 0.95, z: 2.42, h: 0.95, bg: '#f7f5f0', fg: '#c62a26', round: true },
  { text: 'БУТИК JOBANA', x: 47.2, y: -59.9, w: 3.2, z: 2.6, h: 0.5, bg: '#e9ecee', fg: '#2a78b8' },
  { text: 'IVANS HOME', x: 49.7, y: -49, w: 4.6, z: 2.7, h: 0.6, bg: '#1c1d22', fg: '#d9c48c' }, // a household shop was seen, the name is listed
  { text: 'АПТЕКА ГАЛЕНИУМ', x: 50.7, y: -44.5, w: 4.2, z: 2.7, h: 0.65, bg: '#1f9a8a', fg: '#ffffff' },
  { text: 'FIORRI', x: 51.9, y: -39.1, w: 2.8, z: 2.7, h: 0.65, bg: '#f4e6ea', fg: '#c2557a' },
  { text: 'ALFA VISION', x: 53.5, y: -31.6, w: 2.8, z: 2.6, h: 0.65, bg: '#f4f5f6', fg: '#1f4fa6' },
  { text: 'REBOOT', x: 55.1, y: -24, w: 2.7, z: 2.6, h: 0.65, bg: '#1d1f24', fg: '#5fc24a' },
  { text: 'LOLLIPOP', x: 56, y: -20.3, w: 2.8, z: 2.6, h: 0.65, bg: '#f7f7f4', fg: '#e0352f,#f0a01e,#2f9e52,#2f6fd0,#c2479a' },
  { text: 'LOLLIPOP', x: 56.7, y: -16.8, w: 2.7, z: 2.6, h: 0.65, bg: '#f7f7f4', fg: '#e0352f,#f0a01e,#2f9e52,#2f6fd0,#c2479a' },
  { text: 'Цеца креација', x: 57.6, y: -13, w: 2.6, z: 2.6, h: 0.6, bg: '#59655f', fg: '#eef0ea', script: true },
  { text: 'GSP PRO AUDIO', x: 58.4, y: -9.4, w: 2.4, z: 2.6, h: 0.6, bg: '#1f4fa6', fg: '#ffffff' },
  { text: 'RED HOT', x: 59.5, y: -5.4, w: 3.6, z: 2.6, h: 0.75, bg: '#151515', fg: '#ffffff,#ffffff,#ffffff,#ffffff,#e23b2e' },
  { text: 'EXCHANGE ЦОНЕ ЧАВДАР', x: 61.3, y: -0.4, w: 5, z: 2.6, h: 0.75, bg: '#1f4fa6', fg: '#ffffff' },
  { text: 'LOLLIPOP', x: 63.7, y: 9, w: 3.2, z: 2.6, h: 0.65, bg: '#f7f7f4', fg: '#e0352f,#f0a01e,#2f9e52,#2f6fd0,#c2479a' },
  { text: 'S STYLE', x: 65.3, y: 14.1, w: 4.6, z: 2.6, h: 0.65, bg: '#f4f3ef', fg: '#1d1d20' },
  { text: 'Elegant', x: 69, y: 27, w: 5.4, z: 2.6, h: 0.65, bg: '#eef0ea', fg: '#5f7a6c', script: true },
  { text: 'АДВОКАТ', x: 72.2, y: 34, w: 1.6, z: 2.6, h: 0.45, bg: '#f0ede6', fg: '#26282c' },
  { text: 'BOUTIQUE INDIGO', x: 76.6, y: 43, w: 4.2, z: 2.6, h: 0.65, bg: '#f4f3ef', fg: '#c62a26' },
  { text: 'УЈП КОЧАНИ', x: 50, y: 25, w: 3.4, z: 2.85, h: 0.5, bg: '#e9ecef', fg: '#1f3f77' }, // listed
  // Across from the culture centre, from ул. АСНОМ north
  { text: 'ТОШО-КОМЕРЦ', x: 32.1, y: -124.3, w: 2.9, z: 2.7, h: 0.6, bg: '#1d2f5c', fg: '#ffffff' },
  { text: 'NEXTGEN ACCOUNTING', x: 20.0, y: -145.2, w: 1.8, z: 2.78, h: 0.5, bg: '#17181b', fg: '#ffffff' },
  { text: 'PODIUM', x: 22.6, y: -140.8, w: 1.6, z: 1.75, h: 0.7, bg: '#5aa9cf', fg: '#ffffff' },
  { text: 'МИЛА', x: 15.6, y: -152.9, w: 1.3, z: 2.62, h: 0.45, bg: '#cdc5b8', fg: '#17181b' },
  { text: 'GO PROM', x: 13.1, y: -157.3, w: 1.9, z: 2.55, h: 0.36, bg: '#e6eee9', fg: '#c62a26', script: true },
  { text: 'ДИЗНИЛЕНД', x: 10.7, y: -161.4, w: 1.7, z: 2.55, h: 0.36, bg: '#3f5a50', fg: '#e0352f,#f0a01e,#2f9e52,#2f6fd0,#c2479a' },
  { text: 'ДАВИД КОМПЈУТЕРИ', x: 7.9, y: -166.2, w: 2, z: 2.5, h: 0.4, bg: '#2b3130', fg: '#e8e8e6' },
  { text: 'Жики Текстил', x: 5.6, y: -170.2, w: 3.1, z: 2.6, h: 0.75, bg: '#1f3a34', fg: '#ffffff', script: true },
  { text: 'Жики Текстил KIDS', x: 0.1, y: -179.5, w: 3.2, z: 2.65, h: 0.75, bg: '#26363c', fg: '#ffffff', script: true },
  { text: 'АВТО МЕТАЛ', x: -2.1, y: -183.1, w: 1.8, z: 2.1, h: 0.4, bg: '#26302c', fg: '#d3352c' },
  { text: 'LITTLE BABY', x: -4.7, y: -187.3, w: 0.98, z: 2.35, h: 0.38, bg: '#eceaee', fg: '#8a8d94' },
  { text: 'NATURA THERAPY', x: -8.0, y: -192.8, w: 2.1, z: 2.5, h: 0.7, bg: '#5b8fd6', fg: '#ffffff' },
  { text: 'PETAR&MARKO', x: -10.2, y: -196.5, w: 0.24, z: 0.6, h: 2.1, bg: '#17181b', fg: '#f4f2ee', down: true },
  { text: 'PETAR&MARKO', x: -8.9, y: -194.4, w: 0.24, z: 0.6, h: 2.1, bg: '#17181b', fg: '#f4f2ee', down: true },
  { text: 'OSCAR d-t', x: -12.6, y: -200.4, w: 5.4, z: 2.98, h: 0.8, bg: '#101114', fg: '#d9c65a' },
  { text: 'КОКОТЕКС', x: -15.0, y: -204.4, w: 1.1, z: 2.55, h: 0.4, bg: '#b5202c', fg: '#ffffff' },
  { text: 'SOHO', x: -16.7, y: -207.1, w: 0.6, z: 2.4, h: 0.75, bg: '#17181b', fg: '#f4f2ee', round: true },
  { text: 'BRUNO', x: -20.4, y: -213.3, w: 4.2, z: 2.72, h: 0.66, bg: '#8a5530', fg: '#d9b98a' },
  { text: 'MARKO TEKSTIL', x: -23.2, y: -217.9, w: 3.4, z: 2.45, h: 0.6, bg: '#6b3a55', fg: '#f4f2ee' },
  { text: 'BOUTIQUE QUEEN', x: -30.7, y: -230.4, w: 3.4, z: 2.85, h: 0.5, bg: '#d9d0bd', fg: '#5f86a8' },
  { text: 'BOUTIQUE QUEEN', x: -28.3, y: -226.3, w: 3.4, z: 2.85, h: 0.5, bg: '#d9d0bd', fg: '#5f86a8' },
  { text: 'UNIK KIDS', x: -37.8, y: -242.1, w: 2.6, z: 2.6, h: 0.7, bg: '#8fd0dc', fg: '#d3324a' },
  { text: 'МЕТФИЛ', x: -45.1, y: -254.7, w: 2.6, z: 2.85, h: 0.55, bg: '#2b2c2f', fg: '#f4f2ee' },
  { text: 'МЕНУВАЧНИЦА', x: -43.8, y: -252.4, w: 1.4, z: 2.35, h: 0.4, bg: '#2b2c2f', fg: '#f4f2ee' },
  { text: 'EMMA LUXE', x: -47.5, y: -258.8, w: 2.6, z: 2.85, h: 0.55, bg: '#2a2624', fg: '#d8b15a' },
  { text: 'PHYRMATA BAZATA', x: 87.5, y: -91.5, w: 4.4, z: 2.5, h: 0.6, bg: '#6d5038', fg: '#f3e6cb' }, // listed
  { text: 'БУРЕ', x: -131.5, y: -136, w: 4.2, z: 2.4, bg: '#4c2f1c', fg: '#ffc14d' }, // listed
  ...CENTRE_NAMES,
  // On the quay across the river; seen
  { text: 'САРИТА 2', x: -63.8, y: -286.6, w: 2.4, z: 3.1, h: 0.5, bg: '#1f2023', fg: '#f4f2ee' }, { text: 'INTIMO', x: -64.7, y: -293, w: 2.4, z: 3.1, h: 0.45, bg: '#efe8e6', fg: '#c8324a' },
  { text: 'fashion·iva', x: -61.2, y: -280.2, w: 2.5, z: 2.8, h: 0.6, bg: '#17181b', fg: '#f4f2ee' }, { text: 'SILK ROAD BANK', x: -57.1, y: -273.8, w: 5.4, z: 3.35, h: 0.5, bg: '#a3a5a8', fg: '#1f2548' },
  { text: 'МИКИ ДЕНТ', x: -65, y: -299.2, w: 1.9, z: 3.95, h: 0.5, bg: '#dfeaf4', fg: '#1f5fa8' }, { text: 'СФЕРА', x: -65, y: -298.3, w: 2.6, z: 3, h: 0.4, bg: '#17181b', fg: '#e8dcc0' },
  { text: 'ЦВЕЌАРНИЦА', x: -65.8, y: -305.7, w: 2.5, z: 2.75, h: 0.45, bg: '#f3e6e6', fg: '#c8324a' }, { text: 'ГАЛЕРИЈА ЏАНИ', x: -65.9, y: -315.1, w: 2.4, z: 2.95, h: 0.35, bg: '#c9d6dc', fg: '#b02a2a' },
  { text: 'BLAGICA KITCHEN', x: -65.2, y: -322.2, w: 2.8, z: 2.95, h: 0.5, bg: '#17181b', fg: '#e8607a' }, { text: 'VI MOTORS', x: -64.7, y: -330.9, w: 4.2, z: 3, h: 0.6, bg: '#f1f1ef', fg: '#c8242c' },
  { text: 'ФОТО', x: -63.9, y: -337.2, w: 1.6, z: 2.95, h: 0.35, bg: '#1a1a1c', fg: '#f0452e' }, { text: 'ГЕО КАРТА ИНЖЕНЕРИНГ', x: -63.2, y: -342.9, w: 3, z: 2.95, h: 0.5, bg: '#eef2f6', fg: '#1f5fa8' },
];

/** Zebra crossings, from OpenStreetMap: the middle of each. More of them, with their ends: ZEBRAS in mends-data.ts. */
export const CROSSINGS: Pt[] = [...WEST_CROSSINGS.map(([x, y]): Pt => [x, y]), [52, -10], [43, -42], [37, -76], [28, -106], [-50, -58], [-52, 59], [-60, 94], [-45, 73], [-3, 71], [-3, 78], [-13, 87], [33.6, -117], [-42, -5.5], [-49.8, -3.4], [-72, -162], [66, 51], [72.2, 50.8], [45, 69], [45, 78], [99, 87]];
/** The fountain on the square and the one on the island of the boulevard: water comes straight out of the paving. */
export const FOUNTAINS: Pt[][] = [[[-5, -82.6], [-3.5, -73.6], [5.9, -75.2], [4.4, -84.1]], [[-27.8, 72.2], [-27.9, 74.4], [-40.7, 74.4], [-40.6, 72.2]]];
/** The travertine stairs in front of the culture centre; nobody walks through them. */
export const STEPS: Pt[] = [[-16.6, -98.9], [2.4, -103], [3.2, -99.9], [-15.8, -95.8]];
/** The wide alley from Nikola Karev to the fountain. */
export const ALLEY: Pt[] = [[14.6, -39], [11.4, -55], [8, -72]];

/** Is the point inside the outline? */
export function inside(x: number, y: number, p: readonly (readonly [number, number])[]) {
  let hit = false;
  // Asked hundreds of thousands of times while the town is laid out: no taking apart of pairs that the line does not cross
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j], yi = a[1], yj = b[1]; if (yi > y !== yj > y && x < ((b[0] - a[0]) * (y - yi)) / (yj - yi) + a[0]) hit = !hit; }
  return hit;
}
