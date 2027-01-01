/**
 * What the camera must not end up in, by its real shape: buildings along their true outlines, cars, fences, low walls, trunks, lamps,
 * stalls and tables. The map of squares in view.ts knows only whole square metres, and nothing of what is smaller than a house.
 * Heights are above the ground at the spot.
 */
import { isMoped } from '../../shared/moped.js';
import { HALF, SHOWN } from '../../shared/cars.js';
import { CONTAINERS, HUTS } from '../../shared/centre.js';
import { player } from '../../shared/footprints.js';
import { HOUSE_ID } from '../../shared/greenhub.js';
import { fenced, housesIn, within } from '../../shared/solid.js';
import { STATION_ID } from '../../shared/station.js';
import { SOUTH_BUILDINGS } from '../../shared/south.js';
import { rails, tall, type Rail } from '../../shared/tops.js';
import { beside, NEIGHBOUR, QUAY_TURN, RIVER_HOUSE, SHADES } from '../../shared/walk.js';
import { BUILDINGS, COUNTER, OX, OY, type Pt, type World } from '../../shared/world.js';

/** A box with round corners that stands at an angle. hard: it hides the player, so the camera stays in front of it; otherwise it only must not be inside. */
interface Thing { x: number; z: number; c: number; s: number; w: number; d: number; r: number; from: number; to: number; hard: boolean; /** the outline it is a side of */ house?: Pt[] }
/** Room between the camera and any of them, to the side and above. */
export const ROOM = 0.18;
const CELL = 4, LOT = 64, CAR_TOP = 1.5, POST_TOP = 4.5;

/** From a spot to its surface; less than nothing inside. */
function gap(t: Thing, x: number, z: number) {
  const a = x - t.x, b = z - t.z, u = Math.abs(a * t.c - b * t.s) - t.w, v = Math.abs(a * t.s + b * t.c) - t.d;
  return Math.hypot(Math.max(0, u), Math.max(0, v)) + Math.min(0, Math.max(u, v)) - t.r;
}
const carBox = (c: { x: number; y: number; a: number }): Thing => ({ x: c.x, z: c.y, c: Math.sin(c.a), s: Math.cos(c.a), w: HALF.l - 0.1, d: HALF.w - 0.2, r: 0.2, from: 0, to: CAR_TOP, hard: true });

export class Boom {
  /** What reaches into each square of 64 metres, and from that, where the player comes along, what is near every spot. */
  private lots = new Map<number, Thing[]>(); private grid = new Map<number, Map<number, Thing[]>>();
  /** Those near enough now, and how much room each of them gets. */
  private now: { t: Thing; room: number }[] = [];

  constructor(world: World) {
    const box = (x: number, z: number, w: number, d: number, from: number, to: number, hard: boolean, r = 0) => this.put({ x, z, c: 1, s: 0, w, d, r, from, to, hard });
    const line = (ax: number, az: number, bx: number, bz: number, half: number, to: number, hard: boolean, house?: Pt[]) => { const l = Math.hypot(bx - ax, bz - az); if (l) this.put({ x: (ax + bx) / 2, z: (az + bz) / 2, c: (bx - ax) / l, s: (az - bz) / l, w: l / 2, d: 0, r: half, from: 0, to, hard, house }); };
    // Those one can go into; all other houses are looked up along the way
    for (const p of [...BUILDINGS.filter((b) => b[3] === STATION_ID || b[3] === HOUSE_ID).map((b) => b[2]), ...SOUTH_BUILDINGS.filter((b) => b[0] === 'premium').map((b) => b[1])]) { const q = p.map(([x, y]): Pt => [x + OX, y + OY]); q.forEach(([x, z], i) => { const [a, b] = q[(i + 1) % q.length]; line(x, z, a, b, 0, 30, true, q); }); }
    // The low row of the arcade: one looks over it from the gallery on its roof
    for (const [, , p, id] of BUILDINGS) if (id?.startsWith('gtc-front')) p.forEach(([x, y], i) => { const [a, b] = p[(i + 1) % p.length]; line(x + OX, y + OY, a + OX, b + OY, 0, 2.9, true); });
    // One sees through bars and wire, not through a wall. An open gate is not there
    const stands = (r: Rail) => [0.25, 0.5, 0.75].some((t) => fenced(world, Math.floor(r.ax + (r.bx - r.ax) * t), Math.floor(r.ay + (r.by - r.ay) * t)));
    for (const r of [...rails.filter(stands), ...tall]) line(r.ax, r.ay, r.bx, r.by, r.half, r.top, r.half > 0.12);
    for (const p of world.footprints.shapes) this.put({ x: p.x, z: p.y, c: p.c, s: p.s, w: p.halfWidth, d: p.halfDepth, r: p.radius - player, from: 0, to: p.low === 'wall' ? 0.5 : p.low ? 0.9 : POST_TOP, hard: p.low === 'wall' });
    for (const p of world.props) {
      if (p.kind === 'stall') { box(p.x, p.y - 1.05, 1.5, 0.95, 0, 2.3, true); box(p.x, p.y - 0.85, 1.75, 1.4, 2.28, 3.05, true); }
      else if (p.kind === 'xmas') box(p.x, p.y - 0.45, 0, 0, 0, 5, false, 0.9);
      else if (p.kind === 'monument') box(p.x, p.y - 0.9, 0.95, 0.7, 0, 3.7, true);
      else if (p.kind === 'postbox') box(p.x, p.y - 0.45, 0.25, 0.18, 0, 1.5, false);
    }
    for (const { at, e, s } of [RIVER_HOUSE, NEIGHBOUR]) { const [x, y] = beside(at, (e[0] + e[1]) / 2, (s[0] + s[1]) / 2); this.put({ x: x + OX, z: y + OY, c: Math.cos(QUAY_TURN), s: Math.sin(QUAY_TURN), w: (e[1] - e[0]) / 2, d: (s[1] - s[0]) / 2, r: 0, from: 0, to: 2.8, hard: true }); }
    for (const [x, y, w, d] of HUTS) box(x + OX, y + OY, w / 2, d / 2, 0, 2.8, true);
    for (const [x, y] of CONTAINERS) box(x + OX, y + OY, 0.7, 0.55, 0, 1.46, false);
    for (const [x, y] of SHADES) box(x + OX, y + OY, 0, 0, 2, 2.68, false, 1.95);
    for (const t of world.tables) if (t.w && t.h && !t.bench && t.turn === undefined) box(t.x + t.w / 2, t.y + t.h / 2, t.w / 2, t.h / 2, 0, t.tall ? 1.15 : 0.8, false);
    box((COUNTER.x0 + COUNTER.x1 + 1) / 2, (COUNTER.y0 + COUNTER.y1 + 1) / 2, 1.6, 3.3, 0, 1.15, false);
    for (const c of SHOWN) if (!isMoped(c.color)) this.put(carBox(c)); // over a moped one looks
  }

  private reach(t: Thing) { return [Math.abs(t.c) * t.w + Math.abs(t.s) * t.d + t.r + ROOM, Math.abs(t.s) * t.w + Math.abs(t.c) * t.d + t.r + ROOM]; }
  private put(t: Thing) {
    const [a, b] = this.reach(t); for (let i = Math.floor((t.x - a) / LOT); i <= Math.floor((t.x + a) / LOT); i++) for (let j = Math.floor((t.z - b) / LOT); j <= Math.floor((t.z + b) / LOT); j++) { const k = i + 65536 * j, l = this.lots.get(k); if (l) l.push(t); else this.lots.set(k, [t]); }
  }
  private at(i: number, j: number) {
    const n = LOT / CELL, I = Math.floor(i / n), J = Math.floor(j / n), at = I + 65536 * J; let here = this.grid.get(at);
    if (!here) {
      this.grid.set(at, (here = new Map())); const walls = housesIn(I, J).flatMap((q) => q.flatMap(([x, z], i) => { const [a, b] = q[(i + 1) % q.length], l = Math.hypot(a - x, b - z); return l ? [{ x: (x + a) / 2, z: (z + b) / 2, c: (a - x) / l, s: (z - b) / l, w: l / 2, d: 0, r: 0, from: 0, to: 30, hard: true, house: q } as Thing] : []; }));
      for (const t of [...walls, ...(this.lots.get(at) ?? [])]) { const [a, b] = this.reach(t); for (let i = Math.max(I * n, Math.floor((t.x - a) / CELL)); i <= Math.min(I * n + n - 1, Math.floor((t.x + a) / CELL)); i++) for (let j = Math.max(J * n, Math.floor((t.z - b) / CELL)); j <= Math.min(J * n + n - 1, Math.floor((t.z + b) / CELL)); j++) { const k = i + 65536 * j, l = here.get(k); if (l) l.push(t); else here.set(k, [t]); } }
    }
    return here.get(i + 65536 * j) ?? [];
  }

  /** Looks up what stands between a head at x, z, h metres up, and where the camera wants to be. Whatever the head touches gets less room, whatever it is in none. */
  around(x: number, h: number, z: number, tx: number, tz: number, cars: Iterable<{ x: number; y: number; a: number; color?: number; mine?: boolean }> = []) {
    const seen = new Set<Thing>(), inside = new Map<Pt[], boolean>(), pad = 0.5, dx = tx - x, dz = tz - z, l2 = dx * dx + dz * dz || 1; this.now.length = 0;
    const take = (t: Thing) => {
      if (seen.has(t)) return; seen.add(t);
      const k = Math.max(0, Math.min(1, ((t.x - x) * dx + (t.z - z) * dz) / l2)); if (Math.hypot(t.x - x - dx * k, t.z - z - dz * k) > Math.hypot(t.w, t.d) + t.r + 1) return;
      if (t.house) { let i = inside.get(t.house); if (i === undefined) inside.set(t.house, (i = within(x, z, t.house))); if (i) return; }
      const g = gap(t, x, z), room = h > t.from - ROOM && h < t.to + ROOM ? Math.min(ROOM, g - 0.02) : ROOM; if (room > 0) this.now.push({ t, room });
    };
    for (let i = Math.floor((Math.min(x, tx) - pad) / CELL); i <= Math.floor((Math.max(x, tx) + pad) / CELL); i++) for (let j = Math.floor((Math.min(z, tz) - pad) / CELL); j <= Math.floor((Math.max(z, tz) + pad) / CELL); j++) for (const t of this.at(i, j)) take(t);
    for (const c of cars) if (!c.mine && !isMoped(c.color) && Math.abs(c.x - x) < 16 && Math.abs(c.y - z) < 16) take(carBox(c));
  }

  /** Would the camera be in one of them here? hard: only those one cannot look past. */
  hits(x: number, h: number, z: number, hard = false) {
    for (const { t, room } of this.now) if ((t.hard || !hard) && h > t.from - ROOM && h < t.to + ROOM && gap(t, x, z) < room) return true;
    return false;
  }
}
