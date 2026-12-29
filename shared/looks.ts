/**
 * What every house around the park looks like, one description per building, by its OpenStreetMap way id.
 * Where each of these comes from (a photo, a listing, or a guess) is in art/town-notes.md.
 * src/three/facade.ts turns a description into walls; art/town.py takes heights, colours and roofs from here.
 */
import type { BuildingStyle, Pt } from './world.js';

/**
 * Walls are written as letters, one per bay, repeated along the wall; "=" in front: exactly these bays.
 *   .  bare wall         w  window            W  wide window       s  small window      t  tall narrow window
 *   d  French door       B  balcony           L  loggia            G  glazed-in balcony R  ribbon of windows
 *   O  office glass      a  arch with a loggia behind
 * and on the ground floor
 *   S  shop window       E  glass door        D  front door        g  garage
 */
export interface Look {
  floors: number;
  /** Height of the ground floor and of the others, and how wide a bay is, in metres. */
  low?: number; tall?: number; bay?: number;
  wall: string; /** ground floor, if it has another colour */ base?: string; plinth?: string; trim?: string; frame?: string;
  /** Sides that count as the front: 0 north, 90 east, 180 south, 270 west. The others get side and yard. */
  front?: number[];
  up: string | string[]; ground: string; side?: string; yard?: string;
  /** Balconies: bars, a solid parapet, or curly iron; and its colour. */
  rail?: 'bars' | 'solid' | 'curly'; railing?: string;
  /** Columns in this colour between the bays. */
  pillars?: string;
  roof: 'hip' | 'gable' | 'flat'; tiles: string; /** metres from the eaves to the ridge */ rise?: number; chimneys?: number;
  /** A smaller floor on top, set back from the edge. */
  top?: { back: number; wall: string; up: string; roof: 'hip' | 'gable' | 'flat'; tiles: string };
  /** What is behind the shop windows: c clothes, m groceries, p pharmacy, o office, k café, b bakery, e appliances, x closed */
  shops?: string; awning?: string; /** share of windows with an air conditioner */ ac?: number;
}

const BRICK = '#a8492f', RUST = '#b5583a', GREY = '#8f8f8c', MAROON = '#5e1f27';

const YELLOW: Look = { floors: 6, low: 4.2, tall: 3, bay: 3.4, wall: '#e6cf92', base: '#55585e', plinth: '#3f4147', trim: '#6d7077', frame: '#f1f0ec', front: [90, 180, 135, 45, 0], up: ['OOOO', 'WBwL', 'WBwL', 'WBwL', 'WLwB'], ground: 'SSES', side: 'w.wL', yard: 'S.gS', rail: 'curly', railing: '#6b7178', pillars: '#777b84', roof: 'flat', tiles: '#b9bbbb', top: { back: 1.6, wall: '#e6cf92', up: 'WdW', roof: 'flat', tiles: '#c3c5c5' }, shops: 'ceokpe', ac: 0.4 };
const SLAB: Look = { floors: 5, low: 3, tall: 2.85, bay: 3.2, wall: '#e2a985', base: '#cfc8ba', plinth: '#8b867c', trim: '#e9e4d8', frame: '#e9e6de', front: [0, 180], up: 'RRGRRB', ground: 'SSESSS', side: '..s..', yard: '.', rail: 'solid', railing: '#e3ddd0', pillars: '#e6e0d2', roof: 'flat', tiles: '#8d8474', chimneys: 9, shops: 'mcox', ac: 0.25 };
const THREE = (wall: string, base: string, up: string, roof: Look['roof'] = 'gable'): Look => ({ floors: 3, low: 3.6, tall: 2.95, wall, base, plinth: '#7d776d', trim: '#d9d1bf', frame: '#efece5', front: [90], up, ground: 'SESS', side: 'w.w', yard: 'w.B', rail: 'bars', railing: '#5a5d61', roof, tiles: BRICK, rise: 2.6, chimneys: 3, shops: 'ckmb', awning: '#9c2f2c', ac: 0.35 });
const HOUSE = (wall: string, floors: number, up: string, ground: string, more: Partial<Look> = {}): Look => ({ floors, low: 3.1, tall: 2.9, wall, plinth: '#8a8378', trim: '#e4dcca', frame: '#f0ede6', front: [270], up, ground, side: 'w.w', yard: 'w.w', rail: 'bars', railing: '#4e4f52', roof: 'hip', tiles: BRICK, chimneys: 1, shops: 'cxmo', ac: 0.25, ...more });

export const LOOKS: Record<string, Look> = {
  /* ---- around Prolet ---- */
  'w849619316': HOUSE('#ddd6c8', 2, 'wBw', 'wDw', { front: [270, 0], tiles: RUST }),
  // The old villa with the arched loggia, its low annex with skylights, and a shed to the street
  'villa': { floors: 2, low: 3.6, tall: 3.6, bay: 2.7, wall: '#e8dfcc', plinth: '#a39a8a', trim: '#d6cbb4', frame: '#7a5a3e', front: [180, 270], up: 'aaaw', ground: 'www', side: 'w.w', yard: 'w.w', roof: 'hip', tiles: '#b0502f', rise: 3.1, chimneys: 4, ac: 0.1 },
  'villa-annex': { floors: 1, low: 3.2, wall: '#ddd5c4', plinth: '#8d867a', frame: '#e9e6de', front: [180, 90], up: '.', ground: 'WEW', side: 'W.', roof: 'flat', tiles: '#a19d94' },
  'villa-shed': { floors: 1, low: 3, wall: '#d2c8b4', plinth: '#8d867a', frame: '#e9e6de', front: [0, 270], up: '.', ground: 'w.D', side: '.w', roof: 'gable', tiles: '#a05038', rise: 1.5 },
  // The apartment house on the boulevard: long solid parapets, some of them glazed in, a set-back top floor
  'w849622322': HOUSE('#efeae0', 2, 'WdW', 'SES', { front: [270, 180], tiles: '#ad4a2c', roof: 'gable', rise: 2.5, awning: '#a8322c', shops: 'ox' }),
  'w853300193': { floors: 5, low: 3.3, tall: 2.85, bay: 3.2, wall: '#cfc6b3', plinth: '#8b8475', trim: '#e2dccd', frame: '#eceae3', front: [180], up: 'BBwBBw', ground: 'SWESWW', side: '.s.', yard: 'wBwwsw', rail: 'solid', railing: '#e4dfd1', roof: 'flat', tiles: GREY, chimneys: 4, top: { back: 2, wall: '#d8d0be', up: 'dWdW', roof: 'gable', tiles: '#6b8a78' }, shops: 'oxck', ac: 0.4 },
  'w853300194': { floors: 5, low: 3.3, tall: 2.85, bay: 3.5, wall: '#d6cebc', plinth: '#8b8475', trim: '#e2dccd', frame: '#eceae3', front: [180], up: ['BGWWBB', 'BBWWBG', 'GBWWBB', 'BBWWBB'], ground: 'WSEWSW', side: '...s', yard: 'wGwwBw', rail: 'solid', railing: '#e7e2d6', roof: 'flat', tiles: GREY, chimneys: 5, top: { back: 2, wall: '#ddd6c6', up: 'WdWd', roof: 'gable', tiles: '#a5492f' }, shops: 'xock', ac: 0.4 },
  // Два Другара on the corner, white with a long red roof
  'w849618321': { floors: 2, low: 3.5, tall: 3, bay: 3.3, wall: '#f0ede6', plinth: '#7b3b30', trim: '#e6dfd0', frame: '#6d4630', front: [180, 90], up: 'wLWwwd', ground: 'SSESWS', side: 'w.w', yard: 'w.B', rail: 'bars', railing: '#eae6da', roof: 'gable', tiles: '#b24d2d', rise: 2.3, chimneys: 2, shops: 'kkok', awning: '#a5302b', ac: 0.3 },
  // Војни Отсек: a long low office with a black flat roof
  'w849618319': { floors: 2, low: 3.4, tall: 3.2, bay: 3.4, wall: '#e6e0d1', plinth: '#8f887a', trim: '#cfc8b8', frame: '#e9e6de', front: [0, 180, 270], up: 'RRR.', ground: 'RREw', side: 'w.w', roof: 'flat', tiles: '#2b2b2d', chimneys: 2, shops: 'o', ac: 0.35 },

  /* ---- the west bank, ул. Маршал Тито ---- */
  'post-north': { floors: 3, low: 3.5, tall: 3.3, bay: 3.2, wall: '#ebe6da', plinth: '#5e2b30', trim: MAROON, frame: '#4c4a4a', front: [90, 0, 180], up: 'RRRR', ground: 'RRER', side: '.R.', roof: 'gable', tiles: '#6b2229', rise: 2, shops: 'o', ac: 0.45 },
  'post-south': { floors: 1, low: 4.2, bay: 3.2, wall: '#ece7db', plinth: '#8c8577', trim: MAROON, frame: '#4c4a4a', front: [90, 180], up: '.', ground: 'RSESR', side: 'w.', roof: 'hip', tiles: '#74262e', rise: 2.4, shops: 'o', ac: 0.3 },
  'w37879844': { floors: 3, low: 3.4, tall: 3.2, bay: 3.2, wall: '#ece8de', plinth: '#8c8577', trim: '#d5cfc1', frame: '#4c4a4a', front: [180, 0], up: 'RRRR', ground: 'RRRE', side: '.w.', roof: 'flat', tiles: '#a9a69d', ac: 0.4 },
  'w223164467': YELLOW, 'w874436328': YELLOW, 'w874436325': YELLOW, 'w874436326': YELLOW, 'w874436327': YELLOW,
  'w1044336438': { floors: 1, low: 6, bay: 5, wall: '#cfcac0', plinth: '#8c8577', trim: '#9b9a96', frame: '#6c7075', front: [90, 180], up: '.', ground: 'O.O.', side: '..', roof: 'flat', tiles: '#9a9b9a' },
  'w852053040': { floors: 1, low: 3.6, wall: '#d7c39c', trim: '#6b5a48', front: [90, 180], up: '.', ground: 'SES', side: '.', roof: 'gable', tiles: BRICK, rise: 1.4, shops: 'bmk', awning: '#a8322c' },
  'w852051473': THREE('#d9c08c', '#8e7f68', 'WBwB', 'flat'), 'w223164463': THREE('#b8643f', '#e4ddcd', 'BWWB'), 'w223164464': THREE('#cbb79a', '#a89a84', 'wBBw'),

  /* ---- ул. Тодосија Паунов, across from the park ---- */
  'w853817517': HOUSE('#efe9db', 3, 'BWB', 'SES', { shops: 'ec', tiles: RUST }),
  'w853817516': HOUSE('#e2c9a0', 2, 'BwB', 'SDS', { shops: 'co', awning: '#33506e' }),
  'w851883873': HOUSE('#d9d5cb', 2, 'wBw', 'wDg'), 'w851883872': HOUSE('#e6dcc2', 2, 'BwB', 'gDw', { front: [270, 180] }),
  'w1046622825': HOUSE('#4c7a74', 3, 'WBW', 'SES', { roof: 'flat', tiles: '#7c8583', shops: 'ck', trim: '#dfe3df' }),
  'w1046622824': HOUSE('#e6d9c0', 4, 'BWWB', 'SESS', { shops: 'cmok', chimneys: 3, awning: '#8d2f2c' }),
  'w1046622823': HOUSE('#d8a779', 3, 'BWB', 'SSE', { shops: 'cx' }),
  'w1046622822': HOUSE('#efece4', 3, 'wBW', 'SEg', { shops: 'm' }),
  'w1046622821': HOUSE('#dccfae', 3, 'BWwB', 'SESS', { shops: 'oxck', chimneys: 3 }),
  'w1046622820': HOUSE('#cfae93', 2, 'wBw', 'wDS', { front: [270, 180] }),

  /* ---- south of the boulevard ---- */
  'w849618317': SLAB, 'w863355116': SLAB, 'w863355117': SLAB,
  'w849618318': { floors: 3, low: 3.8, tall: 3, bay: 3.4, wall: '#8d6a50', base: '#2f2c2d', plinth: '#2a2829', trim: '#c9b9a2', frame: '#4a4a4c', front: [270, 180], up: 'WBW', ground: 'SSES', side: 'w.w', yard: 'w.w', rail: 'bars', railing: '#3b3c3f', roof: 'hip', tiles: '#7a4030', chimneys: 2, shops: 'kk', awning: '#1f1d1f', ac: 0.4 },
  'w852095556': HOUSE('#efe7d2', 2, 'WBW', 'SES', { front: [0, 270, 225, 180], shops: 'po' }),
  'w853817514': HOUSE('#e8d8b4', 2, 'wBw', 'SES', { front: [225, 270, 180], shops: 'xc' }),
  'w853817513': HOUSE('#f0ece2', 2, 'WwW', 'SES', { front: [225, 180], shops: 'pp' }),
  'w853817512': HOUSE('#d6b48a', 2, 'BwB', 'SES', { front: [225, 180, 135], shops: 'eo' }),
  // The police station: pinkish render, red-brown band under the roof
  'w849618789': { floors: 2, low: 3.9, tall: 3.4, bay: 3, wall: '#dcc4b4', plinth: '#a98f82', trim: '#7d3b32', frame: '#e6e2da', front: [270, 0, 315, 225], up: 'WWW', ground: 'WWE', side: 'W.W', roof: 'hip', tiles: '#54504e', rise: 1.6, shops: 'o', ac: 0.5 },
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
export interface Name { text: string; x: number; y: number; w: number; z: number; h?: number; bg: string; fg: string }
export const NAMES: Name[] = [
  // The yellow block: signs seen on photos of 2023, or listed there
  { text: 'SPORT REALITY', x: -57.5, y: 49, w: 6.5, z: 3.5, bg: '#1f56b0', fg: '#ffffff' },
  { text: 'АПИДЕНТ', x: -54.6, y: 38, w: 4.2, z: 4.6, h: 0.6, bg: '#e6e2d8', fg: '#c62a26' },
  { text: 'АПТЕКА ИРИС', x: -54.2, y: 33, w: 4.2, z: 3.45, bg: '#eef3ee', fg: '#178a48' },
  { text: 'СЕТЕК', x: -53.2, y: 26.5, w: 4.8, z: 3.45, bg: '#1f4fa6', fg: '#ffffff' },
  { text: 'SMARTPRINT', x: -52.4, y: 20.5, w: 3.8, z: 3.5, bg: '#f2f2f0', fg: '#2b5fae' },
  { text: 'MEGASPORT', x: -51.6, y: 15, w: 4.4, z: 3.5, bg: '#f4f5f6', fg: '#2456a4' },
  { text: 'COOL & CUT', x: -51, y: 8.5, w: 4, z: 3.5, bg: '#161618', fg: '#f4f2ee' },
  { text: 'NLB БАНКА', x: -51, y: 3.4, w: 4, z: 3.5, bg: '#22124a', fg: '#ffffff' },
  { text: 'НЕПТУН', x: -86, y: 59, w: 5, z: 3.5, bg: '#d62b27', fg: '#ffffff' },
  { text: 'ПЕКАРНИЦА ЈАЈА', x: -71, y: 58, w: 5, z: 3.45, bg: '#8a4a22', fg: '#ffe9c0' },
  // The post office and the streets north of it
  { text: 'ПОШТА', x: -57.3, y: -9, w: 3.4, z: 3.2, h: 0.8, bg: '#f2c51d', fg: '#1d2f5c' },
  { text: 'МАКЕДОНСКИ ТЕЛЕКОМ', x: -60.5, y: -40, w: 6.4, z: 3.0, h: 0.5, bg: '#e2007a', fg: '#ffffff' },
  { text: 'ПЕКАРА', x: -66, y: -66.4, w: 2.6, z: 2.7, bg: '#e9c98a', fg: '#6b3a1a' },
  { text: 'GINGER', x: -67.9, y: -78, w: 3.6, z: 3, bg: '#2c2a2b', fg: '#e79a3a' },
  { text: 'TAVIP', x: -66, y: -103, w: 3.6, z: 3, bg: '#1d6fb4', fg: '#ffffff' },
  { text: 'ОПТИКА', x: -73, y: -137, w: 3.4, z: 3, bg: '#f0f0ec', fg: '#1a5f9e' },
  // The boulevard, around Два Другара
  { text: 'АВТОШКОЛА СПИД', x: -5, y: 56.1, w: 4.6, z: 2.9, h: 0.6, bg: '#1d1b1c', fg: '#e8402c' },
  { text: 'НОТАР', x: 45, y: 57, w: 2.6, z: 3.0, h: 0.55, bg: '#f0ede6', fg: '#26282c' },
  { text: 'ДВА ДРУГАРА', x: 54.5, y: 57, w: 6, z: 3.05, h: 0.7, bg: '#7f2a22', fg: '#ffe2a0' },
  { text: 'UNIQA', x: 59.6, y: 42.5, w: 2.8, z: 3.0, h: 0.7, bg: '#ffffff', fg: '#1c4f9c' },
  { text: 'UNI KONZUM', x: 68, y: 111, w: 7, z: 2.35, h: 0.6, bg: '#1f4f9c', fg: '#f4f2ea' },
  { text: 'MR BLACK', x: -5, y: 112, w: 5, z: 3.0, h: 0.75, bg: '#121113', fg: '#f0ece0' },
  { text: 'MR BLACK', x: 3, y: 124, w: 7, z: 3.0, h: 0.75, bg: '#121113', fg: '#f0ece0' },
  { text: 'АПТЕКА ЗЕГИН', x: 101.5, y: 75.4, w: 4.6, z: 2.55, h: 0.6, bg: '#f4f7f4', fg: '#0f8f46' },
  { text: 'GSP AUDIO', x: 108.5, y: 82.6, w: 4.6, z: 2.55, h: 0.6, bg: '#151515', fg: '#e23b2e' },
  { text: 'ПЗУ ДР ЛЕНЧЕ', x: 89, y: 62, w: 4.2, z: 2.55, h: 0.6, bg: '#f0ece0', fg: '#a83228' },
  { text: 'ПОЛИЦИЈА', x: 103, y: 125.5, w: 4, z: 3.3, h: 0.6, bg: '#1d3f86', fg: '#ffffff' },
  { text: 'ЛОВЕН ДОМ', x: 98.5, y: 31, w: 4.6, z: 2.75, h: 0.55, bg: '#2e5a3c', fg: '#f3e6cb' },
  // Across from the park
  { text: 'IVANS HOME', x: 60.5, y: -2, w: 4.6, z: 2.55, h: 0.6, bg: '#1c1d22', fg: '#d9c48c' },
  { text: 'SWISS SILVER', x: 64.8, y: 12.5, w: 3.8, z: 2.55, h: 0.55, bg: '#20262c', fg: '#d9dde2' },
  { text: 'BUTIK LOLLIPOP', x: 79, y: -37, w: 5, z: 2.55, h: 0.6, bg: '#d94f86', fg: '#ffffff' },
  { text: 'LITTLE BABY', x: 76, y: -55, w: 4.4, z: 2.55, h: 0.6, bg: '#9fd0e8', fg: '#2a4a68' },
  { text: 'PHYRMATA BAZATA', x: 87.5, y: -91.5, w: 4.4, z: 2.5, h: 0.6, bg: '#6d5038', fg: '#f3e6cb' },
  { text: 'БУРЕ', x: -131.5, y: -136, w: 4.2, z: 2.4, bg: '#4c2f1c', fg: '#ffc14d' },
];

/** Zebra crossings, from OpenStreetMap: the middle of each. */
export const CROSSINGS: Pt[] = [[52, -10], [43, -42], [37, -76], [28, -106], [-50, -58], [-52, 59], [-60, 94], [-45, 73], [-3, 71], [-3, 78], [-13, 87], [33, -117], [-72, -162]];
/** The fountain on the square and the one on the island of the boulevard: water comes straight out of the paving. */
export const FOUNTAINS: Pt[][] = [[[-5, -82.6], [-3.5, -73.6], [5.9, -75.2], [4.4, -84.1]], [[-27.8, 72.2], [-27.9, 74.4], [-40.7, 74.4], [-40.6, 72.2]]];
/** The travertine stairs in front of the culture centre; nobody walks through them. */
export const STEPS: Pt[] = [[-16.6, -98.9], [2.4, -103], [3.2, -99.9], [-15.8, -95.8]];
/** The wide alley from Nikola Karev to the fountain. */
export const ALLEY: Pt[] = [[14.6, -39], [11.4, -55], [8, -72]];

/** Is the point inside the outline? */
export function inside(x: number, y: number, p: readonly (readonly [number, number])[]) {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit; }
  return hit;
}
