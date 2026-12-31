/**
 * Who hears whom, sitting or not. A voice is clear within arm's reach of a table, a murmur two
 * tables away and gone at the other end of the room; a wall takes most of it away.
 * That is the normal case; whoever chooses the whole town also hears everybody else who did, however far.
 * Your own table, and everybody in the same car, is always at full volume.
 * Whoever whispers is heard there and nowhere else, but still hears the others.
 * Nothing goes through the walls of somebody's home, not even to the whole town; only the phone does.
 * Whoever sings at the microphone in Пролет is at full strength for everybody in and around it and for whoever tuned in, and for nobody else.
 * Two on the phone hear each other as if they sat together; besides them only people close by hear the talk, not the whole town.
 */
import { homesApart } from './homes.js';
import { BAR } from './world.js';

/** How far around Пролет a song is heard. */
const SONG = 12;

export const RANGE = 13; // metres
const CLOSE = 2; // up to here a voice is at full strength
const FADE = 5; // the last metres before RANGE, where it goes silent softly
const WALL = 0.2;
/** How loud people far away are, for those who talk with the whole town. */
export const FAR = 0.7;
/** Quieter than this is not worth sending through the server. */
export const WORTH = 0.03;
export interface Ear { id?: string; /** has no voice, see safety.ts */ gag?: true; /** the one they talk with on the phone */ call?: string | null; x: number; y: number; table: number | null; car?: number | null; /** talks and listens only to people around */ near?: boolean; /** only the own table or car may hear this one */ whisper?: boolean; /** has the microphone in Пролет */ sings?: true; /** listens to it from somewhere in town */ tunes?: true }

export const apart = (a: Ear, b: Ear) => Math.hypot(a.x - b.x, a.y - b.y);
export const mates = (a: Ear, b: Ear) => (a.table !== null && a.table === b.table) || (a.car != null && a.car === b.car);
const inside = (p: Ear) => p.x >= BAR.x0 && p.x < BAR.x1 && p.y >= BAR.y0 && p.y < BAR.y1;
/** Hears whoever sings. */
export const atSong = (p: Ear) => !!p.tunes || (p.x >= BAR.x0 - SONG && p.x < BAR.x1 + SONG && p.y >= BAR.y0 - SONG && p.y < BAR.y1 + SONG);
/** The two ends of a phone call. */
export const phoned = (a: Ear, b: Ear) => (a.call != null && a.call === b.id) || (b.call != null && b.call === a.id);
/** Always at full volume for each other. */
export const bound = (a: Ear, b: Ear) => mates(a, b) || phoned(a, b);
export const townwide = (a: Ear, b: Ear) => !a.near && !b.near && a.call == null && b.call == null;
/** A direct line carries both voices, so somebody who whispers has one only with their own table and on the phone. */
export const mayLink = (a: Ear, b: Ear) => !a.gag && !b.gag && (bound(a, b) || (!a.whisper && !b.whisper && !homesApart(a, b) && !(a.sings && !atSong(b)) && !(b.sings && !atSong(a))));
/** How loud `me` hears `other`, 0 to 1. */
export function loudness(me: Ear, other: Ear) {
  if (other.gag) return 0;
  if (bound(me, other)) return 1;
  if (other.sings) return atSong(me) ? 1 : 0;
  if (other.whisper || homesApart(me, other)) return 0;
  return Math.max(townwide(me, other) ? FAR : 0, around(me, other));
}
function around(me: Ear, other: Ear) {
  const d = apart(me, other);
  if (d >= RANGE) return 0;
  return (CLOSE / Math.max(CLOSE, d)) ** 1.5 * Math.min(1, (RANGE - d) / FADE) * (inside(me) === inside(other) ? 1 : WALL);
}
