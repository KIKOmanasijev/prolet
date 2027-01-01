/** How high the fences and low walls of the town are, so that one can get over them. Metres; the lines are the ones the 3D view builds. */
import { LAWN } from './centre.js';
import { LEDGES, PICKETS } from './grove.js';
import { BED, spot } from './paunov.js';
import { OX, OY } from './size.js';
import { MAK } from './paunov-east.js';
import { BEDS, MAK_EXTENSION, PAINTED, PEACH_FENCE, part, SOUTH_FENCES, type FenceKind } from './south.js';
import { BED_LINE, LOLA_TERRACE, QUAY_WALL } from './vlahov.js';
import { FENCES, FRONT } from './walk.js';
import type { Pt } from './world.js';

export interface Rail { ax: number; ay: number; bx: number; by: number; /** top above the ground */ top: number; /** half as thick as it is */ half: number }
/** Nobody gets over anything higher. */
export const REACH = 2.5;
/** Getting over something, in metres: how high it is, and how far from the start the body reaches it, the hands take hold, take hold again, the body is past it, and the feet are down. */
export interface Over { top: number; enter: number; hold: number; leave: number; exit: number; distance: number }
export const packOver = (o: Over) => [o.top, o.enter, o.hold, o.leave, o.exit, o.distance].map((v) => Math.round(v * 100) / 100);
/** Out of a message, or nothing if nobody could move like that. */
export function readOver(m: unknown): Over | undefined {
  if (!Array.isArray(m) || m.length !== 6 || !m.every((v) => typeof v === 'number' && v >= 0 && v <= 6)) return;
  const [top, enter, hold, leave, exit, distance] = m as number[]; return top > 0.2 && top <= REACH + 0.1 && enter <= exit && hold <= leave && leave <= distance && exit <= distance ? { top, enter, hold, leave, exit, distance } : undefined;
}
const SOUTH: Record<FenceKind, number> = { parapet: 0.98, mesh: 1.68, pipe: 0.97, rail: 0.97, iron: 1.75, white: 1.28, wall: 1.05, glass: 1.5, wood: 1.75, mural: 2.4, tools: 3.25, frames: 1.1, posters: 2.2, low: 0.4 };
const TOWN: Record<(typeof FENCES)[number][0], number> = { gate: 2, wall: 1.7, slabs: 0.5, bars: 1.05, pickets: 1.02, stones: 0.6, iron: 1.7, steel: 1.05 };

/** tall: too high to get over. */
export const rails: Rail[] = [], tall: Rail[] = [], near = new Map<number, Rail[]>();
const cell = (x: number, y: number) => Math.floor(x / 4) + 65536 * Math.floor(y / 4);
{
  const add = (a: Pt, b: Pt, top: number, half = 0.06) => {
    const r = { ax: a[0] + OX, ay: a[1] + OY, bx: b[0] + OX, by: b[1] + OY, top, half }; if (top > REACH) { tall.push(r); return; } rails.push(r);
    for (let i = Math.floor((Math.min(r.ax, r.bx) - 2) / 4); i <= Math.floor((Math.max(r.ax, r.bx) + 2) / 4); i++) for (let j = Math.floor((Math.min(r.ay, r.by) - 2) / 4); j <= Math.floor((Math.max(r.ay, r.by) + 2) / 4); j++) { const k = i + 65536 * j, l = near.get(k); if (l) l.push(r); else near.set(k, [r]); }
  }, run = (p: Pt[], top: number | ((s: number) => number), half?: number) => { let s = 0; for (let i = 1; i < p.length; i++) { add(p[i - 1], p[i], typeof top === 'number' ? top : top(s), half); s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); } };
  for (const [kind, a, b] of FENCES) add(a, b, TOWN[kind], kind === 'wall' || kind === 'stones' ? 0.17 : 0.06);
  for (const [a, b] of PICKETS) add(a, b, 1);
  for (const [a, b] of LEDGES) add(a, b, 0.5, 0.21);
  LAWN.forEach((a, i) => add(a, LAWN[(i + 1) % LAWN.length], 0.66));
  for (const [a, b, planter] of FRONT.panels) add([a, FRONT.z], [b, FRONT.z], 1.05, planter ? 0.3 : 0.06);
  add([FRONT.x1, FRONT.side[0]], [FRONT.x1, FRONT.side[1]], 1.05);
  add(...BED_LINE, 0.7, 0.55); for (const p of QUAY_WALL) run(p, 1.02, 0.14); { const t = LOLA_TERRACE; for (const [a, b] of [[t.y0, t.gate - 0.9], [t.gate + 0.9, t.y1]]) add([t.x1, a], [t.x1, b], 1.35, 0.08); }
  add(spot(BED.from, BED.mid), spot(BED.to, BED.mid), 0.7, BED.half);
  for (const [kind, p] of SOUTH_FENCES) {
    if (p === PEACH_FENCE) { run(p,1.62,.08); continue; }
    if (p === MAK_EXTENSION || p === PAINTED) { run(p, MAK.height + .9, .175); continue; }
    run(p, SOUTH[kind], kind === 'parapet' || kind === 'wall' || kind === 'posters' ? .16 : .08);
  }
  for (const [p, a, b] of BEDS) run(part(p, a, b), 0.7, 0.36);
}
/** The fence or wall this square of the map is closed for, if that is all there is: the nearest one within reach of it. */
export function railAt(x: number, y: number): Rail | null {
  let best: Rail | null = null, d = 1.25;
  for (const r of near.get(cell(x, y)) ?? []) { const e = apart(r, x, y) - r.half; if (e < d) { d = e; best = r; } }
  return best;
}
/** From a spot to the middle of a rail. */
export function apart(r: Rail, x: number, y: number) {
  const dx = r.bx - r.ax, dy = r.by - r.ay, t = Math.max(0, Math.min(1, ((x - r.ax) * dx + (y - r.ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(r.ax + dx * t - x, r.ay + dy * t - y);
}
