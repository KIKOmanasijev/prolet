/**
 * Small football on the pitch at „Кирил и Методиј“. The ball rolls by the same rules on the server and on every page, step by step, so
 * only kicks and touches are sent. The pitch is a cage: the ball comes back from the wire, and the goals are let into the short sides.
 */
import { OX, OY } from './size.js';

/** The turf, in metres from Prolet; whole squares of the map, so that the wire stands on the squares around it. */
export const PITCH = { x0: -150, y0: 122, x1: -108, y1: 142 };
/** The same on the map. */
export const FIELD = { x0: PITCH.x0 + OX, y0: PITCH.y0 + OY, x1: PITCH.x1 + OX, y1: PITCH.y1 + OY };
export const MID = { x: (FIELD.x0 + FIELD.x1) / 2, y: (FIELD.y0 + FIELD.y1) / 2 };
/** Half as wide as the goal is, how high, how deep the net. */
export const GOAL = { half: 1.8, high: 2.1, deep: 0.85 };
/** The ways in, each two metres wide: in the west beside the path, and in the north. */
export const GATES: { side: 'w' | 'n'; from: number; to: number }[] = [{ side: 'w', from: 124, to: 126 }, { side: 'n', from: -113, to: -111 }];
/** What the four masts light up in the evening. */
export const FLOODS: [number, number][] = [0, 1, 2, 3].flatMap((i): [number, number][] => [[FIELD.x0 + 5 + i * 10.7, FIELD.y0 + 5], [FIELD.x0 + 5 + i * 10.7, FIELD.y1 - 5]]);
/** The squares under the wire, in metres from Prolet. */
export function wireSquares(): [number, number][] {
  const out: [number, number][] = [], free = (side: 'w' | 'n', v: number) => GATES.some((g) => g.side === side && v >= g.from && v < g.to);
  for (let x = PITCH.x0 - 1; x <= PITCH.x1; x++) { if (!free('n', x)) out.push([x, PITCH.y0 - 1]); out.push([x, PITCH.y1]); }
  for (let y = PITCH.y0; y < PITCH.y1; y++) { if (!free('w', y)) out.push([PITCH.x0 - 1, y]); out.push([PITCH.x1, y]); }
  return out;
}
export const onPitch = (x: number, y: number, r = 0) => x > FIELD.x0 - r && x < FIELD.x1 + r && y > FIELD.y0 - r && y < FIELD.y1 + r;

/** Red has its goal in the west, blue in the east. */
export type Team = 1 | 2;
export const TEAMS: Record<Team, string> = { 1: 'Црвени', 2: 'Сини' };
/** Colours out of SHIRT in look.ts. */
export const BIBS: Record<Team, number> = { 1: 0, 2: 1 };
export const SIDE = 3, MATCH = 180_000, ALONE = 60_000, COUNTDOWN = 3000, AFTER_GOAL = 2300, SHOWN_END = 8000, WATCH = 60;
/** Alone: this far from the goal the ball comes back, and so many paid rounds a day. Against others: so many paid matches a day. */
export const SPOT = 11, ALONES = 5, MATCHES = 10;
export const matchPays = (how: 'won' | 'drew' | 'lost') => (how === 'won' ? { den: 20, xp: 8 } : how === 'drew' ? { den: 12, xp: 5 } : { den: 6, xp: 3 });
export const alonePays = (goals: number) => ({ den: Math.min(12, goals), xp: Math.min(4, Math.ceil(goals / 3)) });

export const R = 0.13, STEP = 1 / 60, FASTEST = 24, HIGHEST = 7, REACH = 1.25;
/** `in`: lies in this goal, 1 west, 2 east. */
export interface Ball { x: number; y: number; z: number; vx: number; vy: number; vz: number; in: 0 | Team }
export type Ball6 = [number, number, number, number, number, number];
export type Heard = 'wire' | 'post' | 'goal' | 'board' | 'bounce';
export const still = (x: number, y: number): Ball => ({ x, y, z: 0, vx: 0, vy: 0, vz: 0, in: 0 });
const r3 = (v: number) => Math.round(v * 1000) / 1000;
export const pack = (b: Ball): Ball6 => [r3(b.x), r3(b.y), r3(b.z), r3(b.vx), r3(b.vy), r3(b.vz)];
export const unpack = ([x, y, z, vx, vy, vz]: Ball6): Ball => ({ x, y, z, vx, vy, vz, in: x < FIELD.x0 - R ? 1 : x > FIELD.x1 + R ? 2 : 0 });

/** The painted keeper of whoever plays alone: where it is so long after the start, in front of the eastern goal. It gets faster. */
export const BOARD = { x: FIELD.x1 - 0.55, half: 0.55, high: 1.75 };
export const boardAt = (ms: number) => { const s = Math.max(0, ms) / 1000; return MID.y + Math.sin(s * 1.25 + s * s * 0.0085) * (GOAL.half - 0.45); };

/** One step of the ball. `board`: how long the round alone has been going on, in ms. */
export function step(b: Ball, board?: number): Heard | null {
  const h = STEP; let heard: Heard | null = null;
  if (b.z > 0 || b.vz > 0) {
    b.vz -= 9.8 * h; b.z += b.vz * h;
    if (b.z <= 0) { b.z = 0; if (b.vz < -1.2) { b.vz *= -0.52; b.vx *= 0.86; b.vy *= 0.86; heard = 'bounce'; } else b.vz = 0; }
  }
  const v = Math.hypot(b.vx, b.vy);
  if (v > 0) { const left = Math.max(0, v - (b.z > 0 ? 0.04 * v : 2.1 + 0.16 * v) * h) / v; b.vx *= left; b.vy *= left; }
  const from = b.x; b.x += b.vx * h; b.y += b.vy * h; const off = Math.abs(b.y - MID.y);
  if (b.in) {
    const net = b.in === 1 ? FIELD.x0 - GOAL.deep : FIELD.x1 + GOAL.deep;
    if (b.in === 1 ? b.x < net : b.x > net) { b.x = net; b.vx *= -0.1; b.vy *= 0.3; }
    if (b.in === 1 ? b.x > FIELD.x0 - R * 1.5 : b.x < FIELD.x1 + R * 1.5) { b.x = b.in === 1 ? FIELD.x0 - R * 1.5 : FIELD.x1 + R * 1.5; b.vx = 0; }
    if (off > GOAL.half - R) { b.y = MID.y + Math.sign(b.y - MID.y) * (GOAL.half - R); b.vy *= -0.2; } if (b.z > GOAL.high - R) { b.z = GOAL.high - R; b.vz = Math.min(0, b.vz); }
    return heard;
  }
  if (b.y < FIELD.y0 + R) { b.y = FIELD.y0 + R; b.vy = Math.abs(b.vy) * 0.6; heard = 'wire'; } else if (b.y > FIELD.y1 - R) { b.y = FIELD.y1 - R; b.vy = -Math.abs(b.vy) * 0.6; heard = 'wire'; }
  if (board !== undefined && b.vx > 0 && from <= BOARD.x - R && b.x > BOARD.x - R && b.z < BOARD.high && Math.abs(b.y - boardAt(board)) < BOARD.half + R) { b.x = BOARD.x - R; b.vx *= -0.55; b.vy += (b.y - boardAt(board)) * 4; return 'board'; }
  const west = b.x < FIELD.x0 + R && b.vx < 0, east = b.x > FIELD.x1 - R && b.vx > 0; if (!west && !east) return heard;
  const frame = (off > GOAL.half - R && off < GOAL.half + R && b.z < GOAL.high + R) || (off < GOAL.half + R && b.z > GOAL.high - R && b.z < GOAL.high + R);
  if (!frame && off < GOAL.half && b.z < GOAL.high) { if (west ? b.x < FIELD.x0 - R : b.x > FIELD.x1 + R) { b.in = west ? 1 : 2; return 'goal'; } return heard; }
  b.x = west ? FIELD.x0 + R : FIELD.x1 - R; b.vx *= frame ? -0.72 : -0.6; if (frame) b.vy += Math.sign(b.y - MID.y) * (off > GOAL.half ? 1.5 : -1.5); return frame ? 'post' : 'wire';
}
/** A ball on its way: `to` takes it as far as that moment, in whole steps, and says what it hit. */
export class Flight {
  constructor(public b: Ball, public at: number, /** when the round alone began */ public since?: number) {}
  to(t: number, heard?: (what: Heard, b: Ball) => void) {
    let n = Math.floor((t - this.at) / (STEP * 1000)); if (n > 1200) { this.at += (n - 1200) * STEP * 1000; n = 1200; }
    for (; n > 0; n--) { this.at += STEP * 1000; const w = step(this.b, this.since === undefined ? undefined : this.at - this.since); if (w) heard?.(w, this.b); }
    return this.b;
  }
}
/** How a kick sends it: k from 0, a pass along the ground, to 1, as hard as one can. Angle as everywhere: 0 is south, a quarter is east. */
export function kick(b: Ball, angle: number, k: number): Ball { const v = 8.5 + 13.5 * k; return { ...b, vx: Math.sin(angle) * v, vy: Math.cos(angle) * v, vz: k < 0.25 ? 0 : 1 + 4 * k, in: 0 }; }
/** Turns a kick that goes almost to their goal a little towards it. */
export function helped(b: Ball, angle: number, team: Team): number {
  const gx = team === 1 ? FIELD.x1 : FIELD.x0, to = (y: number) => Math.atan2(gx - b.x, y - b.y), turn = (a: number) => Math.atan2(Math.sin(a - angle), Math.cos(a - angle));
  const [a, c] = [turn(to(MID.y - GOAL.half + 0.4)), turn(to(MID.y + GOAL.half - 0.4))].sort((p, q) => p - q); if (a <= 0 && c >= 0) return angle; const off = a > 0 ? a : c; return Math.abs(off) < 0.3 ? angle + off * 0.75 : angle;
}
/** What a page may send as a touch, or null. */
export function cleanBall(v: unknown): Ball | null {
  if (!Array.isArray(v) || v.length !== 6 || !v.every((n) => typeof n === 'number' && Number.isFinite(n))) return null; const b = unpack(v as Ball6);
  if (!onPitch(b.x, b.y) || b.z < 0 || b.z > 2.2 || b.vz < 0 || b.vz > HIGHEST) return null; const s = Math.hypot(b.vx, b.vy); if (s > FASTEST) { b.vx *= FASTEST / s; b.vy *= FASTEST / s; } b.in = 0; return b;
}

export type Phase = 'free' | 'count' | 'play' | 'goal' | 'over';
/** What everybody near the pitch knows. `left`: ms of this phase, or of the match while it is played. */
export interface Seen { phase: Phase; alone?: true; score: [number, number]; left: number; teams: [string[], string[]]; /** what just happened */ say?: string; /** how long the round alone has been going on */ since?: number; best?: { name: string; n: number } }
