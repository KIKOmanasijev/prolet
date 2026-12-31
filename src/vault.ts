/**
 * Getting over things: a hop over a low wall, a hand on the rail and the legs beside it, or up with both arms and down on the other side.
 * planVault looks at the whole way first, also at where the feet come down; everything after that follows from how high the thing is,
 * so everybody else sees the same from one number.
 */
import { isMoped } from '../shared/moped.js';
import { bumps } from '../shared/station.js';
import { inCar } from '../shared/cars.js';
import type { Shape } from '../shared/footprints.js';
import { apart, railAt, type Over, type Rail } from '../shared/tops.js';
import { flag } from '../shared/grid.js';
import { fenced, stuck } from '../shared/solid.js';
import { idx, inMap, T, type World } from '../shared/world.js';
import { height } from './motion.js';

type Point = { x: number; y: number };
type Parked = { id: number; x: number; y: number; a: number; v?: number; color?: number };
/** Everything the others need to know to show it; metres from the start, in this order: the body is at the thing, where the hands go first, and later on something wide, the body is past it, the feet are down. */
export type { Over };
export interface Vault extends Over { start: Point; end: Point; dx: number; dy: number; /** a bench somebody may sit down on meanwhile */ table?: number; /** this car must not drive off */ car?: number }

export const HOP_OVER = 0.6, HAND_OVER = 1.32;
/** ms: bend the knees, up, across, down, and up from the knees again. */
function parts({ top, enter, exit }: Over) {
  const high = Math.max(0, top - HAND_OVER), wide = Math.max(0, exit - enter - 0.7);
  return top <= HOP_OVER ? [50, 175, 150 + wide * 120, 185, 60] : !high ? [80, 230 + Math.max(0, top - 0.7) * 90, 230 + wide * 150, 260 + Math.max(0, top - 0.7) * 80, 110] : [130, 380 + high * 420, 290 + wide * 170, 280 + high * 90, 130];
}
/** ms from the first moment to the last. */
export const lasts = (o: Over) => parts(o).reduce((a, b) => a + b, 0);
/** How far through it (0 to 1): the feet leave the ground, the body is over the thing, past it, and down again. */
export function beats(o: Over): [number, number, number, number] { const p = parts(o), all = lasts(o); let s = 0; return p.slice(0, 4).map((v) => (s += v) / all) as [number, number, number, number]; }
const cap = (t: number) => Math.max(0, Math.min(1, t));
/** How high the body is carried; the legs are pulled up further than that, see three/climb.ts. */
export function vaultHeight(k: number, o: Over) {
  const { top } = o, [up, on, off, down] = beats(o), most = top <= HOP_OVER ? top * 0.75 + 0.06 : top <= HAND_OVER ? top - 0.24 : top - 0.03;
  if (k <= up || k >= down) return 0; if (k < on) { const u = (k - up) / (on - up); return most * (top <= HAND_OVER ? 1 - (1 - u) ** 2 : u * u * (3 - 2 * u)); } if (k <= off) return most;
  return most * (1 - ((k - off) / (down - off)) ** 2);
}
export const jumpHeight = (k: number, o?: Over) => (o === undefined ? height(k) : vaultHeight(k, o));
/** Metres from the start: up to the thing, over it while the body is high enough, and on. */
export function along(o: Over, k: number) {
  const [up, on, off, down] = beats(o), by = o.top > HAND_OVER ? up : on;
  return k < by ? o.enter * cap(k / by) : k < on ? o.enter : k < off ? o.enter + (o.exit - o.enter) * ((k - on) / (off - on)) : o.exit + (o.distance - o.exit) * cap((k - off) / (down - off));
}

const R = 0.28;
/** What stands at this spot: null for nothing, false for something nobody gets over. */
function stands(world: World, x: number, y: number, cars: Parked[]): { top: number; rail?: Rail; shape?: Shape; car?: Parked } | false | null {
  let rail: Rail | undefined, any = false;
  for (const [dx, dy] of [[-R, -0.3], [R, -0.3], [-R, 0], [R, 0]]) {
    const tx = Math.floor(x + dx), ty = Math.floor(y + dy); if (!inMap(tx, ty)) return false; const k = idx(tx, ty); if (!flag(world.walking, k)) continue;
    const t = world.tiles[k], r = t === T.Building || t === T.Wall || t === T.Water || t === T.Bank ? null : railAt(tx + 0.5, ty + 0.5); if (!r) return false; if (fenced(world, tx, ty) && apart(r, x, y) > r.half + R) continue; any = true; if (!rail || r.top > rail.top) rail = r;
  }
  if (bumps(x, y - 0.15)) return false;
  const shape = world.footprints.contact(x, y)?.obstacle; if (shape && (!shape.low || world.footprints.contact(x, y, shape))) return false;
  const car = cars.find((c) => Math.abs(c.x - x) < 4 && Math.abs(c.y - y) < 4 && inCar(c, x, y, 0.3));
  if (car) { if (isMoped(car.color) || Math.abs(car.v ?? 0) > 0.4 || any || shape) return false; const along = Math.abs((x - car.x) * Math.sin(car.a) - (y - car.y) * Math.cos(car.a)); return { top: along > 0.95 ? 1 : 1.45, car }; } // the bonnet is lower than the roof
  if (shape) return { top: Math.max(shape.low === 'bench' ? 0.88 : 0.5, rail && any ? rail.top : 0), shape, rail: any ? rail : undefined };
  return any ? { top: rail!.top, rail } : null;
}

/** Straight over whatever begins within reach in this direction, or nothing. */
export function planVault(world: World, start: Point, vx: number, vy: number, occupied: (table: number) => boolean, unsafe: (x: number, y: number) => boolean, cars: Parked[] = [], reach = 1): Vault | undefined {
  const speed = Math.hypot(vx, vy); if (speed < 0.1 || stands(world, start.x, start.y, cars) !== null || stuck(world, start.x, start.y)) return;
  const dx = vx / speed, dy = vy / speed, S = 0.05; let first = -1, last = 0, top = 0, table: number | undefined, car: number | undefined, thing: Shape | undefined; const rails = new Set<Rail>();
  for (let d = S; ; d += S) {
    if (d > (first < 0 ? reach : first + 3.1)) return; const x = start.x + dx * d, y = start.y + dy * d; if (unsafe(x, y)) return;
    const s = stands(world, x, y, cars); if (s === false) return;
    if (!s) { if (first < 0) continue; break; }
    if (first < 0) first = d; last = d; top = Math.max(top, s.top); if (s.rail) rails.add(s.rail);
    if (s.shape) { if (thing && thing !== s.shape) return; thing = s.shape; table = s.shape.table; if (table !== undefined && occupied(table)) return; if (Math.abs(dx * s.shape.s + dy * s.shape.c) < 0.7) return; }
    if (s.car) { if (car !== undefined && car !== s.car.id) return; car = s.car.id; }
  }
  // Squares of a metre are closed for a thin fence: the hands go to where it really is
  let enter = first, exit = last, hold = first + R, leave = hold;
  if (rails.size && !thing && car === undefined) {
    let at = -1, near = 1e9, half = 0.06; for (let d = 0; d <= last + 0.6; d += 0.04) for (const r of rails) { const e = apart(r, start.x + dx * d, start.y + dy * d); if (e < near) { near = e; at = d; half = r.half; } }
    if (near > 0.3) return; // past its end, or along it
    const close = top > HAND_OVER ? 0.24 : 0.36; hold = leave = at - Math.max(0, half - 0.12); enter = Math.max(0, at - half - close); exit = Math.min(last + 0.1, at + half + 0.34);
  } else if (car !== undefined) { // the roof is narrower than the doors
    const mid = (first + last) / 2, half = top > HAND_OVER ? 0.5 : 0.62; hold = mid - half; leave = mid + half - 0.1; enter = Math.max(first, hold - 0.5);
  } else if (thing?.low === 'bench') { // on its back; the seat lies on one side of that
    const { x, y, s, c } = thing, on = dx * s + dy * c; hold = leave = ((x - start.x) * s + (y - start.y) * c - 0.23) / on; enter = Math.max(0, Math.min(first, hold - 0.34)); if (on > 0) enter = Math.max(0, hold - 0.36);
  }
  const distance = Math.max(last + 0.12, exit) + 0.12, end = { x: start.x + dx * distance, y: start.y + dy * distance };
  for (let d = last + S; d <= distance + 1e-6; d += S) { const x = start.x + dx * d, y = start.y + dy * d; if (unsafe(x, y) || stands(world, x, y, cars) !== null) return; }
  if (stands(world, end.x, end.y, cars) !== null || stuck(world, end.x, end.y)) return;
  return { start: { x: start.x, y: start.y }, end, dx, dy, enter: Math.min(enter, exit), hold, leave, exit, distance, top, table, car };
}
export function vaultPoint(v: Vault, k: number): Point { const d = along(v, k); return k >= beats(v)[3] ? v.end : { x: v.start.x + v.dx * d, y: v.start.y + v.dy * d }; }
