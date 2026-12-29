/**
 * Who hears whom. Everybody around is always heard, sitting or not: a voice gets half as
 * loud every time the distance doubles, like in a real room, and a wall takes most of it away.
 * Your own table is always at full volume.
 */
import { BAR } from './world.js';

export const RANGE = 40; // metres; from one end of Prolet to the other
const CLOSE = 2.5; // up to here a voice is at full strength
const FADE = 10; // the last metres before RANGE, where it goes silent softly
const WALL = 0.35;
/** What is left of the room while somebody at my own table speaks. */
export const DUCK = 0.45;
/** Quieter than this is not worth sending through the server. */
export const WORTH = 0.03;
export interface Ear { x: number; y: number; table: number | null }

export const apart = (a: Ear, b: Ear) => Math.hypot(a.x - b.x, a.y - b.y);
export const mates = (a: Ear, b: Ear) => a.table !== null && a.table === b.table;
const inside = (p: Ear) => p.x >= BAR.x0 && p.x < BAR.x1 && p.y >= BAR.y0 && p.y < BAR.y1;
/** How loud `me` hears `other`, 0 to 1. */
export function loudness(me: Ear, other: Ear) {
  if (mates(me, other)) return 1;
  const d = apart(me, other);
  if (d >= RANGE) return 0;
  return (CLOSE / Math.max(CLOSE, d)) * Math.min(1, (RANGE - d) / FADE) * (inside(me) === inside(other) ? 1 : WALL);
}
