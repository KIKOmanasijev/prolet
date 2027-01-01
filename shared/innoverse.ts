/**
 * ул. Димитар Влахов from the lane beside Mozzart Club to the roundabout on бул. Стево Теодосиевски, with the games room InnoVerse, after street
 * pictures of June 2026 (looked at only, see art/town-notes.md), and the dirt track behind it. Metres from Prolet.
 */
import type { Pt } from './world.js';

/** The middle of the street from north to south, as far as the roundabout. What stands along it from VLAHOV_END on: vlahov.ts. */
export const VLAHOV: Pt[] = [[-234, -144], [-238, -129], [-247, -113], [-251, -107], [-284, -70], [-288.4, -64.5], [-296.9, -51.7], [-304.9, -36.1], [-315.6, -6.1], [-326.5, 26.2], [-333.2, 45], [-335.3, 60.5], [-336.3, 66.7]];
export const VLAHOV_END = 72;
/** t: metres down the street, o: metres to the left of it, that is to the east. */
export function along(t: number, o = 0): Pt {
  let k = 1, s = t; for (; k < VLAHOV.length - 1; k++) { const l = Math.hypot(VLAHOV[k][0] - VLAHOV[k - 1][0], VLAHOV[k][1] - VLAHOV[k - 1][1]); if (s <= l) break; s -= l; }
  const [a, b] = [VLAHOV[k - 1], VLAHOV[k]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
  return [a[0] + ux * s + uy * o, a[1] + uy * s - ux * o];
}
/** Which way the street goes there, as a car's heading: 0 north, π/2 east. */
export const headingAt = (t: number) => { const [a, b] = [along(t - 0.2), along(t + 0.2)]; return (Math.atan2(b[0] - a[0], a[1] - b[1]) + 2 * Math.PI) % (2 * Math.PI); };
const strip = (t0: number, t1: number, o0: number, o1: number): Pt[] => { const n = Math.ceil((t1 - t0) / 3), ts = Array.from({ length: n + 1 }, (_, i) => t0 + ((t1 - t0) * i) / n); return [...ts.map((t) => along(t, o0)), ...ts.reverse().map((t) => along(t, o1))]; };

/** Slabs from the kerb up to the houses on both sides, and the row where cars stand along the eastern kerb. */
export const INNO_PAVED: Pt[][] = [
  [[-233, -141.5], [-222, -142], [-223, -125.5], [-230, -125.5], [-231, -113], [-235, -113.5], [-242, -106], [-249.5, -98], along(56, 5), along(42, 0), along(20, 0), along(6, 0)],
  [along(9, 0), along(34, 0), along(34, -5.4), [-250, -121], [-244, -130.5], [-239, -139]], [along(42, 0), along(64, 0), [-272, -96], [-267.6, -102.7], [-260, -113.6]], strip(34, VLAHOV_END, 0, -4.6),
];
export const INNO_ROW = strip(17.5, 71, 1.5, 4.7);
/** Bare earth and stones from the car park beside the playground, behind Mozzart and InnoVerse, down to the lanes of Крушарско Маало. */
export const TRACK: Pt[] = [[-181.5, -156], [-181.5, -140], [-196.5, -138], [-195.5, -113], [-205, -101], [-214.9, -91.4], [-224, -80.2], [-232.5, -69.8], [-241, -56.7], [-241.5, -46]];

/** x, y, heading: the row in front of the shops, and three half on the other pavement. */
export const INNO_CARS: [number, number, number][] = [[20.5, 3.6], [26, 3.7], [31.6, 3.55], [42.5, 3.65], [48, 3.6], [59.3, 3.65], [64.8, 3.55], [40.4, -3.45], [46.2, -3.5], [52.2, -3.4]].map(([t, o], i) => { const [x, y] = along(t, o), a = headingAt(t) + ((i * 7) % 5 - 2) * 0.012; return [x, y, a]; });

/** The garden behind mesh on a low wall (west), and the iron fence of the peach house (east). The gates are shut. */
export const MESH: Pt[] = [[-250.4, -121.6], along(29.2, -5.6), along(40.5, -5.6), [-260, -113.4]], IRON: Pt[] = [along(63.6, 6.8), along(64.2, 6), along(78.4, 6), along(79, 10.4)];
/** What stands on the pavement: the lamp at InnoVerse, the pole with the cabinets, the last one, and the orange ones in a tyre. */
export const INNO_POLES = { concrete: [[-233, -130.1], [-250.8, -98.9], along(71, 5.2)] as Pt[], orange: [along(24, -3.3), along(86.5, 5.9)] as Pt[] };
export const BARRIERS = [43.5, 47.2, 50.9, 54.6].map((t) => along(t, -5.3)), BIN = along(29, -4.9);
/** Shrubs behind both fences. */
export const INNO_BUSHES: Pt[] = [...[30.5, 33, 36, 38.6].map((t) => along(t, -6.8)), ...[65.4, 68, 71.4, 74, 76.6].map((t) => along(t, 7.2))];
const every = (p: Pt[], step: number) => p.slice(1).flatMap(([x, y], i): Pt[] => { const [a, b] = p[i], n = Math.ceil(Math.hypot(x - a, y - b) / step); return Array.from({ length: n + 1 }, (_, k): Pt => [a + ((x - a) * k) / n, b + ((y - b) * k) / n]); });
/** The old stone wall with ivy beside the butcher. */
export const STONE: [Pt, Pt] = [[-239.5, -149], [-238.6, -160]];
export const INNO_SOLID: Pt[] = [...every(MESH, 0.5), ...every(STONE, 0.5), ...every(IRON, 0.5), ...INNO_POLES.concrete, ...INNO_POLES.orange, ...BARRIERS, BIN];
