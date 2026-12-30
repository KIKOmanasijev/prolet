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
export const noCars = (x: number, y: number) => { const [s, o] = into(x, y); return s > 0.3 && s < LENGTH + 0.3 && o > -2.6 && o < 3; };
