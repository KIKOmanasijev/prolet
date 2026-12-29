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
  'w853817517': HOUSE('#efe9db', 3, 'BWB', 'SES', { shops: 'eo', tiles: RUST }),
  'w853817516': HOUSE('#e2c9a0', 2, 'BwB', 'SES', { shops: 'cc', awning: '#33506e' }),
  'w851883873': HOUSE('#d9d5cb', 2, 'wBw', 'SES', { shops: 'co' }), 'w851883872': HOUSE('#e6dcc2', 2, 'BwB', 'SES', { front: [270, 180], shops: 'cc' }),
  'w1046622825': HOUSE('#dcd6c8', 2, 'wBw', 'wDg', { front: [90] }),
  'w1046622824': HOUSE('#e6d9c0', 3, 'BWwB', 'gDww', { front: [90], tiles: '#a83c40' }),
  'w1046622823': HOUSE('#d8a779', 2, 'BwB', 'wDg', { front: [90] }),
  'w1046622822': HOUSE('#efece4', 2, 'wBw', 'gDw', { front: [90] }),
  'w1046622821': HOUSE('#dccfae', 3, 'BWwB', 'gDww', { front: [90], chimneys: 2 }),
  'w1046622820': HOUSE('#cfae93', 2, 'wBw', 'wDg', { front: [0] }),

  // The row on the pavement: known from above and from listings only, so their fronts are a guess
  'row-1': HOUSE('#d9d4c8', 3, 'WBW', 'SES', { roof: 'flat', tiles: GREY, shops: 'cc' }),
  'row-2': HOUSE('#e8dfca', 2, 'wBw', 'SES', { roof: 'flat', tiles: '#a19d94', shops: 'pe' }),
  'row-3': HOUSE('#efece4', 2, 'WwW', 'SES', { roof: 'flat', tiles: '#d9d9d4', shops: 'co', awning: '#6f7f8f' }),
  'row-4': HOUSE('#e3cfa8', 2, 'BwB', 'SESS', { tiles: RUST, shops: 'ccp' }),
  'row-5': HOUSE('#d6d9d6', 2, 'WBW', 'SES', { roof: 'flat', tiles: '#3f6a6a', shops: 'cc' }),
  'row-6': HOUSE('#f0ede6', 3, 'BWB', 'SED', { roof: 'flat', tiles: '#dcdcd8', shops: 'ox' }),
  'kej-1': HOUSE('#e2d3b4', 2, 'wBw', 'SES', { front: [230, 180], tiles: '#a65436', shops: 'xe' }),
  'kej-2': HOUSE('#dcd8cd', 2, 'BwB', 'SDg', { front: [230], roof: 'flat', tiles: GREY, shops: 'x' }),
  'kej-3': HOUSE('#f0ede6', 2, 'WBW', 'SES', { front: [230], roof: 'flat', tiles: '#dcdcd8', shops: 'cc' }),
  'kej-4': HOUSE('#dcc6a2', 3, 'BwB', 'SES', { front: [230], tiles: RUST, shops: 'cc' }),

  /* ---- south of the boulevard ---- */
  'w849618317': SLAB, 'w863355116': SLAB, 'w863355117': { ...SLAB, wall: '#dcd3bf', side: '...', tiles: '#5f8f87', chimneys: 2 },
  'w849618318': { floors: 3, low: 3.8, tall: 3, bay: 3.4, wall: '#8d6a50', base: '#2f2c2d', plinth: '#2a2829', trim: '#c9b9a2', frame: '#4a4a4c', front: [270, 180], up: 'WBW', ground: 'SSES', side: 'w.w', yard: 'w.w', rail: 'bars', railing: '#3b3c3f', roof: 'hip', tiles: '#7a4030', chimneys: 2, shops: 'kk', awning: '#1f1d1f', ac: 0.4 },
  'w852095556': HOUSE('#e9e6de', 3, 'BWB', 'SES', { front: [0, 270, 225, 180], shops: 'po', rail: 'solid', railing: '#e4e1d8', awning: '#a5302b' }),
  'w853817514': HOUSE('#d3cfc5', 3, 'wBw', 'SES', { front: [225, 270], shops: 'xc', frame: '#dfe2e2' }),
  'w853817513': HOUSE('#dcd5c4', 3, 'WBw', 'SES', { front: [225], shops: 'pp', rail: 'solid', railing: '#c9c4b8' }),
  'w853817512': HOUSE('#c9c5bb', 2, 'BwB', 'SESS', { front: [225, 135], shops: 'ecx', tiles: RUST, awning: '#8f9396' }),
  // Further down, both sides as they are on the photos of 2021 and 2022
  'w853817511': HOUSE('#eeece6', 2, 'wWB', 'SED', { front: [225], shops: 'mc', roof: 'gable', awning: '#e2e1db', ac: 0.5 }),
  'w853817515': HOUSE('#ece9e2', 3, 'BBW', 'SES', { front: [225], shops: 'oc', rail: 'solid', railing: '#f0eee8', awning: '#d8b62e' }),
  'w853817509': HOUSE('#f2f1ed', 2, 'BWB', 'SES', { front: [225], shops: 'pp', rail: 'solid', railing: '#f4f3ef', roof: 'gable' }),
  'w853817510': HOUSE('#dcc9a0', 2, 'wwBBw', 'SSESg', { front: [225], shops: 'cxec', rail: 'solid', railing: '#c58a3a', tiles: RUST, awning: '#a9aaa8', ac: 0.4 }),
  'w853817507': HOUSE('#eae8e2', 2, 'Bw', 'SE', { front: [225], plinth: '#6f7276', shops: 'cc', awning: '#d9b8b8', ac: 0.4 }),
  'w853817508': HOUSE('#f1efea', 3, 'WW', 'SE', { front: [225], base: '#4a4d50', frame: '#b07f4c', shops: 'eo', roof: 'flat', tiles: GREY, ac: 0.6 }),
  // Never plastered; the shops below are bright
  'w853817506': HOUSE('#9a8472', 2, 'wdw', 'SES', { front: [225], base: '#b23440', trim: '#8f8a80', frame: '#c9c2b2', shops: 'cc', roof: 'flat', tiles: '#8d857a', awning: '#d9d5ca', ac: 0.5 }),
  'w853817505': HOUSE('#e6dfcf', 2, 'wWw', 'SES', { front: [225, 135], base: '#b9d8d3', shops: 'me', tiles: '#b5684a', awning: '#5f7a6c' }),
  'idnina': { floors: 1, low: 2.9, wall: '#d9b936', plinth: '#8a8378', trim: '#8f9396', frame: '#d9c04a', front: [225, 135], up: '.', ground: 'SE', side: 'w.', roof: 'flat', tiles: '#9b9f9f', shops: 'e' },
  'w849618792': HOUSE('#d8cfbd', 2, 'wBw', 'wDw', { front: [45] }),
  'w849618790': HOUSE('#a9593c', 3, 'wBw', '.gD', { front: [45], trim: '#a29d92', railing: '#a29d92', roof: 'flat', tiles: '#99958b', chimneys: 0, ac: 0 }),
  'w849618791': HOUSE('#d9d2bf', 4, 'BwtwB', 'SSESS', { front: [45, 135], rail: 'solid', railing: '#d2cdbf', roof: 'hip', tiles: '#5b4a42', shops: 'cxko', awning: '#e9e2cf', chimneys: 3, ac: 0.4 }),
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
  { text: 'UNIQA', x: 59.6, y: 42.5, w: 4.2, z: 3.0, h: 0.85, bg: '#2a78c8', fg: '#ffffff' },
  { text: 'FILIPOV EXCHANGE', x: 89.8, y: 57, w: 4.4, z: 2.55, h: 0.6, bg: '#f0c62c', fg: '#1b1b1d' },
  { text: 'МИК', x: 97, y: 70.5, w: 2.6, z: 2.55, h: 0.6, bg: '#c4362c', fg: '#ffffff' },
  { text: 'UNI KONZUM', x: 68, y: 111, w: 7, z: 2.35, h: 0.6, bg: '#1f4f9c', fg: '#f4f2ea' },
  { text: 'MR BLACK', x: -5, y: 112, w: 5, z: 3.0, h: 0.75, bg: '#121113', fg: '#f0ece0' },
  { text: 'MR BLACK', x: 3, y: 124, w: 7, z: 3.0, h: 0.75, bg: '#121113', fg: '#f0ece0' },
  { text: 'АПТЕКА ЗЕГИН', x: 101.5, y: 75.4, w: 4.6, z: 2.55, h: 0.6, bg: '#f4f7f4', fg: '#0f8f46' },
  { text: 'GSP AUDIO', x: 108.5, y: 82.6, w: 4.6, z: 2.55, h: 0.6, bg: '#151515', fg: '#e23b2e' },
  { text: 'ПЗУ ДР ЛЕНЧЕ', x: 89, y: 62, w: 4.2, z: 2.55, h: 0.6, bg: '#f0ece0', fg: '#a83228' },
  // Beyond the edge of the map; TianDe, MM Style, Нова 99, Иднина-С and Tobacco as on the photos of June 2022
  { text: 'TianDe', x: 141, y: 120, w: 3.4, z: 2.5, h: 0.7, bg: '#1f3f96', fg: '#dfe9ff' },
  { text: 'S STYLE BUTIK', x: 149, y: 128, w: 4.4, z: 2.5, h: 0.6, bg: '#1d1d20', fg: '#f0ede6' },
  { text: 'MM STYLE', x: 172, y: 150.4, w: 4, z: 2.5, h: 0.7, bg: '#a82636', fg: '#ffffff' },
  { text: 'НОВА 99', x: 182.4, y: 162.6, w: 5, z: 2.5, h: 0.75, bg: '#d3261f', fg: '#ffffff' },
  { text: 'ИДНИНА-С', x: 188.8, y: 169.3, w: 6.4, z: 2.95, h: 1.1, bg: '#eef0ec', fg: '#2a4f86' },
  { text: 'TOBACCO', x: 171, y: 189, w: 5, z: 2.6, h: 0.75, bg: '#5a6a78', fg: '#eef1f2' },
  { text: 'ПОЛИЦИЈА', x: 103, y: 125.5, w: 4, z: 3.3, h: 0.6, bg: '#1d3f86', fg: '#ffffff' },
  { text: 'ЛОВЕН ДОМ', x: 98.5, y: 31, w: 4.6, z: 2.75, h: 0.55, bg: '#2e5a3c', fg: '#f3e6cb' },
  // Across from the park
  { text: 'BUTIK AURA', x: 40.2, y: -95.5, w: 4.6, z: 2.5, h: 0.55, bg: '#26232a', fg: '#e8d9c8' },
  { text: 'ESENS KOZMETIK', x: 42.4, y: -83, w: 5, z: 2.5, h: 0.55, bg: '#f1edf2', fg: '#7a3f86' },
  { text: 'IVANS HOME', x: 49, y: -53.4, w: 4.6, z: 2.5, h: 0.6, bg: '#1c1d22', fg: '#d9c48c' },
  { text: 'АПТЕКА ГАЛЕНИУМ', x: 50.6, y: -46.3, w: 5, z: 2.5, h: 0.6, bg: '#f2f7f2', fg: '#1a8a4c' },
  { text: 'ENTER SOLAR', x: 60, y: -4.5, w: 4.6, z: 2.5, h: 0.6, bg: '#f3f3ef', fg: '#d9861c' },
  { text: 'S STYLE', x: 65.8, y: 15.5, w: 3.6, z: 2.5, h: 0.6, bg: '#1d1d20', fg: '#f0ede6' },
  { text: 'ЕЛЕГАНТ', x: 69.2, y: 25, w: 4, z: 2.5, h: 0.6, bg: '#f0ede6', fg: '#6b2f2a' },
  { text: 'BOUTIQUE INDIGO', x: 75, y: 38.5, w: 5, z: 2.5, h: 0.6, bg: '#2b3270', fg: '#ffffff' },
  { text: 'BUTIK FIORRI', x: 83, y: 44, w: 4.4, z: 2.5, h: 0.6, bg: '#efe6e2', fg: '#8c3b52' },
  { text: 'УЈП КОЧАНИ', x: 50.9, y: 30, w: 3.6, z: 2.45, h: 0.55, bg: '#e9ecef', fg: '#1f3f77' },
  { text: 'TOSO KOMERC', x: 32, y: -130, w: 4.8, z: 2.5, h: 0.6, bg: '#f2f2f0', fg: '#c4362c' },
  { text: 'BUTIK MILA', x: 17.8, y: -154.6, w: 4.2, z: 2.5, h: 0.6, bg: '#2a2629', fg: '#eadfd2' },
  { text: 'GO PROM', x: 11.5, y: -164.8, w: 4.2, z: 2.5, h: 0.6, bg: '#1f4fa6', fg: '#ffffff' },
  { text: 'SWISS SILVER', x: 43.7, y: -76.5, w: 3.8, z: 2.5, h: 0.55, bg: '#20262c', fg: '#d9dde2' },
  { text: 'BUTIK LOLLIPOP', x: 53.2, y: -34.3, w: 5, z: 2.5, h: 0.6, bg: '#d94f86', fg: '#ffffff' },
  { text: 'LITTLE BABY', x: 46.4, y: -64, w: 4.4, z: 2.5, h: 0.6, bg: '#9fd0e8', fg: '#2a4a68' },
  { text: 'PHYRMATA BAZATA', x: 87.5, y: -91.5, w: 4.4, z: 2.5, h: 0.6, bg: '#6d5038', fg: '#f3e6cb' },
  { text: 'БУРЕ', x: -131.5, y: -136, w: 4.2, z: 2.4, bg: '#4c2f1c', fg: '#ffc14d' },
];

/** Zebra crossings, from OpenStreetMap: the middle of each. */
export const CROSSINGS: Pt[] = [[52, -10], [43, -42], [37, -76], [28, -106], [-50, -58], [-52, 59], [-60, 94], [-45, 73], [-3, 71], [-3, 78], [-13, 87], [33, -117], [-72, -162], [66, 51], [99, 87], [94, 95]];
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
