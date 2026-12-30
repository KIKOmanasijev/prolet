/**
 * The yard of Autowelt lies about five metres below the street, behind a wall of concrete with a railing on top (seen on
 * pictures of the yard, art/town-notes.md). The table of heights knows a spot every four metres and can only make slopes,
 * so this step is cut out of it exactly, here and with the same numbers on the graphics card.
 * s: metres along the street from the roundabout, o: metres to the right of its middle.
 */
import { OX, OY } from './size.js';

const P: [number, number] = [1404, 159.6], U: [number, number] = [0.9936, 0.1128];
/** The step runs from here to there, this far from the middle of the street. */
export const STEP = { from: 4, to: 107, o: 8.8 };
export const pitSpot = (s: number, o: number): [number, number] => [P[0] + U[0] * s - U[1] * o, P[1] + U[1] * s + U[0] * o];
/** Works out s and o for a spot of the map. */
export const pitInto = (x: number, y: number): [number, number] => { const a = x - OX - P[0], b = y - OY - P[1]; return [a * U[0] + b * U[1], b * U[0] - a * U[1]]; };
const smooth = (v: number) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The height of the ground at a spot of the map, when the table says h. */
export function dug(x: number, y: number, h: number) {
  const [s, o] = pitInto(x, y); if (o < STEP.o || o > 95 || s < -50 || s > 142) return h;
  // The side street comes down from the west, a bank of grass from the roundabout; to the east and south it runs out into the fields
  const west = smooth((s + 50) / 58) * mix(smooth((o - 11.5) / 8), 1, smooth((s - 4) / 12)), east = mix(1, smooth((o - 12) / 30), smooth((s - 92) / 14)) * (1 - smooth((s - 92) / 50));
  const floor = -0.6 - 2 * Math.max(0, Math.min(1, (s - 16) / 74)); return mix(h, floor, west * east * (1 - smooth((o - 62) / 33)));
}
const f = (n: number) => n.toFixed(4);
/** The same for shaders: float dug(vec2 p, float h). */
export const DUG = `float dug(vec2 p, float h){ vec2 d = p - vec2(${f(P[0] + OX)}, ${f(P[1] + OY)}); float s = dot(d, vec2(${f(U[0])}, ${f(U[1])})), o = dot(d, vec2(${f(-U[1])}, ${f(U[0])}));
  if (o < ${f(STEP.o)} || o > 95. || s < -50. || s > 142.) return h;
  float west = smoothstep(0., 1., (s + 50.) / 58.) * mix(smoothstep(0., 1., (o - 11.5) / 8.), 1., smoothstep(0., 1., (s - 4.) / 12.)), east = mix(1., smoothstep(0., 1., (o - 12.) / 30.), smoothstep(0., 1., (s - 92.) / 14.)) * (1. - smoothstep(0., 1., (s - 92.) / 50.));
  return mix(h, -.6 - 2. * clamp((s - 16.) / 74., 0., 1.), west * east * (1. - smoothstep(0., 1., (o - 62.) / 33.))); }\n`;
