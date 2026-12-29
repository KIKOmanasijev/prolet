/**
 * Who hears whom, sitting or not. A voice is clear within arm's reach of a table, a murmur two
 * tables away and gone at the other end of the room; a wall takes most of it away.
 * Whoever keeps to the whole town (the normal case) also hears everybody else who does, however far.
 * Your own table, and everybody in the same car, is always at full volume.
 */
import { BAR } from './world.js';

export const RANGE = 13; // metres
const CLOSE = 2; // up to here a voice is at full strength
const FADE = 5; // the last metres before RANGE, where it goes silent softly
const WALL = 0.2;
/** How loud people far away are, for those who talk with the whole town. */
export const FAR = 0.7;
/** Quieter than this is not worth sending through the server. */
export const WORTH = 0.03;
export interface Ear { x: number; y: number; table: number | null; car?: number | null; /** talks and listens only to people around */ near?: boolean }

export const apart = (a: Ear, b: Ear) => Math.hypot(a.x - b.x, a.y - b.y);
export const mates = (a: Ear, b: Ear) => (a.table !== null && a.table === b.table) || (a.car != null && a.car === b.car);
const inside = (p: Ear) => p.x >= BAR.x0 && p.x < BAR.x1 && p.y >= BAR.y0 && p.y < BAR.y1;
/** How loud `me` hears `other`, 0 to 1. */
export const townwide = (a: Ear, b: Ear) => !a.near && !b.near;
export function loudness(me: Ear, other: Ear) {
  if (mates(me, other)) return 1;
  return Math.max(townwide(me, other) ? FAR : 0, around(me, other));
}
function around(me: Ear, other: Ear) {
  const d = apart(me, other);
  if (d >= RANGE) return 0;
  return (CLOSE / Math.max(CLOSE, d)) ** 1.5 * Math.min(1, (RANGE - d) / FADE) * (inside(me) === inside(other) ? 1 : WALL);
}
