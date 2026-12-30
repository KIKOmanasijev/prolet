/**
 * The small park between the culture centre and the bridge, on the quay of the river: the walkway with plums, the shade with
 * tables, the wooden playground behind its picket fence. Metres from Prolet, by eye from pictures of June 2026 (looked at only,
 * see art/town-notes.md).
 */
import type { Pt } from './world.js';

/** Everything in here was looked at: nothing grows by chance. */
export const GROVE: Pt[] = [[-36, -150], [-78, -264], [-62, -262], [-20, -190], [-6, -165], [-5, -160], [4, -156], [3, -150]];
/** Broad pale slabs along the quay, with squares for the plums. */
export const STROLL: Pt[] = [[-38, -157], [-45, -188], [-50, -206], [-57, -231], [-64, -250], [-70, -264], [-60, -258], [-53, -245], [-46.5, -232], [-44.8, -215], [-43.4, -206], [-39.3, -190], [-37, -180], [-35, -170], [-33, -157]];
export const SQUARES: Pt[] = [[-49.5, -220], [-48, -212.5], [-46, -200], [-44.5, -194.5], [-42, -181]];
/** Smooth concrete: the clearing that opens to the street, and the terrace behind the culture centre. */
export const CLEAR: Pt[][] = [[[-36, -170], [-11, -170], [-8, -161], [-34, -161]], [[-30, -161], [0, -161], [2, -152], [-28, -150]]];
/** Low walls of concrete, half a metre high: around the bed with the tables, and along the terrace. */
export const LEDGES: [Pt, Pt][] = [[[-27, -171.4], [-13.5, -171.4]], [[-27, -171.4], [-27, -178.6]], [[-27.5, -160.2], [-16, -160.2]], [[-12, -160.2], [-3, -160.2]]];
export const PLAY: Pt[] = [[-39, -190], [-43, -206], [-44.4, -214.5], [-37.5, -214.5], [-28.5, -200.5], [-24, -192.5], [-25.5, -190]];
/** The fence stands along PLAY, except for two gates: side of it, from and to in metres. */
export const GATES: [number, number, number][] = [[0, 12, 14.2], [6, 5, 7.2]];
export const PICKETS: [Pt, Pt][] = PLAY.flatMap((a, i): [Pt, Pt][] => {
  const b = PLAY[(i + 1) % PLAY.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), P = (s: number): Pt => [a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l], g = GATES.find((q) => q[0] === i);
  return g ? [[a, P(g[1])], [P(g[2]), b]] : [[a, b]];
});
/** The castle of wood: a big house and a small one with a bridge between them, stairs and two slides. */
export const HOUSE: Pt = [-39.2, -198], LODGE: Pt = [-37.6, -193.3];
export const SLIDE: Pt = [-38.6, -204.6], SEESAW: Pt = [-38, -209.5];
/** Swings hang from a bar: from and to. */
export const BARS: [Pt, Pt][] = [[[-34.6, -205.4], [-34.6, -201.4]], [[-41, -212.6], [-41, -208.6]]];
/** Long tables between two benches. */
export const BOARDS: Pt[] = [[-24, -173.6], [-20.4, -173.6], [-16.8, -173.6], [-24, -177], [-20.4, -177], [-23, -168.6], [-19, -168.6]];
export const GROVE_BENCHES: Pt[] = [[-43.5, -186], [-41, -176], [-40, -172], [-38.5, -165], [-37, -159], [-31, -168], [-30, -163.5]];
export const GROVE_BINS: Pt[] = [[-39.4, -168.4], [-42.6, -189], [-26, -169.6]];
export const GROVE_LAMPS: Pt[] = [[-41.6, -178.6], [-39, -167.4], [-47, -205], [-22.5, -186]];
/** Kinds as in shared/trees.ts: 0 linden, 1 birch, 2 plane, 3 young, 4 catalpa, 7 plum, 13 black pine. */
export const GROVE_TREES: [number, number, number][] = [
  ...SQUARES.map(([x, y]): [number, number, number] => [x, y, 7]),
  // North of the playground, open slabs under old ash trees
  [-58.5, -250.5, 2], [-54, -241, 2], [-49.5, -231, 0], [-45.5, -224, 4],
  // Over the pavement and the fence
  [-36.6, -216, 0], [-32.6, -208.6, 4], [-27.6, -200.6, 0], [-23.6, -195, 4],
  // The shade: black pines in the middle, lindens and maples towards the street
  [-34, -186.5, 13], [-27.5, -187, 13], [-33, -177, 13], [-29.6, -172.6, 13], [-20.5, -186, 0], [-19, -181.5, 2], [-25.5, -182.5, 0], [-14.8, -177.5, 0], [-22, -175.3, 3], [-18.4, -175.3, 3], [-10.5, -171.6, 0], [-14.5, -168, 3],
  // The clearing: a weeping birch, a plum, a linden at the terrace
  [-34, -156, 1], [-36.4, -169.6, 7], [-28.5, -159, 0], [-7.4, -163, 0], [3.4, -151.5, 0],
];
