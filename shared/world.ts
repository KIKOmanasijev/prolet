/**
 * The map: a real slice of central Kočani, 1 tile = 1 metre.
 * Shapes come from OpenStreetMap (© OpenStreetMap contributors, ODbL) as metres
 * relative to Prolet, x to the east and y to the south.
 */
import { HUT, LOT, MEADOW, mountainTables, PX, PY, touching, up, WALK } from './ponikva.js';
import { Footprints, type Shape } from './footprints.js';
import { Bits, flag } from './grid.js';
import { ALLEY, FOUNTAINS, inside, STEPS } from './looks.js';
import { INNO_BUSHES, INNO_PAVED, INNO_ROW, INNO_SOLID, TRACK } from './innoverse.js';
import { BED_END, BED_SOLID, PLANTED, FROM_RING, MEDIAN, TO_RING, WEST_BENCH, WEST_ISLANDS, WEST_PAVED, WEST_RING, WEST_SOLID } from './vlahov.js';
import { MAALO_SOLID, NOSES } from './maalo.js';
import { BED, BEYOND, GREEN, LANES, open as reached, POSTS, SIDES, spot } from './paunov.js';
import { bumps, prisonTable, WING } from './station.js';
import { STANDS } from './busstop.js';
import { ZINC } from './gsp.js';
import { BAYS, BILLBOARD, FENCES, FRONT, GATEPOST, ISLANDS, LANE_BOARD, PERGOLA, beside, BISTROS, LONG_TABLES, NEIGHBOUR, POLE, RING, RIVER_HOUSE, RIVERSIDE, ROUND, SHADES } from './walk.js';
import { LENGTH, spot as stair, WALL } from './steps.js';
import { CEDAR, surveyed, TREES } from './trees.js';
import { BARS, BOARDS, CLEAR, GROVE, GROVE_BENCHES, GROVE_BINS, GROVE_LAMPS, GROVE_TREES, HOUSE, LEDGES, LODGE, PICKETS, PLAY, SEESAW, SLIDE, SQUARES, STROLL } from './grove.js';
import { BOARD, CENTRE_BENCHES, CENTRE_BINS, CENTRE_LAMPS, CENTRE_PARKINGS, CENTRE_PATHS, CENTRE_QUAYS, CENTRE_STREETS, CENTRE_WALKS, CHESTS, CONTAINERS, HUTS, LAWN, NORTH, PASSAGE_POSTS, PAVED, PLAYGROUNDS, RICE, RICE_LAMPS, CORNER_SIGN, SIDE_STEPS, STAIRS, STUMPS, TOWERS, TOWER_LAWN, ZONE } from './centre.js';
import { CENTRE_TREES, TERRACES } from './centre-looks.js';
import { wireSquares } from './football.js';
import { EDGE, H, OX, OY, TOWN, TX, TY, W } from './size.js';
import { FLOORS, gymBlocks, inKitchen, KITCHEN, out as gymOut } from './gym.js';
import { LOWER } from './karev.js';
import { UPPER } from './north-data.js';
import { layEastMouths } from './east.js';
import { layWestMouths } from './west.js';
import { GLADE, WOODS, MEND_LANES, MENDS, PAVES, YARDS } from './mends.js';
import { STONE, TAPS } from './mends-data.js';
import { layNorth } from './north.js';
import { CORNERS, hubBlocks, hubTables } from './greenhub.js';
import { shedBlocks, shedPosts } from './field.js';
import { marketBlocks, marketPosts, marketStallAt } from './market.js';
import { firmBlocks, firmPosts } from './firms.js';
import { homeTables, homeTiles, HOME, SLOTS } from './homes.js';
import { beside as besideOf, LAWNS, laySouth, openSouth, SOUTH_BUILDINGS, SOUTH_PLACES, SOUTH_TREES, southSolid } from './south.js';
import { GALLERY, galleryEdge } from './steps.js';
import { FORECOURT, OUTER, PARKINGS, PITCHES, PROMENADES, SIGNS, STREETS, WALKS } from './town.js';

export { H, OX, OY, TOWN, TX, TY, W };

export enum T {
  Grass, Gravel, Paver, Concrete, Road, Water, Bank, Bridge, Sand, Deck, Floor, Wall, Building, Basin, Pitch, Plaza, Court,
}

export type Pt = [number, number];
export type Dir = 0 | 1 | 2 | 3; // down, left, right, up
export interface Seat { x: number; y: number; dir: Dir; /** where it faces in radians, if not exactly that way: 0 south, π/2 east */ a?: number }
/** tall: a high table for one drink each, with bar stools. smoke: in the smoking area. */
export interface Table { id: number; name: string; x: number; y: number; w: number; /** how far it runs from north to south */ h: number; tall: boolean; smoke: boolean; look: TableLook; seats: Seat[]; /** stands outside, on the terrace of this café */ cafe?: string; /** a bench without a table: nobody serves there */ bench?: true; /** stands at this angle in the rooms of Green Hub or of the station, which draw it themselves */ turn?: number; /** how high its top is, if not as usual */ top?: number }
/** booth: oak on steel between benches, high: the same but tall, round: tall on three legs, ledge: the shelf between the pillars */
export type TableLook = 'plain' | 'booth' | 'high' | 'round' | 'ledge';
export type PropKind =
  | 'tree' | 'pine' | 'bush' | 'bench' | 'lamp' | 'bin' | 'monument' | 'swing' | 'slide' | 'car' | 'kiosk'
  | 'counter' | 'espresso' | 'plant' | 'jukebox' | 'barista' | 'board' | 'fountain'
  | 'side' | 'wall' | 'toilet' | 'sink' | 'sign' | 'postbox' | 'stall' | 'xmas';
export interface Prop { kind: PropKind; x: number; y: number; v: number }
export type BuildingStyle = 'house' | 'apartment' | 'shop' | 'public';
export interface Building { style: BuildingStyle; tone: number; tiles: Set<number> }
export interface Place { name: string; sub: string; x0: number; y0: number; x1: number; y1: number }

/** Prolet's footprint, in tiles. */
export const BAR = { x0: OX - 4, y0: OY - 4, x1: OX + 22, y1: OY + 13 };
/** What the roof picture covers. */
export const ROOF = { x: OX - 5, y: OY - 8, w: 29, h: 24 };
/** Front door in the north wall, and the inner one between the hall and the smoking area. */
export const DOOR = { x0: OX + 14, x1: OX + 15 };
export const INNER_DOOR = { x: OX + 3, y0: OY, y1: OY };
/** The counter around the bartender, against the wall to the smoking area. */
export const COUNTER = { x0: OX + 4, y0: OY + 1, x1: OX + 6, y1: OY + 7 };
export const SPAWN = { x: OX + 14.5, y: OY - 8 };

export const idx = (x: number, y: number) => y * W + x;
export const inMap = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;

/** Small deterministic generator so every client builds the same town. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Where a shape begins and ends on the line at this y. */
export function across(p: Pt[], y: number) {
  const xs: number[] = [];
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y) xs.push(((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]);
  return [Math.min(...xs), Math.max(...xs)];
}

const PARK: Pt[] = [[26, -115], [32, -80], [34, -74], [43, -44], [51, -7], [-11, -3], [-21, -54], [-36, -140], [-48, -191], [-59, -233], [-76, -280], [-53, -248], [-29, -209], [5, -149]];
/** Where the river ends in the south, at the edge of the map. */
export const RIVER_END = 1278.5;
export const RIVER: Pt[] = [
  [-36, -140], [-21, -54], [-11, -3], [-20, 63], ...LOWER.east, ...[...LOWER.west].reverse(),
  [-43, 79], [-40, 62], [-34, 18], [-35, -4], [-37, -25], [-42, -58], [-58, -141], ...NORTH.west, ...UPPER.west.slice(2), ...[...UPPER.east].reverse(), ...[...NORTH.east].reverse().slice(2),
];
/** Both edges of the river between the square and the bridge, where people stroll on top of the walls. */
const QUAYS: Pt[][] = [
  [[-58, -141], [-42, -58], [-37, -25], [-35, -4], [-34, 18], [-40, 62], [-41, 66]],
  [[-36, -140], [-21, -54], [-11, -3], [-20, 63], [-21, 66]],
];
const PLAYGROUND: Pt[] = [[-11.6, -41], [-10, -13], [-2, -14], [-8.2, -41]];
/** The paving of River and its terrace, from the bridge to the path. */
const RIVER_PAVING: Pt[] = [[-22.8, -64], [-17, -64], [-15.2, -60], [-13.2, -49], [-12, -42], [-12, -27], [-15.7, -27]];

/** The narrow lane past La Cucina and Prolet. */
const LANE: Pt[] = [[50, -9], [-7, -4]];
export const PARK_PATHS: Pt[][] = [
  [[-40, -165], [-32, -130], [-24, -91], [-19, -67], [-15.2, -60], [-13.1, -49], [-12, -42], [-12, -32], [-7, -4]],
  [[-7, -4], [17, -27]], [[17, -27], [15, -38], [12, -55], [9, -70]],
  [[33, -74], [9, -70], [-19, -67]], [[41, -40], [12, -55]], [[12, -55], [-12, -32]],
  [[-12, -32], [17, -27]], [[-12, -32], [15, -38]], [[15, -38], [41, -40]], [[17, -27], [41, -40]],
  LANE, [[17, -27], [50, -9]],
];
export const PAVED_PATHS: Pt[][] = [
  [[50, -9], [42.5, -12], [41, -17], [36.8, -38], [35, -45.5], [29.2, -70], [27.8, -78], [24.6, -95], [26, -101], [25, -104]],
  [[-53, -105], [-45, -63], [-44, -58], [-38, -22], [-36, -4], [-35, 5], [-36, 20], [-38, 40], [-41, 53], [-42, 64]],
];
const SIDEWALKS: Pt[][] = [
  [[36, -105], [41, -76], [49, -42], [56, -10], [65, 26], [76, 47]],
  [[50, -9], [59, 25], [62, 41], [62, 57], [58, 62], [51, 65], [-1, 64], [-18, 64]],
  [[-75, 60], [-61, 60], [-56, 57], [-54, 54], [-49, -3], [-53, -39], [-55, -56], [-57, -68], [-60, -84]],
  [[-56, 55], [-51.5, 38], [-48.5, 20], [-47.6, 8], [-47.6, -2]], [[-54, 60], [-51, 54], [-49, 45]], [[58, -9], [62, 6], [69.5, 31], [75, 46]], // paved from the shops to the kerb
  [[51, 84], [46, 82], [6, 82], [2, 83], [-2, 85], [-4, 90], [-6, 100]],
  [[-21, 87], [-16, 87], [-3, 88]], [[-52, 95], [-46, 82], [-45, 78], [-43, 69], [-42, 64]],
  [[33, -74], [41, -76]], [[41, -40], [49, -42]], [[51, 84], [56, 91], [70, 96]],
];
export const ROADS: [number, Pt[]][] = [
  [6, [[-62, -114], [-50, -62], [-45, -41], [-42, -23], [-40, -4], [-40, 12], [-41, 26], [-44, 44], [-47, 61], [-60, 72]].map(([x, y]) => [x - 1.5, y] as Pt)],
  [6, [[-48.5, -54], [-45, -41], [-42, -23], [-40, -4], [-40, 12], [-41, 26], [-44, 44], [-46, 54]].map(([x, y]) => [x - 3.7, y] as Pt)], // wider here: cars stand along the river side
  [6, [[32, -105], [38, -75], [46, -41], [53, -9], [64, 28], [67, 40], [66, 57], [63, 64]]],
  [6, [[61, 67], [52, 69], [44, 70], [-2, 70], [-9, 70], [-21, 69], [-43, 69], [-57, 74]]],
  [6, [[-60, 84], [-45, 78], [-23, 78], [-2, 79], [15, 79], [43, 78], [52, 79], [61, 83]]],
  [6, [[-10, 78], [-9, 88], [-11, 98]]],
  [4, [[-86, -54], [-57, -61], [-50, -62]]], [4, [[-70, 1], [-47, -3], [-40, -4]]],
];

export const BUILDINGS: [BuildingStyle, number, Pt[], string?][] = [
  ['house', 0, [[-5, 19], [8, 20], [7, 33], [-6, 32]], 'w849619316'],
  ['house', 0, [[43.6, 27], [43, 13.5], [37, 14], [37, 22.55], [42, 22], [42, 27]], 'villa'],
  ['shop', 0, [[50, 27], [48.6, 4.5], [42.6, 5.2], [43, 13.5], [43.6, 27]], 'villa-pavilion'], // the white offices in front of it, towards the street
  ['shop', 0, [[51, 33], [50, 27], [33, 27], [33, 34]], 'villa-annex'],
  ['house', 0, [[36, 14.3], [36, 5], [24.4, 5.2], [24.4, 14.5]], 'villa-north'], // two floors over the yard, windows in brick red
  ['shop', 0, [[37, 22.55], [37, 14.5], [31, 14.5], [31, 20], [24, 20], [24, 24]], 'villa-shed'],
  ['house', 0, [[-8, 35], [-1, 35], [-1, 56], [-8, 56]], 'w849622322'],
  ['apartment', 0, [[-1, 44], [18, 44], [18, 57], [-1, 56]], 'w853300193'],
  ['apartment', 1, [[18, 44], [39, 44], [39, 57], [18, 57]], 'w853300194'],
  ['apartment', 2, [[39, 46], [48, 46], [48, 38], [60, 39], [59, 57], [39, 57]], 'w849618321'],
  ['public', 1, [[52, 101], [52, 87], [1, 87], [1, 101]], 'w849618319'],
  ['public', 0, [[-87, -51], [-62, -54], [-59.5, -29], [-84.5, -26.5]], 'post-north'],
  ['public', 0, [[-84.5, -26.5], [-59.5, -29], [-57, -4], [-82, -2]], 'post-south'],
  ['apartment', 0, [[-87, 15], [-69, 10], [-51, 11], [-51, 0], [-90, 5]], 'w223164467'],
  ['apartment', 1, [[-77, 58], [-63, 56], [-58, 52], [-56, 47], [-51, 11], [-69, 10], [-84, 31]], 'w874436328'],
  ['house', 1, [[81, 15], [67, 19], [63, 6], [77, 2]], 'w853817516'],
  ['house', 2, [[77, 2], [63, 6], [59, -8], [74, -11]], 'w853817517'],
  ...OUTER,
];

/** Squares of grass with a tree, on the square. */
const PLANTERS: Pt[] = [[-10, -88], [-5, -87], [11, -89], [21, -94], [20, -68], [-13, -96]];
/** Hedges in the middle of the boulevard. */
const HEDGES: Pt[] = Array.from({ length: 26 }, (_, i) => [2 + i * 1.5, 72] as Pt);

const BENCHES: Pt[] = [
  [2, -61], [-4, -61], [25, -65], [19, -64], [24, -51], [3, -48], [31, -33], [28, -20],
  [20, -22], [12, -18], [6, -28], [29, -34], [26, -22], [17, -24], [9, -19], [3, -30], [0, -47], [18, -77], [12, -77], [-4, -74], [-20, -83],
];
/** The benches around the monument stand on the edge of the paving and face it: degrees, 0 east, 90 south. */
const AROUND = [343, 12, 148, 174, 278], MIDDLE: Pt = [17, -34];
const LAMPS: Pt[] = [
  [38, -40], [48, -8.1], [27, -62], [9, -24], [-9, -22], [-10.6, -45], [-13.5, -58], [14, -47], [36, -23], [24, -8],
  [-9, -7], [-13, 16], [-3, 34], [-17, 38], [-10, 62], [20, 62], [45, 62], [-33, 10], [-34, 32], [-40, -45],
  [-34, -18], [10, -63], [-18, -76], [25, -80], [4, -14], [-2, -9],
  [-63, -92], [-62, -128], [-68, -156], [-62, -124], [-30, -120], [-36, -148], [21, -122], [-2, -157], [62, -115], [90, -115], [89, -90], [94, -60],
  [-94, -47], [-117, -30], [-106, 25], [-90, 63], [-101, 82], [-60, 110], [-27, 104], [-8, 100], [-9, 116], [50, 104], [88, 64], [108, 88], [-103, 118], [64, 101], [-50, -26], [-55, -8],
];
/** Market stalls around the fountain, facing south. v: what they sell. */
const MARKET: [number, number, number][] = [[-9, -84, 0], [-4, -84, 1], [6, -84, 2], [11, -84, 3], [-12, -78, 2], [-12, -73, 3], [22, -85, 1], [22, -79, 0]];
/** The bins in the park: whoever cleans it begins and ends at one. */
export const parkBins = (w: World) => w.props.filter((p) => p.kind === 'bin' && BINS.some(([x, y]) => Math.hypot(p.x - x - OX, p.y - y - OY) < 1.2)).map(({ x, y }) => ({ x, y }));
const BINS: Pt[] = [[36, -43], [23, -35], [10, -32], [12, -40], [8, -16], [-10, -10]];

export interface World {
  tiles: Uint8Array;
  solid: Uint8Array;
  walking: Uint8Array;
  footprints: Footprints;
  buildings: Building[];
  props: Prop[];
  tables: Table[];
  places: Place[];
}

function makeTable(id: number, name: string, x: number, y: number, w: number, smoke = false): Table {
  const seats: Seat[] = [], tall = w === 1;
  const n = smoke ? w : Math.max(1, w - 1), gap = w / n; // seats per long side
  for (let i = 0; i < n; i++) seats.push({ x: x + gap * (i + 0.5), y: y - 0.35, dir: 0 });
  for (let i = 0; i < n; i++) seats.push({ x: x + gap * (i + 0.5), y: y + 1.35, dir: 3 });
  if (!smoke) seats.push({ x: x - 0.5, y: y + 0.5, dir: 2 }, { x: x + w + 0.5, y: y + 0.5, dir: 1 }); // people who smoke have two benches
  return { id, name, x, y, w, h: 1, tall, smoke, look: 'plain', seats };
}
/** A table inside, from Prolet's corner; sides: where people sit. */
function seated(id: number, name: string, look: TableLook, x: number, y: number, w: number, h: number, sides: string): Table {
  const X = OX + x, Y = OY + y, seats: Seat[] = [], off = look === 'round' ? 0.5 : look === 'booth' ? 0.3 : 0.35;
  for (const s of sides) for (let i = 0; i < (s === 'N' || s === 'S' ? w : h); i++) seats.push(s === 'N' ? { x: X + i + 0.5, y: Y - 0.35, dir: 0 } : s === 'S' ? { x: X + i + 0.5, y: Y + h + 0.35, dir: 3 } : s === 'W' ? { x: X - off, y: Y + i + 0.5, dir: 2 } : { x: X + w + off, y: Y + i + 0.5, dir: 1 });
  return { id, name, x: X, y: Y, w, h, tall: look !== 'booth', smoke: false, look, seats };
}

/** Where a thing at x, y (from Prolet) looks when it faces the nearest path; at: the middle of that path, r: half its width, if known. */
export function towards(x: number, y: number) {
  let best = { d: 1e9, a: 0, r: 0, at: [0, 0] as Pt };
  for (const [paths, r] of [[PARK_PATHS, 1.5], [PAVED_PATHS, 1.7], [[ALLEY], 3], [[...CENTRE_WALKS, ...CENTRE_QUAYS, ...CENTRE_PATHS, [[-160, -262], [-159, -163]]], 0]] as [Pt[][], number][]) for (const p of paths) for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], l = Math.hypot(bx - ax, by - ay), t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (l * l))), at: Pt = [ax + (bx - ax) * t, ay + (by - ay) * t], d = Math.hypot(at[0] - x, at[1] - y);
    if (d < best.d) { const s = (bx - ax) * (y - ay) - (by - ay) * (x - ax) > 0 ? 1 : -1; best = { d, a: Math.atan2((by - ay) * s, -(bx - ax) * s), r, at }; }
  }
  return best;
}
/** Every bench: its middle from Prolet and where it faces. Those beside a path stand along its edge. */
const benches = (): [number, number, number][] => [
  ...AROUND.map((g): [number, number, number] => { const t = (g * Math.PI) / 180; return [MIDDLE[0] + Math.cos(t) * 6.4, MIDDLE[1] + Math.sin(t) * 6.4, Math.atan2(-Math.cos(t), -Math.sin(t))]; }),
  ...[...BENCHES, ...CENTRE_BENCHES, ...GROVE_BENCHES].map(([x, y]): [number, number, number] => {
    const { a, d, r, at } = towards(x + 0.5, y + 0.5), k = r + 0.2, X = at[0] - Math.sin(a) * k, Y = at[1] - Math.cos(a) * k;
    return r && d < 4 && towards(X, Y).d > k - 0.1 ? [X, Y, a] : [x + 0.5, y + 0.5, a];
  }),
];

/** Slatted benches along the wall and back to back, instead of chairs. */
export const onBench = (t: Table, d: Dir) => t.smoke ? d === 0 || d === 3 : t.look === 'booth' && (t.id === 0 ? d === 1 : t.id === 1 ? d === 1 || d === 2 : d === (t.id % 2 ? 1 : 2));

/** A piece of the map, in tiles. */
export interface Piece { x: number; y: number; w: number; h: number }
export const CENTRE: Piece = { ...TOWN };
/** What the ground is made of, with S cells per metre: 1 for the game, more for the artwork. Fine cells only ever for a piece of the map. */
export function layGround(S = 1, piece: Piece = S === 1 ? { x: 0, y: 0, w: W, h: H } : CENTRE) {
  return layPiece(S, piece.w, piece.h, HERE.x - piece.x, HERE.y - piece.y);
}
const HERE = { x: OX, y: OY };
function layPiece(S: number, W: number, H: number, OX: number, OY: number) {
  const tiles = new Uint8Array(W * S * H * S);
  const idx = (x: number, y: number) => y * W * S + x;
  const inMap = (x: number, y: number) => x >= 0 && y >= 0 && x < W * S && y < H * S;
  /** Only the cells around these points; most shapes are small. */
  const near = (p: Pt[], r: number, fn: (tx: number, ty: number, x: number, y: number) => void) => {
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), cap = (v: number, max: number) => Math.max(0, Math.min(max, v));
    const x1 = cap(Math.ceil((Math.max(...xs) + r + OX) * S), W * S), y1 = cap(Math.ceil((Math.max(...ys) + r + OY) * S), H * S), x0 = cap(Math.floor((Math.min(...xs) - r + OX) * S), W * S);
    for (let ty = cap(Math.floor((Math.min(...ys) - r + OY) * S), H * S); ty < y1; ty++) for (let tx = x0; tx < x1; tx++) fn(tx, ty, (tx + 0.5) / S - OX, (ty + 0.5) / S - OY);
  };
  /** Row by row between the edges: at 8 cells per metre asking every cell took more than a second. */
  const fill = (p: Pt[], fn: (tx: number, ty: number) => void) => {
    const ys = p.map((q) => q[1]), cut: number[] = [];
    for (let ty = Math.max(0, Math.floor((Math.min(...ys) + OY) * S)), y1 = Math.min(H * S, Math.ceil((Math.max(...ys) + OY) * S)); ty < y1; ty++) {
      const y = (ty + 0.5) / S - OY; cut.length = 0;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if (yi > y !== yj > y) cut.push(((xj - xi) * (y - yi)) / (yj - yi) + xi); }
      cut.sort((a, b) => a - b);
      for (let k = 0; k + 1 < cut.length; k += 2) for (let tx = Math.max(0, Math.ceil((cut[k] + OX) * S - 0.5)), x1 = Math.min(W * S, Math.ceil((cut[k + 1] + OX) * S - 0.5)); tx < x1; tx++) fn(tx, ty);
    }
  };
  const poly = (p: Pt[], t: T) => fill(p, (tx, ty) => { tiles[idx(tx, ty)] = t; });
  const line = (p: Pt[], width: number, t: T, only?: T) => {
    const r = width / 2;
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), wide = Math.abs(dy) > 0.01 ? (r * l) / Math.abs(dy) : 1e9;
      const x0 = Math.min(a[0], b[0]) - r, x1 = Math.max(a[0], b[0]) + r;
      for (let ty = Math.max(0, Math.floor((Math.min(a[1], b[1]) - r + OY) * S)), y1 = Math.min(H * S, Math.ceil((Math.max(a[1], b[1]) + r + OY) * S)); ty < y1; ty++) {
        // Only the part of the row that the line can reach
        const y = (ty + 0.5) / S - OY, mid = wide < 1e9 ? a[0] + (dx * (y - a[1])) / dy : 0, from = Math.max(x0, mid - wide), to = Math.min(x1, mid + wide);
        for (let tx = Math.max(0, Math.floor((from + OX) * S) - 1), end = Math.min(W * S, Math.ceil((to + OX) * S) + 1); tx < end; tx++) {
          const k = idx(tx, ty);
          if (tiles[k] === t || (only !== undefined && tiles[k] !== only)) continue;
          const x = (tx + 0.5) / S - OX - a[0], v = y - a[1], q = Math.max(0, Math.min(1, (x * dx + v * dy) / (l * l || 1))), ex = x - q * dx, ey = v - q * dy;
          if (ex * ex + ey * ey <= r * r) tiles[k] = t;
        }
      }
    }
  };
  const rect = (x0: number, y0: number, x1: number, y1: number, t: T) => {
    for (let y = (y0 + OY) * S; y < (y1 + 1 + OY) * S; y++) for (let x = (x0 + OX) * S; x < (x1 + 1 + OX) * S; x++) if (inMap(x, y)) tiles[idx(x, y)] = t;
  };

  const street = (north = true) => { laySouth({ poly, line, disc: (cx, cy, r, t) => near([[cx, cy]], r, (tx, ty, x, y) => { if (Math.hypot(x - cx, y - cy) < r) tiles[idx(tx, ty)] = t; }) }, north); };
  // What was missing between all these: only where there is still grass, so nothing that is drawn changes
  const mend = () => {
    for (const p of YARDS) fill(p, (tx, ty) => { const i = idx(tx, ty); if (tiles[i] === T.Grass) tiles[i] = T.Gravel; });
    for (const p of PAVES) fill(p, (tx, ty) => { const i = idx(tx, ty); if (tiles[i] === T.Grass) tiles[i] = T.Concrete; });
    for (const [w, t, p] of MENDS) line(p, w, t as T, T.Grass);
    for (const [w, p] of MEND_LANES) { line(p, w, T.Road, T.Grass); line(p, w, T.Road, T.Concrete); }
  };
  if (-OX + HERE.x >= TOWN.x + TOWN.w || -OX + HERE.x + W <= TOWN.x + 2 || -OY + HERE.y >= TOWN.y + TOWN.h || -OY + HERE.y + H <= TOWN.y + 2) { street(); mend(); for (const [, p] of [...BEYOND, ...SOUTH_BUILDINGS]) poly(p, T.Building); for (const [, , p] of BUILDINGS) if (p.some(([x, y]) => y < -TY || x < -TX)) poly(p, T.Building); return { tiles, buildings: [] }; } // nothing of the centre is here

  // Ground
  poly([[-11, -3], [51, -7], [63, 25], [63, 65], [-20, 65]], T.Concrete);
  rect(-24, 65, 60, 86, T.Concrete);
  poly([[23, 19], [10, 19], [9, 34], [24, 37], [24, 28], [27, 28], [26, 24], [23, 24]], T.Grass);
  for (const [, , p] of OUTER) { poly(p, T.Concrete); line([...p, p[0]], 5, T.Concrete); }
  poly(PARK, T.Grass);
  poly(PLAYGROUND, T.Sand); poly(RIVER_PAVING, T.Plaza);
  // Light granite slabs, like the square
  for (const p of PARK_PATHS) if (p !== LANE) line(p, 3, T.Plaza);
  line(LANE, 1.8, T.Paver);
  line(ALLEY, 6, T.Plaza);
  near([[17, -34]], 8, (tx, ty, x, y) => { if (Math.hypot(x - 17, y + 34) < 7.2) tiles[idx(tx, ty)] = T.Plaza; });

  // The square around the fountain
  poly([[-26, -103], [24, -104], [32, -76], [29, -61], [-17, -61]], T.Plaza);
  for (const [x, y] of PLANTERS) rect(x - 1, y - 1, x + 1, y + 1, T.Grass);

  // River: a deep channel with a narrow stream in the grass at the bottom, and a promenade on top of both walls
  QUAYS.forEach((p, i) => line(p, 6.4, i ? T.Plaza : T.Concrete));
  line(NORTH.west, 6.4, T.Concrete); line(NORTH.east, 5, T.Plaza);
  poly(RIVER, T.Bank); let row = NaN, west = 0, east = 0; // the edges change only from row to row
  near(RIVER, 0, (tx, ty, x, y) => {
    if (tiles[idx(tx, ty)] !== T.Bank || y > 120) return; // further south: karev.ts
    if (y !== row) { row = y; [west, east] = across(RIVER, y); }
    if (Math.abs(x - (west + east) / 2 - Math.sin(y / 13) * 2.4) < 2.7 + 0.5 * Math.sin(y / 6)) tiles[idx(tx, ty)] = T.Water;
  });

  // Between the two roads, and further south, the river runs under the street
  rect(-46, 64, -17, 84, T.Concrete);
  line([[-52, -62], [-38, -64], [-20, -65.7]], 6.5, T.Concrete);
  line([[-114, -294.5], [-80, -296.5]], 15, T.Concrete); // the bridge at Стоковната, with a footbridge on either side
  for (const p of PAVED) poly(p, T.Concrete); poly(TOWER_LAWN, T.Grass); poly(LAWN, T.Grass);
  for (const p of ZONE) poly(p, T.Plaza);
  for (const p of PLAYGROUNDS) poly(p, T.Sand);
  poly(STROLL, T.Plaza); for (const p of [...CLEAR, PLAY]) poly(p, T.Concrete); // the small park beside the culture centre
  for (const p of [...PARKINGS, ...CENTRE_PARKINGS]) { line([...p, p[0]], 3, T.Concrete); poly(p, T.Road); }
  PITCHES.forEach(([x0, y0, x1, y1], i) => { rect(x0 - 2, y0 - 2, x1 + 2, y1 + 2, T.Concrete); rect(x0, y0, x1, y1, i ? T.Pitch : T.Court); });
  for (const p of [...SIDEWALKS, ...WALKS, ...CENTRE_WALKS]) line(p, 3, T.Concrete);
  line(CENTRE_QUAYS[0], 3.4, T.Concrete); for (const p of [CENTRE_QUAYS[1], ...CENTRE_PATHS]) line(p, 3.2, T.Plaza);
  for (const p of [...PAVED_PATHS.slice(1), ...PROMENADES.slice(0, 1)]) line(p, 3.4, T.Concrete); // along Маршал Тито
  for (const p of [...PAVED_PATHS.slice(0, 1), ...PROMENADES.slice(1)]) line(p, 3.4, T.Plaza);
  poly([[-42, -28], [-46, -3], [-46, 12], [-38, 54], [-42, 62], [-39, 60], [-34, 18], [-35, -4], [-37, -25]], T.Concrete); // no lawn between the kerb and the river
  for (const [w, p] of [...STREETS, ...CENTRE_STREETS]) if (w > 4) line(p, w + 4, T.Concrete, T.Grass);
  poly([[62, 41], [73, 39], [79, 52], [90, 66], [84, 70], [62, 64]], T.Concrete); // no lawn between the two lanes north of the roundabout
  for (const [w, p] of [...ROADS, ...STREETS, ...CENTRE_STREETS]) line(p, w, T.Road);
  // Тодосија Паунов past the station, with room for the parked cars
  for (const [o, wide] of SIDES) line([spot(12, o), spot(130, o)], wide, T.Concrete, T.Grass);
  for (const [o, wide] of LANES) line([spot(13, o), spot(130, o)], wide, T.Road);
  near([[RING.x, RING.y]], RING.road + 2.6, (tx, ty, x, y) => { const i = idx(tx, ty); if (Math.hypot(x - RING.x, y - RING.y) < RING.road + 2.6 && tiles[i] === T.Grass) tiles[i] = T.Concrete; });
  for (const [cx, cy, r, w, t] of [[RING.x, RING.y, RING.r, RING.road - RING.r, T.Grass], [ROUND.x, ROUND.y, ROUND.r, ROUND.road, T.Gravel], [WEST_RING.x, WEST_RING.y, WEST_RING.r, WEST_RING.road, T.Gravel]]) near([[cx, cy]], r + w, (tx, ty, x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    if (d < r + w && d > r) tiles[idx(tx, ty)] = T.Road; else if (d <= r) tiles[idx(tx, ty)] = t;
  });
  for (const p of [...ISLANDS, ...WEST_ISLANDS, MEDIAN, PLANTED, BED_END]) poly(p, T.Concrete);
  near([[90, 88]], 9, (tx, ty, x, y) => { const i = idx(tx, ty); if (Math.hypot(x - 90, y - 88) < 9 && tiles[i] === T.Grass) tiles[i] = T.Concrete; }); // up to the raised bed it is all paved
  poly(FORECOURT.slabs, T.Concrete); line([[96, 101], [103, 107]], 8, T.Concrete, T.Grass); poly(FORECOURT.road, T.Road); for (const p of FORECOURT.weeds) poly(p, T.Grass);
  poly([[-51.6, 77], [-51.4, 75.6], [-46, 72.8], [-41, 72], [-41, 74.5], [-46, 74.7], [-50.6, 77]], T.Gravel); // stones between the lanes
  for (const [x, y] of SQUARES) rect(Math.floor(x) - 1, Math.floor(y) - 1, Math.floor(x) + 1, Math.floor(y) + 1, T.Grass);
  poly(RIVERSIDE, T.Road); poly(NOSES.paved, T.Concrete); poly(NOSES.road, T.Road); // the way into Крушарско Маало
  for (const p of BAYS) poly(p, T.Road);
  line(TRACK, 4, T.Gravel, T.Grass); for (const p of [...INNO_PAVED, ...WEST_PAVED]) near(p, 0, (tx, ty, x, y) => { const i = idx(tx, ty); if (tiles[i] === T.Grass && inside(x, y, p)) tiles[i] = T.Concrete; }); poly(INNO_ROW, T.Road); // InnoVerse
  // Никола Карев south of Prolet is one long car park
  line([[-18, 69], [-15, 62], [-13, 51], [-10, 32], [-7.5, 13], [-7.5, -5]], 6.5, T.Road, T.Concrete);
  line([[-14, 64], [-12, 51], [-9.5, 32], [-7.5, 13], [-7.5, -4]], 5, T.Road);
  rect(1, 72, 42, 74, T.Grass);
  rect(-7, 72, 0, 74, T.Concrete);
  poly([stair(-1, -2.2), stair(LENGTH + 1, -2.2), stair(LENGTH + 1, 2.4), stair(-1, 2.4)], T.Concrete); // the stairs beside the exchange office
  // Two fountains without a rim: one walks right through them
  for (const p of [...FOUNTAINS, RICE]) poly(p, T.Basin);

  street(false);
  // The streets around end at the edge of the drawn centre: what lies behind it stays as it was
  const left = Math.max(0, (OX - TX) * S), top = Math.max(0, (OY - TY) * S), right = Math.min(W * S, (OX - TX + TOWN.w) * S), end = Math.min(H * S, (OY - TY + TOWN.h) * S);
  if (OX !== TX || OY !== TY || right - left < W * S || end - top < H * S) {
    const wide = right - left, some = wide > 0 && end > top, keep = new Uint8Array(some ? wide * (end - top) : 0); if (some) for (let j = top; j < end; j++) keep.set(tiles.subarray(idx(left, j), idx(left, j) + wide), (j - top) * wide);
    layNorth({ poly, line }, besideOf); layEastMouths({ poly, line }); layWestMouths({ line }); if (some) for (let j = top; j < end; j++) tiles.set(keep.subarray((j - top) * wide, (j - top + 1) * wide), idx(left, j));
  }
  line([[-235, 70], ...TO_RING], 4.4, T.Road); line([[-235, 75], ...FROM_RING.slice().reverse()], 4.4, T.Road); // the boulevard goes on past the pavement of the side street

  mend();

  // Buildings
  const buildings: Building[] = BUILDINGS.map(([style, tone, p]) => {
    const set = new Set<number>();
    fill(p, (tx, ty) => { const i = idx(tx, ty); if (tiles[i] !== T.Building) { set.add(i); tiles[i] = T.Building; } });
    return { style, tone, tiles: set };
  });

  for (const [, p] of [...BEYOND, ...SOUTH_BUILDINGS]) poly(p, T.Building);
  poly(WING, T.Floor); for (const p of FLOORS) poly(p, T.Floor); poly(CORNERS, T.Floor);

  // Prolet: the pavement in front, both rooms, walls and doors
  rect(-6, -11, 23, -5, T.Paver);
  rect(23, -7, 35, 4, T.Paver); // La Cucina
  poly([[34.5, -6], [51, -7.4], [54.3, 4.5], [61.4, 28], [51, 27.4], [49.7, 4.6], [34.5, 4.6]], T.Road); // the yard beside it, open to the street, and the bays along the offices
  rect(50, -2, 53, 0, T.Grass); rect(53, 4, 55, 6, T.Grass); // the beds of its two old trees
  rect(-4, -4, 22, 13, T.Wall);
  rect(-3, -2, 2, 12, T.Floor); rect(3, 0, 3, 0, T.Floor); // where people smoke, and its door
  rect(14, -4, 15, -3, T.Floor); rect(4, -2, 21, 1, T.Floor); // the front door, and the long room at the window
  rect(4, 2, 13, 7, T.Floor); rect(10, 2, 10, 2, T.Wall); rect(13, 2, 13, 2, T.Wall); // bar and round tables behind two pillars
  rect(4, 8, 10, 12, T.Floor); // the dark room; the kitchen is east of it
  rect(14, 2, 15, 9, T.Floor); rect(16, 8, 18, 10, T.Floor); rect(17, 7, 18, 7, T.Floor); // the way to the WC, its washroom, and the cabin with its door at the north east

  return { tiles, buildings };
}

export function buildWorld(): World {
  const { tiles, buildings } = layGround();
  const solid = new Uint8Array(W * H);
  const props: Prop[] = [{ kind: 'fountain', x: OX + 1.5, y: OY - 77.5, v: 0 }];
  const each = (fn: (tx: number, ty: number) => void) => { for (let ty = TOWN.y; ty < TOWN.y + TOWN.h; ty++) for (let tx = TOWN.x; tx < TOWN.x + TOWN.w; tx++) fn(tx, ty); };
  // Reserve tiles during placement. A real wall always takes priority over a post.
  const reserved = 2;
  const post = (x: number, y: number) => {
    if (inMap(x, y)) solid[idx(x, y)] ||= reserved;
  };
  const block = (x: number, y: number, w = 1, h = 1) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (inMap(x + i, y + j)) solid[idx(x + i, y + j)] = 1;
  };

  /** The tiles around a shape. */
  const near2 = (p: Pt[], fn: (tx: number, ty: number) => void) => { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.max(0, Math.floor(Math.min(...xs) + OX)), x1 = Math.min(W - 1, Math.max(...xs) + OX), y1 = Math.min(H - 1, Math.max(...ys) + OY); for (let ty = Math.max(0, Math.floor(Math.min(...ys) + OY)); ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) fn(tx, ty); };
  /** The tiles whose middle is inside a shape, row by row between its edges: the same ones that inside() finds, without asking for every tile. */
  const filled = (p: Pt[], fn: (tx: number, ty: number) => void) => {
    const ys = p.map((q) => q[1]), y1 = Math.min(H - 1, Math.max(...ys) + OY), cut: number[] = [];
    for (let ty = Math.max(0, Math.floor(Math.min(...ys) + OY)); ty <= y1; ty++) {
      const y = ty + 0.5 - OY; cut.length = 0;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if (a[1] > y !== b[1] > y) cut.push(((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]); }
      cut.sort((a, b) => a - b);
      for (let k = 0; k + 1 < cut.length; k += 2) for (let tx = Math.max(0, Math.floor(cut[k] + OX) - 1); tx < W; tx++) { const x = tx + 0.5 - OX; if (x >= cut[k + 1]) break; if (x >= cut[k]) fn(tx, ty); }
    }
  };

  each((tx, ty) => {
    const t = tiles[idx(tx, ty)];
    if (t === T.Water || t === T.Bank || t === T.Building || t === T.Wall) solid[idx(tx, ty)] = 1;
  });

  // The stairs of the culture centre
  filled(STEPS, (tx, ty) => { solid[idx(tx, ty)] = 1; });

  // The lawn of the roundabout stands behind a wall
  near2([[RING.x - RING.r, RING.y - RING.r], [RING.x + RING.r, RING.y + RING.r]], (tx, ty) => { if (Math.hypot(tx + 0.5 - OX - RING.x, ty + 0.5 - OY - RING.y) < RING.r) solid[idx(tx, ty)] = 1; });
  // The raised bed between the carriageways of Тодосија Паунов
  for (let s = BED.from; s < BED.to; s += 0.4) for (const o of [-0.3, 0.3]) { const [x, y] = spot(s, BED.mid + o); if (inMap(Math.floor(x + OX), Math.floor(y + OY))) block(Math.floor(x + OX), Math.floor(y + OY)); }

  // What stands along it, and the land beyond the edge of the town
  for (const s of POSTS) { const [x, y] = spot(s, 6.6); if (inMap(Math.floor(x + OX), Math.floor(y + OY))) block(Math.floor(x + OX), Math.floor(y + OY)); }
  for (const p of STANDS) block(Math.floor(p.x), Math.floor(p.y)); // the bus station, its taxi and the driver
  for (const p of GREEN) if (p.kind === 'tree') post(Math.floor(p.x), Math.floor(p.y - 0.3));
  each((tx, ty) => { if (!reached(tx + 0.5 - OX, ty + 0.5 - OY) && !openSouth(tx + 0.5 - OX, ty + 0.5 - OY, tiles[idx(tx, ty)])) solid[idx(tx, ty)] = 1; });
  // The mended ways are open where they are laid
  for (const p of YARDS) near2(p, (tx, ty) => { const i = idx(tx, ty); if (tiles[i] === T.Gravel && inside(tx + 0.5 - OX, ty + 0.5 - OY, p)) solid[i] = 0; });
  for (const [w, t, p] of MENDS) for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], l = Math.hypot(c - a, d - b) || 1; for (let s = 0; s <= l; s += 0.5) for (let o = -w / 2; o <= w / 2; o += 0.5) { const x = Math.floor(a + ((c - a) * s - (d - b) * o) / l + OX), y = Math.floor(b + ((d - b) * s + (c - a) * o) / l + OY); if (inMap(x, y) && (tiles[idx(x, y)] === t || tiles[idx(x, y)] === T.Road)) solid[idx(x, y)] = 0; } }
  // North, east and south of the centre everything is closed but the street and what belongs to it
  const drawn = (tx: number, ty: number) => ty >= TOWN.y && ty < TOWN.y + TOWN.h && tx >= TOWN.x && tx < TOWN.x + TOWN.w;
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) { if (drawn(tx, ty)) { tx = TOWN.x + TOWN.w - 1; continue; } const k = ty * W + tx, t = tiles[k]; if (t === T.Grass || !openSouth(tx + 0.5 - OX, ty + 0.5 - OY, t)) solid[k] = 1; }
  for (const p of LAWNS) filled(p, (tx, ty) => { const k = idx(tx, ty); if (!drawn(tx, ty) && tiles[k] === T.Grass) solid[k] = 0; });
  for (const [, , p] of BUILDINGS) if (p.some(([x, y]) => y < -TY || x < -TX)) near2(p, (tx, ty) => { if (tiles[idx(tx, ty)] === T.Building) solid[idx(tx, ty)] = 1; });
  for (const [, p] of SOUTH_BUILDINGS) near2(p, (tx, ty) => { if (tiles[idx(tx, ty)] === T.Building) solid[idx(tx, ty)] = 1; });
  for (const [x, y] of southSolid()) block(Math.floor(x + OX), Math.floor(y + OY));

  // Gates and fences, sunshades and the covered terrace
  const at = (x: number, y: number) => block(Math.floor(x + OX), Math.floor(y + OY));
  for (const [, a, b] of FENCES) for (let t = 0; t <= 1; t += 0.05) at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
  for (const [x, y] of [...SHADES, ...PERGOLA, BILLBOARD, ...LANE_BOARD, FRONT.post, FRONT.covered, [FRONT.covered[0] - 1.35, FRONT.covered[1] + 0.5] as Pt, FRONT.ash]) at(x, y);
  for (const [x, y] of wireSquares()) at(x, y); // the cage around the football pitch
  // The garden wall beside the stairs, and what hangs over it
  for (let s = WALL.from; s < WALL.to; s += 0.4) at(...stair(s, WALL.o - 0.3));
  // The frames around Prolet's terrace
  for (const [a, b] of FRONT.panels) for (let x = a + 0.1; x < b; x += 0.4) at(x, FRONT.z);
  for (let y = FRONT.side[0]; y < FRONT.side[1]; y += 0.4) at(FRONT.x1, y);

  const tables = [
    // Left of the front door, between slatted benches: along the window, the last one under the painting
    seated(0, 'Прва маса', 'booth', 18, -2, 1, 2, 'WE'), seated(1, 'Последна маса', 'booth', 20, -2, 1, 2, 'WES'),
    // Right of it: high tables with their end at the window
    seated(2, 'Висока маса 1', 'high', 11, -2, 1, 2, 'WES'), seated(3, 'Висока маса 2', 'high', 8, -2, 1, 2, 'WE'), seated(4, 'Висока маса 3', 'high', 5, -2, 1, 2, 'WE'),
    // The dark shelf between the two pillars, and the round tables behind it
    seated(5, 'Меѓу столбовите', 'ledge', 11, 2, 2, 1, 'N'),
    seated(6, 'Тркалезна маса 1', 'round', 8, 3, 1, 1, 'NES'), seated(7, 'Тркалезна маса 2', 'round', 11, 3, 1, 1, 'WES'), seated(8, 'Тркалезна маса 3', 'round', 8, 6, 1, 1, 'NES'), seated(9, 'Тркалезна маса 4', 'round', 11, 6, 1, 1, 'NWE'),
    // The dark room behind the bar, two by two
    seated(10, 'Задна соба 1', 'booth', 5, 8, 1, 2, 'WE'), seated(11, 'Задна соба 2', 'booth', 9, 8, 1, 2, 'WE'), seated(12, 'Задна соба 3', 'booth', 5, 11, 1, 2, 'WE'), seated(13, 'Задна соба 4', 'booth', 9, 11, 1, 2, 'WE'),
    // Smoking area
    ...[-1, 2, 5, 8, 11].map((y, i) => makeTable(14 + i, `Пушачи ${i + 1}`, OX - 2, OY + y, 2, true)),
  ];
  // The terraces of the cafés in the centre, in rows with room to walk between them
  for (const { cafe, area, tables: most } of TERRACES) {
    const xs = area.map((p) => p[0]), ys = area.map((p) => p[1]); let n = 0;
    for (let y = Math.ceil(Math.min(...ys)) + 1; y < Math.max(...ys) - 1 && n < most; y += 4) for (let x = Math.ceil(Math.min(...xs)) + 1; x < Math.max(...xs) - 2 && n < most; x += 5) {
      const ok = [[-0.8, -0.8], [2.8, -0.8], [-0.8, 1.8], [2.8, 1.8]].every(([a, b]) => { const k = idx(Math.floor(x + a + OX), Math.floor(y + b + OY)); return inside(x + a, y + b, area) && !solid[k] && [T.Plaza, T.Concrete, T.Grass, T.Paver].includes(tiles[k]); });
      if (ok) { n++; tables.push({ ...makeTable(tables.length, cafe, x + OX, y + OY, 2), cafe }); }
    }
  }
  for (const t of tables) block(t.x, t.y, t.w, t.h);

  const add = (kind: PropKind, x: number, y: number, v = 0, solidW = 0) => {
    const tx = OX + x, ty = OY + y;
    if (!inMap(tx, ty)) return;
    props.push({ kind, x: tx + 0.5, y: ty + 0.95, v });
    if (kind === 'lamp' || kind === 'tree' || kind === 'pine') post(tx, ty);
    else if (solidW) block(tx - ((solidW - 1) >> 1), ty, solidW);
  };

  // The bar stands against the wall to the smoking area: a short leg towards the door, a long one along the round tables
  add('counter', 4, 1, 0); add('counter', 5, 1, 5); add('counter', 6, 1, 0); add('side', 6, 2, 0); add('espresso', 4, 5, 1);
  for (let y = 3; y <= 7; y++) { add('side', 4, y, [2, 1, 0, 2, 5][y - 3]); add('side', 6, y, [5, 0, 3, 1, 0][y - 3]); }
  add('barista', 5, 6);
  block(COUNTER.x0, COUNTER.y0, 3, 7);
  // Beer bottles on shelves: they begin a step behind the pillar and turn left at the end of the hall, towards the WC
  for (let y = 4; y <= 7; y++) { props.push({ kind: 'wall', x: OX + 13.5, y: OY + y + 0.95, v: y === 7 ? 4 : 12 }); block(OX + 13, OY + y); }
  add('sink', 18, 10, 0, 1); block(OX + 17, OY + 10); add('toilet', 17, 7, 0, 1); block(OX + 16, OY + 8); // the last one: behind the divider
  block(OX + 9, OY + 2); // the charging station beside the pillar
  add('plant', 2, -2, 1, 1); add('plant', 2, 12, 0, 1);
  add('plant', 13, -5, 0, 1); add('plant', 16, -5, 1, 1); add('board', 17, -5, 0, 1);

  add('monument', 17, -33, 0, 3); block(OX + 16, OY - 34, 3);
  SIGNS.forEach((g, i) => { if (g.stand && !g.gone) { props.push({ kind: 'sign', x: OX + g.x, y: OY + g.y, v: i }); block(Math.floor(OX + g.x - 0.5), Math.floor(OY + g.y - 0.2), 1); } });
  add('postbox', -55, -26, 0, 1);
  // River and its neighbour by the bridge, both against the wall of the river; River's terrace
  for (const [house, v] of [[RIVER_HOUSE, 0], [NEIGHBOUR, 1]] as const) { const [x, y] = beside(house.at, (house.e[0] + house.e[1]) / 2, house.s[1]); add('kiosk', x - 0.5, y - 0.95, v); for (let s = house.s[0]; s <= house.s[1]; s += 0.4) for (let e = house.e[0]; e <= house.e[1]; e += 0.4) at(...beside(house.at, e, s)); }
  for (const [x, y] of [...BISTROS, POLE]) at(x, y); for (const p of LONG_TABLES) for (const s of [-1, 0, 1]) at(...beside(p, 0, s));
  block(OX + 23, OY - 5, 11, 10); for (const x of [24.3, 26.3, 30.2, 31.4, 33.2]) at(x, -5.6); // La Cucina, east of Prolet, and its tables
  block(OX + 50, OY + 22, 2, 5); // the steps and the ramp of the tax office
  // The Christmas market around the fountain: wooden stalls and a tree
  for (const [x, y, v] of MARKET) { add('stall', x, y, v, 0); block(OX + x - 1, OY + y - 1, 3, 2); }
  add('xmas', 1, -86, 0, 1);
  add('swing', -7, -18, 0, 3); add('slide', -8, -24, 0, 2); add('slide', -10, -37, 1, 2);
  // The fountain of the centre is a pool, not jets: nobody walks through it
  filled(RICE, (tx, ty) => { solid[idx(tx, ty)] = 1; });
  each((tx, ty) => { const x = tx + 0.5 - OX, y = ty + 0.5 - OY; if ((x > STAIRS[0][0] && x < STAIRS[1][0] && y > STAIRS[0][1] - 0.4 && y < STAIRS[1][1] + 0.4)) solid[idx(tx, ty)] = 1; });
  // The gallery on the low row of the arcade: open up there, closed along its parapet
  for (let y = GALLERY.north + 0.5; y < GALLERY.edge + 1; y++) for (let x = GALLERY.way[0] + 0.5; x < GALLERY.way[2]; x++) { const i = idx(Math.floor(x + OX), Math.floor(y + OY)); if (x > GALLERY.west && x < GALLERY.front && y > GALLERY.shops && y < GALLERY.south) { tiles[i] = T.Plaza; solid[i] = 0; } if (galleryEdge(x, y)) solid[i] = 1; }
  for (const [x, y] of [...PASSAGE_POSTS, ...BOARD, ...STUMPS, CORNER_SIGN]) at(x, y);
  { const [[x0, y0], [x1, y1]] = SIDE_STEPS; for (let y = y0 + 0.5; y < y1; y++) for (let x = x0 + 0.5; x < x1; x++) at(x, y); }
  for (const [x, y] of TOWERS) for (const j of [-1, 0]) for (const i of [-1, 0]) at(x + i + 0.5, y + j + 0.5);
  for (const [x, y, w, d] of HUTS) for (let j = -d / 2; j < d / 2; j++) for (let i = -w / 2; i < w / 2; i++) at(x + i + 0.5, y + j + 0.5);
  for (const [x, y, , d] of CHESTS) for (let v = y - d + 0.3; v < y + d; v += 0.5) at(x, v);
  for (const [x, y] of [...CONTAINERS, ZINC, GATEPOST, ...MAALO_SOLID, ...BED_SOLID, ...INNO_SOLID, ...WEST_SOLID, STONE, ...TAPS]) at(x, y);
  for (const [x, y] of RICE_LAMPS) post(Math.floor(x + OX), Math.floor(y + OY));
  // The small park: walls, fence, castle, slide, posts of the swings, tables
  // Keep the same reserved cells for cars. Pedestrians use the actual ledge caps.
  for (const [a, b] of LEDGES) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 3);
    for (let i = 0; i <= n; i++) post(Math.floor(OX + a[0] + (b[0] - a[0]) * i / n), Math.floor(OY + a[1] + (b[1] - a[1]) * i / n));
  }
  for (const [a, b] of PICKETS) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 3); for (let i = 0; i <= n; i++) at(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n); }
  for (let y = HOUSE[1] - 1; y < LODGE[1] + 1; y++) for (const x of [-0.7, 0.3]) at(HOUSE[0] + ((LODGE[0] - HOUSE[0]) * (y - HOUSE[1])) / (LODGE[1] - HOUSE[1]) + x, y);
  for (const x of [-1, 0, 1]) { at(SLIDE[0] + x, SLIDE[1]); at(SEESAW[0] + x, SEESAW[1]); } for (const [a, b] of BARS) { at(...a); at(...b); }
  for (const [x, y] of BOARDS) for (const i of [-0.6, 0.4]) at(x + i, y);
  LAWN.forEach(([x, y], i) => { const [u, v] = LAWN[(i + 1) % LAWN.length]; for (let t = 0; t < 1; t += 0.05) at(x + (u - x) * t, y + (v - y) * t); });
  const sit = (list: [number, number, number][]) => { for (const [x, y, a] of list) {
    const X = x + OX, Y = y + OY, k = idx(Math.floor(X), Math.floor(Y)), s = Math.sin(a), c = Math.cos(a);
    if (solid[k] || (y < -170 && tiles[k] === T.Road) || tables.some((t) => t.bench && Math.hypot(t.x - X, t.y - Y) < 2.5)) continue;
    props.push({ kind: 'bench', x: X, y: Y + 0.45, v: 0 });
    const dir: Dir = Math.abs(s) > Math.abs(c) ? (s > 0 ? 2 : 1) : c > 0 ? 0 : 3;
    tables.push({ id: tables.length, name: 'Клупа', x: X, y: Y, w: 0, h: 0, tall: false, smoke: false, look: 'plain', cafe: 'Клупа', bench: true, seats: [-0.7, 0, 0.7].map((o) => ({ x: X + c * o + s * 0.05, y: Y - s * o + c * 0.05, dir, a })) });
  } };
  sit(benches());
  for (const [x, y] of [...LAMPS, ...CENTRE_LAMPS, ...GROVE_LAMPS]) if (!solid[idx(x + OX, y + OY)] && !(y < -170 && tiles[idx(Math.floor(x + OX), Math.floor(y + OY))] === T.Road)) add('lamp', x, y, 0, 1);
  for (const [x, y] of [...BINS, ...CENTRE_BINS, ...GROVE_BINS]) if (!solid[idx(x + OX, y + OY)] && !(y < -170 && tiles[idx(Math.floor(x + OX), Math.floor(y + OY))] === T.Road)) add('bin', x, y, 0, 1);

  // Every tree where it was seen. Where the game has a wall, a road or a path instead, the nearest free spot does
  add('tree', FRONT.tree[0], FRONT.tree[1], 0, 1); // in a hole in the paving
  for (const [x, y, v] of [...TREES, ...CENTRE_TREES, ...GROVE_TREES]) {
    let best: Pt | null = null, near = 4.6;
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
      const X = Math.floor(x) + i, Y = Math.floor(y) + j, k = idx(X + OX, Y + OY), t = tiles[k], d = Math.hypot(i, j);
      if (!inMap(X + OX, Y + OY) || solid[k] || !(t === T.Grass || t === T.Concrete || t === T.Sand || (t === T.Plaza && (Y < -61 || X < -9)))) continue;
      if ([-1, 0, 1].some((a) => [-1, 0, 1].some((b) => [T.Bank, T.Water].includes(tiles[idx(X + OX + a, Y + OY + b)])))) continue; // not in the wall of the river
      // One can still walk past on every side
      if (props.some((p) => Math.abs(p.x - X - OX - 0.5) < 1.5 && Math.hypot(p.x - X - OX - 0.5, p.y - Y - OY - 0.95) < 1.5) || Math.hypot(X + OX - SPAWN.x, Y + OY - SPAWN.y) < 4) continue;
      const cost = d + (t === T.Plaza ? 1.5 : 0); if (cost < near) { near = cost; best = [X, Y]; }
    }
    if (best) add(v >= CEDAR ? 'pine' : 'tree', best[0], best[1], v >= CEDAR ? v - CEDAR : v, 1);
  }
  // Thousands of plants: each asks only what stands in the squares around it
  const beds = new Map<number, Prop[]>(), bed = (x: number, y: number) => Math.floor(y / 4) * 2048 + Math.floor(x / 4), sow = (p: Prop) => { const k = bed(p.x, p.y), l = beds.get(k); if (l) l.push(p); else beds.set(k, [p]); };
  const crowd = (x: number, y: number, r: number) => { for (let j = -4; j <= 4; j += 4) for (let i = -4; i <= 4; i += 4) if (beds.get(bed(x + i, y + j))?.some((p) => Math.hypot(p.x - x, p.y - y) < r)) return true; return false; };
  for (const p of props) sow(p);
  for (const [kind, x, y, v] of SOUTH_TREES) {
    const k = idx(Math.floor(x + OX), Math.floor(y + OY)), t = tiles[k]; if (t === T.Building || t === T.Road || (kind !== 'bush' && crowd(x + OX, y + OY, 1.6))) continue;
    const p: Prop = { kind, x: OX + x, y: OY + y, v }; props.push(p); sow(p); if (kind !== 'bush') post(Math.floor(x + OX), Math.floor(y + OY - 0.3));
  }
  for (let s = 7.5, i = 0; s < WALL.to; s += 1.9, i++) { const [x, y] = stair(s, WALL.o - 1.4); add('bush', Math.floor(x), Math.floor(y), i % 4); }
  for (const [x, y] of INNO_BUSHES) props.push({ kind: 'bush', x: x + OX, y: y + OY, v: Math.abs(Math.round(x)) % 4 });
  for (const [x, y] of HEDGES) add('bush', Math.round(x), y, Math.round(x) % 4);

  // Trees and bushes on open grass, away from paths and the way into the bar
  const rand = rng(2300);
  // Looked up by squares of five metres: asking everything on the map took a second on a slow phone
  const taken = new Map<number, Pt[]>(), cell = (x: number, y: number) => Math.floor(y / 5) * 1000 + Math.floor(x / 5);
  const take = (x: number, y: number) => { const k = cell(x, y), l = taken.get(k); if (l) l.push([x, y]); else taken.set(k, [[x, y]]); };
  const crowded = (x: number, y: number, gap: number) => { for (const j of [-5, 0, 5]) for (const i of [-5, 0, 5]) if (taken.get(cell(x + i, y + j))?.some(([a, b]) => Math.hypot(a - x, b - y) < gap)) return true; return false; };
  for (const p of props) take(p.x, p.y);
  const open = (x: number, y: number, r: number) => {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (!inMap(x + i, y + j) || tiles[idx(x + i, y + j)] !== T.Grass) return false;
    }
    return true;
  };
  // The woods south of the centre, with their own dice, so that no other tree moves
  const dice = rng(7100);
  for (const wood of WOODS) for (let y = Math.min(...wood.map((p) => p[1])); y < Math.max(...wood.map((p) => p[1])); y += 6.6) for (let x = Math.min(...wood.map((p) => p[0])); x < Math.max(...wood.map((p) => p[0])); x += 6.6) {
    const px = x + dice() * 4.4, py = y + dice() * 4.4, k = dice(), tx = Math.floor(px + OX), ty = Math.floor(py + OY);
    if (!inside(px, py, wood) || inside(px, py, GLADE) || !open(tx, ty, 1) || crowded(tx + 0.5, ty + 0.95, 4.2)) continue;
    take(tx + 0.5, ty + 0.95); props.push({ kind: k < 0.94 ? 'tree' : 'pine', x: tx + 0.5, y: ty + 0.95, v: k < 0.55 ? 0 : k < 0.8 ? 2 : k < 0.94 ? 4 : 1 }); post(tx, ty);
  }
  const west = TX - 272; // wider since: the trees of the old part stay where they were
  for (let n = 0; n < 62_000; n++) {
    const x = TOWN.x + (n < 48_000 ? west + Math.floor(rand() * (272 + EDGE.x)) : Math.floor(rand() * west)), y = TOWN.y + Math.floor(rand() * (TY + EDGE.y)), kind = rand(), v = Math.floor(rand() * 4);
    if (Math.hypot(x - SPAWN.x, y - SPAWN.y) < 5) continue;
    const big = kind < 0.6; if (inside(x - OX, y - OY, GROVE)) continue;
    if (Math.hypot(x - OX - RING.x, y - OY - RING.y) < RING.r + 1) continue; // corners.ts plants the roundabout
    if (!open(x, y, big ? 1 : 0) || (big && surveyed(x - OX, y - OY))) continue;
    const gap = big ? 4.2 : 2.6;
    if (crowded(x + 0.5, y + 0.95, gap)) continue;
    take(x + 0.5, y + 0.95);
    // The lawn of the park is open: shrubs only here and there
    if (!big && inside(x - OX, y - OY, PARK) && v) continue;
    props.push({ kind: kind < 0.42 ? 'tree' : big ? 'pine' : 'bush', x: x + 0.5, y: y + 0.95, v });
    if (big) post(x, y);
  }

  const place = (name: string, sub: string, x0: number, y0: number, x1: number, y1: number): Place =>
    ({ name, sub, x0: x0 + OX, y0: y0 + OY, x1: x1 + OX, y1: y1 + OY });
  const places = [
    ...SLOTS.map((q) => place(HOME, 'Зад затворена врата', q.x - OX - 1, q.y - OY - 1, q.x - OX + 13, q.y - OY + 10)),
    place('Пролет', 'Дел за пушачи', -4, -4, 3, 14),
    place('Пролет', 'Пролет бар', 3, -4, 23, 14),
    place('WC', 'Prolet', 16, 7, 19, 11),
    place('Ла Кучина', 'Пицерија', 23, -7, 34, 5),
    place('Новогодишен базар', 'Новогодишен пазар', -15, -90, 25, -71),
    place('Пред Пролет', 'Пред Пролет', -6, -12, 31, -4),
    place('Никола Карев', 'Споменик на Никола Карев', 9, -42, 25, -26),
    place('Ривер', 'Кафе за носење', -22, -50, -12, -27),
    place('Детско игралиште', 'Детско игралиште', -12, -41, -2, -13),
    place('Македонска Пошта', 'Пошта', -90, -56, -46, 1),
    place('Парк на кејот', 'Игралиште и сенка', -46, -216, -12, -161),
    place('Центар на културата „Бели мугри“', 'Дом на култура', -34, -160, 13, -93),
    place('Ловен Дом', 'Музеј', 86, 12, 112, 40),
    place('Плоштад', 'Плоштад со фонтаната', -26, -103, 33, -61),
    place('Сетек', 'Бела техника', -60, 31, -46, 42),
    place('Уни Конзум', 'Книжарница', 68, 104, 78, 114),
    place('ПЗУ Др Ленче', 'Доктор', 76, 52, 91, 64),
    place('Фрмата Базата', 'Музеј', 88, -88, 100, -72),
    place('Мистер Блек', 'Кафе-бар', -13, 100, 14, 130),
    place('Два Другара', 'Ресторан', 59, 45, 65, 60),
    place('Аптека Зегин', 'Аптека', 101, 74, 114, 90),
    place('Буре', 'Кафе-бар', -141, -162, -122, -131),
    place('Војни Отсек', 'Станови', 14, 84, 54, 106),
    place('Полициска станица', 'Полициска станица', 90, 115, 130, 160),
    place('Спортски терени', 'Спортски терени', -144, 92, -100, 130),
    place('Паркинг', 'Паркинг на Никола Карев', -20, 11, -5, 66),
    place('ул. Никола Карев', 'ул. Никола Карев', -30, 72, -4, 130),
    place('ул. Маршал Тито', 'ул. Маршал Тито', -58, -62, -38, 66),
    place('ул. Маршал Тито', 'ул. Маршал Тито', -80, -170, -54, -62),
    place('Кочанска Река', 'Кочанска Река', -47, -86, -26, 68),
    place('Парк на Револуцијата', 'Парк на Револуцијата', -40, -170, 34, -70),
    place('Парк на Револуцијата', 'Парк на Револуцијата', -30, -86, 51, -3),
    place('Кеј на Револуцијата', 'Кеј на Револуцијата', 6, -170, 48, -118),
    place('ул. Тодосија Паунов', 'ул. Тодосија Паунов', 34, -118, 72, 60),
    place('бул. Стево Теодосиевски', 'бул. Стево Теодосиевски', -144, 62, 84, 88),
    place('ул. 4-ти Јули', 'ул. 4-ти Јули', 88, -170, 112, 12),
    place('ул. Тодосија Паунов', 'ул. Тодосија Паунов', 72, 60, 112, 116),
    place('ул. Тодосија Паунов', 'ул. Тодосија Паунов', 100, 90, 176, 160),
    place('Крушарско Маало', 'Крушарско Маало', -144, -120, -58, 62),
    place('Фонтана на Оризот', 'Фонтана со оризот', -172, -258, -155, -233),
    place('Стоковна куќа', 'Стоковна куќа', -163, -293, -120, -256),
    place('Мост кај Стоковната', 'Мост', -116, -305, -76, -286),
    place('Трговски центар', 'Трговски центар', -186, -286, -106, -163),
    place('Кочанска Река', 'Кочанска Река', -150, -350, -45, -160),
    place('Парк на Револуцијата', 'Парк на Револуцијата', -78, -285, 6, -140),
    place('ул. Маршал Тито', 'ул. Маршал Тито', -165, -350, -72, -165),
    place('Парк Асном', 'Парк АСНОМ', -36, -350, 112, -190),
    place('InnoVerse', 'ул. Димитар Влахов', -240, -128, -227, -112),
    place('ул. Димитар Влахов', 'ул. Димитар Влахов', -240, -350, -186, -140),
    place('ул. Димитар Влахов', 'ул. Димитар Влахов', -272, -152, -229, -72),
    place('ул. Димитар Влахов', 'ул. Димитар Влахов', -344, -80, -272, 62),
    place('бул. Стево Теодосиевски', 'бул. Стево Теодосиевски', -368, 58, -144, 90),
    place('СОУ „Љупчо Сантов“', 'Средно училиште', -246, 78, -180, 130),
    ...SOUTH_PLACES.map(([name, sub, x0, y0, x1, y1]) => place(name, sub, x0, y0, x1, y1)),
    place('Кочани', 'Центар', -OX, -OY, W - OX, H - OY),
    ...([['Планинска куќарка', 'Топол чај покрај печка', HUT.x - 6, HUT.y - 6, HUT.x + 6, HUT.y + 6], ['Пониква', 'Паркинг, 1570 метри', Math.min(...LOT.map((p) => p[0])), Math.min(...LOT.map((p) => p[1])), -53, 134], ['Ски-патека Пониква', 'Лифт и санкање', -112, 176, Math.max(...MEADOW.map((p) => p[0])), 462], ['Пониква', 'Осоговски Планини', WALK.x0, WALK.y0, WALK.x1, WALK.y1]] as [string, string, number, number, number, number][])
      .map(([name, sub, a, b, c, d]) => ({ name, sub, x0: a + PX, y0: b + PY, x1: c + PX, y1: d + PY })),
  ];
  for (const [x, y] of [...firmPosts(), ...shedPosts(), ...marketPosts()]) post(x, y);
  for (const [x, y, wall] of homeTiles()) { tiles[idx(x, y)] = wall ? T.Wall : T.Floor; solid[idx(x, y)] = Number(wall); }
  // Cars and map generation keep the original binary grid.
  const walking = solid.slice();
  for (let i = 0; i < solid.length; i++) if (solid[i] === reserved) { walking[i] = 0; solid[i] = 1; }
  sit([WEST_BENCH]); const late = tables.pop()!; // gets its number after all others, so that theirs stay
  const footprints = new Footprints([...props, ...GREEN], [...tables, late], RICE_LAMPS, LEDGES, [...gymBlocks(), ...hubBlocks(), ...firmBlocks(), ...shedBlocks(), ...marketBlocks()]);
  tables.push(...hubTables(tables.length)); tables.push(prisonTable(tables.length)); tables.push(...mountainTables(tables.length)); tables.push(...homeTables(tables.length));
  tables.push({ ...late, id: tables.length });
  return { tiles, solid, walking, footprints, buildings, props, tables, places };
}

/** Smaller tables, for whoever only plays: the server and the tests change theirs. */
export function compact(world: World) { world.solid = new Bits(world.solid) as unknown as Uint8Array; world.walking = new Bits(world.walking) as unknown as Uint8Array; return world; }

const R = 0.28; // half width of a player's feet

export function blocked(world: World, x: number, y: number, skip?: Shape) {
  if (up(x)) return !!touching(x, y, 0.27);
  for (const [dx, dy] of [[-R, -0.3], [R, -0.3], [-R, 0], [R, 0]]) {
    const tx = Math.floor(x + dx), ty = Math.floor(y + dy);
    if (!inMap(tx, ty) || flag(world.walking, idx(tx, ty))) return true;
  }
  return bumps(x, y - 0.15) || !!world.footprints.contact(x, y, skip);
}

/** Standing at the bar on any side, close enough to reach over to the radio; from the smoking area it is open too. */
export function atBar(x: number, y: number, slack = 0) {
  const r = 1.1 + slack;
  if (x > COUNTER.x0 - 2 - slack && x <= COUNTER.x0 && y > COUNTER.y0 + 1.8 && y < COUNTER.y1 + 1) return true;
  return x > COUNTER.x0 - r && x < COUNTER.x1 + 1 + r && y > COUNTER.y0 - r && y < COUNTER.y1 + 1 + r + 0.2;
}
/** The kind of market stall one stands at, see STALLS in bag.ts, or null: around the fountain, in Blagica Kitchen, or on the green market. */
export function stallAt(x: number, y: number) {
  if (inKitchen(x, y)) { const [a, b] = gymOut(15.6, KITCHEN.counter); return { x: OX + a - 0.5, y: OY + b, v: 4 }; }
  const green = marketStallAt(x, y); if (green) return { x: green.x + OX - 0.5, y: green.y + OY - 0.4, v: green.v };
  let best: { x: number; y: number; v: number } | null = null, d = 2.5;
  for (const [a, b, v] of MARKET) { const e = Math.hypot(OX + a + 0.5 - x, OY + b + 1 - y); if (e < d) { d = e; best = { x: OX + a, y: OY + b, v }; } }
  return best;
}
/** The door of River, the café at the wall of the river. */
export const STATION = { x: OX - 15.3, y: OY - 42.4 };
/** Standing at that window, close enough to get a coffee to go. */
export const atStation = (x: number, y: number, slack = 0) => Math.abs(x - STATION.x) < 2.4 + slack && y > STATION.y - 0.2 && y < STATION.y + 2.2 + slack;
/** How far a spot is from the bar's walls; 0 inside. */
export const fromBar = (x: number, y: number) => Math.hypot(Math.max(BAR.x0 - x, 0, x - BAR.x1 - 1), Math.max(BAR.y0 - y, 0, y - BAR.y1 - 1));

/** Closest standable point to a seat, used when somebody gets up. */
export function standPoint(world: World, table: Table, seat: number) {
  const s = table.seats[seat];
  for (let r = 0; r < 4; r += 0.25) {
    for (let a = 0; a < 16; a++) {
      const x = s.x + Math.cos((a * Math.PI) / 8) * r, y = s.y + Math.sin((a * Math.PI) / 8) * r;
      if (!blocked(world, x, y)) return { x, y };
    }
  }
  return { ...SPAWN };
}
