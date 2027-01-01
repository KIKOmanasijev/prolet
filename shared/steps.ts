/**
 * The stairs uphill between the clothes shop and the exchange office, from Street View (June 2026, art/town-notes.md).
 * s: metres along them from the pavement, o: metres to the right of their middle, seen on the way up.
 * Seen: three flights with short landings, well over 30 worn concrete steps. The exact numbers are fitted to the slope.
 */
import type { Pt } from './world.js';

const FOOT: Pt = [83.2, 57.4], U: Pt = [0.5686, -0.8226];
export const HALF = 1.4, TREAD = 0.4, RISER = 0.15, LOW = -0.7;
/** Steps in each flight, and how long the landing after it is. */
const PLAN = [[10, 1], [12, 1], [14, 0]];
/** Every flight: where it starts, how many steps, the height it starts from. */
export const FLIGHTS = PLAN.map(([n], i) => { const before = PLAN.slice(0, i), k = before.reduce((a, [m]) => a + m, 0); return { from: k * TREAD + before.reduce((a, [, l]) => a + l, 0), n, low: LOW + k * RISER }; });
export const LENGTH = FLIGHTS[2].from + FLIGHTS[2].n * TREAD, HIGH = FLIGHTS[2].low + FLIGHTS[2].n * RISER;
/** The wall of the garden on the left, from the back of the shop up. */
export const WALL = { from: 6.1, to: 16.5, o: -2.1 };

export const spot = (s: number, o: number): Pt => [FOOT[0] + U[0] * s - U[1] * o, FOOT[1] + U[1] * s + U[0] * o];
const into = (x: number, y: number) => { const a = x - FOOT[0], b = y - FOOT[1]; return [a * U[0] + b * U[1], b * U[0] - a * U[1]]; };
/** The slope through the middle of the treads: feet glide up it instead of hopping. */
export function climb(s: number) {
  let h = LOW; for (const f of FLIGHTS) if (s > f.from) h = f.low + RISER * Math.min(f.n, (s - f.from) / TREAD + 0.5); return h;
}
/** Metres above the floor of Prolet on these stairs, or null beside them. */
export function tread(x: number, y: number) { const [s, o] = into(x, y); return s < 0 || s > LENGTH || Math.abs(o) > HALF ? null : climb(s); }
/** For the shader that draws the ground: is this spot under the steps? Their own shape covers it. */
export const UNDER = (p: string, ox: number, oy: number) => { const f = (n: number) => n.toFixed(4), d = `(${p} - vec2(${f(FOOT[0] + ox)}, ${f(FOOT[1] + oy)}))`, s = `dot(${d}, vec2(${f(U[0])}, ${f(U[1])}))`, o = `dot(${d}, vec2(${f(-U[1])}, ${f(U[0])}))`; return `(${s} > 0. && ${s} < ${f(LENGTH)} && abs(${o}) < ${f(HALF)})`; };
/** The stairs with their edges: no car gets in here. */
export const noCars = (x: number, y: number) => { if (gallery(x, y) !== null) return true; const [s, o] = into(x, y); return s > 0.3 && s < LENGTH + 0.3 && o > -2.6 && o < 3; };

/**
 * The gallery of the arcade at the car park in the centre, on the roof of its low row of shops: one climbs up through a gap
 * in that row, comes level from the square along the south wall, or takes the steps there. x and y from Prolet, heights
 * above its floor. Seen from three spots on Маршал Тито (June 2026): the gap, a white slope at the south end; the steps and
 * the way in the south are in OpenStreetMap, and in a street picture from the mouth of the car park. The number of steps is fitted.
 * In its north five steps lead down to the shops from Verona to smikki, which stand on a plain wall a metre above the cars.
 */
export const GALLERY = { west: -116, front: -112, east: -110, /** the shops north of it stand forward, a metre lower: where they begin, and where the walk before them ends */ shops: -223.5, north: -242, south: -169, low: 2.45, high: 4.37, /** that walk: its height and its edge */ walk: 3.4, kerb: -109.6, /** the five steps down to it */ down: [-218.8, -221], /** the gap */ well: [-195, -192], /** where its stairs arrive */ top: -114.2, /** the way in the south: from the square to the head of its steps and to their foot, and its other edge */ way: [-140, -113, -108.2], edge: -167, /** the low steps at the top of the lane beside it: from, to, its two edges, and both heights */ lane: [-142.6, -151, -164.6, -159.4, 3.6, 4.5] } as const;
/** Metres above the floor of Prolet up there and on its two stairs, or null. */
export function gallery(x: number, y: number) {
  const g = GALLERY, [a, b, c] = g.way, [x0, x1, y0, y1, lo, hi] = g.lane; if (x < x0 && x > x1 && y > y0 && y < y1) return lo + ((x0 - x) / (x0 - x1)) * (hi - lo);
  if (y < g.north || y > g.edge || x < a || x > c) return null;
  if (y < g.shops) return x > g.front && x < g.kerb ? g.walk : null;
  if (y < g.down[1]) return x > g.west && x < g.kerb ? g.walk : null;
  if (y > g.south) return x < b ? g.high : g.low + ((c - x) / (c - b)) * (g.high - g.low);
  if (x < g.west || x > g.east) return null;
  if (y > g.well[0] && y < g.well[1]) return x < g.top ? g.high : g.low + ((g.east - x) / (g.east - g.top)) * (g.high - g.low);
  return x < g.front ? Math.min(g.high, g.walk + ((y - g.down[1]) / (g.down[0] - g.down[1])) * (g.high - g.walk)) : null;
}
/** Squares of the map nobody steps into: the parapet, and beside the stairs. */
export function galleryEdge(x: number, y: number) {
  const g = GALLERY, well = y > g.well[0] && y < g.well[1];
  if (y > g.north && y < g.down[1]) return x > g.kerb - 0.4 && x < g.kerb + 0.6 && y > g.north + 1;
  if (y > g.north && y < g.south) return (x > g.front - 1 && x < g.front && !well) || (x > g.front && x < g.kerb + 0.6 && y < g.down[1] + 1) || (x > g.front - 2 && x < g.east && !well && y > g.well[0] - 1 && y < g.well[1] + 1) || (x > g.front && x < g.way[2] - 0.5 && y > g.south - 1);
  return y > g.edge && y < g.edge + 1 && x > g.way[0] + 1 && x < g.way[2] - 0.5;
}
