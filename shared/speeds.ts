/**
 * Fast, medium and slow cars. Medium is how every car drove before; the limit where a slow one must not go below is the steepest street,
 * and a fast one must still stop within the distance that `assist` in cars.ts looks ahead.
 */
import type { ModelId } from './cars.js';

export type Class = 'slow' | 'medium' | 'fast';
/** top: metres per second forward on the level; pull: m/s² from a standstill, it fades towards the top. */
export interface Engine { class: Class; top: number; pull: number; /** what the speedometer calls it, if not by its class */ name?: string }
export const ENGINES: Record<Class, Engine> = {
  slow: { class: 'slow', top: 19, pull: 5.5 }, // 68 km/h
  medium: { class: 'medium', top: 25, pull: 6.5 }, // 90 km/h
  fast: { class: 'fast', top: 32, pull: 9 }, // 115 km/h
};
/** The foot on the gas alone keeps to the limit of the town, 50 km/h; with a boost a car goes up to its own top speed, and pulls harder by `more`. */
export const CRUISE = 13.8, BOOST = { more: 1.35, back: 4 };
/** The patrol car pulls away like the fast ones and is a little quicker than a medium car. No faster than TOP / 0.9: the way to the station is timed with that, see jobs.ts. */
export const PATROL_ENGINE: Engine = { class: 'medium', top: 27.5, pull: 9 };
/** Fast are the BMWs and the Alfas, nothing else. Slow are the small ones and the old ones. */
export const CLASSES: Record<ModelId, Class> = {
  bmw3: 'fast', e92: 'fast', f11: 'fast', giulia: 'fast',
  golf: 'medium', passat: 'medium', a4: 'medium', cclass: 'medium', eclass: 'medium', astra: 'medium', octavia: 'medium', focus: 'medium', duster: 'medium', p407: 'medium',
  golf2: 'slow', p206: 'slow', clio: 'slow', punto: 'slow', yugo: 'slow', yaris: 'slow', c3: 'slow',
};
/** From these speeds on a car is in the next gear, in m/s: at the limit of the town it goes along quietly in fourth. The fifth is for going faster, and comes later the faster the car is. */
const GEARS = (top: number) => [0, 3.2, 6.6, 10.4, 11 + top * 0.3];
/** 0 is reverse. */
export const gearOf = (v: number, top: number) => (v < -0.1 ? 0 : GEARS(top).reduce((g, from, i) => (v >= from ? i + 1 : g), 1));
/** How fast the engine turns, 0 to 1: it climbs in every gear and falls when the next one goes in. */
export function revs(v: number, top: number) {
  const g = gearOf(v, top); if (!g) return Math.min(1, -v / 5);
  const all = GEARS(top), from = all[g - 1], to = all[g] ?? top * 1.08;
  return (g === 1 ? 0 : 0.25) + ((v - from) / (to - from)) * (g === 1 ? 0.8 : g === 5 ? 0.7 : 0.5);
}
