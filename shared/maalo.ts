/**
 * The way into Крушарско Маало: ул. 22ри Октомври from ул. Маршал Тито on, after a street picture of June 2026. On the left the cars
 * stand side by side with their noses to the Telekom building, on the right one behind the other, half on the pavement. Metres from Prolet.
 */
import type { Pt } from './world.js';

const line = (a: Pt, b: Pt) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { l, u, at: (t: number, o: number): Pt => [a[0] + u[0] * t + u[1] * o, a[1] + u[1] * t - u[0] * o] }; };
/** t: metres into the quarter, o: metres to the left, that is to the south. */
const FIRST = line([-57, -61], [-86, -55]), NEXT = line([-86, -55], [-125, -49]);
export const MIDDLE: Pt[] = [[-55, -61.4], [-86, -55], [-125, -49]];
const box = (t0: number, t1: number, o0: number, o1: number): Pt[] => [NEXT.at(t0, o0), NEXT.at(t1, o0), NEXT.at(t1, o1), NEXT.at(t0, o1)];
/** Asphalt where they stand side by side, and the pavement around it up to the wall. */
export const NOSES = { road: box(3, 31.2, 1.5, 6.9), paved: box(-3, 33, 2, 8.4) };
const way = (u: Pt) => (Math.atan2(u[0], -u[1]) + 2 * Math.PI) % (2 * Math.PI), W1 = way(FIRST.u), W2 = way(NEXT.u);
/** x, y, heading. */
export const MAALO_CARS: [number, number, number][] = [
  ...[4.8, 7.6, 10.4, 13.2, 18.8, 21.6, 24.4, 29].map((t, i): [number, number, number] => { const [x, y] = NEXT.at(t, 4.6 + (i % 3) * 0.12); return [x, y, (W2 - Math.PI / 2 + (i % 4 === 2 ? Math.PI : 0) + ((i * 7) % 5 - 2) * 0.012 + 2 * Math.PI) % (2 * Math.PI)]; }),
  ...[8.6, 14.4, 20.4].map((t, i): [number, number, number] => { const [x, y] = FIRST.at(t, -2.75); return [x, y, W1 + (i - 1) * 0.015]; }),
  ...[9.5, 15.2, 21.4, 27].map((t, i): [number, number, number] => { const [x, y] = NEXT.at(t, -2.75); return [x, y, i === 2 ? W2 - Math.PI : W2 + (i - 1) * 0.015]; }),
];
/** A chair beside the entrance of Green Hub, between two of the cars; somebody always sits there. */
export const GREENHUB_SEAT: Pt = [-104, -56.1];
/** The end of the wooden kiosk that looks at ул. Маршал Тито. */
export const KIOSK: Pt[] = [[-66, -65], [-66, -68]];
/** Around the garden on the corner: white slabs on low posts, a chain from one to the next. */
export const SLABS: Pt[] = [[-55.6, -44], [-56.8, -53.2], [-59.4, -55], [-66, -54.4]];
/** What stands at the corner: the pole with two signs of shops, the blue road signs, the concrete pole full of cables. */
export const POLES = { names: [-54.6, -49.5] as Pt, blue: [-55.2, -56] as Pt, cables: [-57.6, -66.6] as Pt, next: [[-90.5, -58.6], [-119, -54.4]] as Pt[] };
export const MAALO_SOLID: Pt[] = [...SLABS.slice(1).flatMap(([x, y], i) => { const [a, b] = SLABS[i], n = Math.ceil(Math.hypot(x - a, y - b) * 2); return Array.from({ length: n + 1 }, (_, k): Pt => [a + ((x - a) * k) / n, b + ((y - b) * k) / n]); }), POLES.names, POLES.blue, POLES.cables, ...POLES.next];
