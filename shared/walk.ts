/**
 * What stands along the streets around the park, as seen on the walk of 29 December 2026 (art/town-notes.md): bays with
 * the cars parked there, gates, low fences, sunshades. Metres from Prolet. None of these outlines are measured;
 * they are set out in the order and the rough sizes that were seen.
 */
import { CENTRE_TREES } from './centre-looks.js';
import type { Pt } from './world.js';

/** Bays beside the road, square to it. The zebra crossings and the paths of the park lie in the gaps between them. */
export const BAYS: Pt[][] = [
  [[31, -97], [34.6, -79], [29.6, -78.1], [26, -96.1]], [[36.1, -72], [42.2, -46], [37.2, -45.1], [31.1, -71.1]], [[44.1, -38], [49.1, -15], [44.1, -14.1], [39.1, -37.1]],
  [[56, 10], [61.4, 28], [57.1, 28.9], [51.7, 10.9]],
];
/**
 * ул. Маршал Тито from NLB to the roundabout, measured on three pictures of June 2026: two lanes one way south, and cars at an
 * angle along the river. The kerb there, and the way the cars point (north is 0).
 */
export const RIVERSIDE: Pt[] = [[-42, 9], [-38.4, 9], [-36.7, 15], [-37.3, 26], [-39, 46], [-41.4, 51.5], [-44.5, 54], [-48, 54], [-47, 40]];
export const SLANT = { from: 27.6, step: 3.9, bays: 5, a: (140 * Math.PI) / 180, long: 5.4 };
/** Where the kerb of the river side runs. */
export const kerbAt = (y: number) => -36.7 - (y - 15) * 0.0742;
/** The middle of bay i. */
export const bay = (i: number): Pt => { const y = SLANT.from + (i + 0.5) * SLANT.step, l = 2.45; return [kerbAt(y) - Math.sin(SLANT.a) * l, y + Math.cos(SLANT.a) * l]; };
/** The western roundabout: middle, island, and how wide the road around it is (OpenStreetMap). White stones, a striped kerb. */
/** The roundabout at Тодосија Паунов: lawn behind a low wall, a ring of cobbles, asphalt. Radii from the satellite picture and OpenStreetMap. */
export const RING = { x: 71, y: 74.2, r: 7.4, stones: 10.6, road: 16 };
/** The paved islands between its lanes, with a kerb in yellow and black. */
export const ISLANDS: [number, number][][] = [[[68.4, 57.6], [74.4, 58.2], [69.2, 51.5]], [[47, 73], [55.2, 72.6], [54.8, 77.2], [47, 74.6]], [[85.6, 81.6], [83, 86.4], [92.4, 91]]];
export const ROUND = { x: -66.5, y: 79.5, r: 6.8, road: 6.4 };

/** A car in a bay, one of those in cars.ts: x, y, heading (0 north, π/2 east), colour. */
export type Still = [number, number, number, number];
const PAINT = [2, 0, 4, 1, 3, 2, 4, 5, 3, 0, 1];
/** Noses to the park, one bay left free now and then to walk through. */
const inBays = BAYS.flatMap(([a, b, c], k) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, w = Math.hypot(c[0] - b[0], c[1] - b[1]) / 2 + 0.15, out: Still[] = [];
  for (let s = 1.5, i = 0; s < l - 1; s += 2.65, i++) if (i % 5 !== 3) out.push([a[0] + ux * s - uy * w, a[1] + uy * s + ux * w, Math.atan2(uy, ux) + ((i + k) % 4 === 1 ? 0 : Math.PI), PAINT[(i * 3 + k * 5) % PAINT.length]]);
  return out;
});
/** The car park of the shopping centre, measured from above: where a car stood then, from north to south. First the row at the arcade, then the one towards the street. */
const LOT: [number, number[]][] = [[-105.6, [-239.5, -237.2, -234.7, -232.4, -229.9, -227.3, -224.5]], [-101.9, [-214.2, -209.4, -207, -204.6, -202.1, -199.6, -196.9, -189.7, -184.5, -181.8, -176.7]],
  [-96.5, [-230.6, -228, -225.5]], [-92.5, [-216.5, -211.8, -209.3]], [-90.7, [-196.8, -189.3, -187, -184.8]]];
/** And the lot behind the towers; which bays are taken is made up. */
const inCentre: Still[] = [
  ...LOT.flatMap(([x, ys], k) => ys.map((y, i): Still => [x, y, (k < 2) === (i % 3 > 0) ? Math.PI / 2 : -Math.PI / 2, PAINT[(i * 3 + k * 2) % PAINT.length]])),
  // In the bays with yellow lines along the street
  ...([[-87.1, -214], [-84.2, -201.2], [-82.9, -195.4]] as const).map(([x, y], i): Still => [x, y, -0.23, PAINT[(i * 5 + 1) % PAINT.length]]),
  ...Array.from({ length: 8 }, (_, i): Still => [-204.4 + i * 2.7, -162.3, i % 3 ? 0 : Math.PI, PAINT[(i * 4 + 1) % PAINT.length]]).filter(([x, y], i) => i % 5 !== 4 && !CENTRE_TREES.some(([a, b]) => Math.abs(a - x) < 2.6 && Math.abs(b - y) < 1.5)),
];
export const STILL: Still[] = [
  ...inBays, ...inCentre,
  ...[0, 2, 4].map((i): Still => [...bay(i), SLANT.a, [3, 1, 2][i / 2]]),
  // Along the river side of ул. Маршал Тито, and square to the boulevard under the lindens
  ...([[-52, -46, 0.24], [-41, -43, 0.16], [-21.5, -39.9, 0.08], [-16.2, -39.7, 0.08], [-10.9, -39.6, 0], [3, -39.6, 0], [8.5, -39.6, 0], [46, -42.7, 0.17]] as const).map(([y, x, a], i): Still => [x, y, -a, PAINT[(i * 4) % PAINT.length]]),
  ...[8, 10.7, 13.4, 24, 26.7, 32.1, 37, 39.7, 42.4].map((x, i): Still => [x, 64.4, i % 3 ? 0 : Math.PI, PAINT[(i * 5 + 1) % PAINT.length]]),
  [36.9, -4.1, 1.62, 0], [42.4, -4.5, 1.48, 4], [36.4, 2, 0, 4], [39.2, 2.1, 0.05, 4], [42, 2, Math.PI, 2], [48.2, -5.4, 1.55, 4], [48.3, -2.9, -1.55, 1], // the yard beside La Cucina
];

/** gate: iron, two wings. wall: plastered, with an iron gate in the middle. slabs: a chain on small white slabs. */
/** bars: around the playground, with a gate between two pieces. pickets: concrete, with green wire above. stones: a low wall. They are drawn in src/three/park.ts. */
export const FENCES: ['gate' | 'wall' | 'slabs' | 'bars' | 'pickets' | 'stones' | 'iron' | 'steel', Pt, Pt][] = [
  ['steel', [-172, -279.5], [-172, -272]], ['steel', [-172, -270], [-172, -264.5]], // beside the shops in front of the towers
  ['gate', [43.2, -86.1], [44, -81.4]], ['gate', [46.6, -69.4], [47.2, -66.6]], // between the houses across from the park
  ['wall', [27.7, -133.7], [24.8, -138.7]], ['gate', [-70.2, -123.4], [-71.6, -127]], // Кеј на Револуцијата; Pace Garden
  ['bars', [-2.4, -14.4], [-5.4, -28.6]], ['bars', [-6.7, -34.8], [-6.9, -35.6]], ['bars', [-7.8, -39.8], [-8.05, -41]], ['bars', [-8.05, -41], [-10.4, -41]], ['bars', [-2.4, -14.4], [-5.8, -14]],
  ['pickets', [34.4, -6.3], [48, -7.5]], ['stones', [37.9, -36.8], [42.8, -14.6]], ['stones', [45.5, -6.9], [45.3, -2.2]], ['iron', [51.2, 28.3], [57.2, 29]],
  ['slabs', [-55.6, -43], [-54.1, -30]], ['slabs', [-53.2, -22], [-51.7, -10]], // the lawn of the post office
];
/** The brick post across the path from the end of the pickets; the other stands at their end. */
export const GATEPOST: Pt = [49.2, -11];
/** The wall of the river runs this much off north and south. */
export const QUAY_TURN = Math.atan2(10, 51);
/**
 * The two container houses at that wall, the café River and its neighbour by the bridge. at: a spot on the wall; e: metres away from
 * the river, s: metres along the wall to the south. Measured from two spots across the river and from the air. Drawn in src/three/river.ts.
 */
export const RIVER_HOUSE = { at: [-19.27, -45.2] as Pt, e: [0.6, 5], s: [-3.4, 3.4] }, NEIGHBOUR = { at: [-21.35, -55.8] as Pt, e: [0.6, 3.7], s: [-4.2, 4.2] };
export const beside = ([x, y]: Pt, e: number, s: number): Pt => [x + e * Math.cos(QUAY_TURN) + s * Math.sin(QUAY_TURN), y - e * Math.sin(QUAY_TURN) + s * Math.cos(QUAY_TURN)];
/** River's terrace: big sunshades, folding tables with four chairs (x, y, turn), long high tables along the wall, a concrete pole. */
export const RIVER_SHADES: Pt[] = [[-16.6, -38.6], [-15.9, -33.6], [-14.9, -28.6]];
export const BISTROS: [number, number, number][] = [[-17, -40.6, 0.1], [-15.3, -38.4, 0.5], [-14, -35.4, 0.9], [-14.7, -33.4, 0.2], [-13.6, -31.8, 0.6], [-13.8, -28.4, 0.7]];
export const LONG_TABLES: Pt[] = [[-16.6, -36.2], [-15.5, -31]], POLE: Pt = [-18.9, -50.2];
/** Cream sunshades of the cafés on the quay; those after River's have a table and chairs right under them. */
export const SHADES: Pt[] = [...RIVER_SHADES, [-11, -15], [-9.9, -9]];
/** The covered terrace south of Ginger: its corners. */
export const PERGOLA: Pt[] = [[-69.5, -92], [-64.5, -92], [-65.5, -85.5], [-69.5, -85.5]];
/** On a concrete post at the corner of the culture centre. */
export const BILLBOARD: Pt = [21.5, -116.5];
/** The board at the lane beside the post office: its two ends. */
export const LANE_BOARD: [Pt, Pt] = [[-53.6, -5.3], [-51.4, -8]];
/** Red and white posts of rubber down the middle of Димитар Влахов at the square, so that nobody turns left. Cars just bend them, so they stop nobody here. */
export const RUBBER: Pt[] = [...Array.from({ length: 11 }, (_, i): Pt => [-191.2 + i * 1.88, -294.7]), ...Array.from({ length: 10 }, (_, i): Pt => [-163.9 + i * 1.8, -294.3]), [-209.9, -295.9], [-211.5, -295.7], [-213.2, -295.5], [-214.9, -295.4], [-217.4, -295.4], ...Array.from({ length: 6 }, (_, i): Pt => [-233.2, -292.5 - i * 2.03])];
/** Posts at the kerb, most of them leaning. */
export const BOLLARDS: Pt[] = [[-223.6, -292], [-225.8, -291.6], [-227.4, -290], [-228, -287.6], ...Array.from({ length: 16 }, (_, i): Pt => [5 + i * 2.9, 82.6]), ...Array.from({ length: 24 }, (_, i): Pt => [-139 + i * 2.8, 66.2]), ...Array.from({ length: 13 }, (_, i): Pt => [26 - i * 1.53, -116.5 - i * 2.6]), ...Array.from({ length: 5 }, (_, i): Pt => [27.6 - i * 0.35, -101.5 - i * 2.4])];
/**
 * The terrace in front of Prolet, from a maintainer's photos of 30 December 2026: green steel frames with wire mesh and a wooden rail on
 * top, planters on wheels behind some of them, an opening towards the park, and one side shut off from the neighbour.
 * Each panel: from, to, and whether a planter stands behind it.
 */
export const FRONT = { z: -9.5, x0: -4, x1: 22.5, gap: [13.1, 16.6], panels: [
  [-4, -2, true], [-2, 1.4, false], [1.4, 3.4, true], [3.4, 6.8, false], [6.8, 8.8, true], [8.8, 11, true], [11, 13.1, true], // west of the opening
  [16.6, 18.6, true], [18.6, 20.5, false], [20.5, 22.5, true],
] as [number, number, boolean][], /** the side towards La Cucina */ side: [-9.5, -5] as Pt, /** the linden in the paving, and the tall steel post */ tree: [19, -11] as Pt, post: [16, -12.6] as Pt, /** a table under its winter cover, and an ashtray */ covered: [20.7, -7.2] as Pt, ash: [12.6, -8.7] as Pt };
