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
export const SIDE = 3, MATCH = 180_000, ALONE = 60_000, COUNTDOWN = 3000, AFTER_GOAL = 5400, CHEER = 1500, SHOWN_END = 8000, WATCH = 60;
/** Alone: this far from the goal the ball comes back, and so many paid rounds a day. Against others: so many paid matches a day. */
export const SPOT = 11, ALONES = 5, MATCHES = 10;
export const matchPays = (how: 'won' | 'drew' | 'lost') => (how === 'won' ? { den: 20, xp: 8 } : how === 'drew' ? { den: 12, xp: 5 } : { den: 6, xp: 3 });
export const alonePays = (goals: number) => ({ den: Math.min(12, goals), xp: Math.min(4, Math.ceil(goals / 3)) });

export const R = 0.13, STEP = 1 / 60, FASTEST = 29, HIGHEST = 9, REACH = 1.3;
/** `in`: lies in this goal, 1 west, 2 east. `w`: how it curls, in radians a second. */
export interface Ball { x: number; y: number; z: number; vx: number; vy: number; vz: number; w: number; in: 0 | Team }
/** The last one, the curl, may be missing. */
export type Ball6 = [number, number, number, number, number, number, number?];
export type Heard = 'wire' | 'post' | 'goal' | 'board' | 'bounce';
export const still = (x: number, y: number): Ball => ({ x, y, z: 0, vx: 0, vy: 0, vz: 0, w: 0, in: 0 });
const r3 = (v: number) => Math.round(v * 1000) / 1000;
export const pack = (b: Ball): Ball6 => [r3(b.x), r3(b.y), r3(b.z), r3(b.vx), r3(b.vy), r3(b.vz), r3(b.w)];
export const unpack = ([x, y, z, vx, vy, vz, w = 0]: Ball6): Ball => ({ x, y, z, vx, vy, vz, w, in: x < FIELD.x0 - R ? 1 : x > FIELD.x1 + R ? 2 : 0 });

/** The painted keepers: plywood on a cart, on a rail in front of the goal. They follow the ball, `v` metres a second fast; 0 is none. West, east. */
export const BOARD = { out: 0.55, half: 0.55, high: 1.75, far: GOAL.half - 0.45 };
export interface Keeps { y: [number, number]; v: [number, number] }
export const KEEPER = 1.15, keeperAlone = (goals: number) => Math.min(2.4, 0.7 + goals * 0.09), keeps = (west: number, east: number): Keeps => ({ y: [MID.y, MID.y], v: [west, east] });
export const boardX = (side: 0 | 1) => (side ? FIELD.x1 - BOARD.out : FIELD.x0 + BOARD.out);

/** One step of the ball, and of the keepers. */
export function step(b: Ball, k?: Keeps): Heard | null {
  const h = STEP; let heard: Heard | null = null;
  if (k) for (const i of [0, 1]) if (k.v[i]) { const to = Math.max(-BOARD.far, Math.min(BOARD.far, b.y - MID.y)) + MID.y, d = to - k.y[i], most = k.v[i] * h; k.y[i] += Math.max(-most, Math.min(most, d)); }
  if (b.z > 0 || b.vz > 0) {
    b.vz -= 9.8 * h; b.z += b.vz * h;
    if (b.z <= 0) { b.z = 0; b.w = 0; if (b.vz < -1.2) { b.vz *= -0.52; b.vx *= 0.86; b.vy *= 0.86; heard = 'bounce'; } else b.vz = 0; }
  }
  if (b.w) { const c = Math.cos(b.w * h), s = Math.sin(b.w * h), { vx, vy } = b; b.vx = vx * c + vy * s; b.vy = vy * c - vx * s; b.w *= 1 - 0.9 * h; if (Math.abs(b.w) < 0.01) b.w = 0; }
  const v = Math.hypot(b.vx, b.vy);
  if (v > 0) { const left = Math.max(0, v - (b.z > 0 ? 0.04 * v : DRAG + ROLL * v) * h) / v; b.vx *= left; b.vy *= left; }
  const from = b.x; b.x += b.vx * h; b.y += b.vy * h; const off = Math.abs(b.y - MID.y);
  if (b.in) {
    const net = b.in === 1 ? FIELD.x0 - GOAL.deep : FIELD.x1 + GOAL.deep; b.w = 0;
    if (b.in === 1 ? b.x < net : b.x > net) { b.x = net; b.vx *= -0.1; b.vy *= 0.3; }
    if (b.in === 1 ? b.x > FIELD.x0 - R * 1.5 : b.x < FIELD.x1 + R * 1.5) { b.x = b.in === 1 ? FIELD.x0 - R * 1.5 : FIELD.x1 + R * 1.5; b.vx = 0; }
    if (off > GOAL.half - R) { b.y = MID.y + Math.sign(b.y - MID.y) * (GOAL.half - R); b.vy *= -0.2; } if (b.z > GOAL.high - R) { b.z = GOAL.high - R; b.vz = Math.min(0, b.vz); }
    return heard;
  }
  if (b.y < FIELD.y0 + R) { b.y = FIELD.y0 + R; b.vy = Math.abs(b.vy) * 0.6; b.w = 0; heard = 'wire'; } else if (b.y > FIELD.y1 - R) { b.y = FIELD.y1 - R; b.vy = -Math.abs(b.vy) * 0.6; b.w = 0; heard = 'wire'; }
  if (k) for (const i of [0, 1] as const) {
    if (!k.v[i]) continue; const d = i ? 1 : -1, x = boardX(i) - d * R;
    if (b.vx * d > 0 && (x - from) * d >= 0 && (b.x - x) * d > 0 && b.z < BOARD.high && Math.abs(b.y - k.y[i]) < BOARD.half + R) { b.x = x; b.vx *= -0.45; b.vy = b.vy * 0.6 + (b.y - k.y[i]) * 5; b.vz = Math.min(b.vz, 1.5); b.w = 0; return 'board'; }
  }
  const west = b.x < FIELD.x0 + R && b.vx < 0, east = b.x > FIELD.x1 - R && b.vx > 0; if (!west && !east) return heard;
  const frame = (off > GOAL.half - R && off < GOAL.half + R && b.z < GOAL.high + R) || (off < GOAL.half + R && b.z > GOAL.high - R && b.z < GOAL.high + R);
  if (!frame && off < GOAL.half && b.z < GOAL.high) { if (west ? b.x < FIELD.x0 - R : b.x > FIELD.x1 + R) { b.in = west ? 1 : 2; return 'goal'; } return heard; }
  b.x = west ? FIELD.x0 + R : FIELD.x1 - R; b.w = 0; b.vx *= frame ? -0.72 : -0.6; if (frame) b.vy += Math.sign(b.y - MID.y) * (off > GOAL.half ? 1.5 : -1.5); return frame ? 'post' : 'wire';
}
const DRAG = 2.1, ROLL = 0.16;
/** A ball on its way: `to` takes it as far as that moment, in whole steps, and says what it hit. */
export class Flight {
  constructor(public b: Ball, public at: number, /** the painted keepers, when they stand there */ public k?: Keeps) {}
  to(t: number, heard?: (what: Heard, b: Ball) => void) {
    let n = Math.floor((t - this.at) / (STEP * 1000)); if (n > 1200) { this.at += (n - 1200) * STEP * 1000; n = 1200; }
    for (; n > 0; n--) { this.at += STEP * 1000; const w = step(this.b, this.k); if (w) heard?.(w, this.b); }
    return this.b;
  }
}

/* ---------- kicks ---------- */
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), sent = (b: Ball, angle: number, v: number, vz = 0, w = 0): Ball => ({ ...b, vx: Math.sin(angle) * v, vy: Math.cos(angle) * v, vz: Math.min(HIGHEST, vz), w, in: 0 });
/** Straight ahead: k from 0, along the ground, to 1, as hard as one can. Angle as everywhere: 0 is south, a quarter is east. */
export const kick = (b: Ball, angle: number, k: number): Ball => sent(b, angle, 10 + 18 * k, k < 0.25 ? 0 : 1 + 4 * k);
/** From here on the bar shows red: too much, and the ball goes over the goal. */
export const TOO_MUCH = 0.9;
/** Is this the direction of their goal, more or less? */
export const goalward = (b: { x: number; y: number }, angle: number, team: Team) => Math.abs(turn(Math.atan2((team === 1 ? FIELD.x1 : FIELD.x0) - b.x, MID.y - b.y) - angle)) < 1.2;
/** A shot at their goal: whoever steers to a side aims at that corner, and the ball curls around the keeper into it. */
export function shot(b: Ball, angle: number, k: number, team: Team): Ball {
  const gx = team === 1 ? FIELD.x1 : FIELD.x0, dx = gx - b.x, off = turn(angle - Math.atan2(dx, MID.y - b.y)), south = team === 1 ? -1 : 1, d = Math.hypot(dx, MID.y - b.y);
  const side = Math.abs(off) < 0.07 ? 0 : Math.sign(off) * south, ty = MID.y + side * (GOAL.half - 0.42), v = 12 + 16 * k, t = Math.max(0.12, d / v);
  const high = k < 0.25 ? 0 : k > TOO_MUCH ? 2.75 : 0.25 + (k - 0.25) * 2, vz = high ? Math.min(3.2 + 5 * k, high / t + 4.9 * t) : 0, w = side && k > 0.2 && d > 6 ? side * -south * 0.75 : 0;
  // Which way it has to start so that it arrives there
  let a = Math.atan2(dx, ty - b.y) - w * t * 0.45;
  if (w) for (let i = 0; i < 6; i++) { const q = sent(b, a, v, vz, w); let n = 0; for (; n < 240 && (gx - q.x) * Math.sign(dx) > R * 2; n++) if (step(q) === 'wire') break; if (n >= 240 || Math.abs(gx - q.x) > 1) break; a += Math.max(-0.2, Math.min(0.2, ((ty - q.y - (q.vy / q.vx) * (gx - q.x)) / d) * south)); }
  return sent(b, a, v, vz, w);
}
/** Along the ground, just as hard as it takes to get there and still be moving. */
export function pass(b: Ball, x: number, y: number): Ball { let d = Math.hypot(x - b.x, y - b.y), v = 4.5; while (d > 0 && v < 20) { v += (DRAG + ROLL * v) * STEP; d -= v * STEP; } return sent(b, Math.atan2(x - b.x, y - b.y), v); }
/** High, over whoever is between. */
export function lob(b: Ball, x: number, y: number): Ball { const d = Math.hypot(x - b.x, y - b.y), t = 0.85 + d * 0.03; return sent(b, Math.atan2(x - b.x, y - b.y), Math.min(20, (d * 0.93) / t), 4.9 * t); }
/** What a page may send as a touch, or null. */
export function cleanBall(v: unknown): Ball | null {
  if (!Array.isArray(v) || (v.length !== 6 && v.length !== 7) || !v.every((n) => typeof n === 'number' && Number.isFinite(n))) return null; const b = unpack(v as unknown as Ball6);
  if (!onPitch(b.x, b.y) || b.z < 0 || b.z > 2.2 || b.vz < 0 || b.vz > HIGHEST || Math.abs(b.w) > 1) return null; const s = Math.hypot(b.vx, b.vy); if (s > FASTEST) { b.vx *= FASTEST / s; b.vy *= FASTEST / s; } b.in = 0; return b;
}

/* ---------- one against one ---------- */
/** How a page touched it: running with it, a kick, or a slide. */
export type How = 'feet' | 'kick' | 'tackle';
/** What one can see somebody do. trip: lost the ball; fall: to a slide. */
export type Skill = 'spin' | 'cut' | 'slide' | 'trip' | 'fall';
/** For so long after a turn nobody gets the ball; so long is whoever lost it out of it; and so soon again, all in ms. */
export const GUARD = 480, STUN = { trip: 420, fall: 1000 }, AGAIN = { skill: 900, slide: 1300 };
/** Whose ball it still is: this long after the last touch. */
export const OWNS = 650;
/** ... or for as long as they stand over it: ms since they touched it, how far it is from them, how fast it rolls. */
export const owns = (since: number, far: number, v: number) => since < OWNS || (since < 60_000 && far < 1.35 && v < 1.5);
/** Who stands between the ball and me keeps it: may somebody at this distance take it from its owner at that one? */
export const wins = (mine: number, theirs: number) => mine < theirs + 0.1;
/** Wind for one match: what each thing costs, of 1; and by the second, running, running with the ball, walking and standing. */
export const WIND = { shot: 0.07, skill: 0.1, slide: 0.16, run: -1 / 11, ball: -1 / 9, walk: 1 / 14, stand: 1 / 7, again: 0.3 };

export type Phase = 'free' | 'count' | 'play' | 'goal' | 'over';
/** What everybody near the pitch knows. `left`: ms of this phase, or of the match while it is played. */
export interface Seen { phase: Phase; alone?: true; score: [number, number]; left: number; teams: [string[], string[]]; /** what just happened */ say?: string; best?: { name: string; n: number }; /** after a match */ stats?: Stats }
/** ball: per cent of the time, red. */
export interface Stats { shots: [number, number]; ball: number; star?: string }
/** Where who stands at the kick-off: n-th of the team; `first`: this team has the ball. */
export function spot(team: Team, n: number, first: boolean): { x: number; y: number } { const d = team === 1 ? -1 : 1, [out, y] = first && n === 0 ? [1.1, 0] : n === 0 ? [6, 0] : [7.5, n === 1 ? -5 : 5]; return { x: MID.x + d * out, y: MID.y + y }; }
